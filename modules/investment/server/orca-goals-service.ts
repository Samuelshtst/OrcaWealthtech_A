import 'server-only';
import { Prisma } from '@prisma/client';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { ACCOUNT_TYPES, type AccountType } from '@/modules/auth/types/register';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  getTodayWibDateString,
  normalizeGoalCategory,
  ORCA_GOALS_AUDIT_ACTIONS,
  ORCA_GOALS_COPY as C,
  ORCA_GOALS_PATH,
  parseCalendarDateUtc,
  toGoalDateString,
} from '../constants/orca-goals';
import {
  createFinancialGoalSchema,
  deleteFinancialGoalSchema,
  toGoalFieldErrors,
  updateFinancialGoalSchema,
} from '../schemas/orca-goals-schema';
import type {
  DeleteFinancialGoalResult,
  FinancialGoalItem,
  GoalDetailResult,
  GoalEditableStatus,
  GoalsReferenceContext,
  LoadOrcaGoalsResult,
  OrcaGoalsWorkspaceData,
  SaveFinancialGoalResult,
} from '../types/orca-goals';
import {
  computeGoalDepositSimulation,
  computeGoalProgress,
  computeGoalsAggregateSummary,
  computeInstructionMonthlyEquivalentIdr,
  distributePortfolioAcrossGoals,
} from '../utils/orca-goals-calculator';
import { getPortfolioSummaryBySession } from './portfolio-service';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface OrcaGoalsAuditMetadata {
  ipAddress?: string | null;
  userAgent?: string | null;
}

interface VerifiedGoalsActor {
  user: AuthSessionUser;
  companyId: string | null;
  companyName: string | null;
  baseSalaryIdr: number | null;
}

function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

function isUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return UNAVAILABLE_CODES.has(error.code);
  }
  return false;
}

function decimalToRoundedIdr(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

function normalizeEditableStatus(raw: string): GoalEditableStatus {
  if (raw === 'COMPLETED' || raw === 'ARCHIVED') return raw;
  return 'ACTIVE';
}

async function verifyOrcaGoalsAccess(
  sessionUser: AuthSessionUser,
  auditMeta?: OrcaGoalsAuditMetadata
): Promise<
  | { ok: true; actor: VerifiedGoalsActor }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'INACTIVE_ACCOUNT' | 'ROLE_NOT_ALLOWED';
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    }
> {
  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      email: true,
      fullName: true,
      accountType: true,
      accountStatus: true,
      employeeProfile: {
        select: {
          companyId: true,
          baseSalaryIdr: true,
          company: {
            select: {
              name: true,
            },
          },
        },
      },
      companyAdmins: {
        where: { status: 'active' },
        select: { companyId: true },
        take: 1,
      },
    },
  });

  if (!dbUser) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.a8SessionExpired,
    };
  }

  if (dbUser.accountStatus !== 'active') {
    return {
      ok: false,
      code: 'INACTIVE_ACCOUNT',
      message: C.inactiveAccountMessage,
      actionHref: PROFILE_PATH,
      actionLabel: C.viewProfileCta,
    };
  }

  // Aturan bisnis PB-21: admin perusahaan tidak memperoleh akses ke tujuan personal karyawan
  if (dbUser.accountType === 'company_admin') {
    await recordAuditEvent({
      actorUserId: dbUser.id,
      companyId: dbUser.companyAdmins[0]?.companyId ?? null,
      action: ORCA_GOALS_AUDIT_ACTIONS.accessDenied,
      entityType: 'financial_goal',
      entityId: dbUser.id,
      metadata: {
        reason: 'COMPANY_ADMIN_FORBIDDEN',
        actorRole: dbUser.accountType,
      },
      ipAddress: auditMeta?.ipAddress ?? null,
      userAgent: auditMeta?.userAgent ?? null,
    }).catch(() => undefined);

    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
      reasonDetail: C.roleNotAllowedAdminDetail,
      actionHref: '/dashboard/perusahaan',
      actionLabel: C.backToCompanyDashboardCta,
    };
  }

  const normalizedType: AccountType = isAccountType(dbUser.accountType)
    ? dbUser.accountType
    : sessionUser.accountType;

  return {
    ok: true,
    actor: {
      user: {
        id: dbUser.id,
        email: dbUser.email,
        fullName: dbUser.fullName,
        accountType: normalizedType,
        accountStatus: dbUser.accountStatus,
      },
      companyId: dbUser.employeeProfile?.companyId ?? null,
      companyName: dbUser.employeeProfile?.company?.name ?? null,
      baseSalaryIdr: dbUser.employeeProfile?.baseSalaryIdr ?? null,
    },
  };
}

