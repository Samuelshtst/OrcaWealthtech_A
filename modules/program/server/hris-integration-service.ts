import 'server-only';
import { Prisma } from '@prisma/client';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { formatWibDateTime } from '@/modules/dashboard/constants/employee-dashboard';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  HRIS_AUDIT_ACTIONS,
  HRIS_COPY as C,
  HRIS_SANDBOX_ENVIRONMENT,
} from '../constants/hris-integration';
import {
  disconnectHrisIntegrationSchema,
  hasNonSandboxViolation,
  retestHrisConnectionSchema,
  runHrisSandboxSyncSchema,
  saveHrisIntegrationSchema,
  toHrisIntegrationFieldErrors,
  validateSandboxEndpointUrl,
} from '../schemas/hris-integration-schema';
import type {
  DisconnectHrisIntegrationResult,
  HrisAuthMethod,
  HrisIntegrationItem,
  HrisIntegrationStatus,
  HrisPayrollCycleSchedule,
  HrisSyncRunItem,
  HrisSyncRunStatus,
  HrisSyncRunType,
  LoadHrisIntegrationsResult,
  RetestHrisConnectionResult,
  RunHrisSandboxSyncResult,
  SaveAndTestHrisIntegrationResult,
} from '../types/hris-integration';
import { resolveHrisIntegrationAuthorization } from './hris-integration-auth';
import {
  type HrisSandboxConnectorAdapter,
  defaultHrisSandboxConnector,
} from './hris-sandbox-connector';
import {
  type HrisSandboxVaultAdapter,
  defaultHrisSandboxVault,
} from './hris-sandbox-vault';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface HrisServiceRequestContext {
  ipAddress?: string | null;
  userAgent?: string | null;
  now?: Date;
  vault?: HrisSandboxVaultAdapter;
  connector?: HrisSandboxConnectorAdapter;
}

function isUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return UNAVAILABLE_CODES.has(error.code);
  }
  return false;
}

function normalizeIntegrationStatus(value: string): HrisIntegrationStatus {
  if (value === 'connected') return 'connected';
  if (value === 'error') return 'error';
  return 'disconnected';
}

function normalizeAuthMethod(value: string): HrisAuthMethod {
  if (
    value === 'bearer_token' ||
    value === 'oauth2_client_credentials' ||
    value === 'basic_auth'
  ) {
    return value;
  }
  return 'api_key';
}

function normalizePayrollSchedule(value: string): HrisPayrollCycleSchedule {
  if (
    value === 'monthly_end' ||
    value === 'biweekly' ||
    value === 'manual_sandbox'
  ) {
    return value;
  }
  return 'monthly_25';
}

function normalizeSyncRunType(value: string): HrisSyncRunType {
  return value === 'sandbox_sync' ? 'sandbox_sync' : 'connection_test';
}

function normalizeSyncRunStatus(value: string): HrisSyncRunStatus {
  if (value === 'succeeded') return 'succeeded';
  if (value === 'rejected_non_sandbox_data') return 'rejected_non_sandbox_data';
  if (value === 'running') return 'running';
  return 'failed';
}

function mapSyncRunRow(row: {
  id: string;
  integrationId: string;
  runType: string;
  status: string;
  isSimulatedData: boolean;
  recordsReceived: number;
  recordsAccepted: number;
  recordsRejected: number;
  safeErrorCode: string | null;
  sanitizedSummary: string | null;
  startedAt: Date;
  completedAt: Date | null;
  triggeredBy?: { fullName: string } | null;
}): HrisSyncRunItem {
  return {
    id: row.id,
    integrationId: row.integrationId,
    runType: normalizeSyncRunType(row.runType),
    environment: HRIS_SANDBOX_ENVIRONMENT,
    status: normalizeSyncRunStatus(row.status),
    isSimulatedData: row.isSimulatedData,
    recordsReceived: row.recordsReceived,
    recordsAccepted: row.recordsAccepted,
    recordsRejected: row.recordsRejected,
    safeErrorCode: row.safeErrorCode,
    sanitizedSummary: row.sanitizedSummary,
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
    triggeredByName: row.triggeredBy?.fullName ?? null,
  };
}

