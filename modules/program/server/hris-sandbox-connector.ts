import 'server-only';
import {
  HRIS_SANDBOX_ENVIRONMENT,
  getPayrollCycleLabel,
} from '../constants/hris-integration';
import {
  isProductionCredentialPattern,
  validateSandboxEndpointUrl,
} from '../schemas/hris-integration-schema';
import type {
  HrisAuthMethod,
  HrisPayrollCycleSchedule,
  HrisSandboxEnvironment,
} from '../types/hris-integration';

export interface SandboxDummyEmployeeRecord {
  syntheticEmployeeId: string;
  fullName: string;
  department: string;
  employmentStatus: 'active_sandbox';
  /** Penanda eksplisit bahwa record bukan instruksi payroll nyata. */
  isSimulatedData: true;
  payrollDeductionAmountIdr: 0;
}

export interface SandboxConnectionTestInput {
  providerName: string;
  endpointUrl: string;
  authMethod: HrisAuthMethod;
  payrollCycleSchedule: HrisPayrollCycleSchedule;
  environment: HrisSandboxEnvironment;
  credentialValue: string | null;
  credentialSecretRef: string;
}

export type SandboxConnectionTestOutput =
  | {
      ok: true;
      isSimulatedData: true;
      sanitizedSummary: string;
    }
  | {
      ok: false;
      failureKind: 'auth_failed' | 'timeout' | 'disconnected' | 'service_error';
      safeErrorCode: string;
      sanitizedSummary: string;
    };

export interface SandboxSyncExecutionInput {
  companyId: string;
  providerName: string;
  endpointUrl: string;
  payrollCycleSchedule: HrisPayrollCycleSchedule;
  environment: HrisSandboxEnvironment;
  credentialValue: string | null;
  simulationMode?: 'normal' | 'timeout' | 'non_sandbox_data' | 'disconnected';
  existingCompanyEmployeesCount?: number;
}

export type SandboxSyncExecutionOutput =
  | {
      status: 'succeeded';
      isSimulatedData: true;
      recordsReceived: number;
      recordsAccepted: number;
      recordsRejected: number;
      sampleRecords: SandboxDummyEmployeeRecord[];
      sanitizedSummary: string;
    }
  | {
      status: 'failed';
      isSimulatedData: true;
      disconnectRequired: boolean;
      safeErrorCode: string;
      recordsReceived: number;
      recordsAccepted: number;
      recordsRejected: number;
      sanitizedSummary: string;
    }
  | {
      status: 'rejected_non_sandbox_data';
      isSimulatedData: false;
      safeErrorCode: string;
      recordsReceived: number;
      recordsAccepted: 0;
      recordsRejected: number;
      sanitizedSummary: string;
    };

export interface HrisSandboxConnectorAdapter {
  testConnection(input: SandboxConnectionTestInput): Promise<SandboxConnectionTestOutput>;
  runSandboxSync(input: SandboxSyncExecutionInput): Promise<SandboxSyncExecutionOutput>;
}

const DUMMY_DEPARTMENTS = [
  'Operasional (Sandbox)',
  'Teknologi (Sandbox)',
  'Keuangan (Sandbox)',
  'Sumber Daya Manusia (Sandbox)',
] as const;

function buildSyntheticDummyEmployeeSample(count: number): SandboxDummyEmployeeRecord[] {
  const sampleSize = Math.min(Math.max(count, 1), 5);
  const sample: SandboxDummyEmployeeRecord[] = [];
  for (let i = 1; i <= sampleSize; i += 1) {
    sample.push({
      syntheticEmployeeId: `SBX-EMP-${String(i).padStart(4, '0')}`,
      fullName: `Karyawan Simulasi ${i}`,
      department: DUMMY_DEPARTMENTS[(i - 1) % DUMMY_DEPARTMENTS.length],
      employmentStatus: 'active_sandbox',
      isSimulatedData: true,
      payrollDeductionAmountIdr: 0,
    });
  }
  return sample;
}

/**
 * Guardrail sanitasi agar secret atau token tidak pernah bocor ke pesan ringkasan atau log.
 */