/**
 * Mengambil konteks referensi portofolio PB-20 dan instruksi berkala aktif PB-17/18.
 * Kegagalan pengambilan portofolio TIDAK memblokir Orca Goals (selaras uf21 §9).
 */
async function loadGoalsReferenceContext(
  actor: VerifiedGoalsActor,
  now: Date
): Promise<GoalsReferenceContext> {
  const [portfolioResult, activeInstructions] = await Promise.all([
    getPortfolioSummaryBySession(actor.user, { now }).catch(() => null),
    prisma.investmentInstruction.findMany({
      where: {
        userId: actor.user.id,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        contributionType: true,
        contributionAmountIdr: true,
        contributionPercentageBps: true,
        scheduleFrequency: true,
      },
    }),
  ]);

  let portfolioMarketValueIdr = 0;
  let portfolioInvestedCostIdr = 0;
  let hasPortfolioData = false;
  let portfolioSourceLabel = 'Partner Investasi Berizin';
  let portfolioAsOf: string | null = null;

  if (portfolioResult && portfolioResult.ok && portfolioResult.data.totals) {
    portfolioMarketValueIdr = Math.max(
      0,
      Math.round(portfolioResult.data.totals.totalMarketValueIdr)
    );
    portfolioInvestedCostIdr = Math.max(
      0,
      Math.round(portfolioResult.data.totals.totalInvestedCostIdr)
    );
    hasPortfolioData =
      portfolioResult.data.availabilityStatus === 'AVAILABLE' ||
      portfolioResult.data.availabilityStatus === 'STALE_SNAPSHOT';
    portfolioSourceLabel = portfolioResult.data.sourceLabel;
    portfolioAsOf = portfolioResult.data.sourceAsOf ?? portfolioResult.data.receivedAt;
  }

  let activeMonthlyContributionIdr = 0;
  let hasUnestimatedPercentageInstruction = false;

  for (const instr of activeInstructions) {
    const eq = computeInstructionMonthlyEquivalentIdr({
      contributionType: instr.contributionType,
      contributionAmountIdr: instr.contributionAmountIdr,
      contributionPercentageBps: instr.contributionPercentageBps,
      scheduleFrequency: instr.scheduleFrequency,
      baseSalaryIdr: actor.baseSalaryIdr,
    });
    activeMonthlyContributionIdr += eq.monthlyAmountIdr;
    if (eq.isEstimatedMissingSalary) {
      hasUnestimatedPercentageInstruction = true;
    }
  }

  return {
    portfolioMarketValueIdr,
    portfolioInvestedCostIdr,
    hasPortfolioData,
    portfolioSourceLabel,
    portfolioAsOf,
    activeInstructionCount: activeInstructions.length,
    activeMonthlyContributionIdr,
    hasUnestimatedPercentageInstruction,
  };
}