function mapIntegrationRow(row: {
  id: string;
  companyId: string;
  name: string;
  providerName: string;
  endpointUrl: string;
  authMethod: string;
  payrollCycleSchedule: string;
  credentialMaskedHint: string | null;
  status: string;
  lastTestedAt: Date | null;
  lastSyncAt: Date | null;
  lastErrorCode: string | null;
  lastErrorSummary: string | null;
  createdAt: Date;
  updatedAt: Date;
  syncRuns: Array<{
    id: string;
    integrationId: string;
    runType: string;
    status: string;
    isSimulatedData: boolean;
    recordsReceived: number;
    recordsAccepted: number;
    recordsRejected: number;
    safeErrorCode: string | null;
    sanitizedSummary: string | null;
    startedAt: Date;
    completedAt: Date | null;
    triggeredBy?: { fullName: string } | null;
  }>;
}): HrisIntegrationItem {
  return {
    id: row.id,
    companyId: row.companyId,
    name: row.name,
    providerName: row.providerName,
    environment: HRIS_SANDBOX_ENVIRONMENT,
    endpointUrl: row.endpointUrl,
    authMethod: normalizeAuthMethod(row.authMethod),
    payrollCycleSchedule: normalizePayrollSchedule(row.payrollCycleSchedule),
    credentialMaskedHint: row.credentialMaskedHint,
    status: normalizeIntegrationStatus(row.status),
    lastTestedAt: row.lastTestedAt?.toISOString() ?? null,
    lastSyncAt: row.lastSyncAt?.toISOString() ?? null,
    lastErrorCode: row.lastErrorCode,
    lastErrorSummary: row.lastErrorSummary,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    syncRuns: row.syncRuns.map(mapSyncRunRow),
  };
}

const INTEGRATION_WITH_RUNS_SELECT = {
  id: true,
  companyId: true,
  name: true,
  providerName: true,
  endpointUrl: true,
  authMethod: true,
  payrollCycleSchedule: true,
  credentialMaskedHint: true,
  status: true,
  lastTestedAt: true,
  lastSyncAt: true,
  lastErrorCode: true,
  lastErrorSummary: true,
  createdAt: true,
  updatedAt: true,
  syncRuns: {
    orderBy: { startedAt: 'desc' as const },
    take: 25,
    select: {
      id: true,
      integrationId: true,
      runType: true,
      status: true,
      isSimulatedData: true,
      recordsReceived: true,
      recordsAccepted: true,
      recordsRejected: true,
      safeErrorCode: true,
      sanitizedSummary: true,
      startedAt: true,
      completedAt: true,
      triggeredBy: {
        select: { fullName: true },
      },
    },
  },
} as const;

/**
 * 1. Mengambil konfigurasi integrasi HRIS/Payroll sandbox & riwayat sinkronisasi perusahaan (PB-14).
 * Tidak pernah mengembalikan plaintext secret maupun `credentialSecretRef` internal ke klien.
 */
export async function getHrisIntegrationsBySession(
  sessionUser: AuthSessionUser,
  options?: { requestedCompanyId?: string }
): Promise<LoadHrisIntegrationsResult> {
  try {
    const auth = await resolveHrisIntegrationAuthorization(
      sessionUser,
      options?.requestedCompanyId
    );
    if (!auth.ok) {
      return auth;
    }

    const rows = await prisma.hrisPayrollIntegration.findMany({
      where: {
        companyId: auth.company.companyId,
        environment: HRIS_SANDBOX_ENVIRONMENT,
      },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      select: INTEGRATION_WITH_RUNS_SELECT,
    });

    return {
      ok: true,
      data: {
        user: auth.user,
        company: {
          companyId: auth.company.companyId,
          legalName: auth.company.legalName,
          hrisSandboxApprovalStatus: auth.company.hrisSandboxApprovalStatus,
          hrisSandboxApprovedAt:
            auth.company.hrisSandboxApprovedAt?.toISOString() ?? null,
          accessRole: auth.company.accessRole,
          permissionScope: auth.company.permissionScope,
          canManage: auth.company.permissionScope === 'hris_sandbox_manage',
        },
        organizations: auth.organizations,
        integrations: rows.map(mapIntegrationRow),
        sandboxGuardrail: {
          environment: HRIS_SANDBOX_ENVIRONMENT,
          isSimulatedOnly: true,
          allowsRealPayrollDeduction: false,
          allowsRealFinancialTransaction: false,
        },
      },
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceUnavailable,
      };
    }
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: C.ef01ServiceUnavailable,
    };
  }
}

/**
 * 2. Menyimpan / memperbarui konfigurasi konektor sandbox & langsung menjalankan uji koneksi (AC-1, AC-2, AF-03..AF-07).
 */
export async function saveAndTestHrisIntegrationBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: HrisServiceRequestContext
): Promise<SaveAndTestHrisIntegrationResult> {
  const vault = ctx?.vault ?? defaultHrisSandboxVault;
  const connector = ctx?.connector ?? defaultHrisSandboxConnector;
  const now = ctx?.now ?? new Date();

  const parsed = saveHrisIntegrationSchema.safeParse(rawPayload);
  if (!parsed.success) {
    const fieldErrors = toHrisIntegrationFieldErrors(parsed.error.issues);
    const nonSandbox = hasNonSandboxViolation(rawPayload, fieldErrors);
    return {
      ok: false,
      code: nonSandbox ? 'NON_SANDBOX_REJECTED' : 'VALIDATION_ERROR',
      message: nonSandbox
        ? C.af05ProductionRejected
        : 'Periksa kembali kolom konfigurasi sandbox yang belum sesuai.',
      fieldErrors,
    };
  }

  const input = parsed.data;
  const endpointCheck = validateSandboxEndpointUrl(input.endpointUrl);
  if (!endpointCheck.ok) {
    return {
      ok: false,
      code: endpointCheck.reason === 'non_sandbox' ? 'NON_SANDBOX_REJECTED' : 'VALIDATION_ERROR',
      message:
        endpointCheck.reason === 'non_sandbox'
          ? C.af05ProductionRejected
          : endpointCheck.message,
      fieldErrors: { endpointUrl: endpointCheck.message },
    };
  }

  try {
    const auth = await resolveHrisIntegrationAuthorization(
      sessionUser,
      input.companyId
    );
    if (!auth.ok) {
      return auth;
    }

    if (auth.company.permissionScope !== 'hris_sandbox_manage') {
      return {
        ok: false,
        code: 'FORBIDDEN_READ_ONLY',
        message: C.af02NoPermission,
      };
    }

    // AF-03: Perusahaan wajib disetujui untuk uji integrasi sandbox.
    if (auth.company.hrisSandboxApprovalStatus !== 'approved') {
      return {
        ok: false,
        code: 'SANDBOX_NOT_APPROVED',
        message: C.af03NotApproved,
      };
    }

    const existingIntegration = input.integrationId
      ? await prisma.hrisPayrollIntegration.findFirst({
          where: {
            id: input.integrationId,
            companyId: auth.company.companyId,
          },
          select: {
            id: true,
            name: true,
            credentialSecretRef: true,
            credentialMaskedHint: true,
            status: true,
          },
        })
      : null;

    if (input.integrationId && !existingIntegration) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Konfigurasi integrasi tidak ditemukan pada perusahaan Anda.',
      };
    }

    // Pastikan nama integrasi tidak duplikat dalam satu perusahaan.
    const duplicateByName = await prisma.hrisPayrollIntegration.findFirst({
      where: {
        companyId: auth.company.companyId,
        name: input.name,
        ...(existingIntegration ? { id: { not: existingIntegration.id } } : {}),
      },
      select: { id: true },
    });
    if (duplicateByName) {
      return {
        ok: false,
        code: 'DUPLICATE_INTEGRATION_NAME',
        message: C.duplicateNameError,
        fieldErrors: { name: C.duplicateNameError },
      };
    }

    // Simpan kredensial ke Secret Vault (AF-07); database hanya menerima credentialSecretRef.
    let secretRef = existingIntegration?.credentialSecretRef ?? '';
    let maskedHint = existingIntegration?.credentialMaskedHint ?? null;
    let credentialForTest: string | null = null;
    let newlyStoredSecretRef: string | null = null;

    if (input.credential.length > 0) {
      const vaultResult = await vault.storeSecret({
        companyId: auth.company.companyId,
        plaintextSecret: input.credential,
      });

      if (!vaultResult.ok) {
        // AF-07: Gagal vault → tolak penyimpanan konfigurasi aktif, secret tidak ditulis ke log.
        return {
          ok: false,
          code: 'VAULT_STORAGE_FAILED',
          message: C.af07VaultFailed,
          canRetry: true,
        };
      }

      secretRef = vaultResult.secretRef;
      maskedHint = vaultResult.maskedHint;
      credentialForTest = input.credential;
      newlyStoredSecretRef = vaultResult.secretRef;
    } else if (existingIntegration) {
      credentialForTest = await vault.retrieveSecret(
        existingIntegration.credentialSecretRef
      );
    }

    // Jalankan uji koneksi terhadap konektor sandbox.
    const testResult = await connector.testConnection({
      providerName: input.providerName,
      endpointUrl: endpointCheck.normalizedUrl,
      authMethod: input.authMethod,
      payrollCycleSchedule: input.payrollCycleSchedule,
      environment: HRIS_SANDBOX_ENVIRONMENT,
      credentialValue: credentialForTest,
      credentialSecretRef: secretRef,
    });

    // EF-01: Gangguan layanan sementara → jangan aktifkan koneksi, kembalikan pesan retryable.
    if (!testResult.ok && testResult.failureKind === 'service_error') {
      if (newlyStoredSecretRef) {
        await vault.revokeSecret(newlyStoredSecretRef).catch(() => {});
      }
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceUnavailable,
        canRetry: true,
      };
    }

    const nextStatus: HrisIntegrationStatus = testResult.ok
      ? 'connected'
      : testResult.failureKind === 'disconnected'
        ? 'disconnected'
        : 'error';

    const { updatedIntegration, createdRun } = await prisma.$transaction(async (tx) => {
      const saved = existingIntegration
        ? await tx.hrisPayrollIntegration.update({
            where: { id: existingIntegration.id },
            data: {
              name: input.name,
              providerName: input.providerName,
              environment: HRIS_SANDBOX_ENVIRONMENT,
              endpointUrl: endpointCheck.normalizedUrl,
              authMethod: input.authMethod,
              payrollCycleSchedule: input.payrollCycleSchedule,
              credentialSecretRef: secretRef,
              credentialMaskedHint: maskedHint,
              status: nextStatus,
              lastTestedAt: now,
              lastErrorCode: testResult.ok ? null : testResult.safeErrorCode,
              lastErrorSummary: testResult.ok ? null : testResult.sanitizedSummary,
              updatedByUserId: auth.user.id,
            },
            select: { id: true },
          })
        : await tx.hrisPayrollIntegration.create({
            data: {
              companyId: auth.company.companyId,
              name: input.name,
              providerName: input.providerName,
              environment: HRIS_SANDBOX_ENVIRONMENT,
              endpointUrl: endpointCheck.normalizedUrl,
              authMethod: input.authMethod,
              payrollCycleSchedule: input.payrollCycleSchedule,
              credentialSecretRef: secretRef,
              credentialMaskedHint: maskedHint,
              status: nextStatus,
              lastTestedAt: now,
              lastErrorCode: testResult.ok ? null : testResult.safeErrorCode,
              lastErrorSummary: testResult.ok ? null : testResult.sanitizedSummary,
              createdByUserId: auth.user.id,
              updatedByUserId: auth.user.id,
            },
            select: { id: true },
          });

      const run = await tx.hrisPayrollSyncRun.create({
        data: {
          integrationId: saved.id,
          companyId: auth.company.companyId,
          triggeredByUserId: auth.user.id,
          runType: 'connection_test',
          environment: HRIS_SANDBOX_ENVIRONMENT,
          status: testResult.ok ? 'succeeded' : 'failed',
          isSimulatedData: true,
          recordsReceived: 0,
          recordsAccepted: 0,
          recordsRejected: 0,
          safeErrorCode: testResult.ok ? null : testResult.safeErrorCode,
          sanitizedSummary: testResult.sanitizedSummary,
          startedAt: now,
          completedAt: now,
        },
        select: {
          id: true,
          integrationId: true,
          runType: true,
          status: true,
          isSimulatedData: true,
          recordsReceived: true,
          recordsAccepted: true,
          recordsRejected: true,
          safeErrorCode: true,
          sanitizedSummary: true,
          startedAt: true,
          completedAt: true,
          triggeredBy: { select: { fullName: true } },
        },
      });

      await recordAuditEvent(
        {
          actorUserId: auth.user.id,
          companyId: auth.company.companyId,
          action: existingIntegration
            ? HRIS_AUDIT_ACTIONS.integrationUpdated
            : HRIS_AUDIT_ACTIONS.integrationConfigured,
          entityType: 'hris_payroll_integration',
          entityId: saved.id,
          metadata: {
            environment: HRIS_SANDBOX_ENVIRONMENT,
            isSimulatedOnly: true,
            providerName: input.providerName,
            authMethod: input.authMethod,
            payrollCycleSchedule: input.payrollCycleSchedule,
            resultStatus: nextStatus,
            safeErrorCode: testResult.ok ? null : testResult.safeErrorCode,
          },
          ipAddress: ctx?.ipAddress,
          userAgent: ctx?.userAgent,
        },
        tx
      );

      const fullRow = await tx.hrisPayrollIntegration.findUniqueOrThrow({
        where: { id: saved.id },
        select: INTEGRATION_WITH_RUNS_SELECT,
      });

      return { updatedIntegration: fullRow, createdRun: run };
    });

    // Cabut secret lama dari vault bila terjadi rotasi kredensial berhasil disimpan.
    if (
      newlyStoredSecretRef &&
      existingIntegration &&
      existingIntegration.credentialSecretRef !== newlyStoredSecretRef
    ) {
      await vault
        .revokeSecret(existingIntegration.credentialSecretRef)
        .catch(() => {});
    }

    return {
      ok: true,
      integration: mapIntegrationRow(updatedIntegration),
      syncRun: mapSyncRunRow(createdRun),
      connectionSucceeded: testResult.ok,
      safeErrorCode: testResult.ok ? null : testResult.safeErrorCode,
      message: testResult.ok
        ? C.testSuccessBanner
        : testResult.failureKind === 'disconnected'
          ? C.af09Disconnected
          : C.af06TestFailed,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return {
        ok: false,
        code: 'DUPLICATE_INTEGRATION_NAME',
        message: C.duplicateNameError,
        fieldErrors: { name: C.duplicateNameError },
      };
    }

    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: C.ef01ServiceUnavailable,
      canRetry: true,
    };
  }
}

