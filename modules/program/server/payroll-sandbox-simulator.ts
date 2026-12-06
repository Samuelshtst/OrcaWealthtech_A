import 'server-only';
import { formatRupiah } from '@/shared/lib/format';
import type {
  PayrollContributionStatus,
  PayrollContributionValidationChecks,
  PayrollCycleSimulationScenario,
  PayrollDisbursementStatus,
  PayrollPartnerResponseStatus,
  PayrollReceiptConfirmationStatus,
  PayrollSettlementSimulationScenario,
  PayrollSettlementValidationChecks,
  PayrollValidationStatus,
} from '../types/payroll-cycle';

// =============================================================================
// Simulator Pemotongan Payroll Sandbox (PB-32)
// =============================================================================

export interface SimulatePayrollDeductionInput {
  index: number;
  totalCount: number;
  payrollPeriod: string;
  expectedAmountIdr: number;
  participantMatched: boolean;
  companyMatched: boolean;
  instructionActive: boolean;
  scenario: PayrollCycleSimulationScenario;
}

export interface SimulatePayrollDeductionOutput {
  deductedAmountIdr: number | null;
  amountDiscrepancyIdr: number | null;
  validationStatus: PayrollValidationStatus;
  contributionStatus: PayrollContributionStatus;
  rawSandboxStatus: string;
  failureReasonSafe: string | null;
  validationChecks: PayrollContributionValidationChecks;
}