async function buildWorkspaceForActor(
  actor: VerifiedGoalsActor,
  options?: {
    selectedGoalId?: string | null;
    now?: Date;
  }
): Promise<OrcaGoalsWorkspaceData> {
  const now = options?.now ?? new Date();
  const todayWib = getTodayWibDateString(now);

  const [rawGoals, referenceContext] = await Promise.all([
    prisma.financialGoal.findMany({
      where: {
        userId: actor.user.id,
        status: { not: 'DELETED' },
        deletedAt: null,
      },
      orderBy: [{ targetDate: 'asc' }, { createdAt: 'desc' }],
    }),
    loadGoalsReferenceContext(actor, now),
  ]);

  const parsedBase = rawGoals.map((row) => ({
    id: row.id,
    name: row.name,
    category: normalizeGoalCategory(row.category),
    currency: row.currency || 'IDR',
    targetAmountIdr: Math.max(1, decimalToRoundedIdr(row.targetAmount) ?? 1),
    manualCurrentAmountIdr: decimalToRoundedIdr(row.manualCurrentAmount),
    targetDate: toGoalDateString(row.targetDate),
    notes: row.notes ?? null,
    status: normalizeEditableStatus(row.status),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));

  const portfolioShares = distributePortfolioAcrossGoals(
    parsedBase.map((g) => ({
      id: g.id,
      targetAmountIdr: g.targetAmountIdr,
      status: g.status,
    })),
    referenceContext.portfolioMarketValueIdr
  );

  const goals: FinancialGoalItem[] = parsedBase.map((goal) => {
    const portfolioShareIdr = portfolioShares.get(goal.id) ?? 0;
    const progress = computeGoalProgress({
      targetAmountIdr: goal.targetAmountIdr,
      manualCurrentAmountIdr: goal.manualCurrentAmountIdr,
      portfolioReferenceShareIdr: portfolioShareIdr,
    });
    const simulation = computeGoalDepositSimulation({
      targetAmountIdr: goal.targetAmountIdr,
      currentTrackedAmountIdr: progress.totalTrackedAmountIdr,
      targetDate: goal.targetDate,
      referenceDate: todayWib,
      activeMonthlyContributionIdr: referenceContext.activeMonthlyContributionIdr,
    });

    return {
      ...goal,
      progress,
      simulation,
    };
  });

  const summary = computeGoalsAggregateSummary(
    goals,
    referenceContext.portfolioMarketValueIdr
  );

  return {
    sessionUser: actor.user,
    companyName: actor.companyName,
    referenceContext,
    summary,
    goals,
    selectedGoalId: options?.selectedGoalId ?? null,
  };
}

/**
 * Memuat daftar tujuan finansial pribadi milik sesi JWT aktif (PB-21).
 */
export async function getOrcaGoalsWorkspaceBySession(
  sessionUser: AuthSessionUser,
  options?: {
    now?: Date;
    auditMeta?: OrcaGoalsAuditMetadata;
  }
): Promise<LoadOrcaGoalsResult> {
  try {
    const access = await verifyOrcaGoalsAccess(sessionUser, options?.auditMeta);
    if (!access.ok) {
      return access;
    }

    const data = await buildWorkspaceForActor(access.actor, { now: options?.now });
    return { ok: true, data };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.a7LoadError };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.a7LoadError };
  }
}

/**
 * Memuat detail satu tujuan finansial dengan verifikasi kepemilikan ketat (AC-4 / A6).
 */