export function sanitizeConnectorSummary(
  text: string,
  secretToRedact?: string | null
): string {
  let sanitized = text.trim();
  if (secretToRedact && secretToRedact.trim().length >= 3) {
    const escaped = secretToRedact
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    sanitized = sanitized.replace(new RegExp(escaped, 'gi'), '[REDACTED]');
  }
  return sanitized.slice(0, 320);
}

/**
 * Konektor simulasi HRIS/Payroll khusus 100% Mode Sandbox (PB-14).
 * Tidak pernah menghubungi endpoint produksi, tidak melakukan pemotongan gaji,
 * dan tidak mengeksekusi transaksi finansial/investasi nyata.
 */
export const defaultHrisSandboxConnector: HrisSandboxConnectorAdapter = {
  async testConnection(
    input: SandboxConnectionTestInput
  ): Promise<SandboxConnectionTestOutput> {
    // Guardrail lapis kedua di level konektor: tolak mutlak non-sandbox.
    if (input.environment !== HRIS_SANDBOX_ENVIRONMENT) {
      return {
        ok: false,
        failureKind: 'auth_failed',
        safeErrorCode: 'ERR-NON-SANDBOX',
        sanitizedSummary:
          'Permintaan ditolak karena environment bukan sandbox.',
      };
    }

    const endpointCheck = validateSandboxEndpointUrl(input.endpointUrl);
    if (!endpointCheck.ok) {
      return {
        ok: false,
        failureKind: 'auth_failed',
        safeErrorCode: 'ERR-ENDPOINT-INVALID',
        sanitizedSummary:
          'Endpoint sandbox tidak memenuhi kebijakan keamanan HTTPS sandbox.',
      };
    }

    if (
      input.credentialValue &&
      isProductionCredentialPattern(input.credentialValue)
    ) {
      return {
        ok: false,
        failureKind: 'auth_failed',
        safeErrorCode: 'ERR-NON-SANDBOX',
        sanitizedSummary:
          'Kredensial terdeteksi bukan kredensial sandbox dan ditolak.',
      };
    }

    const endpointLower = input.endpointUrl.toLowerCase();
    const credLower = (input.credentialValue ?? '').trim().toLowerCase();

    if (
      credLower === 'layanan' ||
      credLower === 'service_down' ||
      endpointLower.includes('/service-down')
    ) {
      return {
        ok: false,
        failureKind: 'service_error',
        safeErrorCode: 'ERR-SERVICE',
        sanitizedSummary:
          'Layanan konektivitas sandbox sementara mengalami gangguan.',
      };
    }

    if (
      credLower === 'salah' ||
      credLower.includes('invalid') ||
      credLower.includes('unauthorized') ||
      endpointLower.includes('/auth-fail') ||
      endpointLower.includes('/invalid-auth')
    ) {
      return {
        ok: false,
        failureKind: 'auth_failed',
        safeErrorCode: 'ERR-AUTH',
        sanitizedSummary: sanitizeConnectorSummary(
          `Autentikasi sandbox ke ${input.providerName} gagal (Kode: ERR-AUTH). Kredensial tidak diekspos.`,
          input.credentialValue
        ),
      };
    }

    if (
      credLower.includes('timeout') ||
      endpointLower.includes('/timeout')
    ) {
      return {
        ok: false,
        failureKind: 'timeout',
        safeErrorCode: 'ERR-TIMEOUT',
        sanitizedSummary:
          'Uji koneksi sandbox melebihi batas waktu respons vendor (Kode: ERR-TIMEOUT).',
      };
    }

    if (
      credLower.includes('disconnect') ||
      endpointLower.includes('/disconnect')
    ) {
      return {
        ok: false,
        failureKind: 'disconnected',
        safeErrorCode: 'ERR-DISCONNECTED',
        sanitizedSummary:
          'Koneksi ke endpoint sandbox terputus sebelum jabat tangan selesai (Kode: ERR-DISCONNECTED).',
      };
    }

    const scheduleLabel = getPayrollCycleLabel(input.payrollCycleSchedule);
    return {
      ok: true,
      isSimulatedData: true,
      sanitizedSummary: sanitizeConnectorSummary(
        `Koneksi sandbox ${input.providerName} valid (${scheduleLabel}). Mode Sandbox aktif tanpa pemotongan gaji atau transaksi nyata.`,
        input.credentialValue
      ),
    };
  },

  async runSandboxSync(
    input: SandboxSyncExecutionInput
  ): Promise<SandboxSyncExecutionOutput> {
    // Guardrail mutlak: hanya berjalan di environment sandbox.
    if (input.environment !== HRIS_SANDBOX_ENVIRONMENT) {
      return {
        status: 'rejected_non_sandbox_data',
        isSimulatedData: false,
        safeErrorCode: 'ERR-NON-SANDBOX',
        recordsReceived: 0,
        recordsAccepted: 0,
        recordsRejected: 0,
        sanitizedSummary:
          'Sinkronisasi ditolak karena environment bukan sandbox.',
      };
    }

    const endpointLower = input.endpointUrl.toLowerCase();
    const credLower = (input.credentialValue ?? '').trim().toLowerCase();

    // Skenario AF-10: Respons terdeteksi mengandung data payroll nyata / bukan data uji.
    if (
      input.simulationMode === 'non_sandbox_data' ||
      endpointLower.includes('/non-sandbox-data') ||
      endpointLower.includes('/real-payroll') ||
      credLower.includes('non_sandbox_data')
    ) {
      return {
        status: 'rejected_non_sandbox_data',
        isSimulatedData: false,
        safeErrorCode: 'ERR-NON-SANDBOX-DATA',
        recordsReceived: 120,
        recordsAccepted: 0,
        recordsRejected: 120,
        sanitizedSummary:
          '120 record ditolak karena tidak bertanda data uji sandbox. Data dikarantina dan tidak diteruskan ke payroll atau investasi nyata.',
      };
    }

    // Skenario AF-09: Koneksi terputus saat sinkronisasi.
    if (
      input.simulationMode === 'disconnected' ||
      endpointLower.includes('/sync-disconnect')
    ) {
      return {
        status: 'failed',
        isSimulatedData: true,
        disconnectRequired: true,
        safeErrorCode: 'ERR-DISCONNECTED',
        recordsReceived: 0,
        recordsAccepted: 0,
        recordsRejected: 0,
        sanitizedSummary:
          'Koneksi sandbox terputus saat sinkronisasi uji (Kode: ERR-DISCONNECTED). Tidak ada instruksi payroll atau investasi yang dinyatakan berhasil.',
      };
    }

    // Skenario AF-08: Sinkronisasi timeout/gagal.
    if (
      input.simulationMode === 'timeout' ||
      endpointLower.includes('/sync-timeout') ||
      credLower.includes('sync_timeout')
    ) {
      return {
        status: 'failed',
        isSimulatedData: true,
        disconnectRequired: false,
        safeErrorCode: 'ERR-TIMEOUT',
        recordsReceived: 0,
        recordsAccepted: 0,
        recordsRejected: 0,
        sanitizedSummary:
          'Sinkronisasi data uji melebihi batas waktu respons sandbox (Kode: ERR-TIMEOUT).',
      };
    }

    // Skenario sukses (AC-3): 100% data karyawan dummy sintetis tanpa pemotongan gaji nyata.
    const baseDummyCount = Math.max(120, input.existingCompanyEmployeesCount ?? 0);
    const sampleRecords = buildSyntheticDummyEmployeeSample(baseDummyCount);

    return {
      status: 'succeeded',
      isSimulatedData: true,
      recordsReceived: baseDummyCount,
      recordsAccepted: baseDummyCount,
      recordsRejected: 0,
      sampleRecords,
      sanitizedSummary: sanitizeConnectorSummary(
        `${baseDummyCount} diterima, 0 ditolak (data karyawan dummy Mode Sandbox, tanpa pemotongan gaji atau transaksi nyata).`,
        input.credentialValue
      ),
    };
  },
};
