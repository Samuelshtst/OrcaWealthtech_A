import 'server-only';
import { randomInt } from 'node:crypto';
import type {
  FailureSimulationScenario,
  IncidentFailureCategory,
  ReconciliationBatchScenario,
  ReconciliationMatchStatus,
  ReconciliationSourceType,
  RefundProviderSimulationOutcome,
  SourceTransactionType,
} from '../types/reconciliation';

export interface SimulatedFailureBlueprint {
  sourceTransactionType: SourceTransactionType;
  failureCategory: IncidentFailureCategory;
  failureCode: string;
  failureReasonSafe: string;
  followUpAction: string;
  providerOrPartnerName: string;
  internalReference: string;
  externalReference: string | null;
  internalAmountIdr: number;
  externalAmountIdr: number | null;
  internalStatus: string;
  externalStatus: string | null;
  matchStatus: ReconciliationMatchStatus;
  timeDifferenceSeconds: number;
  discrepancyDetails: Record<string, unknown>;
}

export interface SimulatedExternalComparisonRow {
  externalReference: string | null;
  externalAmountIdr: number | null;
  externalStatus: string | null;
  externalTimestamp: Date | null;
  externalEventId: string;
  matchStatus: ReconciliationMatchStatus;
  amountDifferenceIdr: number | null;
  timeDifferenceSeconds: number | null;
  discrepancySummary: string;
}

export function generatePaymentCode(
  prefix: 'INC' | 'RFD' | 'CNL' | 'REC' | 'EXT' | 'PAY' | 'RED' | 'ORD' | 'STL',
  now: Date = new Date()
): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = String(randomInt(100_000, 999_999));
  return `${prefix}-${y}${m}${d}-${suffix}`;
}

/**
 * Menghasilkan skenario transaksi gagal atau selisih rekonsiliasi secara deterministik-aman
 * pada lingkungan sandbox untuk pengujian PB-35.
 */