export async function getFinancialGoalDetailBySession(
  sessionUser: AuthSessionUser,
  goalId: string,
  options?: {
    now?: Date;
    auditMeta?: OrcaGoalsAuditMetadata;
  }
): Promise<GoalDetailResult> {
  try {
    const access = await verifyOrcaGoalsAccess(sessionUser, options?.auditMeta);
    if (!access.ok) {
      return access;
    }

    const trimmedId = goalId.trim();
    if (!trimmedId) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.notFoundMessage,
        actionHref: ORCA_GOALS_PATH,
        actionLabel: C.backToGoalsCta,
      };
    }

    const existing = await prisma.financialGoal.findUnique({
      where: { id: trimmedId },
      select: {
        id: true,
        userId: true,
        status: true,
        deletedAt: true,
      },
    });

    if (!existing || existing.status === 'DELETED' || existing.deletedAt !== null) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.notFoundMessage,
        actionHref: ORCA_GOALS_PATH,
        actionLabel: C.backToGoalsCta,
      };
    }

    // AC-4 / A6: Tolak akses jika tujuan bukan milik pengguna sesi aktif
    if (existing.userId !== access.actor.user.id) {
      await recordAuditEvent({
        actorUserId: access.actor.user.id,
        companyId: access.actor.companyId,
        action: ORCA_GOALS_AUDIT_ACTIONS.accessDenied,
        entityType: 'financial_goal',
        entityId: trimmedId,
        metadata: {
          reason: 'NOT_RESOURCE_OWNER',
          operation: 'READ_DETAIL',
        },
        ipAddress: options?.auditMeta?.ipAddress ?? null,
        userAgent: options?.auditMeta?.userAgent ?? null,
      }).catch(() => undefined);

      return {
        ok: false,
        code: 'FORBIDDEN_OWNER',
        message: C.a6ForbiddenMessage,
        actionHref: ORCA_GOALS_PATH,
        actionLabel: C.backToGoalsCta,
      };
    }

    const workspace = await buildWorkspaceForActor(access.actor, {
      selectedGoalId: existing.id,
      now: options?.now,
    });
    const matched = workspace.goals.find((g) => g.id === existing.id);

    if (!matched) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.notFoundMessage,
        actionHref: ORCA_GOALS_PATH,
        actionLabel: C.backToGoalsCta,
      };
    }

    return {
      ok: true,
      goal: matched,
      workspace,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.a7LoadError };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.a7LoadError };
  }
}

/**
 * Membuat tujuan finansial baru milik sesi JWT aktif (AC-1, AC-2).
 */
export async function createFinancialGoalBySession(
  sessionUser: AuthSessionUser,
  rawInput: unknown,
  options?: {
    now?: Date;
    auditMeta?: OrcaGoalsAuditMetadata;
  }
): Promise<SaveFinancialGoalResult> {
  try {
    const access = await verifyOrcaGoalsAccess(sessionUser, options?.auditMeta);
    if (!access.ok) {
      return {
        ok: false,
        code: access.code,
        message: access.message,
      };
    }

    const parsed = createFinancialGoalSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: 'Periksa kembali data tujuan finansial yang Anda masukkan.',
        fieldErrors: toGoalFieldErrors(parsed.error),
      };
    }

    const targetDateUtc = parseCalendarDateUtc(parsed.data.targetDate);
    if (!targetDateUtc) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: C.errTargetDateInvalid,
        fieldErrors: { targetDate: C.errTargetDateInvalid },
      };
    }

    const targetAmountIdr = Math.round(parsed.data.targetAmountIdr);
    const manualCurrentAmountIdr =
      parsed.data.manualCurrentAmountIdr != null && parsed.data.manualCurrentAmountIdr > 0
        ? Math.round(parsed.data.manualCurrentAmountIdr)
        : null;
    const cleanedNotes = parsed.data.notes?.trim() ? parsed.data.notes.trim() : null;

    const created = await prisma.$transaction(async (tx) => {
      const record = await tx.financialGoal.create({
        data: {
          userId: access.actor.user.id,
          name: parsed.data.name,
          category: parsed.data.category,
          currency: 'IDR',
          targetAmount: new Prisma.Decimal(targetAmountIdr),
          manualCurrentAmount:
            manualCurrentAmountIdr != null
              ? new Prisma.Decimal(manualCurrentAmountIdr)
              : null,
          targetDate: targetDateUtc,
          notes: cleanedNotes,
          status: 'ACTIVE',
        },
      });

      await recordAuditEvent(
        {
          actorUserId: access.actor.user.id,
          companyId: access.actor.companyId,
          action: ORCA_GOALS_AUDIT_ACTIONS.created,
          entityType: 'financial_goal',
          entityId: record.id,
          metadata: {
            category: record.category,
            targetAmountIdr,
            targetDate: parsed.data.targetDate,
            currency: 'IDR',
          },
          ipAddress: options?.auditMeta?.ipAddress ?? null,
          userAgent: options?.auditMeta?.userAgent ?? null,
        },
        tx
      );

      return record;
    });

    const workspace = await buildWorkspaceForActor(access.actor, {
      selectedGoalId: created.id,
      now: options?.now,
    });
    const savedGoal = workspace.goals.find((g) => g.id === created.id);
    if (!savedGoal) {
      return { ok: false, code: 'UNAVAILABLE', message: C.a7SaveError };
    }

    return {
      ok: true,
      goal: savedGoal,
      workspace,
      message: C.toastSaved,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.a7SaveError };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.a7SaveError };
  }
}