export function simulateSandboxPayrollDeduction(
  input: SimulatePayrollDeductionInput
): SimulatePayrollDeductionOutput {
  // Validasi prasyarat keanggotaan & instruksi aktif terlebih dahulu (UF32 B & H)
  if (!input.participantMatched) {
    return {
      deductedAmountIdr: null,
      amountDiscrepancyIdr: null,
      validationStatus: 'PARTICIPANT_MISMATCH',
      contributionStatus: 'NEEDS_REVIEW',
      rawSandboxStatus: 'SBX-PARTICIPANT-MISMATCH',
      failureReasonSafe:
        'Data peserta tidak cocok dengan keanggotaan perusahaan. Kontribusi tidak dianggap berhasil dan perlu diperiksa.',
      validationChecks: {
        participantMatched: 'error',
        companyMatched: input.companyMatched ? 'ok' : 'error',
        periodMatched: 'ok',
        instructionActive: input.instructionActive ? 'ok' : 'error',
        amountMatched: 'pending',
      },
    };
  }

  if (!input.instructionActive) {
    return {
      deductedAmountIdr: null,
      amountDiscrepancyIdr: null,
      validationStatus: 'INSTRUCTION_INACTIVE',
      contributionStatus: 'FAILED',
      rawSandboxStatus: 'SBX-INSTRUCTION-INACTIVE',
      failureReasonSafe:
        'Instruksi dinonaktifkan atau dibatalkan sebelum pemrosesan, jadi tidak ada kontribusi untuk periode ini.',
      validationChecks: {
        participantMatched: 'ok',
        companyMatched: 'ok',
        periodMatched: 'ok',
        instructionActive: 'error',
        amountMatched: 'pending',
      },
    };
  }

  if (input.expectedAmountIdr <= 0) {
    return {
      deductedAmountIdr: null,
      amountDiscrepancyIdr: null,
      validationStatus: 'INVALID',
      contributionStatus: 'NEEDS_REVIEW',
      rawSandboxStatus: 'SBX-SALARY-UNAVAILABLE',
      failureReasonSafe:
        'Nominal kontribusi tidak dapat dihitung karena data gaji referensi belum tersedia di sandbox.',
      validationChecks: {
        participantMatched: 'ok',
        companyMatched: 'ok',
        periodMatched: 'ok',
        instructionActive: 'ok',
        amountMatched: 'error',
      },
    };
  }

  // Tentukan skenario efektif per baris (mendukung mode mixed_demo untuk pengujian visual multi-status)
  let effectiveScenario: Exclude<PayrollCycleSimulationScenario, 'mixed_demo'> = 'normal';
  if (input.scenario === 'mixed_demo') {
    if (input.totalCount >= 3 && input.index === input.totalCount - 1) {
      effectiveScenario = 'sandbox_failed';
    } else if (input.totalCount >= 2 && input.index === input.totalCount - 2) {
      effectiveScenario = 'amount_mismatch';
    } else if (input.totalCount >= 4 && input.index === input.totalCount - 3) {
      effectiveScenario = 'sandbox_delayed';
    } else {
      effectiveScenario = 'normal';
    }
  } else {
    effectiveScenario = input.scenario;
  }

  if (effectiveScenario === 'amount_mismatch') {
    const diff = Math.min(50_000, Math.max(10_000, Math.floor(input.expectedAmountIdr * 0.1)));
    const received = Math.max(0, input.expectedAmountIdr - diff);
    return {
      deductedAmountIdr: received,
      amountDiscrepancyIdr: diff,
      validationStatus: 'AMOUNT_MISMATCH',
      contributionStatus: 'NEEDS_REVIEW',
      rawSandboxStatus: 'SBX-AMOUNT-DIFF',
      failureReasonSafe: `Nominal tidak sesuai instruksi (selisih ${formatRupiah(diff)}). Kontribusi ditandai perlu pemeriksaan, bukan berhasil.`,
      validationChecks: {
        participantMatched: 'ok',
        companyMatched: 'ok',
        periodMatched: 'ok',
        instructionActive: 'ok',
        amountMatched: 'error',
      },
    };
  }

  if (effectiveScenario === 'sandbox_failed') {
    return {
      deductedAmountIdr: null,
      amountDiscrepancyIdr: null,
      validationStatus: 'VALID',
      contributionStatus: 'FAILED',
      rawSandboxStatus: 'SBX-102',
      failureReasonSafe:
        'Pemotongan simulasi gagal. Alasan dari sandbox: kode SBX-102. Kontribusi tidak diteruskan.',
      validationChecks: {
        participantMatched: 'ok',
        companyMatched: 'ok',
        periodMatched: 'ok',
        instructionActive: 'ok',
        amountMatched: 'ok',
      },
    };
  }

  if (effectiveScenario === 'sandbox_delayed') {
    return {
      deductedAmountIdr: null,
      amountDiscrepancyIdr: null,
      validationStatus: 'PENDING',
      contributionStatus: 'PENDING_SANDBOX_CONFIRMATION',
      rawSandboxStatus: 'SBX-PENDING-ACK',
      failureReasonSafe:
        'Menunggu Konfirmasi. Sandbox belum merespons; kontribusi belum dianggap berhasil.',
      validationChecks: {
        participantMatched: 'ok',
        companyMatched: 'ok',
        periodMatched: 'ok',
        instructionActive: 'ok',
        amountMatched: 'pending',
      },
    };
  }

  // Skenario Normal: seluruh validasi cocok dan pemotongan simulasi terkonfirmasi
  return {
    deductedAmountIdr: input.expectedAmountIdr,
    amountDiscrepancyIdr: 0,
    validationStatus: 'VALID',
    contributionStatus: 'CONTRIBUTION_CONFIRMED',
    rawSandboxStatus: 'DEDUCTION_CONFIRMED_SANDBOX',
    failureReasonSafe: null,
    validationChecks: {
      participantMatched: 'ok',
      companyMatched: 'ok',
      periodMatched: 'ok',
      instructionActive: 'ok',
      amountMatched: 'ok',
    },
  };
}