export function buildSimulatedFailureBlueprint(
  scenario: FailureSimulationScenario,
  now: Date = new Date()
): SimulatedFailureBlueprint {
  switch (scenario) {
    case 'payroll_received_order_failed': {
      const internalRef = generatePaymentCode('STL', now);
      const externalRef = generatePaymentCode('EXT', now);
      return {
        sourceTransactionType: 'PAYROLL_SETTLEMENT',
        failureCategory: 'PARTNER_FAILED',
        failureCode: 'ERR-MITRA-ORDER-502',
        failureReasonSafe:
          'Dana penyaluran payroll telah diterima di rekening penampungan mitra, namun pembuatan pesanan pembelian RDPU gagal karena gangguan sementara layanan mitra.',
        followUpAction:
          'Jalankan ulang (retry) penerusan order ke mitra investasi atau tandai pengembalian dana (refund) bila batas waktu order terlewati.',
        providerOrPartnerName: 'Mitra Investasi Contoh (Sandbox)',
        internalReference: internalRef,
        externalReference: externalRef,
        internalAmountIdr: 500_000,
        externalAmountIdr: 500_000,
        internalStatus: 'DANA_DITERIMA_ORDER_GAGAL',
        externalStatus: 'FUND_RECEIVED_ORDER_FAILED',
        matchStatus: 'MISMATCH_STATUS',
        timeDifferenceSeconds: 18,
        discrepancyDetails: {
          scenario,
          issue: 'Dana payroll diterima namun order mitra gagal',
          orcaState: 'FUNDED_ORDER_FAILED',
          partnerState: 'FUND_RECEIVED_NO_ALLOCATION',
        },
      };
    }

    case 'redemption_transfer_failed': {
      const internalRef = generatePaymentCode('RED', now);
      const externalRef = generatePaymentCode('EXT', now);
      return {
        sourceTransactionType: 'REDEMPTION',
        failureCategory: 'PAYMENT_FAILED',
        failureCode: 'ERR-DISB-BANK-422',
        failureReasonSafe:
          'Penjualan kembali unit RDPU telah diproses mitra, namun transfer pencairan dana ke rekening bank utama investor gagal pada jaringan kliring bank.',
        followUpAction:
          'Jalankan ulang instruksi transfer pencairan ke rekening bank utama terverifikasi atau selesaikan setelah konfirmasi ulang dari bank kustodian.',
        providerOrPartnerName: 'Bank Kustodian & Mitra RDPU (Sandbox)',
        internalReference: internalRef,
        externalReference: externalRef,
        internalAmountIdr: 750_000,
        externalAmountIdr: 750_000,
        internalStatus: 'PENCAIRAN_GAGAL',
        externalStatus: 'DISBURSEMENT_REJECTED',
        matchStatus: 'MISMATCH_STATUS',
        timeDifferenceSeconds: 45,
        discrepancyDetails: {
          scenario,
          issue: 'Gagal transfer pencairan redemption ke rekening utama',
          bankRejectionSafe: 'Koneksi kliring bank tujuan mengalami timeout sementara',
        },
      };
    }

    case 'payment_purchase_failed': {
      const internalRef = generatePaymentCode('PAY', now);
      const externalRef = generatePaymentCode('EXT', now);
      return {
        sourceTransactionType: 'PAYMENT',
        failureCategory: 'PAYMENT_FAILED',
        failureCode: 'ERR-PG-SETTLE-408',
        failureReasonSafe:
          'Pembayaran pembelian langsung terdebet pada penyedia pembayaran, namun konfirmasi ke pesanan investasi gagal diterima dalam batas waktu.',
        followUpAction:
          'Ajukan pengembalian dana (refund) melalui penyedia pembayaran atau lakukan pemeriksaan status pembayaran pada rekonsiliasi.',
        providerOrPartnerName: 'Penyedia Pembayaran Contoh (Sandbox)',
        internalReference: internalRef,
        externalReference: externalRef,
        internalAmountIdr: 500_000,
        externalAmountIdr: 500_000,
        internalStatus: 'GAGAL',
        externalStatus: 'DEBITED_UNCONFIRMED',
        matchStatus: 'MISMATCH_STATUS',
        timeDifferenceSeconds: 120,
        discrepancyDetails: {
          scenario,
          issue: 'Status berbeda antara Orca (Gagal) dan penyedia pembayaran (Terkonfirmasi/Terdebet)',
        },
      };
    }

    case 'settlement_amount_discrepancy': {
      const internalRef = generatePaymentCode('STL', now);
      const externalRef = generatePaymentCode('EXT', now);
      return {
        sourceTransactionType: 'PAYROLL_SETTLEMENT',
        failureCategory: 'SETTLEMENT_DISCREPANCY',
        failureCode: 'ERR-RECON-AMT-001',
        failureReasonSafe:
          'Nominal penyelesaian dana yang dilaporkan mitra (Rp 450.000) berbeda dari instruksi Orca (Rp 500.000). Transaksi ditahan untuk pemeriksaan.',
        followUpAction:
          'Periksa bukti laporan mitra, hubungi pihak terkait, lalu catat keputusan penyelesaian setelah konfirmasi sumber berwenang.',
        providerOrPartnerName: 'Mitra Investasi Contoh (Sandbox)',
        internalReference: internalRef,
        externalReference: externalRef,
        internalAmountIdr: 500_000,
        externalAmountIdr: 450_000,
        internalStatus: 'PERLU_PEMERIKSAAN',
        externalStatus: 'PARTIAL_RECEIVED',
        matchStatus: 'MISMATCH_AMOUNT',
        timeDifferenceSeconds: 920,
        discrepancyDetails: {
          scenario,
          issue: 'Selisih nominal Rp 50.000 dan perbedaan waktu penyelesaian di luar toleransi',
          internalAmountIdr: 500_000,
          externalAmountIdr: 450_000,
          amountDifferenceIdr: 50_000,
        },
      };
    }
  }
}