/**
 * Memperbarui tujuan finansial milik sesi JWT aktif (AC-3, A4, AC-4/A6).
 */
export async function updateFinancialGoalBySession(
  sessionUser: AuthSessionUser,
  rawInput: unknown,
  options?: {
    now?: Date;
    auditMeta?: OrcaGoalsAuditMetadata;
  }
): Promise<SaveFinancialGoalResult> {
  try {
    const access = await verifyOrcaGoalsAccess(sessionUser, options?.auditMeta);
    if (!access.ok) {
      return {
        ok: false,
        code: access.code,
        message: access.message,
      };
    }

    const parsed = updateFinancialGoalSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: 'Periksa kembali data perubahan tujuan finansial Anda.',
        fieldErrors: toGoalFieldErrors(parsed.error),
      };
    }

    const targetDateUtc = parseCalendarDateUtc(parsed.data.targetDate);
    if (!targetDateUtc) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: C.errTargetDateInvalid,
        fieldErrors: { targetDate: C.errTargetDateInvalid },
      };
    }

    const existing = await prisma.financialGoal.findUnique({
      where: { id: parsed.data.goalId },
    });

    if (!existing || existing.status === 'DELETED' || existing.deletedAt !== null) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.notFoundMessage,
      };
    }

    // AC-4 / A6: Pastikan tujuan benar-benar milik pengguna sesi aktif
    if (existing.userId !== access.actor.user.id) {
      await recordAuditEvent({
        actorUserId: access.actor.user.id,
        companyId: access.actor.companyId,
        action: ORCA_GOALS_AUDIT_ACTIONS.accessDenied,
        entityType: 'financial_goal',
        entityId: existing.id,
        metadata: {
          reason: 'NOT_RESOURCE_OWNER',
          operation: 'UPDATE',
        },
        ipAddress: options?.auditMeta?.ipAddress ?? null,
        userAgent: options?.auditMeta?.userAgent ?? null,
      }).catch(() => undefined);

      return {
        ok: false,
        code: 'FORBIDDEN_OWNER',
        message: C.a6ForbiddenMessage,
      };
    }

    const targetAmountIdr = Math.round(parsed.data.targetAmountIdr);
    const manualCurrentAmountIdr =
      parsed.data.manualCurrentAmountIdr != null && parsed.data.manualCurrentAmountIdr > 0
        ? Math.round(parsed.data.manualCurrentAmountIdr)
        : null;
    const cleanedNotes = parsed.data.notes?.trim() ? parsed.data.notes.trim() : null;
    const nextStatus = parsed.data.status ?? normalizeEditableStatus(existing.status);

    await prisma.$transaction(async (tx) => {
      await tx.financialGoal.update({
        where: { id: existing.id },
        data: {
          name: parsed.data.name,
          category: parsed.data.category,
          targetAmount: new Prisma.Decimal(targetAmountIdr),
          manualCurrentAmount:
            manualCurrentAmountIdr != null
              ? new Prisma.Decimal(manualCurrentAmountIdr)
              : null,
          targetDate: targetDateUtc,
          notes: cleanedNotes,
          status: nextStatus,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: access.actor.user.id,
          companyId: access.actor.companyId,
          action: ORCA_GOALS_AUDIT_ACTIONS.updated,
          entityType: 'financial_goal',
          entityId: existing.id,
          metadata: {
            previousTargetAmountIdr: decimalToRoundedIdr(existing.targetAmount),
            newTargetAmountIdr: targetAmountIdr,
            previousTargetDate: toGoalDateString(existing.targetDate),
            newTargetDate: parsed.data.targetDate,
            category: parsed.data.category,
            status: nextStatus,
          },
          ipAddress: options?.auditMeta?.ipAddress ?? null,
          userAgent: options?.auditMeta?.userAgent ?? null,
        },
        tx
      );
    });

    const workspace = await buildWorkspaceForActor(access.actor, {
      selectedGoalId: existing.id,
      now: options?.now,
    });
    const updatedGoal = workspace.goals.find((g) => g.id === existing.id);
    if (!updatedGoal) {
      return { ok: false, code: 'UNAVAILABLE', message: C.a7SaveError };
    }

    return {
      ok: true,
      goal: updatedGoal,
      workspace,
      message: C.toastUpdated,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.a7SaveError };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.a7SaveError };
  }
}

