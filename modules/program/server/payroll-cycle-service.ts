import 'server-only';
import { randomInt } from 'node:crypto';
import { Prisma } from '@prisma/client';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { formatWibDateTime } from '@/modules/dashboard/constants/employee-dashboard';
import { notifyPayrollCycleEvent } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  buildRecentPayrollPeriods,
  formatPayrollPeriodLabel,
  getCurrentPayrollPeriodWib,
  PAYROLL_AUDIT_ACTIONS,
  PAYROLL_COPY as C,
  PAYROLL_SANDBOX_ENVIRONMENT,
} from '../constants/payroll-cycle';
import {
  executePayrollCycleSchema,
  revalidatePayrollContributionSchema,
} from '../schemas/payroll-cycle-schema';
import type {
  ExecutePayrollCycleResult,
  LoadPayrollCycleResult,
  PayrollActiveInstructionPreview,
  PayrollBatchStatus,
  PayrollConnectedIntegrationSummary,
  PayrollContributionStatus,
  PayrollCycleBatchItem,
  PayrollCycleContributionItem,
  PayrollReceiptConfirmationStatus,
  PayrollValidationStatus,
  RevalidatePayrollContributionResult,
} from '../types/payroll-cycle';
import { resolveHrisIntegrationAuthorization } from './hris-integration-auth';
import {
  deriveContributionValidationChecks,
  simulateSandboxPayrollDeduction,
} from './payroll-sandbox-simulator';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface PayrollCycleRequestContext {
  ipAddress?: string | null;
  userAgent?: string | null;
  now?: Date;
}

function isUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return UNAVAILABLE_CODES.has(error.code);
  }
  return false;
}

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeBatchStatus(value: string): PayrollBatchStatus {
  switch (value) {
    case 'PROCESSING':
    case 'COMPLETED':
    case 'PARTIALLY_FAILED':
    case 'FAILED':
    case 'NO_ELIGIBLE_INSTRUCTIONS':
      return value;
    default:
      return 'SCHEDULED';
  }
}

function normalizeValidationStatus(value: string): PayrollValidationStatus {
  switch (value) {
    case 'VALID':
    case 'PARTICIPANT_MISMATCH':
    case 'PERIOD_MISMATCH':
    case 'AMOUNT_MISMATCH':
    case 'INSTRUCTION_INACTIVE':
    case 'INVALID':
      return value;
    default:
      return 'PENDING';
  }
}

function normalizeContributionStatus(value: string): PayrollContributionStatus {
  switch (value) {
    case 'PROCESSING':
    case 'CONTRIBUTION_CONFIRMED':
    case 'FAILED':
    case 'NEEDS_REVIEW':
    case 'PENDING_SANDBOX_CONFIRMATION':
      return value;
    default:
      return 'SCHEDULED';
  }
}

function normalizeReceiptStatus(
  value: string | null | undefined
): PayrollReceiptConfirmationStatus | null {
  if (
    value === 'UNCONFIRMED' ||
    value === 'RECEIVED' ||
    value === 'MISMATCH_HELD' ||
    value === 'FAILED'
  ) {
    return value;
  }
  return null;
}

function computeExpectedContributionIdr(
  instruction: {
    contributionType: string;
    contributionAmountIdr: number | null;
    contributionPercentageBps: number | null;
  },
  baseSalaryIdr: number | null
): number | null {
  if (instruction.contributionType === 'NOMINAL') {
    return instruction.contributionAmountIdr ?? null;
  }
  if (
    instruction.contributionType === 'PERSENTASE' &&
    instruction.contributionPercentageBps != null &&
    baseSalaryIdr != null &&
    baseSalaryIdr > 0
  ) {
    return Math.round((baseSalaryIdr * instruction.contributionPercentageBps) / 10_000);
  }
  return null;
}

function computeScheduledDateForPeriod(period: string): Date {
  const match = /^(\d{4})-(\d{2})$/.exec(period);
  if (!match) return new Date();
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  return new Date(Date.UTC(year, month, 25, 2, 0, 0)); // 09:00 WIB tanggal 25
}

function generatePayrollRef(prefix: 'PRC' | 'PAY' | 'ORT', period: string): string {
  const compactPeriod = period.replace('-', '');
  const suffix = String(randomInt(100_000, 999_999));
  return `${prefix}-${compactPeriod}-${suffix}`;
}

function deriveBatchStatusFromCounts(counts: {
  total: number;
  confirmed: number;
  pending: number;
  failed: number;
  needsReview: number;
}): PayrollBatchStatus {
  if (counts.total === 0) return 'NO_ELIGIBLE_INSTRUCTIONS';
  if (counts.pending > 0 && counts.confirmed === 0 && counts.failed === 0 && counts.needsReview === 0) {
    return 'PROCESSING';
  }
  if (counts.confirmed === counts.total) return 'COMPLETED';
  if (counts.confirmed === 0 && counts.pending === 0) return 'FAILED';
  return 'PARTIALLY_FAILED';
}