/**
 * 3. Menjalankan uji ulang koneksi pada konfigurasi sandbox eksisting (PB-14 Main Flow 4.3 / 4.5).
 */
export async function retestHrisConnectionBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: HrisServiceRequestContext
): Promise<RetestHrisConnectionResult> {
  const vault = ctx?.vault ?? defaultHrisSandboxVault;
  const connector = ctx?.connector ?? defaultHrisSandboxConnector;
  const now = ctx?.now ?? new Date();

  const parsed = retestHrisConnectionSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Permintaan uji ulang koneksi tidak valid.',
    };
  }

  try {
    const auth = await resolveHrisIntegrationAuthorization(
      sessionUser,
      parsed.data.companyId
    );
    if (!auth.ok) {
      return auth;
    }

    if (auth.company.permissionScope !== 'hris_sandbox_manage') {
      return {
        ok: false,
        code: 'FORBIDDEN_READ_ONLY',
        message: C.af02NoPermission,
      };
    }

    if (auth.company.hrisSandboxApprovalStatus !== 'approved') {
      return {
        ok: false,
        code: 'SANDBOX_NOT_APPROVED',
        message: C.af03NotApproved,
      };
    }

    const existing = await prisma.hrisPayrollIntegration.findFirst({
      where: {
        id: parsed.data.integrationId,
        companyId: auth.company.companyId,
        environment: HRIS_SANDBOX_ENVIRONMENT,
      },
      select: {
        id: true,
        providerName: true,
        endpointUrl: true,
        authMethod: true,
        payrollCycleSchedule: true,
        credentialSecretRef: true,
      },
    });

    if (!existing) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Konfigurasi integrasi sandbox tidak ditemukan.',
      };
    }

    const credentialValue = await vault.retrieveSecret(
      existing.credentialSecretRef
    );

    const testResult = await connector.testConnection({
      providerName: existing.providerName,
      endpointUrl: existing.endpointUrl,
      authMethod: normalizeAuthMethod(existing.authMethod),
      payrollCycleSchedule: normalizePayrollSchedule(existing.payrollCycleSchedule),
      environment: HRIS_SANDBOX_ENVIRONMENT,
      credentialValue,
      credentialSecretRef: existing.credentialSecretRef,
    });

    if (!testResult.ok && testResult.failureKind === 'service_error') {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceUnavailable,
        canRetry: true,
      };
    }

    const nextStatus: HrisIntegrationStatus = testResult.ok
      ? 'connected'
      : testResult.failureKind === 'disconnected'
        ? 'disconnected'
        : 'error';

    const { updatedIntegration, createdRun } = await prisma.$transaction(async (tx) => {
      await tx.hrisPayrollIntegration.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          lastTestedAt: now,
          lastErrorCode: testResult.ok ? null : testResult.safeErrorCode,
          lastErrorSummary: testResult.ok ? null : testResult.sanitizedSummary,
          updatedByUserId: auth.user.id,
        },
      });

      const run = await tx.hrisPayrollSyncRun.create({
        data: {
          integrationId: existing.id,
          companyId: auth.company.companyId,
          triggeredByUserId: auth.user.id,
          runType: 'connection_test',
          environment: HRIS_SANDBOX_ENVIRONMENT,
          status: testResult.ok ? 'succeeded' : 'failed',
          isSimulatedData: true,
          recordsReceived: 0,
          recordsAccepted: 0,
          recordsRejected: 0,
          safeErrorCode: testResult.ok ? null : testResult.safeErrorCode,
          sanitizedSummary: testResult.sanitizedSummary,
          startedAt: now,
          completedAt: now,
        },
        select: {
          id: true,
          integrationId: true,
          runType: true,
          status: true,
          isSimulatedData: true,
          recordsReceived: true,
          recordsAccepted: true,
          recordsRejected: true,
          safeErrorCode: true,
          sanitizedSummary: true,
          startedAt: true,
          completedAt: true,
          triggeredBy: { select: { fullName: true } },
        },
      });

      await recordAuditEvent(
        {
          actorUserId: auth.user.id,
          companyId: auth.company.companyId,
          action: HRIS_AUDIT_ACTIONS.connectionTested,
          entityType: 'hris_payroll_integration',
          entityId: existing.id,
          metadata: {
            environment: HRIS_SANDBOX_ENVIRONMENT,
            isSimulatedOnly: true,
            resultStatus: nextStatus,
            safeErrorCode: testResult.ok ? null : testResult.safeErrorCode,
          },
          ipAddress: ctx?.ipAddress,
          userAgent: ctx?.userAgent,
        },
        tx
      );

      const fullRow = await tx.hrisPayrollIntegration.findUniqueOrThrow({
        where: { id: existing.id },
        select: INTEGRATION_WITH_RUNS_SELECT,
      });

      return { updatedIntegration: fullRow, createdRun: run };
    });

    return {
      ok: true,
      integration: mapIntegrationRow(updatedIntegration),
      syncRun: mapSyncRunRow(createdRun),
      connectionSucceeded: testResult.ok,
      safeErrorCode: testResult.ok ? null : testResult.safeErrorCode,
      message: testResult.ok
        ? C.testSuccessBanner
        : testResult.failureKind === 'disconnected'
          ? C.af09Disconnected
          : C.af06TestFailed,
    };
  } catch {
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: C.ef01ServiceUnavailable,
      canRetry: true,
    };
  }
}