/**
 * Menghapus tujuan finansial secara soft-delete setelah konfirmasi pengguna (AC-3, A5, AC-4/A6).
 */
export async function deleteFinancialGoalBySession(
  sessionUser: AuthSessionUser,
  rawInput: unknown,
  options?: {
    now?: Date;
    auditMeta?: OrcaGoalsAuditMetadata;
  }
): Promise<DeleteFinancialGoalResult> {
  try {
    const access = await verifyOrcaGoalsAccess(sessionUser, options?.auditMeta);
    if (!access.ok) {
      return {
        ok: false,
        code: access.code,
        message: access.message,
      };
    }

    const parsed = deleteFinancialGoalSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message:
          parsed.error.issues[0]?.message ??
          'Konfirmasi penghapusan tujuan wajib diberikan.',
      };
    }

    const existing = await prisma.financialGoal.findUnique({
      where: { id: parsed.data.goalId },
      select: {
        id: true,
        userId: true,
        name: true,
        status: true,
        deletedAt: true,
      },
    });

    if (!existing || existing.status === 'DELETED' || existing.deletedAt !== null) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.notFoundMessage,
      };
    }

    // AC-4 / A6: Pastikan hanya pemilik yang dapat menghapus
    if (existing.userId !== access.actor.user.id) {
      await recordAuditEvent({
        actorUserId: access.actor.user.id,
        companyId: access.actor.companyId,
        action: ORCA_GOALS_AUDIT_ACTIONS.accessDenied,
        entityType: 'financial_goal',
        entityId: existing.id,
        metadata: {
          reason: 'NOT_RESOURCE_OWNER',
          operation: 'DELETE',
        },
        ipAddress: options?.auditMeta?.ipAddress ?? null,
        userAgent: options?.auditMeta?.userAgent ?? null,
      }).catch(() => undefined);

      return {
        ok: false,
        code: 'FORBIDDEN_OWNER',
        message: C.a6ForbiddenMessage,
      };
    }

    const now = options?.now ?? new Date();

    await prisma.$transaction(async (tx) => {
      await tx.financialGoal.update({
        where: { id: existing.id },
        data: {
          status: 'DELETED',
          deletedAt: now,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: access.actor.user.id,
          companyId: access.actor.companyId,
          action: ORCA_GOALS_AUDIT_ACTIONS.deleted,
          entityType: 'financial_goal',
          entityId: existing.id,
          metadata: {
            softDeletedAt: now.toISOString(),
          },
          ipAddress: options?.auditMeta?.ipAddress ?? null,
          userAgent: options?.auditMeta?.userAgent ?? null,
        },
        tx
      );
    });

    const workspace = await buildWorkspaceForActor(access.actor, { now });

    return {
      ok: true,
      deletedGoalId: existing.id,
      workspace,
      message: C.toastDeleted,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.a7DeleteError };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.a7DeleteError };
  }
}