export function deriveContributionValidationChecks(params: {
  validationStatus: PayrollValidationStatus;
  contributionStatus: PayrollContributionStatus;
}): PayrollContributionValidationChecks {
  const { validationStatus, contributionStatus } = params;
  if (validationStatus === 'PARTICIPANT_MISMATCH') {
    return {
      participantMatched: 'error',
      companyMatched: 'error',
      periodMatched: 'ok',
      instructionActive: 'ok',
      amountMatched: 'pending',
    };
  }
  if (validationStatus === 'PERIOD_MISMATCH') {
    return {
      participantMatched: 'ok',
      companyMatched: 'ok',
      periodMatched: 'error',
      instructionActive: 'ok',
      amountMatched: 'pending',
    };
  }
  if (validationStatus === 'INSTRUCTION_INACTIVE') {
    return {
      participantMatched: 'ok',
      companyMatched: 'ok',
      periodMatched: 'ok',
      instructionActive: 'error',
      amountMatched: 'pending',
    };
  }
  if (validationStatus === 'AMOUNT_MISMATCH' || validationStatus === 'INVALID') {
    return {
      participantMatched: 'ok',
      companyMatched: 'ok',
      periodMatched: 'ok',
      instructionActive: 'ok',
      amountMatched: 'error',
    };
  }
  if (
    validationStatus === 'PENDING' ||
    contributionStatus === 'PENDING_SANDBOX_CONFIRMATION' ||
    contributionStatus === 'PROCESSING' ||
    contributionStatus === 'SCHEDULED'
  ) {
    return {
      participantMatched: 'ok',
      companyMatched: 'ok',
      periodMatched: 'ok',
      instructionActive: 'ok',
      amountMatched: 'pending',
    };
  }

  return {
    participantMatched: 'ok',
    companyMatched: 'ok',
    periodMatched: 'ok',
    instructionActive: 'ok',
    amountMatched: 'ok',
  };
}

// =============================================================================
// Simulator Penyaluran & Penyelesaian Dana Mitra Sandbox (PB-33)
// =============================================================================

export interface SimulatePartnerSettlementInput {
  expectedAmountIdr: number;
  currency: string;
  scenario: PayrollSettlementSimulationScenario;
}

export interface SimulatePartnerSettlementOutput {
  receivedAmountIdr: number | null;
  amountDiscrepancyIdr: number | null;
  disbursementStatus: PayrollDisbursementStatus;
  partnerResponseStatus: PayrollPartnerResponseStatus;
  receiptConfirmationStatus: PayrollReceiptConfirmationStatus;
  rawPartnerStatus: string;
  discrepancyReasonSafe: string | null;
  failureReasonSafe: string | null;
  validationChecks: PayrollSettlementValidationChecks;
}