const batchInclude = {
  integration: {
    select: {
      id: true,
      name: true,
      providerName: true,
    },
  },
  triggeredBy: {
    select: {
      fullName: true,
    },
  },
  contributions: {
    orderBy: [{ createdAt: 'asc' }],
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
        },
      },
      employeeProfile: {
        select: {
          id: true,
          employeeNumber: true,
          department: true,
        },
      },
      instruction: {
        select: {
          id: true,
          referenceCode: true,
          productId: true,
          productNameSnapshot: true,
          product: {
            select: {
              id: true,
              name: true,
              partnerId: true,
              partner: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      settlements: {
        orderBy: [{ updatedAt: 'desc' }],
        take: 1,
        select: {
          id: true,
          receiptConfirmationStatus: true,
        },
      },
    },
  },
} satisfies Prisma.PayrollCycleBatchInclude;

type BatchWithRelations = Prisma.PayrollCycleBatchGetPayload<{
  include: typeof batchInclude;
}>;

function mapBatchRow(batch: BatchWithRelations): PayrollCycleBatchItem {
  let pendingCount = 0;
  let totalExpectedAmountIdr = 0;
  let settledCount = 0;

  const contributions: PayrollCycleContributionItem[] = batch.contributions.map((c) => {
    const validationStatus = normalizeValidationStatus(c.validationStatus);
    const contributionStatus = normalizeContributionStatus(c.contributionStatus);
    const expectedAmountIdr = Math.round(decimalToNumber(c.expectedAmount) ?? 0);
    const deductedAmountIdr =
      c.deductedAmount != null ? Math.round(decimalToNumber(c.deductedAmount) ?? 0) : null;
    const amountDiscrepancyIdr =
      c.amountDiscrepancy != null
        ? Math.round(decimalToNumber(c.amountDiscrepancy) ?? 0)
        : null;

    totalExpectedAmountIdr += expectedAmountIdr;
    if (
      contributionStatus === 'PENDING_SANDBOX_CONFIRMATION' ||
      contributionStatus === 'PROCESSING' ||
      contributionStatus === 'SCHEDULED'
    ) {
      pendingCount += 1;
    }

    const latestSettlement = c.settlements[0] ?? null;
    const settlementStatus = normalizeReceiptStatus(
      latestSettlement?.receiptConfirmationStatus
    );
    const hasConfirmedSettlement = settlementStatus === 'RECEIVED';
    if (hasConfirmedSettlement) {
      settledCount += 1;
    }

    return {
      id: c.id,
      referenceCode: c.referenceCode,
      batchId: c.batchId,
      payrollPeriod: c.payrollPeriod,
      payrollPeriodLabel: formatPayrollPeriodLabel(c.payrollPeriod),
      userId: c.userId,
      employeeProfileId: c.employeeProfileId,
      employeeName: c.user.fullName,
      employeeNumber: c.employeeProfile.employeeNumber,
      department: c.employeeProfile.department,
      instructionId: c.instructionId,
      instructionReferenceCode: c.instruction.referenceCode,
      instructionVersion: c.instructionVersion,
      productId: c.instruction.product?.id ?? c.instruction.productId,
      productName: c.instruction.product?.name ?? c.instruction.productNameSnapshot,
      partnerId: c.instruction.product?.partner?.id ?? c.instruction.product?.partnerId ?? '',
      partnerName: c.instruction.product?.partner?.name ?? 'Mitra Investasi Sandbox',
      currency: c.currency || 'IDR',
      expectedContributionType:
        c.expectedContributionType === 'PERSENTASE' ? 'PERSENTASE' : 'NOMINAL',
      expectedAmountIdr,
      expectedPercentageBps: c.expectedPercentageBps,
      deductedAmountIdr,
      amountDiscrepancyIdr,
      validationStatus,
      contributionStatus,
      validationChecks: deriveContributionValidationChecks({
        validationStatus,
        contributionStatus,
      }),
      externalPayrollItemRef: c.externalPayrollItemRef,
      rawSandboxStatus: c.rawSandboxStatus,
      failureReasonSafe: c.failureReasonSafe,
      isSimulated: c.isSimulated,
      hasConfirmedSettlement,
      settlementStatus,
      processedAtIso: c.processedAt ? c.processedAt.toISOString() : null,
      processedAtLabel: c.processedAt ? formatWibDateTime(c.processedAt.toISOString()) : null,
      confirmedAtIso: c.confirmedAt ? c.confirmedAt.toISOString() : null,
    };
  });

  return {
    id: batch.id,
    referenceCode: batch.referenceCode,
    companyId: batch.companyId,
    integrationId: batch.integrationId,
    integrationName: batch.integration?.name ?? null,
    providerName: batch.integration?.providerName ?? null,
    payrollPeriod: batch.payrollPeriod,
    payrollPeriodLabel: formatPayrollPeriodLabel(batch.payrollPeriod),
    scheduledDateIso: batch.scheduledDate.toISOString(),
    scheduledDateLabel: formatWibDateTime(batch.scheduledDate.toISOString()),
    environment: PAYROLL_SANDBOX_ENVIRONMENT,
    isSimulated: batch.isSimulated,
    status: normalizeBatchStatus(batch.status),
    totalEligibleInstructions: batch.totalEligibleInstructions,
    confirmedCount: batch.confirmedCount,
    pendingCount,
    failedCount: batch.failedCount,
    needsReviewCount: batch.needsReviewCount,
    totalExpectedAmountIdr,
    totalConfirmedAmountIdr: Math.round(decimalToNumber(batch.totalConfirmedAmount) ?? 0),
    settledCount,
    externalBatchRef: batch.externalBatchRef,
    triggeredByName: batch.triggeredBy?.fullName ?? null,
    startedAtIso: batch.startedAt ? batch.startedAt.toISOString() : null,
    completedAtIso: batch.completedAt ? batch.completedAt.toISOString() : null,
    completedAtLabel: batch.completedAt ? formatWibDateTime(batch.completedAt.toISOString()) : null,
    contributions,
  };
}

/**
 * Memuat workspace pemantauan siklus investasi payroll (PB-32) khusus admin perusahaan
 * atau petugas integrasi berwenang (`company_integration_accesses`).
 */
export async function getPayrollCycleWorkspaceBySession(
  sessionUser: AuthSessionUser,
  options?: {
    requestedCompanyId?: string;
    period?: string;
    ipAddress?: string | null;
    userAgent?: string | null;
    now?: Date;
  }
): Promise<LoadPayrollCycleResult> {
  const now = options?.now ?? new Date();

  try {
    const auth = await resolveHrisIntegrationAuthorization(
      sessionUser,
      options?.requestedCompanyId
    );
    if (!auth.ok) {
      if (auth.code === 'FORBIDDEN_NO_PERMISSION' || auth.code === 'FORBIDDEN_ORG_SCOPE') {
        await recordAuditEvent({
          actorUserId: sessionUser.id,
          actorRole: sessionUser.accountType,
          action: PAYROLL_AUDIT_ACTIONS.cycleAccessDenied,
          entityType: 'payroll_cycle_batch',
          entityId: options?.requestedCompanyId ?? sessionUser.id,
          outcome: 'DENIED',
          denialReason: auth.code,
          ipAddress: options?.ipAddress ?? null,
          userAgent: options?.userAgent ?? null,
        }).catch(() => {});
      }

      if (auth.code === 'FORBIDDEN_ORG_SCOPE') {
        return {
          ok: false,
          code: 'FORBIDDEN_ORG_SCOPE',
          message: C.crossCompanyCycle,
        };
      }
      if (auth.code === 'FORBIDDEN_NO_PERMISSION') {
        return {
          ok: false,
          code: 'FORBIDDEN_NO_PERMISSION',
          message: C.noPermission,
          fallbackPath: auth.fallbackPath,
          fallbackLabel: auth.fallbackLabel,
        };
      }
      return auth;
    }

    const companyId = auth.company.companyId;
    const recentPeriods = buildRecentPayrollPeriods(now, 5);
    const defaultPeriod = getCurrentPayrollPeriodWib(now);
    const activePeriod = options?.period?.trim() || defaultPeriod;

    const [integrations, activeInstructions, batchRows] = await Promise.all([
      prisma.hrisPayrollIntegration.findMany({
        where: {
          companyId,
          environment: PAYROLL_SANDBOX_ENVIRONMENT,
        },
        orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          name: true,
          providerName: true,
          payrollCycleSchedule: true,
          status: true,
        },
      }),
      prisma.investmentInstruction.findMany({
        where: {
          companyId,
          status: 'ACTIVE',
          employeeProfile: {
            companyId,
            membershipStatus: 'active',
          },
          consent: {
            status: 'active',
          },
        },
        orderBy: [{ createdAt: 'asc' }],
        include: {
          user: {
            select: {
              fullName: true,
            },
          },
          employeeProfile: {
            select: {
              employeeNumber: true,
              department: true,
              baseSalaryIdr: true,
            },
          },
          product: {
            select: {
              name: true,
            },
          },
        },
      }),
      prisma.payrollCycleBatch.findMany({
        where: { companyId },
        include: batchInclude,
        orderBy: [{ payrollPeriod: 'desc' }, { createdAt: 'desc' }],
        take: 24,
      }),
    ]);

    const connectedIntegrations: PayrollConnectedIntegrationSummary[] = integrations.map(
      (item) => ({
        id: item.id,
        name: item.name,
        providerName: item.providerName,
        payrollCycleSchedule: item.payrollCycleSchedule,
        status:
          item.status === 'connected'
            ? 'connected'
            : item.status === 'error'
              ? 'error'
              : 'disconnected',
      })
    );

    const activeInstructionsPreview: PayrollActiveInstructionPreview[] =
      activeInstructions.map((inst) => ({
        instructionId: inst.id,
        referenceCode: inst.referenceCode,
        employeeName: inst.user.fullName,
        employeeNumber: inst.employeeProfile.employeeNumber,
        department: inst.employeeProfile.department,
        productName: inst.product?.name ?? inst.productNameSnapshot,
        contributionType:
          inst.contributionType === 'PERSENTASE' ? 'PERSENTASE' : 'NOMINAL',
        estimatedAmountIdr: computeExpectedContributionIdr(
          inst,
          inst.employeeProfile.baseSalaryIdr
        ),
        percentageBps: inst.contributionPercentageBps,
        effectiveDateLabel: formatWibDateTime(inst.effectiveDate.toISOString()),
      }));

    const batches = batchRows.map(mapBatchRow);

    // Pastikan seluruh periode pada batch yang pernah diproses tersedia di pemilih periode
    const periodMap = new Map<string, string>();
    for (const p of recentPeriods) {
      periodMap.set(p.value, p.label);
    }
    if (!periodMap.has(activePeriod)) {
      periodMap.set(activePeriod, formatPayrollPeriodLabel(activePeriod));
    }
    for (const b of batches) {
      if (!periodMap.has(b.payrollPeriod)) {
        periodMap.set(b.payrollPeriod, b.payrollPeriodLabel);
      }
    }

    const availablePeriods = Array.from(periodMap.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => b.value.localeCompare(a.value));

    const currentBatch =
      batches.find((b) => b.payrollPeriod === activePeriod) ?? null;

    return {
      ok: true,
      data: {
        user: auth.user,
        company: {
          companyId: auth.company.companyId,
          legalName: auth.company.legalName,
          accessRole: auth.company.accessRole,
          permissionScope: auth.company.permissionScope,
          canManage: auth.company.permissionScope === 'hris_sandbox_manage',
        },
        organizations: auth.organizations,
        activePeriod,
        availablePeriods,
        connectedIntegrations,
        activeInstructionsPreview,
        batches,
        currentBatch,
      },
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
  }
}

/**
 * PB-32: Mengagregasi seluruh instruksi investasi berkala berstatus ACTIVE milik peserta karyawan
 * dalam satu organisasi untuk periode payroll berjalan, memvalidasi data payroll mode sandbox,
 * menghasilkan Payroll Batch + rincian potongan per peserta, serta mencegah duplikasi periode.
 */
export async function executePayrollCycleBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: PayrollCycleRequestContext
): Promise<ExecutePayrollCycleResult> {
  const now = ctx?.now ?? new Date();

  const parsed = executePayrollCycleSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Parameter siklus payroll tidak valid.',
    };
  }

  const input = parsed.data;

  try {
    const auth = await resolveHrisIntegrationAuthorization(sessionUser, input.companyId);
    if (!auth.ok) {
      if (auth.code === 'FORBIDDEN_NO_PERMISSION' || auth.code === 'FORBIDDEN_ORG_SCOPE') {
        await recordAuditEvent({
          actorUserId: sessionUser.id,
          actorRole: sessionUser.accountType,
          action: PAYROLL_AUDIT_ACTIONS.cycleAccessDenied,
          entityType: 'payroll_cycle_batch',
          entityId: input.companyId,
          outcome: 'DENIED',
          denialReason: auth.code,
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        }).catch(() => {});
      }
      if (auth.code === 'FORBIDDEN_ORG_SCOPE') {
        return { ok: false, code: 'FORBIDDEN_ORG_SCOPE', message: C.crossCompanyCycle };
      }
      if (auth.code === 'FORBIDDEN_NO_PERMISSION') {
        return {
          ok: false,
          code: 'FORBIDDEN_NO_PERMISSION',
          message: C.noPermission,
          fallbackPath: auth.fallbackPath,
          fallbackLabel: auth.fallbackLabel,
        };
      }
      return auth;
    }

    if (auth.company.permissionScope !== 'hris_sandbox_manage') {
      return {
        ok: false,
        code: 'READ_ONLY_SCOPE',
        message: C.readOnlyScope,
      };
    }

    const companyId = auth.company.companyId;
    const periodLabel = formatPayrollPeriodLabel(input.payrollPeriod);

    // 1. Verifikasi koneksi HRIS/Payroll Sandbox aktif (PB-14)
    const integration = await prisma.hrisPayrollIntegration.findFirst({
      where: {
        companyId,
        environment: PAYROLL_SANDBOX_ENVIRONMENT,
        status: 'connected',
        ...(input.integrationId ? { id: input.integrationId } : {}),
      },
      orderBy: [{ updatedAt: 'desc' }],
    });

    if (!integration) {
      return {
        ok: false,
        code: 'NO_CONNECTED_SANDBOX',
        message: C.noConnectedSandbox,
      };
    }

    // 2. Ambil seluruh instruksi berkala berstatus ACTIVE milik karyawan aktif di organisasi ini
    const activeInstructions = await prisma.investmentInstruction.findMany({
      where: {
        companyId,
        status: 'ACTIVE',
        employeeProfile: {
          companyId,
          membershipStatus: 'active',
        },
        consent: {
          status: 'active',
        },
      },
      orderBy: [{ createdAt: 'asc' }],
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
          },
        },
        employeeProfile: {
          select: {
            id: true,
            companyId: true,
            membershipStatus: true,
            baseSalaryIdr: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            partnerId: true,
            partner: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    // 3. Kasus UF32 A / H: Tidak ada instruksi aktif yang memenuhi syarat
    if (activeInstructions.length === 0) {
      const existingEmptyBatch = await prisma.payrollCycleBatch.findFirst({
        where: {
          companyId,
          payrollPeriod: input.payrollPeriod,
          status: 'NO_ELIGIBLE_INSTRUCTIONS',
        },
        include: batchInclude,
        orderBy: [{ createdAt: 'desc' }],
      });

      if (existingEmptyBatch) {
        return {
          ok: true,
          batch: mapBatchRow(existingEmptyBatch),
          duplicatePrevented: true,
          noEligibleInstructions: true,
          message: C.cycleNoInstructionsBanner,
        };
      }

      const createdEmptyBatch = await prisma.$transaction(async (tx) => {
        const batch = await tx.payrollCycleBatch.create({
          data: {
            referenceCode: generatePayrollRef('PRC', input.payrollPeriod),
            companyId,
            integrationId: integration.id,
            triggeredByUserId: auth.user.id,
            payrollPeriod: input.payrollPeriod,
            scheduledDate: computeScheduledDateForPeriod(input.payrollPeriod),
            environment: PAYROLL_SANDBOX_ENVIRONMENT,
            isSimulated: true,
            status: 'NO_ELIGIBLE_INSTRUCTIONS',
            totalEligibleInstructions: 0,
            confirmedCount: 0,
            failedCount: 0,
            needsReviewCount: 0,
            totalConfirmedAmount: new Prisma.Decimal(0),
            externalBatchRef: `SBX-BATCH-${input.payrollPeriod.replace('-', '')}-EMPTY`,
            startedAt: now,
            completedAt: now,
          },
          include: batchInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: auth.user.id,
            actorRole: auth.user.accountType,
            companyId,
            action: PAYROLL_AUDIT_ACTIONS.cycleExecuted,
            entityType: 'payroll_cycle_batch',
            entityId: batch.id,
            eventCategory: 'INTEGRATION',
            metadata: {
              payrollPeriod: input.payrollPeriod,
              status: 'NO_ELIGIBLE_INSTRUCTIONS',
              totalEligibleInstructions: 0,
              isSimulated: true,
            },
            ipAddress: ctx?.ipAddress ?? null,
            userAgent: ctx?.userAgent ?? null,
          },
          tx
        );

        return batch;
      });

      return {
        ok: true,
        batch: mapBatchRow(createdEmptyBatch),
        duplicatePrevented: false,
        noEligibleInstructions: true,
        message: C.cycleNoInstructionsBanner,
      };
    }

    // 4. Pencegahan duplikasi idempoten (AC-5 / UF32 G) berbasis kunci unik (instructionId, payrollPeriod)
    const instructionIds = activeInstructions.map((item) => item.id);
    const existingContributions = await prisma.payrollCycleContribution.findMany({
      where: {
        payrollPeriod: input.payrollPeriod,
        instructionId: { in: instructionIds },
      },
      select: {
        id: true,
        instructionId: true,
        batchId: true,
      },
    });

    const alreadyProcessedInstructionIds = new Set(
      existingContributions.map((item) => item.instructionId)
    );
    const pendingInstructions = activeInstructions.filter(
      (item) => !alreadyProcessedInstructionIds.has(item.id)
    );

    if (pendingInstructions.length === 0) {
      const existingBatchId = existingContributions[0]?.batchId;
      const existingBatch = await prisma.payrollCycleBatch.findFirst({
        where: existingBatchId
          ? { id: existingBatchId, companyId }
          : { companyId, payrollPeriod: input.payrollPeriod },
        include: batchInclude,
        orderBy: [{ createdAt: 'desc' }],
      });

      if (existingBatch) {
        await recordAuditEvent({
          actorUserId: auth.user.id,
          actorRole: auth.user.accountType,
          companyId,
          action: PAYROLL_AUDIT_ACTIONS.cycleDuplicatePrevented,
          entityType: 'payroll_cycle_batch',
          entityId: existingBatch.id,
          eventCategory: 'INTEGRATION',
          metadata: {
            payrollPeriod: input.payrollPeriod,
            existingBatchRef: existingBatch.referenceCode,
            instructionCount: activeInstructions.length,
          },
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        }).catch(() => {});

        return {
          ok: true,
          batch: mapBatchRow(existingBatch),
          duplicatePrevented: true,
          noEligibleInstructions: false,
          message: C.cycleDuplicateBanner,
        };
      }
    }

    // 5. Jalankan simulasi pemotongan payroll sandbox untuk seluruh instruksi yang belum diproses pada periode ini
    const batchRefCode = generatePayrollRef('PRC', input.payrollPeriod);
    const externalBatchRef = `SBX-PRB-${input.payrollPeriod.replace('-', '')}-${randomInt(1000, 9999)}`;

    type PreparedItem = {
      instruction: (typeof pendingInstructions)[number];
      expectedAmountIdr: number;
      sim: ReturnType<typeof simulateSandboxPayrollDeduction>;
      contributionRef: string;
      externalItemRef: string;
    };

    const preparedItems: PreparedItem[] = pendingInstructions.map((inst, index) => {
      const expectedAmountIdr =
        computeExpectedContributionIdr(inst, inst.employeeProfile.baseSalaryIdr) ?? 0;

      const sim = simulateSandboxPayrollDeduction({
        index,
        totalCount: pendingInstructions.length,
        payrollPeriod: input.payrollPeriod,
        expectedAmountIdr,
        participantMatched:
          inst.employeeProfile.membershipStatus === 'active' &&
          inst.employeeProfile.companyId === companyId,
        companyMatched: inst.companyId === companyId,
        instructionActive: inst.status === 'ACTIVE',
        scenario: input.simulationScenario,
      });

      return {
        instruction: inst,
        expectedAmountIdr,
        sim,
        contributionRef: generatePayrollRef('PAY', input.payrollPeriod),
        externalItemRef: `SBX-ITEM-${input.payrollPeriod.replace('-', '')}-${String(index + 1).padStart(4, '0')}-${randomInt(100, 999)}`,
      };
    });

    let confirmedCount = 0;
    let pendingCount = 0;
    let failedCount = 0;
    let needsReviewCount = 0;
    let totalConfirmedAmountIdr = 0;

    for (const item of preparedItems) {
      if (item.sim.contributionStatus === 'CONTRIBUTION_CONFIRMED') {
        confirmedCount += 1;
        totalConfirmedAmountIdr += item.sim.deductedAmountIdr ?? 0;
      } else if (item.sim.contributionStatus === 'FAILED') {
        failedCount += 1;
      } else if (item.sim.contributionStatus === 'NEEDS_REVIEW') {
        needsReviewCount += 1;
      } else {
        pendingCount += 1;
      }
    }

    const batchStatus = deriveBatchStatusFromCounts({
      total: preparedItems.length,
      confirmed: confirmedCount,
      pending: pendingCount,
      failed: failedCount,
      needsReview: needsReviewCount,
    });

    const createdNotificationsQueue: Array<{
      userId: string;
      contributionId: string;
      referenceCode: string;
      outcome: 'confirmed' | 'failed' | 'needs_review';
      safeReason: string | null;
    }> = [];

    const createdBatch = await prisma.$transaction(async (tx) => {
      // Catat run sinkronisasi sandbox (PB-14 -> PB-32)
      const syncRun = await tx.hrisPayrollSyncRun.create({
        data: {
          integrationId: integration.id,
          companyId,
          triggeredByUserId: auth.user.id,
          runType: 'sandbox_sync',
          environment: PAYROLL_SANDBOX_ENVIRONMENT,
          status: 'succeeded',
          isSimulatedData: true,
          recordsReceived: preparedItems.length,
          recordsAccepted: confirmedCount,
          recordsRejected: failedCount + needsReviewCount,
          sanitizedSummary: `Siklus payroll simulasi ${periodLabel} (${batchRefCode}): ${confirmedCount} terkonfirmasi, ${pendingCount} menunggu, ${failedCount + needsReviewCount} gagal/perlu periksa.`,
          startedAt: now,
          completedAt: now,
        },
        select: { id: true },
      });

      await tx.hrisPayrollIntegration.update({
        where: { id: integration.id },
        data: { lastSyncAt: now },
      });

      const batch = await tx.payrollCycleBatch.create({
        data: {
          referenceCode: batchRefCode,
          companyId,
          integrationId: integration.id,
          hrisSyncRunId: syncRun.id,
          triggeredByUserId: auth.user.id,
          payrollPeriod: input.payrollPeriod,
          scheduledDate: computeScheduledDateForPeriod(input.payrollPeriod),
          environment: PAYROLL_SANDBOX_ENVIRONMENT,
          isSimulated: true,
          status: batchStatus,
          totalEligibleInstructions: preparedItems.length,
          confirmedCount,
          failedCount,
          needsReviewCount,
          totalConfirmedAmount: new Prisma.Decimal(totalConfirmedAmountIdr),
          externalBatchRef,
          idempotencyKey: input.idempotencyKey ?? null,
          startedAt: now,
          completedAt: pendingCount === 0 ? now : null,
        },
        select: { id: true },
      });

      for (const item of preparedItems) {
        const contrib = await tx.payrollCycleContribution.create({
          data: {
            referenceCode: item.contributionRef,
            batchId: batch.id,
            companyId,
            userId: item.instruction.userId,
            employeeProfileId: item.instruction.employeeProfileId,
            instructionId: item.instruction.id,
            instructionVersion: item.instruction.version,
            payrollPeriod: input.payrollPeriod,
            currency: 'IDR',
            expectedContributionType:
              item.instruction.contributionType === 'PERSENTASE'
                ? 'PERSENTASE'
                : 'NOMINAL',
            expectedAmount: new Prisma.Decimal(item.expectedAmountIdr),
            expectedPercentageBps: item.instruction.contributionPercentageBps,
            deductedAmount:
              item.sim.deductedAmountIdr != null
                ? new Prisma.Decimal(item.sim.deductedAmountIdr)
                : null,
            amountDiscrepancy:
              item.sim.amountDiscrepancyIdr != null
                ? new Prisma.Decimal(item.sim.amountDiscrepancyIdr)
                : null,
            validationStatus: item.sim.validationStatus,
            contributionStatus: item.sim.contributionStatus,
            externalPayrollItemRef: item.externalItemRef,
            rawSandboxStatus: item.sim.rawSandboxStatus,
            idempotencyKey: `pb32:${item.instruction.id}:${input.payrollPeriod}`,
            isSimulated: true,
            failureReasonSafe: item.sim.failureReasonSafe,
            sanitizedSummaryJson: JSON.stringify({
              checks: item.sim.validationChecks,
              scenario: input.simulationScenario,
              sandboxMode: true,
            }),
            processedAt: now,
            confirmedAt:
              item.sim.contributionStatus === 'CONTRIBUTION_CONFIRMED' ? now : null,
            sourceUpdatedAt: now,
          },
          select: { id: true },
        });

        // Sinkronisasi awal ke PB-19 (status payroll terpisah dari konfirmasi mitra!)
        if (item.sim.contributionStatus === 'CONTRIBUTION_CONFIRMED') {
          await tx.investmentInstruction.update({
            where: { id: item.instruction.id },
            data: { processingStatus: 'SUBMITTED_SANDBOX' },
          });

          const txRecord = await tx.investmentTransaction.create({
            data: {
              referenceCode: generatePayrollRef('ORT', input.payrollPeriod),
              userId: item.instruction.userId,
              instructionId: item.instruction.id,
              instructionVersion: item.instruction.version,
              employeeProfileId: item.instruction.employeeProfileId,
              companyId,
              hrisSyncRunId: syncRun.id,
              partnerId: item.instruction.product?.partnerId ?? null,
              productId: item.instruction.productId,
              productNameSnapshot:
                item.instruction.product?.name ?? item.instruction.productNameSnapshot,
              transactionSource: 'ORCA_STREAM_PAYROLL',
              instructionStatusSnapshot: 'ACTIVE',
              payrollStatus: 'PAYROLL_CONFIRMED',
              partnerTransactionStatus: 'PENDING_PARTNER',
              isPartnerConfirmed: false,
              currency: 'IDR',
              requestedAmount: new Prisma.Decimal(item.expectedAmountIdr),
              periodYearMonth: input.payrollPeriod,
              scheduledDate: computeScheduledDateForPeriod(input.payrollPeriod),
              payrollProcessedAt: now,
              rawPartnerStatus: 'WAITING_FUND_SETTLEMENT',
              rawResponseCode: 'SBX-PB32-CONFIRMED',
              statusSource: 'HRIS_SANDBOX',
              sourceUpdatedAt: now,
              lastReceivedAt: now,
              statusSummary:
                'Pemotongan payroll simulasi terkonfirmasi (PB-32). Menunggu penyaluran dan penyelesaian dana ke mitra investasi (PB-33).',
              followUpGuidance:
                'Status ini bukan bukti dana telah diterima mitra. Pembaruan berikutnya muncul setelah proses penyelesaian dana.',
              idempotencyKey: `pb33-payroll:${contrib.id}`,
            },
            select: { id: true },
          });

          await tx.investmentTransactionEvent.create({
            data: {
              transactionId: txRecord.id,
              partnerId: item.instruction.product?.partnerId ?? null,
              eventSource: 'HRIS_SANDBOX',
              stageType: 'PAYROLL',
              externalEventId: `pb32-ev:${contrib.id}`,
              externalReference: item.externalItemRef,
              rawStatus: item.sim.rawSandboxStatus,
              normalizedStatus: 'CONFIRMED',
              responseCode: 'SBX-PB32-200',
              safeMessage: `Kontribusi payroll simulasi periode ${periodLabel} terkonfirmasi`,
              ingestionStatus: 'APPLIED',
              sourceUpdatedAt: now,
              receivedAt: now,
            },
          });

          createdNotificationsQueue.push({
            userId: item.instruction.userId,
            contributionId: contrib.id,
            referenceCode: item.contributionRef,
            outcome: 'confirmed',
            safeReason: null,
          });
        } else if (
          item.sim.contributionStatus === 'FAILED' ||
          item.sim.contributionStatus === 'NEEDS_REVIEW'
        ) {
          createdNotificationsQueue.push({
            userId: item.instruction.userId,
            contributionId: contrib.id,
            referenceCode: item.contributionRef,
            outcome:
              item.sim.contributionStatus === 'FAILED' ? 'failed' : 'needs_review',
            safeReason: item.sim.failureReasonSafe,
          });
        }
      }

      await recordAuditEvent(
        {
          actorUserId: auth.user.id,
          actorRole: auth.user.accountType,
          companyId,
          action: PAYROLL_AUDIT_ACTIONS.cycleExecuted,
          entityType: 'payroll_cycle_batch',
          entityId: batch.id,
          eventCategory: 'INTEGRATION',
          metadata: {
            batchReferenceCode: batchRefCode,
            payrollPeriod: input.payrollPeriod,
            scenario: input.simulationScenario,
            totalEligibleInstructions: preparedItems.length,
            confirmedCount,
            pendingCount,
            failedCount,
            needsReviewCount,
            totalConfirmedAmountIdr,
            isSimulated: true,
          },
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        },
        tx
      );

      return tx.payrollCycleBatch.findUniqueOrThrow({
        where: { id: batch.id },
        include: batchInclude,
      });
    });

    // Kirim pemberitahuan PB-24 kepada karyawan peserta secara non-blocking
    for (const notif of createdNotificationsQueue) {
      await notifyPayrollCycleEvent({
        recipientUserId: notif.userId,
        recipientRole: 'employee',
        companyId,
        contributionId: notif.contributionId,
        referenceCode: notif.referenceCode,
        payrollPeriodLabel: periodLabel,
        outcome: notif.outcome,
        safeReason: notif.safeReason,
      }).catch(() => {});
    }

    const summaryMessage =
      confirmedCount === preparedItems.length
        ? `Siklus payroll simulasi ${periodLabel} selesai: ${confirmedCount} kontribusi peserta terkonfirmasi dan siap diteruskan ke Penyelesaian Dana (PB-33).`
        : `Siklus payroll simulasi ${periodLabel} diproses: ${confirmedCount} terkonfirmasi, ${pendingCount} menunggu, ${failedCount + needsReviewCount} gagal/perlu pemeriksaan.`;

    return {
      ok: true,
      batch: mapBatchRow(createdBatch),
      duplicatePrevented: false,
      noEligibleInstructions: false,
      message: summaryMessage,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const existingBatch = await prisma.payrollCycleBatch.findFirst({
        where: {
          companyId: input.companyId,
          payrollPeriod: input.payrollPeriod,
        },
        include: batchInclude,
        orderBy: [{ createdAt: 'desc' }],
      });
      if (existingBatch) {
        return {
          ok: true,
          batch: mapBatchRow(existingBatch),
          duplicatePrevented: true,
          noEligibleInstructions: false,
          message: C.cycleDuplicateBanner,
        };
      }
    }

    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
  }
}

/**
 * PB-32: Memvalidasi ulang satu kontribusi yang masih berstatus Menunggu / Perlu Pemeriksaan
 * terhadap sandbox (mis. setelah gangguan tertunda selesai) dan memperbarui agregat batch.
 */
export async function revalidatePayrollContributionBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: PayrollCycleRequestContext
): Promise<RevalidatePayrollContributionResult> {
  const now = ctx?.now ?? new Date();

  const parsed = revalidatePayrollContributionSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Parameter validasi kontribusi tidak valid.',
    };
  }

  const input = parsed.data;

  try {
    const auth = await resolveHrisIntegrationAuthorization(sessionUser, input.companyId);
    if (!auth.ok) {
      if (auth.code === 'FORBIDDEN_ORG_SCOPE') {
        return { ok: false, code: 'FORBIDDEN_ORG_SCOPE', message: C.crossCompanyCycle };
      }
      if (auth.code === 'FORBIDDEN_NO_PERMISSION') {
        return {
          ok: false,
          code: 'FORBIDDEN_NO_PERMISSION',
          message: C.noPermission,
          fallbackPath: auth.fallbackPath,
          fallbackLabel: auth.fallbackLabel,
        };
      }
      return auth;
    }

    if (auth.company.permissionScope !== 'hris_sandbox_manage') {
      return {
        ok: false,
        code: 'READ_ONLY_SCOPE',
        message: C.readOnlyScope,
      };
    }

    const companyId = auth.company.companyId;
    const contrib = await prisma.payrollCycleContribution.findFirst({
      where: {
        id: input.contributionId,
        companyId,
      },
      include: {
        employeeProfile: {
          select: {
            companyId: true,
            membershipStatus: true,
            baseSalaryIdr: true,
          },
        },
        instruction: {
          select: {
            id: true,
            status: true,
            version: true,
            productId: true,
            productNameSnapshot: true,
            product: {
              select: {
                id: true,
                name: true,
                partnerId: true,
              },
            },
          },
        },
        batch: {
          select: {
            id: true,
            hrisSyncRunId: true,
          },
        },
      },
    });

    if (!contrib) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Catatan kontribusi payroll tidak ditemukan pada organisasi Anda.',
      };
    }

    if (contrib.contributionStatus === 'CONTRIBUTION_CONFIRMED') {
      return {
        ok: false,
        code: 'ALREADY_CONFIRMED',
        message: 'Kontribusi ini sudah berstatus Terkonfirmasi.',
      };
    }

    const expectedAmountIdr = Math.round(decimalToNumber(contrib.expectedAmount) ?? 0);
    const sim = simulateSandboxPayrollDeduction({
      index: 0,
      totalCount: 1,
      payrollPeriod: contrib.payrollPeriod,
      expectedAmountIdr,
      participantMatched:
        contrib.employeeProfile.membershipStatus === 'active' &&
        contrib.employeeProfile.companyId === companyId,
      companyMatched: contrib.companyId === companyId,
      instructionActive: contrib.instruction.status === 'ACTIVE',
      scenario: 'normal',
    });

    const periodLabel = formatPayrollPeriodLabel(contrib.payrollPeriod);

    const updatedBatch = await prisma.$transaction(async (tx) => {
      await tx.payrollCycleContribution.update({
        where: { id: contrib.id },
        data: {
          deductedAmount:
            sim.deductedAmountIdr != null
              ? new Prisma.Decimal(sim.deductedAmountIdr)
              : null,
          amountDiscrepancy:
            sim.amountDiscrepancyIdr != null
              ? new Prisma.Decimal(sim.amountDiscrepancyIdr)
              : null,
          validationStatus: sim.validationStatus,
          contributionStatus: sim.contributionStatus,
          rawSandboxStatus: sim.rawSandboxStatus,
          failureReasonSafe: sim.failureReasonSafe,
          sanitizedSummaryJson: JSON.stringify({
            checks: sim.validationChecks,
            revalidatedAt: now.toISOString(),
            sandboxMode: true,
          }),
          processedAt: now,
          confirmedAt:
            sim.contributionStatus === 'CONTRIBUTION_CONFIRMED' ? now : null,
          sourceUpdatedAt: now,
        },
      });

      if (sim.contributionStatus === 'CONTRIBUTION_CONFIRMED') {
        await tx.investmentInstruction.update({
          where: { id: contrib.instructionId },
          data: { processingStatus: 'SUBMITTED_SANDBOX' },
        });

        const txIdemKey = `pb33-payroll:${contrib.id}`;
        const existingTx = await tx.investmentTransaction.findUnique({
          where: { idempotencyKey: txIdemKey },
          select: { id: true },
        });

        if (!existingTx) {
          const txRecord = await tx.investmentTransaction.create({
            data: {
              referenceCode: generatePayrollRef('ORT', contrib.payrollPeriod),
              userId: contrib.userId,
              instructionId: contrib.instructionId,
              instructionVersion: contrib.instructionVersion,
              employeeProfileId: contrib.employeeProfileId,
              companyId,
              hrisSyncRunId: contrib.batch.hrisSyncRunId,
              partnerId: contrib.instruction.product?.partnerId ?? null,
              productId: contrib.instruction.productId,
              productNameSnapshot:
                contrib.instruction.product?.name ??
                contrib.instruction.productNameSnapshot,
              transactionSource: 'ORCA_STREAM_PAYROLL',
              instructionStatusSnapshot: 'ACTIVE',
              payrollStatus: 'PAYROLL_CONFIRMED',
              partnerTransactionStatus: 'PENDING_PARTNER',
              isPartnerConfirmed: false,
              currency: 'IDR',
              requestedAmount: new Prisma.Decimal(expectedAmountIdr),
              periodYearMonth: contrib.payrollPeriod,
              scheduledDate: computeScheduledDateForPeriod(contrib.payrollPeriod),
              payrollProcessedAt: now,
              rawPartnerStatus: 'WAITING_FUND_SETTLEMENT',
              rawResponseCode: 'SBX-PB32-REVALIDATED',
              statusSource: 'HRIS_SANDBOX',
              sourceUpdatedAt: now,
              lastReceivedAt: now,
              statusSummary:
                'Pemotongan payroll simulasi terkonfirmasi setelah validasi ulang (PB-32). Menunggu penyaluran dana ke mitra investasi (PB-33).',
              idempotencyKey: txIdemKey,
            },
            select: { id: true },
          });

          await tx.investmentTransactionEvent.create({
            data: {
              transactionId: txRecord.id,
              partnerId: contrib.instruction.product?.partnerId ?? null,
              eventSource: 'HRIS_SANDBOX',
              stageType: 'PAYROLL',
              externalEventId: `pb32-reval:${contrib.id}`,
              externalReference: contrib.externalPayrollItemRef,
              rawStatus: sim.rawSandboxStatus,
              normalizedStatus: 'CONFIRMED',
              responseCode: 'SBX-PB32-200',
              safeMessage: `Kontribusi payroll periode ${periodLabel} terkonfirmasi setelah validasi ulang`,
              ingestionStatus: 'APPLIED',
              sourceUpdatedAt: now,
              receivedAt: now,
            },
          });
        }
      }

      // Hitung ulang ringkasan batch
      const allBatchContribs = await tx.payrollCycleContribution.findMany({
        where: { batchId: contrib.batchId },
        select: {
          contributionStatus: true,
          deductedAmount: true,
        },
      });

      let confirmedCount = 0;
      let pendingCount = 0;
      let failedCount = 0;
      let needsReviewCount = 0;
      let totalConfirmedAmount = 0;

      for (const row of allBatchContribs) {
        if (row.contributionStatus === 'CONTRIBUTION_CONFIRMED') {
          confirmedCount += 1;
          totalConfirmedAmount += Math.round(decimalToNumber(row.deductedAmount) ?? 0);
        } else if (row.contributionStatus === 'FAILED') {
          failedCount += 1;
        } else if (row.contributionStatus === 'NEEDS_REVIEW') {
          needsReviewCount += 1;
        } else {
          pendingCount += 1;
        }
      }

      const nextStatus = deriveBatchStatusFromCounts({
        total: allBatchContribs.length,
        confirmed: confirmedCount,
        pending: pendingCount,
        failed: failedCount,
        needsReview: needsReviewCount,
      });

      await tx.payrollCycleBatch.update({
        where: { id: contrib.batchId },
        data: {
          status: nextStatus,
          confirmedCount,
          failedCount,
          needsReviewCount,
          totalConfirmedAmount: new Prisma.Decimal(totalConfirmedAmount),
          completedAt: pendingCount === 0 ? now : null,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: auth.user.id,
          subjectUserId: contrib.userId,
          actorRole: auth.user.accountType,
          companyId,
          action: PAYROLL_AUDIT_ACTIONS.cycleValidated,
          entityType: 'payroll_cycle_contribution',
          entityId: contrib.id,
          eventCategory: 'INTEGRATION',
          metadata: {
            contributionRef: contrib.referenceCode,
            payrollPeriod: contrib.payrollPeriod,
            newStatus: sim.contributionStatus,
            validationStatus: sim.validationStatus,
          },
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        },
        tx
      );

      return tx.payrollCycleBatch.findUniqueOrThrow({
        where: { id: contrib.batchId },
        include: batchInclude,
      });
    });

    const mappedBatch = mapBatchRow(updatedBatch);
    const mappedContribution =
      mappedBatch.contributions.find((item) => item.id === contrib.id) ??
      mappedBatch.contributions[0];

    if (sim.contributionStatus === 'CONTRIBUTION_CONFIRMED') {
      await notifyPayrollCycleEvent({
        recipientUserId: contrib.userId,
        recipientRole: 'employee',
        companyId,
        contributionId: contrib.id,
        referenceCode: contrib.referenceCode,
        payrollPeriodLabel: periodLabel,
        outcome: 'confirmed',
        idempotencyKey: `payroll-cycle:revalidated:${contrib.id}:${contrib.userId}`,
      }).catch(() => {});
    }

    return {
      ok: true,
      batch: mappedBatch,
      contribution: mappedContribution,
      message:
        sim.contributionStatus === 'CONTRIBUTION_CONFIRMED'
          ? 'Validasi ulang berhasil. Kontribusi kini berstatus Terkonfirmasi dan dapat diteruskan ke Penyelesaian Dana.'
          : sim.failureReasonSafe ?? 'Validasi ulang selesai.',
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
  }
}