/**
 * 4. Menjalankan sinkronisasi uji data karyawan dummy pada koneksi sandbox aktif (AC-3, AF-08, AF-09, AF-10).
 * Guardrail eksplisit: tidak memproses pemotongan gaji nyata, tidak memicu PB-16..PB-19.
 */
export async function runHrisSandboxSyncBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: HrisServiceRequestContext
): Promise<RunHrisSandboxSyncResult> {
  const vault = ctx?.vault ?? defaultHrisSandboxVault;
  const connector = ctx?.connector ?? defaultHrisSandboxConnector;
  const now = ctx?.now ?? new Date();

  const parsed = runHrisSandboxSyncSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Permintaan sinkronisasi uji tidak valid.',
    };
  }

  try {
    const auth = await resolveHrisIntegrationAuthorization(
      sessionUser,
      parsed.data.companyId
    );
    if (!auth.ok) {
      return auth;
    }

    if (auth.company.permissionScope !== 'hris_sandbox_manage') {
      return {
        ok: false,
        code: 'FORBIDDEN_READ_ONLY',
        message: C.af02NoPermission,
      };
    }

    if (auth.company.hrisSandboxApprovalStatus !== 'approved') {
      return {
        ok: false,
        code: 'SANDBOX_NOT_APPROVED',
        message: C.af03NotApproved,
      };
    }

    const existing = await prisma.hrisPayrollIntegration.findFirst({
      where: {
        id: parsed.data.integrationId,
        companyId: auth.company.companyId,
      },
      select: {
        id: true,
        providerName: true,
        environment: true,
        endpointUrl: true,
        payrollCycleSchedule: true,
        credentialSecretRef: true,
        status: true,
      },
    });

    if (!existing) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Konfigurasi integrasi sandbox tidak ditemukan.',
      };
    }

    if (existing.environment !== HRIS_SANDBOX_ENVIRONMENT) {
      return {
        ok: false,
        code: 'NON_SANDBOX_REJECTED',
        message: C.af05ProductionRejected,
      };
    }

    if (existing.status !== 'connected') {
      return {
        ok: false,
        code: 'INTEGRATION_NOT_CONNECTED',
        message: C.notConnectedSyncError,
      };
    }

    const [credentialValue, employeeCount] = await Promise.all([
      vault.retrieveSecret(existing.credentialSecretRef),
      prisma.employeeProfile.count({
        where: { companyId: auth.company.companyId },
      }),
    ]);

    const syncResult = await connector.runSandboxSync({
      companyId: auth.company.companyId,
      providerName: existing.providerName,
      endpointUrl: existing.endpointUrl,
      payrollCycleSchedule: normalizePayrollSchedule(existing.payrollCycleSchedule),
      environment: HRIS_SANDBOX_ENVIRONMENT,
      credentialValue,
      simulationMode: parsed.data.simulationMode,
      existingCompanyEmployeesCount: employeeCount,
    });

    const nextIntegrationStatus: HrisIntegrationStatus =
      syncResult.status === 'failed' && syncResult.disconnectRequired
        ? 'disconnected'
        : 'connected';

    const { updatedIntegration, createdRun } = await prisma.$transaction(async (tx) => {
      await tx.hrisPayrollIntegration.update({
        where: { id: existing.id },
        data: {
          status: nextIntegrationStatus,
          ...(syncResult.status === 'succeeded' ? { lastSyncAt: now } : {}),
          lastErrorCode:
            syncResult.status === 'succeeded' ? null : syncResult.safeErrorCode,
          lastErrorSummary:
            syncResult.status === 'succeeded' ? null : syncResult.sanitizedSummary,
          updatedByUserId: auth.user.id,
        },
      });

      const run = await tx.hrisPayrollSyncRun.create({
        data: {
          integrationId: existing.id,
          companyId: auth.company.companyId,
          triggeredByUserId: auth.user.id,
          runType: 'sandbox_sync',
          environment: HRIS_SANDBOX_ENVIRONMENT,
          status: syncResult.status,
          isSimulatedData: syncResult.isSimulatedData,
          recordsReceived: syncResult.recordsReceived,
          recordsAccepted: syncResult.recordsAccepted,
          recordsRejected: syncResult.recordsRejected,
          safeErrorCode:
            syncResult.status === 'succeeded' ? null : syncResult.safeErrorCode,
          sanitizedSummary: syncResult.sanitizedSummary,
          startedAt: now,
          completedAt: now,
        },
        select: {
          id: true,
          integrationId: true,
          runType: true,
          status: true,
          isSimulatedData: true,
          recordsReceived: true,
          recordsAccepted: true,
          recordsRejected: true,
          safeErrorCode: true,
          sanitizedSummary: true,
          startedAt: true,
          completedAt: true,
          triggeredBy: { select: { fullName: true } },
        },
      });

      await recordAuditEvent(
        {
          actorUserId: auth.user.id,
          companyId: auth.company.companyId,
          action:
            syncResult.status === 'rejected_non_sandbox_data'
              ? HRIS_AUDIT_ACTIONS.nonSandboxDataRejected
              : HRIS_AUDIT_ACTIONS.sandboxSynced,
          entityType: 'hris_payroll_sync_run',
          entityId: run.id,
          metadata: {
            integrationId: existing.id,
            environment: HRIS_SANDBOX_ENVIRONMENT,
            isSimulatedData: syncResult.isSimulatedData,
            allowsRealPayrollDeduction: false,
            allowsRealFinancialTransaction: false,
            status: syncResult.status,
            recordsReceived: syncResult.recordsReceived,
            recordsAccepted: syncResult.recordsAccepted,
            recordsRejected: syncResult.recordsRejected,
            safeErrorCode:
              syncResult.status === 'succeeded' ? null : syncResult.safeErrorCode,
          },
          ipAddress: ctx?.ipAddress,
          userAgent: ctx?.userAgent,
        },
        tx
      );

      const fullRow = await tx.hrisPayrollIntegration.findUniqueOrThrow({
        where: { id: existing.id },
        select: INTEGRATION_WITH_RUNS_SELECT,
      });

      return { updatedIntegration: fullRow, createdRun: run };
    });

    if (syncResult.status === 'succeeded') {
      const formattedTime = formatWibDateTime(now.toISOString());
      return {
        ok: true,
        integration: mapIntegrationRow(updatedIntegration),
        syncRun: mapSyncRunRow(createdRun),
        syncOutcome: 'succeeded',
        safeErrorCode: null,
        message: `${C.syncSuccessBannerPrefix} ${syncResult.recordsAccepted} record diterima, ${syncResult.recordsRejected} ditolak. Diperbarui ${formattedTime}.`,
      };
    }

    if (syncResult.status === 'rejected_non_sandbox_data') {
      return {
        ok: true,
        integration: mapIntegrationRow(updatedIntegration),
        syncRun: mapSyncRunRow(createdRun),
        syncOutcome: 'rejected_non_sandbox_data',
        safeErrorCode: syncResult.safeErrorCode,
        message: C.af10NonSandboxData,
      };
    }

    return {
      ok: true,
      integration: mapIntegrationRow(updatedIntegration),
      syncRun: mapSyncRunRow(createdRun),
      syncOutcome: 'failed',
      safeErrorCode: syncResult.safeErrorCode,
      canRetry: !syncResult.disconnectRequired,
      message: syncResult.disconnectRequired ? C.af09Disconnected : C.af08SyncFailed,
    };
  } catch {
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: C.ef01ServiceUnavailable,
      canRetry: true,
    };
  }
}