/**
 * Menentukan apakah insiden memenuhi syarat pengajuan pembatalan atau refund (AC-2 / UF35 E).
 */
export function evaluateRefundEligibility(params: {
  sourceTransactionType: SourceTransactionType;
  failureCategory: IncidentFailureCategory;
  incidentStatus: string;
}): { eligible: boolean; reason: string | null } {
  if (params.incidentStatus === 'RESOLVED' || params.incidentStatus === 'CLOSED') {
    return {
      eligible: false,
      reason: 'Insiden transaksi sudah selesai ditangani sehingga tidak dapat diajukan refund lagi.',
    };
  }

  if (params.failureCategory === 'INVALID_CALLBACK') {
    return {
      eligible: false,
      reason: 'Event callback tidak valid belum terkonfirmasi sebagai transaksi terdebet pada penyedia.',
    };
  }

  if (params.sourceTransactionType === 'REDEMPTION') {
    return {
      eligible: false,
      reason:
        'Transaksi penjualan kembali (redemption) menggunakan tindak lanjut kirim ulang pencairan ke rekening utama, bukan refund pembelian.',
    };
  }

  if (params.sourceTransactionType === 'UNKNOWN_EXTERNAL') {
    return {
      eligible: false,
      reason:
        'Referensi eksternal belum cocok dengan transaksi di Orca. Diperlukan pemeriksaan admin terlebih dahulu.',
    };
  }

  return { eligible: true, reason: null };
}

/**
 * Membandingkan satu baris data Orca dengan data pembanding simulasi dari penyedia/mitra (AC-3 & AC-4).
 */
export function compareOrcaWithSimulatedExternal(params: {
  internalReference: string;
  internalAmountIdr: number;
  internalStatus: string;
  internalTimestamp: Date;
  scenario: ReconciliationBatchScenario;
  index: number;
  now: Date;
}): SimulatedExternalComparisonRow {
  const externalEventId = `pb35-rec-ev:${params.internalReference}:${params.now.getTime()}:${params.index}`;

  if (params.scenario === 'all_matched') {
    return {
      externalReference: generatePaymentCode('EXT', params.now),
      externalAmountIdr: params.internalAmountIdr,
      externalStatus: params.internalStatus,
      externalTimestamp: new Date(params.internalTimestamp.getTime() + 12_000),
      externalEventId,
      matchStatus: 'MATCHED',
      amountDifferenceIdr: 0,
      timeDifferenceSeconds: 12,
      discrepancySummary:
        'Data cocok (referensi, nominal, status, dan waktu dalam toleransi). Menunggu konfirmasi penyelesaian dari sumber berwenang.',
    };
  }

  // Pada skenario campuran, item pertama selalu selisih nominal, item kedua selisih status/waktu, sisanya cocok
  if (params.scenario === 'mixed_discrepancy') {
    if (params.index % 3 === 0) {
      const delta = Math.min(50_000, Math.max(10_000, Math.round(params.internalAmountIdr * 0.1)));
      const extAmount = Math.max(0, params.internalAmountIdr - delta);
      return {
        externalReference: generatePaymentCode('EXT', params.now),
        externalAmountIdr: extAmount,
        externalStatus: params.internalStatus,
        externalTimestamp: new Date(params.internalTimestamp.getTime() + 25_000),
        externalEventId,
        matchStatus: 'MISMATCH_AMOUNT',
        amountDifferenceIdr: params.internalAmountIdr - extAmount,
        timeDifferenceSeconds: 25,
        discrepancySummary: `Nominal berbeda: Orca Rp ${params.internalAmountIdr.toLocaleString('id-ID')}, eksternal Rp ${extAmount.toLocaleString('id-ID')}, selisih Rp ${(params.internalAmountIdr - extAmount).toLocaleString('id-ID')}. Perlu pemeriksaan.`,
      };
    }

    if (params.index % 3 === 1) {
      const extStatus =
        params.internalStatus === 'CONFIRMED' || params.internalStatus === 'BERHASIL'
          ? 'FAILED'
          : 'CONFIRMED';
      return {
        externalReference: generatePaymentCode('EXT', params.now),
        externalAmountIdr: params.internalAmountIdr,
        externalStatus: extStatus,
        externalTimestamp: new Date(params.internalTimestamp.getTime() + 1_800_000),
        externalEventId,
        matchStatus: 'MISMATCH_STATUS',
        amountDifferenceIdr: 0,
        timeDifferenceSeconds: 1800,
        discrepancySummary: `Status berbeda: Orca ${params.internalStatus}, eksternal ${extStatus}. Transaksi ditahan untuk pemeriksaan.`,
      };
    }

    return {
      externalReference: generatePaymentCode('EXT', params.now),
      externalAmountIdr: params.internalAmountIdr,
      externalStatus: params.internalStatus,
      externalTimestamp: new Date(params.internalTimestamp.getTime() + 9_000),
      externalEventId,
      matchStatus: 'MATCHED',
      amountDifferenceIdr: 0,
      timeDifferenceSeconds: 9,
      discrepancySummary:
        'Data cocok. Menunggu konfirmasi penyelesaian dari sumber berwenang.',
    };
  }

  return {
    externalReference: generatePaymentCode('EXT', params.now),
    externalAmountIdr: params.internalAmountIdr,
    externalStatus: params.internalStatus,
    externalTimestamp: new Date(params.internalTimestamp.getTime() + 15_000),
    externalEventId,
    matchStatus: 'MATCHED',
    amountDifferenceIdr: 0,
    timeDifferenceSeconds: 15,
    discrepancySummary:
      'Data cocok. Menunggu konfirmasi penyelesaian dari sumber berwenang.',
  };
}