export function simulatePartnerFundSettlement(
  input: SimulatePartnerSettlementInput
): SimulatePartnerSettlementOutput {
  switch (input.scenario) {
    case 'amount_mismatch': {
      const diff = Math.min(10_000, Math.max(5_000, Math.floor(input.expectedAmountIdr * 0.02)));
      const received = Math.max(0, input.expectedAmountIdr - diff);
      return {
        receivedAmountIdr: received,
        amountDiscrepancyIdr: diff,
        disbursementStatus: 'NEEDS_REVIEW',
        partnerResponseStatus: 'MISMATCH',
        receiptConfirmationStatus: 'MISMATCH_HELD',
        rawPartnerStatus: 'SETTLEMENT_AMOUNT_MISMATCH',
        discrepancyReasonSafe: `Nominal atau mata uang konfirmasi berbeda dari penyaluran (diterima ${formatRupiah(received)}). Penyelesaian ditahan dan belum dianggap selesai.`,
        failureReasonSafe: null,
        validationChecks: {
          contributionValid: 'ok',
          referenceMatched: 'ok',
          amountMatched: 'error',
          currencyMatched: 'ok',
        },
      };
    }

    case 'reference_mismatch':
      return {
        receivedAmountIdr: null,
        amountDiscrepancyIdr: null,
        disbursementStatus: 'NEEDS_REVIEW',
        partnerResponseStatus: 'MISMATCH',
        receiptConfirmationStatus: 'MISMATCH_HELD',
        rawPartnerStatus: 'SETTLEMENT_REF_NOT_FOUND',
        discrepancyReasonSafe:
          'Konfirmasi dari mitra tidak cocok dengan catatan penyaluran. Penyelesaian ditahan untuk pemeriksaan.',
        failureReasonSafe: null,
        validationChecks: {
          contributionValid: 'ok',
          referenceMatched: 'error',
          amountMatched: 'pending',
          currencyMatched: 'ok',
        },
      };

    case 'processing':
      return {
        receivedAmountIdr: null,
        amountDiscrepancyIdr: null,
        disbursementStatus: 'PROCESSING',
        partnerResponseStatus: 'PENDING',
        receiptConfirmationStatus: 'UNCONFIRMED',
        rawPartnerStatus: 'SETTLEMENT_IN_PROGRESS',
        discrepancyReasonSafe: null,
        failureReasonSafe: null,
        validationChecks: {
          contributionValid: 'ok',
          referenceMatched: 'pending',
          amountMatched: 'pending',
          currencyMatched: 'pending',
        },
      };

    case 'timeout':
      return {
        receivedAmountIdr: null,
        amountDiscrepancyIdr: null,
        disbursementStatus: 'PENDING_INQUIRY',
        partnerResponseStatus: 'TIMEOUT',
        receiptConfirmationStatus: 'UNCONFIRMED',
        rawPartnerStatus: 'PARTNER_TIMEOUT',
        discrepancyReasonSafe: null,
        failureReasonSafe:
          'Menunggu Pemeriksaan. Mitra belum merespons; status belum final dan dana belum dianggap diterima.',
        validationChecks: {
          contributionValid: 'ok',
          referenceMatched: 'pending',
          amountMatched: 'pending',
          currencyMatched: 'pending',
        },
      };

    case 'failed':
      return {
        receivedAmountIdr: null,
        amountDiscrepancyIdr: null,
        disbursementStatus: 'FAILED',
        partnerResponseStatus: 'FAILED',
        receiptConfirmationStatus: 'FAILED',
        rawPartnerStatus: 'SBX-310',
        discrepancyReasonSafe: null,
        failureReasonSafe:
          'Penyaluran gagal. Alasan dari mitra: kode SBX-310. Dana tidak diteruskan ke pemrosesan investasi.',
        validationChecks: {
          contributionValid: 'ok',
          referenceMatched: 'pending',
          amountMatched: 'pending',
          currencyMatched: 'pending',
        },
      };

    case 'settled':
    default:
      return {
        receivedAmountIdr: input.expectedAmountIdr,
        amountDiscrepancyIdr: 0,
        disbursementStatus: 'COMPLETED',
        partnerResponseStatus: 'MATCHED',
        receiptConfirmationStatus: 'RECEIVED',
        rawPartnerStatus: 'SETTLED',
        discrepancyReasonSafe: null,
        failureReasonSafe: null,
        validationChecks: {
          contributionValid: 'ok',
          referenceMatched: 'ok',
          amountMatched: 'ok',
          currencyMatched: 'ok',
        },
      };
  }
}

export function deriveSettlementValidationChecks(params: {
  disbursementStatus: PayrollDisbursementStatus;
  partnerResponseStatus: PayrollPartnerResponseStatus;
  receiptConfirmationStatus: PayrollReceiptConfirmationStatus;
  rawPartnerStatus: string | null;
  amountDiscrepancyIdr: number | null;
}): PayrollSettlementValidationChecks {
  if (params.receiptConfirmationStatus === 'RECEIVED') {
    return {
      contributionValid: 'ok',
      referenceMatched: 'ok',
      amountMatched: 'ok',
      currencyMatched: 'ok',
    };
  }

  if (params.receiptConfirmationStatus === 'MISMATCH_HELD') {
    const isRefMismatch = params.rawPartnerStatus === 'SETTLEMENT_REF_NOT_FOUND';
    return {
      contributionValid: 'ok',
      referenceMatched: isRefMismatch ? 'error' : 'ok',
      amountMatched:
        !isRefMismatch && (params.amountDiscrepancyIdr ?? 0) !== 0 ? 'error' : 'pending',
      currencyMatched: 'ok',
    };
  }

  return {
    contributionValid: 'ok',
    referenceMatched: 'pending',
    amountMatched: 'pending',
    currencyMatched: 'pending',
  };
}