/**
 * 5. Memutuskan koneksi HRIS/Payroll sandbox secara eksplisit (AC-4 / AF-09).
 */
export async function disconnectHrisIntegrationBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: HrisServiceRequestContext
): Promise<DisconnectHrisIntegrationResult> {
  const vault = ctx?.vault ?? defaultHrisSandboxVault;
  const now = ctx?.now ?? new Date();

  const parsed = disconnectHrisIntegrationSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Permintaan pemutusan koneksi tidak valid.',
    };
  }

  try {
    const auth = await resolveHrisIntegrationAuthorization(
      sessionUser,
      parsed.data.companyId
    );
    if (!auth.ok) {
      return auth;
    }

    if (auth.company.permissionScope !== 'hris_sandbox_manage') {
      return {
        ok: false,
        code: 'FORBIDDEN_READ_ONLY',
        message: C.af02NoPermission,
      };
    }

    const existing = await prisma.hrisPayrollIntegration.findFirst({
      where: {
        id: parsed.data.integrationId,
        companyId: auth.company.companyId,
        environment: HRIS_SANDBOX_ENVIRONMENT,
      },
      select: {
        id: true,
        credentialSecretRef: true,
      },
    });

    if (!existing) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Konfigurasi integrasi sandbox tidak ditemukan.',
      };
    }

    const reasonNote = parsed.data.reason?.trim()
      ? ` Alasan: ${parsed.data.reason.trim()}`
      : '';
    const summaryText = `Koneksi sandbox diputuskan oleh pengguna berwenang.${reasonNote} Hasil payroll dan instruksi investasi tidak dianggap berhasil.`;

    const { updatedIntegration, createdRun } = await prisma.$transaction(async (tx) => {
      await tx.hrisPayrollIntegration.update({
        where: { id: existing.id },
        data: {
          status: 'disconnected',
          lastErrorCode: 'DISCONNECTED_BY_USER',
          lastErrorSummary: summaryText,
          updatedByUserId: auth.user.id,
        },
      });

      const run = await tx.hrisPayrollSyncRun.create({
        data: {
          integrationId: existing.id,
          companyId: auth.company.companyId,
          triggeredByUserId: auth.user.id,
          runType: 'connection_test',
          environment: HRIS_SANDBOX_ENVIRONMENT,
          status: 'failed',
          isSimulatedData: true,
          recordsReceived: 0,
          recordsAccepted: 0,
          recordsRejected: 0,
          safeErrorCode: 'DISCONNECTED_BY_USER',
          sanitizedSummary: summaryText,
          startedAt: now,
          completedAt: now,
        },
        select: {
          id: true,
          integrationId: true,
          runType: true,
          status: true,
          isSimulatedData: true,
          recordsReceived: true,
          recordsAccepted: true,
          recordsRejected: true,
          safeErrorCode: true,
          sanitizedSummary: true,
          startedAt: true,
          completedAt: true,
          triggeredBy: { select: { fullName: true } },
        },
      });

      await recordAuditEvent(
        {
          actorUserId: auth.user.id,
          companyId: auth.company.companyId,
          action: HRIS_AUDIT_ACTIONS.integrationDisconnected,
          entityType: 'hris_payroll_integration',
          entityId: existing.id,
          metadata: {
            environment: HRIS_SANDBOX_ENVIRONMENT,
            isSimulatedOnly: true,
            reason: parsed.data.reason?.trim() || null,
          },
          ipAddress: ctx?.ipAddress,
          userAgent: ctx?.userAgent,
        },
        tx
      );

      const fullRow = await tx.hrisPayrollIntegration.findUniqueOrThrow({
        where: { id: existing.id },
        select: INTEGRATION_WITH_RUNS_SELECT,
      });

      return { updatedIntegration: fullRow, createdRun: run };
    });

    // Cabut kredensial aktif dari secret vault saat koneksi diputus agar tidak tetap aktif.
    await vault.revokeSecret(existing.credentialSecretRef).catch(() => {});

    return {
      ok: true,
      integration: mapIntegrationRow(updatedIntegration),
      syncRun: mapSyncRunRow(createdRun),
      message: C.af09Disconnected,
    };
  } catch {
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: C.ef01ServiceUnavailable,
    };
  }
}