export function resolveProviderNameForSource(
  sourceType: ReconciliationSourceType
): string {
  switch (sourceType) {
    case 'PAYMENT_PROVIDER':
      return 'Penyedia Pembayaran Contoh (Sandbox)';
    case 'INVESTMENT_PARTNER':
      return 'Mitra Investasi Contoh (Sandbox)';
    case 'PAYROLL_SETTLEMENT':
      return 'Penyaluran Payroll & Mitra RDPU (Sandbox)';
  }
}

export function simulateRefundProviderTransition(
  currentStatus: string,
  requestedOutcome?: RefundProviderSimulationOutcome
): {
  nextRequestStatus: 'PROCESSING' | 'COMPLETED' | 'REJECTED';
  nextProviderOutcome: 'PENDING' | 'REFUND_COMPLETED' | 'REJECTED';
  rawProviderStatus: string;
  rejectionReasonSafe: string | null;
} {
  if (requestedOutcome === 'rejected') {
    return {
      nextRequestStatus: 'REJECTED',
      nextProviderOutcome: 'REJECTED',
      rawProviderStatus: 'PROVIDER_REFUND_REJECTED',
      rejectionReasonSafe:
        'Penyedia pembayaran menyatakan transaksi tidak memenuhi syarat pengembalian dana sesuai ketentuan kanal pembayaran.',
    };
  }

  if (requestedOutcome === 'processing') {
    return {
      nextRequestStatus: 'PROCESSING',
      nextProviderOutcome: 'PENDING',
      rawProviderStatus: 'PROVIDER_REFUND_IN_PROGRESS',
      rejectionReasonSafe: null,
    };
  }

  if (requestedOutcome === 'completed' || currentStatus === 'PROCESSING' || currentStatus === 'SUBMITTED') {
    return {
      nextRequestStatus: 'COMPLETED',
      nextProviderOutcome: 'REFUND_COMPLETED',
      rawProviderStatus: 'PROVIDER_REFUND_CONFIRMED',
      rejectionReasonSafe: null,
    };
  }

  return {
    nextRequestStatus: 'PROCESSING',
    nextProviderOutcome: 'PENDING',
    rawProviderStatus: 'PROVIDER_REFUND_IN_PROGRESS',
    rejectionReasonSafe: null,
  };
}
