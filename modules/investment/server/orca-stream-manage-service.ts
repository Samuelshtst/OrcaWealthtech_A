import 'server-only';
import { randomInt } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { ACCOUNT_TYPES, type AccountType } from '@/modules/auth/types/register';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { formatRupiah } from '@/shared/lib/format';
import { prisma } from '@/shared/lib/prisma';
import {
  formatOrcaStreamContribution,
  ORCA_STREAM_AUDIT_ACTIONS,
  ORCA_STREAM_COPY as C,
  ORCA_STREAM_DEFAULT_CUTOFF_LEAD_DAYS,
  ORCA_STREAM_DEFAULT_EXECUTION_DAY,
  ORCA_STREAM_DEFAULT_MAX_AMOUNT_IDR,
  ORCA_STREAM_DEFAULT_MAX_PERCENTAGE_BPS,
  ORCA_STREAM_DEFAULT_MIN_AMOUNT_IDR,
  ORCA_STREAM_DEFAULT_MIN_PERCENTAGE_BPS,
  ORCA_STREAM_FREQUENCY_LABELS,
  ORCA_STREAM_HISTORY_ACTION_LABELS,
  ORCA_STREAM_PATH,
  ORCA_STREAM_SALARY_MAX_AGE_DAYS,
} from '../constants/orca-stream';
import {
  CANCEL_REASON_LABELS,
  composeReasonText,
  computeManageCutoffSchedule,
  formatCancelSuccessMessage,
  formatPauseSuccessMessage,
  formatResumeSuccessMessage,
  formatUpdateSuccessMessage,
  formatWibPeriodLabel,
  getManageWibCalendarDayKey,
  ORCA_STREAM_MANAGE_COPY as M,
  PAUSE_REASON_LABELS,
} from '../constants/orca-stream-manage';
import { formatShortWibDate } from '../constants/rdpu-catalog';
import {
  buildUpdateOrcaStreamInstructionSchema,
  cancelOrcaStreamInstructionSchema,
  pauseOrcaStreamInstructionSchema,
  resumeOrcaStreamInstructionSchema,
  toOrcaStreamManageFieldErrors,
  updateOrcaStreamInstructionSchema,
} from '../schemas/orca-stream-manage-schema';
import type {
  InstructionContributionType,
  InstructionHistoryActionType,
  InstructionLifecycleStatus,
  InstructionProcessingStatus,
  InstructionRequestStatus,
  InstructionScheduleFrequency,
  OrcaStreamConfigSnapshot,
  OrcaStreamEmployeeContext,
  OrcaStreamInstructionHistoryItem,
  OrcaStreamInstructionRecord,
  OrcaStreamProgramRules,
  OrcaStreamSalaryStatus,
} from '../types/orca-stream';
import type {
  LoadOrcaStreamManageResult,
  MutateOrcaStreamInstructionResult,
  OrcaStreamInstructionHistoryDetail,
  OrcaStreamManageCapabilities,
  OrcaStreamManageWorkspaceData,
} from '../types/orca-stream-manage';
import type {
  ContributionFrequency,
  ContributionType,
  ProgramConsentChoiceSnapshot,
  ProgramConsentRecord,
  ProgramConsentStatus,
} from '../types/program-consent';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface ManageRequestMetadata {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface ManageServiceOptions {
  now?: Date;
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

function normalizeContributionType(value: string): InstructionContributionType {
  return value === 'PERSENTASE' ? 'PERSENTASE' : 'NOMINAL';
}

function normalizeFrequency(value: string): InstructionScheduleFrequency {
  return value === 'BIWEEKLY' ? 'BIWEEKLY' : 'MONTHLY';
}

function normalizeLifecycleStatus(value: string): InstructionLifecycleStatus {
  if (value === 'PAUSED' || value === 'CANCELED') return value;
  return 'ACTIVE';
}

function normalizeProcessingStatus(value: string): InstructionProcessingStatus {
  if (
    value === 'UNCONFIRMED_INTEGRATION' ||
    value === 'SUBMITTED_SANDBOX' ||
    value === 'CONFIRMED' ||
    value === 'FAILED'
  ) {
    return value;
  }
  return 'PENDING_PROCESSING';
}

function normalizeActionType(value: string): InstructionHistoryActionType {
  if (
    value === 'UPDATED' ||
    value === 'PAUSED' ||
    value === 'RESUMED' ||
    value === 'CANCELED'
  ) {
    return value;
  }
  return 'CREATED';
}

function normalizeRequestStatus(value: string): InstructionRequestStatus {
  if (
    value === 'SUBMITTED' ||
    value === 'CONFIRMED' ||
    value === 'REJECTED' ||
    value === 'FAILED'
  ) {
    return value;
  }
  return 'PENDING_CONFIRMATION';
}

function normalizeConsentContributionType(value: string): ContributionType {
  return value === 'percentage' ? 'percentage' : 'fixed_amount';
}

function normalizeConsentFrequency(value: string): ContributionFrequency {
  return value === 'biweekly' ? 'biweekly' : 'monthly';
}

function normalizeConsentStatus(value: string): ProgramConsentStatus {
  if (value === 'superseded' || value === 'revoked' || value === 'expired') {
    return value;
  }
  return 'active';
}

function generateChangeRequestRef(now: Date): string {
  const wibYear = new Date(now.getTime() + 7 * 60 * 60 * 1000).getUTCFullYear();
  const suffix = String(randomInt(100_000, 999_999));
  return `ORH-${wibYear}-${suffix}`;
}

function parseConfigSnapshot(raw: string | null | undefined): OrcaStreamConfigSnapshot | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as OrcaStreamConfigSnapshot;
    if (parsed && typeof parsed === 'object' && typeof parsed.productId === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function parseConsentSnapshot(raw: string): ProgramConsentChoiceSnapshot | null {
  try {
    const parsed = JSON.parse(raw) as ProgramConsentChoiceSnapshot;
    if (parsed && typeof parsed === 'object' && typeof parsed.productId === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function evaluateSalaryStatus(
  baseSalaryIdr: number | null,
  salarySyncedAt: Date | null,
  now: Date
): OrcaStreamSalaryStatus {
  if (!baseSalaryIdr || baseSalaryIdr <= 0 || !salarySyncedAt) {
    return {
      status: 'missing',
      baseSalaryIdr: null,
      salarySyncedAt: salarySyncedAt ? salarySyncedAt.toISOString() : null,
    };
  }

  const ageMs = now.getTime() - salarySyncedAt.getTime();
  const maxAgeMs = ORCA_STREAM_SALARY_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  if (ageMs > maxAgeMs) {
    return {
      status: 'stale',
      baseSalaryIdr,
      salarySyncedAt: salarySyncedAt.toISOString(),
    };
  }

  return {
    status: 'available',
    baseSalaryIdr,
    salarySyncedAt: salarySyncedAt.toISOString(),
  };
}

function summarizeHistoryEntry(
  actionType: InstructionHistoryActionType,
  prevSnapshot: OrcaStreamConfigSnapshot | null,
  nextSnapshot: OrcaStreamConfigSnapshot | null,
  effectiveDateIso: string,
  reason: string | null
): string {
  const label = ORCA_STREAM_HISTORY_ACTION_LABELS[actionType];
  const effectiveText = formatShortWibDate(effectiveDateIso);

  if (actionType === 'UPDATED' && prevSnapshot && nextSnapshot) {
    const prevValue = formatOrcaStreamContribution(
      prevSnapshot.contributionType,
      prevSnapshot.contributionAmountIdr,
      prevSnapshot.contributionPercentageBps
    );
    const nextValue = formatOrcaStreamContribution(
      nextSnapshot.contributionType,
      nextSnapshot.contributionAmountIdr,
      nextSnapshot.contributionPercentageBps
    );
    const prevSchedule = `${ORCA_STREAM_FREQUENCY_LABELS[prevSnapshot.scheduleFrequency]} tgl ${prevSnapshot.scheduleDayOfMonth}`;
    const nextSchedule = `${ORCA_STREAM_FREQUENCY_LABELS[nextSnapshot.scheduleFrequency]} tgl ${nextSnapshot.scheduleDayOfMonth}`;
    const parts: string[] = [];
    if (prevValue !== nextValue) {
      parts.push(`Kontribusi ${prevValue} → ${nextValue}`);
    }
    if (prevSchedule !== nextSchedule) {
      parts.push(`Jadwal ${prevSchedule} → ${nextSchedule}`);
    }
    const detail = parts.length > 0 ? parts.join(' • ') : `${nextValue}, ${nextSchedule}`;
    const base = `${label}: ${detail} (efektif ${effectiveText})`;
    return reason ? `${base} — ${reason}` : base;
  }

  if (!nextSnapshot) {
    return reason
      ? `${label} (efektif ${effectiveText}) — ${reason}`
      : `${label} (efektif ${effectiveText})`;
  }

  const valueText = formatOrcaStreamContribution(
    nextSnapshot.contributionType,
    nextSnapshot.contributionAmountIdr,
    nextSnapshot.contributionPercentageBps
  );
  const freqLabel = ORCA_STREAM_FREQUENCY_LABELS[nextSnapshot.scheduleFrequency];
  const base = `${label}: ${nextSnapshot.productName} — ${valueText}, ${freqLabel} tgl ${nextSnapshot.scheduleDayOfMonth}, efektif ${effectiveText}`;
  return reason ? `${base} — ${reason}` : base;
}

type EmployeeAccessResolution =
  | {
      ok: true;
      user: AuthSessionUser;
      employeeContext: OrcaStreamEmployeeContext;
      salaryStatus: OrcaStreamSalaryStatus;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'INACTIVE_ACCOUNT' | 'ROLE_NOT_ALLOWED';
      message: string;
      reasonDetail?: string;
      actionHref: string;
      actionLabel: string;
    };

async function resolveEmployeeContext(
  sessionUser: AuthSessionUser,
  now: Date
): Promise<EmployeeAccessResolution> {
  const userRecord = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      email: true,
      fullName: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      employeeProfile: {
        select: {
          id: true,
          companyId: true,
          employeeNumber: true,
          department: true,
          jobPosition: true,
          membershipStatus: true,
          baseSalaryIdr: true,
          salarySyncedAt: true,
          company: {
            select: {
              id: true,
              name: true,
              companyCode: true,
              registrationStatus: true,
              programStatus: true,
              isProgramActive: true,
            },
          },
        },
      },
    },
  });

  if (!userRecord || !isAccountType(userRecord.accountType)) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: M.af01Message,
      actionHref: '/login',
      actionLabel: M.af01Button,
    };
  }

  if (userRecord.accountStatus !== 'active' || !userRecord.emailVerified) {
    return {
      ok: false,
      code: 'INACTIVE_ACCOUNT',
      message: M.af01Message,
      actionHref: PROFILE_PATH,
      actionLabel: 'Lihat Profil Saya',
    };
  }

  if (userRecord.accountType !== 'employee') {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: M.af02Message,
      reasonDetail: M.af02RoleDetail,
      actionHref: PROFILE_PATH,
      actionLabel: 'Lihat Profil Saya',
    };
  }

  const profile = userRecord.employeeProfile;
  const company = profile?.company ?? null;
  const membershipActive = Boolean(profile && profile.membershipStatus === 'active' && company);
  const programActive = Boolean(
    company &&
      company.registrationStatus !== 'rejected' &&
      company.programStatus !== 'suspended' &&
      (company.programStatus === 'active' || company.isProgramActive)
  );

  return {
    ok: true,
    user: {
      id: userRecord.id,
      email: userRecord.email,
      fullName: userRecord.fullName,
      accountType: 'employee',
      accountStatus: 'active',
    },
    employeeContext: {
      userId: userRecord.id,
      employeeProfileId: profile?.id ?? null,
      companyId: company?.id ?? null,
      companyName: company?.name ?? null,
      companyCode: company?.companyCode ?? null,
      employeeNumber: profile?.employeeNumber ?? null,
      department: profile?.department ?? null,
      jobPosition: profile?.jobPosition ?? null,
      membershipActive,
      programActive,
      ineligibleReason: !membershipActive || !programActive ? C.af02Banner : null,
    },
    salaryStatus: evaluateSalaryStatus(
      profile?.baseSalaryIdr ?? null,
      profile?.salarySyncedAt ?? null,
      now
    ),
  };
}

async function findActiveProgramRules(
  companyId: string | null,
  companyName: string | null,
  fallbackTermId: string,
  now: Date
): Promise<OrcaStreamProgramRules> {
  const baseWhere: Prisma.InvestmentProgramTermWhereInput = {
    status: 'active',
    effectiveFrom: { lte: now },
    OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }],
  };

  const companyTerm = companyId
    ? await prisma.investmentProgramTerm.findFirst({
        where: { ...baseWhere, companyId },
        orderBy: [{ effectiveFrom: 'desc' }, { createdAt: 'desc' }],
      })
    : null;

  const globalTerm =
    companyTerm ??
    (await prisma.investmentProgramTerm.findFirst({
      where: { ...baseWhere, companyId: null },
      orderBy: [{ effectiveFrom: 'desc' }, { createdAt: 'desc' }],
    }));

  const fallbackTerm =
    globalTerm ??
    (await prisma.investmentProgramTerm.findUnique({
      where: { id: fallbackTermId },
    }));

  if (!fallbackTerm) {
    return {
      programTermId: fallbackTermId,
      termsVersion: '1.2',
      allowNominalContribution: true,
      allowPercentageContribution: true,
      minAmountIdr: ORCA_STREAM_DEFAULT_MIN_AMOUNT_IDR,
      maxAmountIdr: ORCA_STREAM_DEFAULT_MAX_AMOUNT_IDR,
      minPercentageBps: ORCA_STREAM_DEFAULT_MIN_PERCENTAGE_BPS,
      maxPercentageBps: ORCA_STREAM_DEFAULT_MAX_PERCENTAGE_BPS,
      allowedFrequencies: ['MONTHLY', 'BIWEEKLY'],
      payrollExecutionDay: ORCA_STREAM_DEFAULT_EXECUTION_DAY,
      payrollCutoffLeadDays: ORCA_STREAM_DEFAULT_CUTOFF_LEAD_DAYS,
      payrollProcessorName: companyName ? `${companyName} (payroll)` : 'Perusahaan Mitra (payroll)',
      investmentProcessorName: 'Mitra Investasi Berizin',
    };
  }

  return {
    programTermId: fallbackTerm.id,
    termsVersion: fallbackTerm.version,
    allowNominalContribution: fallbackTerm.allowNominalContribution,
    allowPercentageContribution: fallbackTerm.allowPercentageContribution,
    minAmountIdr: fallbackTerm.minAmountIdr,
    maxAmountIdr: fallbackTerm.maxAmountIdr,
    minPercentageBps: fallbackTerm.minPercentageBps,
    maxPercentageBps: fallbackTerm.maxPercentageBps,
    allowedFrequencies: ['MONTHLY', 'BIWEEKLY'],
    payrollExecutionDay: fallbackTerm.payrollExecutionDay,
    payrollCutoffLeadDays: fallbackTerm.payrollCutoffLeadDays,
    payrollProcessorName: fallbackTerm.companyId
      ? fallbackTerm.payrollProcessorName
      : companyName
        ? `${companyName} (payroll)`
        : fallbackTerm.payrollProcessorName,
    investmentProcessorName: fallbackTerm.investmentProcessorName,
  };
}

async function findValidActiveProgramConsent(
  userId: string,
  companyId: string,
  now: Date
): Promise<ProgramConsentRecord | null> {
  const row = await prisma.investmentProgramConsent.findFirst({
    where: {
      userId,
      companyId,
      status: 'active',
      explicitAffirmation: true,
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    include: {
      product: {
        select: {
          productCode: true,
          slug: true,
        },
      },
    },
    orderBy: [{ consentedAt: 'desc' }, { createdAt: 'desc' }],
  });

  if (!row) return null;
  const snapshot = parseConsentSnapshot(row.choiceSummaryJson);
  return {
    id: row.id,
    userId: row.userId,
    employeeProfileId: row.employeeProfileId,
    companyId: row.companyId,
    productId: row.productId,
    productCode: row.product?.productCode ?? snapshot?.productCode ?? null,
    productSlug: row.product?.slug ?? snapshot?.productSlug ?? null,
    productName: row.productNameSnapshot,
    programTermId: row.programTermId,
    termsVersion: row.termsVersion,
    status: normalizeConsentStatus(row.status),
    contributionType: normalizeConsentContributionType(row.contributionType),
    contributionAmountIdr: row.contributionAmountIdr,
    contributionPercentageBps: row.contributionPercentageBps,
    frequency: normalizeConsentFrequency(row.frequency),
    payrollProcessorName: row.payrollProcessorSnapshot,
    investmentProcessorName: row.investmentProcessorSnapshot,
    explicitAffirmation: row.explicitAffirmation,
    consentedAt: row.consentedAt.toISOString(),
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    revokeReason: row.revokeReason,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    choiceSummary: snapshot,
  };
}

function evaluateCapabilities(
  status: InstructionLifecycleStatus,
  processingStatus: InstructionProcessingStatus,
  employeeContext: OrcaStreamEmployeeContext,
  activeConsent: ProgramConsentRecord | null
): OrcaStreamManageCapabilities {
  if (status === 'CANCELED') {
    return {
      canUpdate: false,
      canPause: false,
      canResume: false,
      canCancel: false,
      lockReasonCode: 'CANCELED_TERMINAL',
      lockMessage: M.af03CanceledBanner,
    };
  }

  if (processingStatus === 'SUBMITTED_SANDBOX') {
    return {
      canUpdate: false,
      canPause: false,
      canResume: false,
      canCancel: false,
      lockReasonCode: 'PROCESSING_LOCKED',
      lockMessage: M.af03ProcessingBanner,
    };
  }

  if (!employeeContext.membershipActive || !employeeContext.programActive) {
    return {
      canUpdate: false,
      canPause: status === 'ACTIVE',
      canResume: false,
      canCancel: true,
      lockReasonCode: 'PROGRAM_INACTIVE',
      lockMessage: C.af02Banner,
    };
  }

  if (!activeConsent) {
    return {
      canUpdate: false,
      canPause: status === 'ACTIVE',
      canResume: false,
      canCancel: true,
      lockReasonCode: 'CONSENT_INVALID',
      lockMessage: M.af07ConsentBanner,
    };
  }

  if (status === 'PAUSED') {
    return {
      canUpdate: false,
      canPause: false,
      canResume: true,
      canCancel: true,
      lockReasonCode: 'PAUSED_MUST_RESUME_FIRST',
      lockMessage: M.pausedEditNotice,
    };
  }

  return {
    canUpdate: true,
    canPause: true,
    canResume: false,
    canCancel: true,
    lockReasonCode: null,
    lockMessage: null,
  };
}

const INSTRUCTION_DETAIL_INCLUDE = {
  product: {
    select: {
      id: true,
      productCode: true,
      slug: true,
      name: true,
      category: true,
      isMvpEligible: true,
      status: true,
      availableForEmployee: true,
      minimumInvestmentIdr: true,
      partner: {
        select: {
          name: true,
          verificationStatus: true,
          isActive: true,
        },
      },
    },
  },
  histories: {
    orderBy: [{ createdAt: 'desc' as const }, { versionNumber: 'desc' as const }],
    take: 50,
    include: {
      actor: {
        select: {
          fullName: true,
        },
      },
    },
  },
} satisfies Prisma.InvestmentInstructionInclude;

type InstructionWithDetailRow = Prisma.InvestmentInstructionGetPayload<{
  include: typeof INSTRUCTION_DETAIL_INCLUDE;
}>;

function mapDetailToWorkspace(
  row: InstructionWithDetailRow,
  user: AuthSessionUser,
  employeeContext: OrcaStreamEmployeeContext,
  salaryStatus: OrcaStreamSalaryStatus,
  activeConsent: ProgramConsentRecord | null,
  rules: OrcaStreamProgramRules,
  hasConnectedPayrollIntegration: boolean,
  now: Date
): OrcaStreamManageWorkspaceData {
  const snapshot = parseConfigSnapshot(row.configSnapshotJson);
  const status = normalizeLifecycleStatus(row.status);
  const processingStatus = normalizeProcessingStatus(row.processingStatus);
  const scheduleFrequency = normalizeFrequency(row.scheduleFrequency);

  const detailedHistories: OrcaStreamInstructionHistoryDetail[] = row.histories.map((entry) => {
    const actionType = normalizeActionType(entry.actionType);
    const prevSnap = parseConfigSnapshot(entry.previousSnapshotJson);
    const nextSnap = parseConfigSnapshot(entry.newSnapshotJson);
    const effectiveIso = entry.effectiveDate.toISOString();
    return {
      id: entry.id,
      instructionId: entry.instructionId,
      changeRequestRef: entry.changeRequestRef,
      actionType,
      versionNumber: entry.versionNumber,
      previousStatus: entry.previousStatus ? normalizeLifecycleStatus(entry.previousStatus) : null,
      newStatus: normalizeLifecycleStatus(entry.newStatus),
      requestStatus: normalizeRequestStatus(entry.requestStatus),
      effectiveDate: effectiveIso,
      cutoffDate: entry.cutoffDate ? entry.cutoffDate.toISOString() : null,
      reason: entry.reason,
      createdAt: entry.createdAt.toISOString(),
      actorName: entry.actor?.fullName ?? null,
      summary: summarizeHistoryEntry(actionType, prevSnap, nextSnap, effectiveIso, entry.reason),
      previousSnapshot: prevSnap,
      newSnapshot: nextSnap,
    };
  });

  const compactHistories: OrcaStreamInstructionHistoryItem[] = detailedHistories.map((item) => ({
    id: item.id,
    instructionId: item.instructionId,
    changeRequestRef: item.changeRequestRef,
    actionType: item.actionType,
    versionNumber: item.versionNumber,
    previousStatus: item.previousStatus,
    newStatus: item.newStatus,
    requestStatus: item.requestStatus,
    effectiveDate: item.effectiveDate,
    cutoffDate: item.cutoffDate,
    reason: item.reason,
    createdAt: item.createdAt,
    summary: item.summary,
  }));

  const instruction: OrcaStreamInstructionRecord = {
    id: row.id,
    referenceCode: row.referenceCode,
    userId: row.userId,
    employeeProfileId: row.employeeProfileId,
    companyId: row.companyId,
    consentId: row.consentId,
    productId: row.productId,
    productCode: row.product?.productCode ?? snapshot?.productCode ?? null,
    productSlug: row.product?.slug ?? snapshot?.productSlug ?? null,
    productName: row.productNameSnapshot,
    programTermId: row.programTermId,
    termsVersion: row.termsVersionSnapshot,
    contributionType: normalizeContributionType(row.contributionType),
    contributionAmountIdr: row.contributionAmountIdr,
    contributionPercentageBps: row.contributionPercentageBps,
    scheduleFrequency,
    scheduleDayOfMonth: row.scheduleDayOfMonth,
    cutoffDate: row.cutoffDate.toISOString(),
    effectiveDate: row.effectiveDate.toISOString(),
    nextExecutionDate: row.nextExecutionDate ? row.nextExecutionDate.toISOString() : null,
    status,
    processingStatus,
    version: row.version,
    payrollProcessorName: row.payrollProcessorSnapshot,
    investmentProcessorName: row.investmentProcessorSnapshot,
    pausedAt: row.pausedAt ? row.pausedAt.toISOString() : null,
    canceledAt: row.canceledAt ? row.canceledAt.toISOString() : null,
    statusReason: row.statusReason,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    configSnapshot: snapshot,
    histories: compactHistories,
  };

  const productIsEligible = Boolean(
    row.product &&
      row.product.category === 'rdpu' &&
      row.product.isMvpEligible &&
      row.product.status === 'active' &&
      row.product.availableForEmployee &&
      row.product.partner.verificationStatus === 'verified' &&
      row.product.partner.isActive
  );

  const currentCutoffSchedule = computeManageCutoffSchedule(
    scheduleFrequency,
    row.scheduleDayOfMonth,
    rules.payrollCutoffLeadDays,
    now
  );

  const capabilities = evaluateCapabilities(status, processingStatus, employeeContext, activeConsent);

  return {
    user,
    employeeContext,
    activeConsent,
    rules,
    productMinimumInvestmentIdr: row.product?.minimumInvestmentIdr ?? null,
    productIsEligible,
    salaryStatus,
    hasConnectedPayrollIntegration,
    instruction,
    histories: detailedHistories,
    currentCutoffSchedule,
    capabilities,
    fetchedAt: now.toISOString(),
  };
}

async function loadWorkspaceBundle(
  instructionId: string,
  user: AuthSessionUser,
  employeeContext: OrcaStreamEmployeeContext,
  salaryStatus: OrcaStreamSalaryStatus,
  now: Date
): Promise<
  | { ok: true; row: InstructionWithDetailRow; workspace: OrcaStreamManageWorkspaceData }
  | { ok: false; code: 'NOT_FOUND' | 'FORBIDDEN_NOT_OWNER'; message: string }
> {
  const trimmedId = instructionId.trim();
  if (!trimmedId) {
    return { ok: false, code: 'NOT_FOUND', message: M.notFoundMessage };
  }

  const row = await prisma.investmentInstruction.findUnique({
    where: { id: trimmedId },
    include: INSTRUCTION_DETAIL_INCLUDE,
  });

  if (!row) {
    return { ok: false, code: 'NOT_FOUND', message: M.notFoundMessage };
  }

  // AF-02: Validasi kepemilikan instruksi di server tanpa membocorkan data pemilik asli.
  if (row.userId !== user.id) {
    return { ok: false, code: 'FORBIDDEN_NOT_OWNER', message: M.af02Message };
  }

  const [rules, activeConsent, connectedIntegrationCount] = await Promise.all([
    findActiveProgramRules(row.companyId, employeeContext.companyName, row.programTermId, now),
    findValidActiveProgramConsent(user.id, row.companyId, now),
    prisma.hrisPayrollIntegration.count({
      where: {
        companyId: row.companyId,
        environment: 'sandbox',
        status: 'connected',
      },
    }),
  ]);

  const workspace = mapDetailToWorkspace(
    row,
    user,
    employeeContext,
    salaryStatus,
    activeConsent,
    rules,
    connectedIntegrationCount > 0,
    now
  );

  return { ok: true, row, workspace };
}

/**
 * 1. Memuat detail instruksi PB-18 beserta aturan cut-off, kemampuan aksi, dan riwayat lengkap.
 *    Memastikan hanya pemilik instruksi yang terautentikasi yang dapat melihat data (AF-01, AF-02).
 */
export async function getOrcaStreamInstructionDetailBySession(
  sessionUser: AuthSessionUser,
  instructionId: string,
  options: ManageServiceOptions = {}
): Promise<LoadOrcaStreamManageResult> {
  const now = options.now ?? new Date();

  try {
    const access = await resolveEmployeeContext(sessionUser, now);
    if (!access.ok) {
      return access;
    }

    const bundle = await loadWorkspaceBundle(
      instructionId,
      access.user,
      access.employeeContext,
      access.salaryStatus,
      now
    );

    if (!bundle.ok) {
      return {
        ok: false,
        code: bundle.code,
        message: bundle.message,
        actionHref: ORCA_STREAM_PATH,
        actionLabel: M.af02Button,
      };
    }

    return { ok: true, data: bundle.workspace };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: M.ef01LoadBanner,
      };
    }
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: M.ef01LoadBanner,
    };
  }
}

async function checkIdempotentReplay(
  idempotencyKey: string | undefined,
  instructionId: string,
  user: AuthSessionUser,
  employeeContext: OrcaStreamEmployeeContext,
  salaryStatus: OrcaStreamSalaryStatus,
  now: Date
): Promise<MutateOrcaStreamInstructionResult | null> {
  const cleanedKey = idempotencyKey?.trim();
  if (!cleanedKey) return null;

  const existingHistory = await prisma.investmentInstructionHistory.findUnique({
    where: { idempotencyKey: cleanedKey },
    select: {
      instructionId: true,
      actorUserId: true,
      actionType: true,
      changeRequestRef: true,
      versionNumber: true,
      effectiveDate: true,
    },
  });

  if (
    !existingHistory ||
    existingHistory.instructionId !== instructionId ||
    existingHistory.actorUserId !== user.id
  ) {
    return null;
  }

  const bundle = await loadWorkspaceBundle(instructionId, user, employeeContext, salaryStatus, now);
  if (!bundle.ok) return null;

  const actionType = normalizeActionType(existingHistory.actionType);
  if (actionType === 'CREATED') return null;

  const effectivePeriodLabel = formatWibPeriodLabel(existingHistory.effectiveDate.toISOString());
  const message =
    actionType === 'UPDATED'
      ? formatUpdateSuccessMessage(existingHistory.versionNumber)
      : actionType === 'PAUSED'
        ? formatPauseSuccessMessage(effectivePeriodLabel)
        : actionType === 'RESUMED'
          ? formatResumeSuccessMessage(effectivePeriodLabel)
          : formatCancelSuccessMessage(effectivePeriodLabel);

  return {
    ok: true,
    mode: 'idempotent_replay',
    actionType,
    changeRequestRef: existingHistory.changeRequestRef,
    instruction: bundle.workspace.instruction,
    workspace: bundle.workspace,
    message,
    effectivePeriodLabel,
    processingStatus: bundle.workspace.instruction.processingStatus,
  };
}

/**
 * 2. Memperbarui nominal/persentase dan/atau jadwal instruksi aktif (ACTIVE -> ACTIVE, version + 1).
 *    Mencatat snapshot sebelum & sesudah pada InvestmentInstructionHistory + AuditLog secara atomik.
 */
export async function updateOrcaStreamInstructionBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  requestMeta: ManageRequestMetadata = {},
  options: ManageServiceOptions = {}
): Promise<MutateOrcaStreamInstructionResult> {
  const now = options.now ?? new Date();

  const initialParse = updateOrcaStreamInstructionSchema.safeParse(rawPayload);
  if (!initialParse.success) {
    const structuralIssues = initialParse.error.issues.filter(
      (issue) =>
        issue.path[0] !== 'contributionAmountIdr' &&
        issue.path[0] !== 'contributionPercentageBps'
    );
    if (structuralIssues.length > 0) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: structuralIssues[0]?.message ?? 'Periksa kembali data perubahan instruksi Anda.',
        fieldErrors: toOrcaStreamManageFieldErrors(initialParse.error),
      };
    }
  }

  const rawInstructionId =
    rawPayload &&
    typeof rawPayload === 'object' &&
    'instructionId' in rawPayload &&
    typeof (rawPayload as { instructionId?: unknown }).instructionId === 'string'
      ? (rawPayload as { instructionId: string }).instructionId.trim()
      : '';

  const rawIdempotencyKey =
    rawPayload &&
    typeof rawPayload === 'object' &&
    'idempotencyKey' in rawPayload &&
    typeof (rawPayload as { idempotencyKey?: unknown }).idempotencyKey === 'string'
      ? (rawPayload as { idempotencyKey: string }).idempotencyKey.trim()
      : undefined;

  try {
    const access = await resolveEmployeeContext(sessionUser, now);
    if (!access.ok) {
      return { ok: false, code: access.code, message: access.message };
    }

    const { user, employeeContext, salaryStatus } = access;

    // EF-04: Deduplikasi permintaan berulang berdasarkan idempotencyKey.
    const replay = await checkIdempotentReplay(
      rawIdempotencyKey,
      rawInstructionId,
      user,
      employeeContext,
      salaryStatus,
      now
    );
    if (replay) return replay;

    const bundle = await loadWorkspaceBundle(
      rawInstructionId,
      user,
      employeeContext,
      salaryStatus,
      now
    );
    if (!bundle.ok) {
      return { ok: false, code: bundle.code, message: bundle.message };
    }

    const { row, workspace } = bundle;

    // AF-03 / AF-07 / status checks
    if (!workspace.capabilities.canUpdate) {
      const code =
        workspace.capabilities.lockReasonCode === 'CONSENT_INVALID'
          ? 'CONSENT_INVALID'
          : workspace.capabilities.lockReasonCode === 'PROGRAM_INACTIVE'
            ? 'PROGRAM_INACTIVE'
            : workspace.capabilities.lockReasonCode === 'PAUSED_MUST_RESUME_FIRST' ||
                workspace.capabilities.lockReasonCode === 'CANCELED_TERMINAL'
              ? 'INVALID_STATE_TRANSITION'
              : 'INSTRUCTION_LOCKED';
      return {
        ok: false,
        code,
        message: workspace.capabilities.lockMessage ?? M.af03ProcessingBanner,
        latestWorkspace: workspace,
      };
    }

    const rules = workspace.rules;
    const dynamicSchema = buildUpdateOrcaStreamInstructionSchema({
      allowNominalContribution: rules.allowNominalContribution,
      allowPercentageContribution: rules.allowPercentageContribution,
      minAmountIdr: rules.minAmountIdr,
      maxAmountIdr: rules.maxAmountIdr,
      minPercentageBps: rules.minPercentageBps,
      maxPercentageBps: rules.maxPercentageBps,
      allowedFrequencies: rules.allowedFrequencies,
    });

    const parsed = dynamicSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const hasMethodIssue = parsed.error.issues.some(
        (issue) => issue.path[0] === 'contributionType'
      );
      return {
        ok: false,
        code: hasMethodIssue ? 'METHOD_NOT_ALLOWED' : 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Periksa kembali nilai perubahan Anda.',
        fieldErrors: toOrcaStreamManageFieldErrors(parsed.error),
      };
    }

    const input = parsed.data;

    if (row.version !== input.expectedVersion) {
      return {
        ok: false,
        code: 'VERSION_CONFLICT',
        message: 'Instruksi Anda telah diperbarui di sesi lain. Mohon tinjau data terbaru.',
        latestWorkspace: workspace,
      };
    }

    // Validasi produk minimum bila NOMINAL
    if (
      input.contributionType === 'NOMINAL' &&
      workspace.productMinimumInvestmentIdr !== null &&
      (input.contributionAmountIdr ?? 0) < workspace.productMinimumInvestmentIdr
    ) {
      const minText = formatRupiah(workspace.productMinimumInvestmentIdr);
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: `Nominal kontribusi untuk ${row.productNameSnapshot} minimal ${minText}. Instruksi lama Anda tetap berlaku.`,
        fieldErrors: {
          contributionAmountIdr: `Nominal minimal untuk produk ini adalah ${minText}. Instruksi lama Anda tetap berlaku.`,
        },
      };
    }

    // EF-01: Validasi data gaji resmi bila PERSENTASE
    if (input.contributionType === 'PERSENTASE' && salaryStatus.status !== 'available') {
      return {
        ok: false,
        code: 'SALARY_DATA_UNAVAILABLE',
        message: C.ef01Banner,
        fieldErrors: {
          contributionPercentageBps: C.ef01Banner,
        },
        latestWorkspace: workspace,
      };
    }

    const normalizedAmountIdr =
      input.contributionType === 'NOMINAL' ? input.contributionAmountIdr ?? null : null;
    const normalizedPercentageBps =
      input.contributionType === 'PERSENTASE' ? input.contributionPercentageBps ?? null : null;

    // Pastikan memang ada perubahan dari konfigurasi saat ini
    const hasChanged =
      workspace.instruction.contributionType !== input.contributionType ||
      workspace.instruction.contributionAmountIdr !== normalizedAmountIdr ||
      workspace.instruction.contributionPercentageBps !== normalizedPercentageBps ||
      workspace.instruction.scheduleFrequency !== input.scheduleFrequency ||
      workspace.instruction.scheduleDayOfMonth !== input.scheduleDayOfMonth;

    if (!hasChanged) {
      return {
        ok: false,
        code: 'NO_CHANGES_DETECTED',
        message: 'Belum ada perubahan pada kontribusi atau jadwal instruksi Anda.',
      };
    }

    // AF-05 & EF-05: Hitung periode efektif sesuai payroll cut-off terbaru di server.
    const schedule = computeManageCutoffSchedule(
      input.scheduleFrequency,
      input.scheduleDayOfMonth,
      rules.payrollCutoffLeadDays,
      now
    );

    const expectedDayKey = getManageWibCalendarDayKey(new Date(input.expectedEffectiveDate));
    const computedDayKey = getManageWibCalendarDayKey(new Date(schedule.effectiveDateIso));

    if (expectedDayKey !== computedDayKey) {
      return {
        ok: false,
        code: 'CUTOFF_CHANGED',
        message: M.ef05ModalBody,
        latestWorkspace: workspace,
        refreshedSchedule: schedule,
      };
    }

    const nextVersion = row.version + 1;
    const changeRequestRef = generateChangeRequestRef(now);
    const nextProcessingStatus: InstructionProcessingStatus =
      workspace.hasConnectedPayrollIntegration
        ? 'PENDING_PROCESSING'
        : 'UNCONFIRMED_INTEGRATION';
    const requestStatus: InstructionRequestStatus = workspace.hasConnectedPayrollIntegration
      ? 'SUBMITTED'
      : 'PENDING_CONFIRMATION';

    const estimatedAmountFromSalaryIdr =
      input.contributionType === 'PERSENTASE' &&
      salaryStatus.baseSalaryIdr !== null &&
      normalizedPercentageBps !== null
        ? Math.round((salaryStatus.baseSalaryIdr * normalizedPercentageBps) / 10_000)
        : null;

    const prevSnapshot = workspace.instruction.configSnapshot;
    const nextSnapshot: OrcaStreamConfigSnapshot = {
      referenceCode: row.referenceCode,
      productId: row.productId,
      productCode: workspace.instruction.productCode ?? prevSnapshot?.productCode ?? '',
      productSlug: workspace.instruction.productSlug ?? prevSnapshot?.productSlug ?? '',
      productName: row.productNameSnapshot,
      partnerName: row.investmentProcessorSnapshot,
      consentId: workspace.activeConsent?.id ?? row.consentId,
      consentTermsVersion: workspace.activeConsent?.termsVersion ?? row.termsVersionSnapshot,
      programTermId: rules.programTermId,
      termsVersion: rules.termsVersion,
      contributionType: input.contributionType,
      contributionAmountIdr: normalizedAmountIdr,
      contributionPercentageBps: normalizedPercentageBps,
      estimatedAmountFromSalaryIdr,
      scheduleFrequency: input.scheduleFrequency,
      scheduleDayOfMonth: input.scheduleDayOfMonth,
      cutoffDate: schedule.cutoffDateIso,
      effectiveDate: schedule.effectiveDateIso,
      payrollProcessorName: row.payrollProcessorSnapshot,
      investmentProcessorName: row.investmentProcessorSnapshot,
      rulesSnapshot: {
        minAmountIdr: rules.minAmountIdr,
        maxAmountIdr: rules.maxAmountIdr,
        minPercentageBps: rules.minPercentageBps,
        maxPercentageBps: rules.maxPercentageBps,
        payrollExecutionDay: rules.payrollExecutionDay,
        payrollCutoffLeadDays: rules.payrollCutoffLeadDays,
      },
    };

    const nextSnapshotJson = JSON.stringify(nextSnapshot);
    const cleanedReason = input.reason?.trim() || null;

    await prisma.$transaction(async (tx) => {
      await tx.investmentInstruction.update({
        where: { id: row.id },
        data: {
          programTermId: rules.programTermId,
          termsVersionSnapshot: rules.termsVersion,
          contributionType: input.contributionType,
          contributionAmountIdr: normalizedAmountIdr,
          contributionPercentageBps: normalizedPercentageBps,
          scheduleFrequency: input.scheduleFrequency,
          scheduleDayOfMonth: input.scheduleDayOfMonth,
          cutoffDate: new Date(schedule.cutoffDateIso),
          effectiveDate: new Date(schedule.effectiveDateIso),
          nextExecutionDate: new Date(schedule.nextExecutionDateIso),
          processingStatus: nextProcessingStatus,
          version: nextVersion,
          configSnapshotJson: nextSnapshotJson,
          statusReason: cleanedReason,
        },
      });

      await tx.investmentInstructionHistory.create({
        data: {
          instructionId: row.id,
          actorUserId: user.id,
          companyId: row.companyId,
          changeRequestRef,
          actionType: 'UPDATED',
          versionNumber: nextVersion,
          previousStatus: 'ACTIVE',
          newStatus: 'ACTIVE',
          requestStatus,
          previousSnapshotJson: row.configSnapshotJson,
          newSnapshotJson: nextSnapshotJson,
          effectiveDate: new Date(schedule.effectiveDateIso),
          cutoffDate: new Date(schedule.cutoffDateIso),
          reason: cleanedReason,
          idempotencyKey: input.idempotencyKey ?? null,
          ipAddress: requestMeta.ipAddress?.slice(0, 128) ?? null,
          userAgent: requestMeta.userAgent?.slice(0, 512) ?? null,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: row.companyId,
          action: ORCA_STREAM_AUDIT_ACTIONS.updated,
          entityType: 'investment_instruction',
          entityId: row.id,
          metadata: {
            referenceCode: row.referenceCode,
            changeRequestRef,
            previousVersion: row.version,
            newVersion: nextVersion,
            previousContribution: formatOrcaStreamContribution(
              workspace.instruction.contributionType,
              workspace.instruction.contributionAmountIdr,
              workspace.instruction.contributionPercentageBps
            ),
            newContribution: formatOrcaStreamContribution(
              input.contributionType,
              normalizedAmountIdr,
              normalizedPercentageBps
            ),
            previousSchedule: {
              frequency: workspace.instruction.scheduleFrequency,
              dayOfMonth: workspace.instruction.scheduleDayOfMonth,
            },
            newSchedule: {
              frequency: input.scheduleFrequency,
              dayOfMonth: input.scheduleDayOfMonth,
            },
            effectiveDate: schedule.effectiveDateIso,
            cutoffDate: schedule.cutoffDateIso,
            isPastCutoff: schedule.isCurrentPeriodPastCutoff,
            processingStatus: nextProcessingStatus,
            requestStatus,
          },
          ipAddress: requestMeta.ipAddress ?? null,
          userAgent: requestMeta.userAgent ?? null,
        },
        tx
      );
    });

    const refreshedBundle = await loadWorkspaceBundle(
      row.id,
      user,
      employeeContext,
      salaryStatus,
      now
    );

    if (!refreshedBundle.ok) {
      return { ok: false, code: 'SAVE_FAILED', message: M.ef02SaveBanner };
    }

    return {
      ok: true,
      mode: 'applied',
      actionType: 'UPDATED',
      changeRequestRef,
      instruction: refreshedBundle.workspace.instruction,
      workspace: refreshedBundle.workspace,
      message: formatUpdateSuccessMessage(nextVersion),
      effectivePeriodLabel: schedule.effectivePeriodLabel,
      processingStatus: nextProcessingStatus,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return {
        ok: false,
        code: 'SAVE_FAILED',
        message: M.submittingHint,
      };
    }
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: M.ef02SaveBanner,
    };
  }
}

/**
 * 3. Menonaktifkan sementara instruksi aktif (ACTIVE -> PAUSED, version + 1).
 *    Menghentikan periode mendatang sesuai cut-off tanpa membatalkan proses berjalan (EF-06).
 */
export async function pauseOrcaStreamInstructionBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  requestMeta: ManageRequestMetadata = {},
  options: ManageServiceOptions = {}
): Promise<MutateOrcaStreamInstructionResult> {
  const now = options.now ?? new Date();

  const parsed = pauseOrcaStreamInstructionSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Lengkapi alasan dan konfirmasi penonaktifan.',
      fieldErrors: toOrcaStreamManageFieldErrors(parsed.error),
    };
  }

  const input = parsed.data;

  try {
    const access = await resolveEmployeeContext(sessionUser, now);
    if (!access.ok) {
      return { ok: false, code: access.code, message: access.message };
    }

    const { user, employeeContext, salaryStatus } = access;

    const replay = await checkIdempotentReplay(
      input.idempotencyKey,
      input.instructionId,
      user,
      employeeContext,
      salaryStatus,
      now
    );
    if (replay) return replay;

    const bundle = await loadWorkspaceBundle(
      input.instructionId,
      user,
      employeeContext,
      salaryStatus,
      now
    );
    if (!bundle.ok) {
      return { ok: false, code: bundle.code, message: bundle.message };
    }

    const { row, workspace } = bundle;

    if (!workspace.capabilities.canPause) {
      const code =
        workspace.capabilities.lockReasonCode === 'PROCESSING_LOCKED'
          ? 'INSTRUCTION_LOCKED'
          : 'INVALID_STATE_TRANSITION';
      return {
        ok: false,
        code,
        message:
          workspace.instruction.status === 'PAUSED'
            ? 'Instruksi ini sudah dalam status nonaktif sementara.'
            : workspace.capabilities.lockMessage ?? M.af03ProcessingBanner,
        latestWorkspace: workspace,
      };
    }

    if (row.version !== input.expectedVersion) {
      return {
        ok: false,
        code: 'VERSION_CONFLICT',
        message: 'Instruksi Anda telah diperbarui di sesi lain. Mohon tinjau data terbaru.',
        latestWorkspace: workspace,
      };
    }

    const schedule = computeManageCutoffSchedule(
      workspace.instruction.scheduleFrequency,
      workspace.instruction.scheduleDayOfMonth,
      workspace.rules.payrollCutoffLeadDays,
      now
    );

    if (
      getManageWibCalendarDayKey(new Date(input.expectedEffectiveDate)) !==
      getManageWibCalendarDayKey(new Date(schedule.effectiveDateIso))
    ) {
      return {
        ok: false,
        code: 'CUTOFF_CHANGED',
        message: M.ef05ModalBody,
        latestWorkspace: workspace,
        refreshedSchedule: schedule,
      };
    }

    const nextVersion = row.version + 1;
    const changeRequestRef = generateChangeRequestRef(now);
    const reasonText = composeReasonText(PAUSE_REASON_LABELS[input.reasonCategory], input.reasonNote);
    const nextProcessingStatus: InstructionProcessingStatus =
      workspace.hasConnectedPayrollIntegration
        ? 'PENDING_PROCESSING'
        : 'UNCONFIRMED_INTEGRATION';
    const requestStatus: InstructionRequestStatus = workspace.hasConnectedPayrollIntegration
      ? 'SUBMITTED'
      : 'PENDING_CONFIRMATION';

    await prisma.$transaction(async (tx) => {
      await tx.investmentInstruction.update({
        where: { id: row.id },
        data: {
          status: 'PAUSED',
          processingStatus: nextProcessingStatus,
          version: nextVersion,
          pausedAt: now,
          nextExecutionDate: null,
          cutoffDate: new Date(schedule.cutoffDateIso),
          effectiveDate: new Date(schedule.effectiveDateIso),
          statusReason: reasonText,
        },
      });

      await tx.investmentInstructionHistory.create({
        data: {
          instructionId: row.id,
          actorUserId: user.id,
          companyId: row.companyId,
          changeRequestRef,
          actionType: 'PAUSED',
          versionNumber: nextVersion,
          previousStatus: 'ACTIVE',
          newStatus: 'PAUSED',
          requestStatus,
          previousSnapshotJson: row.configSnapshotJson,
          newSnapshotJson: row.configSnapshotJson,
          effectiveDate: new Date(schedule.effectiveDateIso),
          cutoffDate: new Date(schedule.cutoffDateIso),
          reason: reasonText,
          idempotencyKey: input.idempotencyKey ?? null,
          ipAddress: requestMeta.ipAddress?.slice(0, 128) ?? null,
          userAgent: requestMeta.userAgent?.slice(0, 512) ?? null,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: row.companyId,
          action: ORCA_STREAM_AUDIT_ACTIONS.paused,
          entityType: 'investment_instruction',
          entityId: row.id,
          metadata: {
            referenceCode: row.referenceCode,
            changeRequestRef,
            previousVersion: row.version,
            newVersion: nextVersion,
            previousStatus: 'ACTIVE',
            newStatus: 'PAUSED',
            reasonCategory: input.reasonCategory,
            reason: reasonText,
            effectiveDate: schedule.effectiveDateIso,
            cutoffDate: schedule.cutoffDateIso,
            processingStatus: nextProcessingStatus,
            requestStatus,
          },
          ipAddress: requestMeta.ipAddress ?? null,
          userAgent: requestMeta.userAgent ?? null,
        },
        tx
      );
    });

    const refreshedBundle = await loadWorkspaceBundle(
      row.id,
      user,
      employeeContext,
      salaryStatus,
      now
    );

    if (!refreshedBundle.ok) {
      return { ok: false, code: 'SAVE_FAILED', message: M.ef02SaveBanner };
    }

    return {
      ok: true,
      mode: 'applied',
      actionType: 'PAUSED',
      changeRequestRef,
      instruction: refreshedBundle.workspace.instruction,
      workspace: refreshedBundle.workspace,
      message: formatPauseSuccessMessage(schedule.effectivePeriodLabel),
      effectivePeriodLabel: schedule.effectivePeriodLabel,
      processingStatus: nextProcessingStatus,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: false, code: 'SAVE_FAILED', message: M.submittingHint };
    }
    return { ok: false, code: 'SAVE_FAILED', message: M.ef02SaveBanner };
  }
}

/**
 * 4. Mengaktifkan kembali instruksi yang sedang dijeda (PAUSED -> ACTIVE, version + 1).
 *    Wajib memvalidasi ulang keaktifan program, persetujuan PB-16, kelayakan produk, & data gaji bila PERSENTASE.
 */
export async function resumeOrcaStreamInstructionBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  requestMeta: ManageRequestMetadata = {},
  options: ManageServiceOptions = {}
): Promise<MutateOrcaStreamInstructionResult> {
  const now = options.now ?? new Date();

  const parsed = resumeOrcaStreamInstructionSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Permintaan aktivasi kembali tidak valid.',
      fieldErrors: toOrcaStreamManageFieldErrors(parsed.error),
    };
  }

  const input = parsed.data;

  try {
    const access = await resolveEmployeeContext(sessionUser, now);
    if (!access.ok) {
      return { ok: false, code: access.code, message: access.message };
    }

    const { user, employeeContext, salaryStatus } = access;

    const replay = await checkIdempotentReplay(
      input.idempotencyKey,
      input.instructionId,
      user,
      employeeContext,
      salaryStatus,
      now
    );
    if (replay) return replay;

    const bundle = await loadWorkspaceBundle(
      input.instructionId,
      user,
      employeeContext,
      salaryStatus,
      now
    );
    if (!bundle.ok) {
      return { ok: false, code: bundle.code, message: bundle.message };
    }

    const { row, workspace } = bundle;

    if (!workspace.capabilities.canResume) {
      const code =
        workspace.capabilities.lockReasonCode === 'CONSENT_INVALID'
          ? 'CONSENT_INVALID'
          : workspace.capabilities.lockReasonCode === 'PROGRAM_INACTIVE'
            ? 'PROGRAM_INACTIVE'
            : workspace.capabilities.lockReasonCode === 'PROCESSING_LOCKED'
              ? 'INSTRUCTION_LOCKED'
              : 'INVALID_STATE_TRANSITION';
      return {
        ok: false,
        code,
        message:
          workspace.instruction.status === 'ACTIVE'
            ? 'Instruksi ini sudah aktif.'
            : workspace.capabilities.lockMessage ?? M.af03ProcessingBanner,
        latestWorkspace: workspace,
      };
    }

    if (!workspace.productIsEligible) {
      return {
        ok: false,
        code: 'PRODUCT_UNAVAILABLE',
        message: C.af05ProductError,
        latestWorkspace: workspace,
      };
    }

    if (
      workspace.instruction.contributionType === 'PERSENTASE' &&
      salaryStatus.status !== 'available'
    ) {
      return {
        ok: false,
        code: 'SALARY_DATA_UNAVAILABLE',
        message: C.ef01Banner,
        latestWorkspace: workspace,
      };
    }

    if (row.version !== input.expectedVersion) {
      return {
        ok: false,
        code: 'VERSION_CONFLICT',
        message: 'Instruksi Anda telah diperbarui di sesi lain. Mohon tinjau data terbaru.',
        latestWorkspace: workspace,
      };
    }

    const schedule = computeManageCutoffSchedule(
      workspace.instruction.scheduleFrequency,
      workspace.instruction.scheduleDayOfMonth,
      workspace.rules.payrollCutoffLeadDays,
      now
    );

    if (
      getManageWibCalendarDayKey(new Date(input.expectedEffectiveDate)) !==
      getManageWibCalendarDayKey(new Date(schedule.effectiveDateIso))
    ) {
      return {
        ok: false,
        code: 'CUTOFF_CHANGED',
        message: M.ef05ModalBody,
        latestWorkspace: workspace,
        refreshedSchedule: schedule,
      };
    }

    const nextVersion = row.version + 1;
    const changeRequestRef = generateChangeRequestRef(now);
    const reasonText = input.reason?.trim() || 'Diaktifkan kembali oleh karyawan';
    const nextProcessingStatus: InstructionProcessingStatus =
      workspace.hasConnectedPayrollIntegration
        ? 'PENDING_PROCESSING'
        : 'UNCONFIRMED_INTEGRATION';
    const requestStatus: InstructionRequestStatus = workspace.hasConnectedPayrollIntegration
      ? 'SUBMITTED'
      : 'PENDING_CONFIRMATION';

    await prisma.$transaction(async (tx) => {
      await tx.investmentInstruction.update({
        where: { id: row.id },
        data: {
          status: 'ACTIVE',
          processingStatus: nextProcessingStatus,
          version: nextVersion,
          pausedAt: null,
          cutoffDate: new Date(schedule.cutoffDateIso),
          effectiveDate: new Date(schedule.effectiveDateIso),
          nextExecutionDate: new Date(schedule.nextExecutionDateIso),
          statusReason: reasonText,
        },
      });

      await tx.investmentInstructionHistory.create({
        data: {
          instructionId: row.id,
          actorUserId: user.id,
          companyId: row.companyId,
          changeRequestRef,
          actionType: 'RESUMED',
          versionNumber: nextVersion,
          previousStatus: 'PAUSED',
          newStatus: 'ACTIVE',
          requestStatus,
          previousSnapshotJson: row.configSnapshotJson,
          newSnapshotJson: row.configSnapshotJson,
          effectiveDate: new Date(schedule.effectiveDateIso),
          cutoffDate: new Date(schedule.cutoffDateIso),
          reason: reasonText,
          idempotencyKey: input.idempotencyKey ?? null,
          ipAddress: requestMeta.ipAddress?.slice(0, 128) ?? null,
          userAgent: requestMeta.userAgent?.slice(0, 512) ?? null,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: row.companyId,
          action: ORCA_STREAM_AUDIT_ACTIONS.resumed,
          entityType: 'investment_instruction',
          entityId: row.id,
          metadata: {
            referenceCode: row.referenceCode,
            changeRequestRef,
            previousVersion: row.version,
            newVersion: nextVersion,
            previousStatus: 'PAUSED',
            newStatus: 'ACTIVE',
            reason: reasonText,
            effectiveDate: schedule.effectiveDateIso,
            cutoffDate: schedule.cutoffDateIso,
            processingStatus: nextProcessingStatus,
            requestStatus,
          },
          ipAddress: requestMeta.ipAddress ?? null,
          userAgent: requestMeta.userAgent ?? null,
        },
        tx
      );
    });

    const refreshedBundle = await loadWorkspaceBundle(
      row.id,
      user,
      employeeContext,
      salaryStatus,
      now
    );

    if (!refreshedBundle.ok) {
      return { ok: false, code: 'SAVE_FAILED', message: M.ef02SaveBanner };
    }

    return {
      ok: true,
      mode: 'applied',
      actionType: 'RESUMED',
      changeRequestRef,
      instruction: refreshedBundle.workspace.instruction,
      workspace: refreshedBundle.workspace,
      message: formatResumeSuccessMessage(schedule.effectivePeriodLabel),
      effectivePeriodLabel: schedule.effectivePeriodLabel,
      processingStatus: nextProcessingStatus,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: false, code: 'SAVE_FAILED', message: M.submittingHint };
    }
    return { ok: false, code: 'SAVE_FAILED', message: M.ef02SaveBanner };
  }
}

/**
 * 5. Membatalkan instruksi secara permanen (ACTIVE | PAUSED -> CANCELED, version + 1).
 *    Status terminal: tidak dapat diubah atau diaktifkan kembali. Tidak membatalkan proses yang sudah berjalan.
 */
export async function cancelOrcaStreamInstructionBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  requestMeta: ManageRequestMetadata = {},
  options: ManageServiceOptions = {}
): Promise<MutateOrcaStreamInstructionResult> {
  const now = options.now ?? new Date();

  const parsed = cancelOrcaStreamInstructionSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Lengkapi alasan dan konfirmasi pembatalan permanen.',
      fieldErrors: toOrcaStreamManageFieldErrors(parsed.error),
    };
  }

  const input = parsed.data;

  try {
    const access = await resolveEmployeeContext(sessionUser, now);
    if (!access.ok) {
      return { ok: false, code: access.code, message: access.message };
    }

    const { user, employeeContext, salaryStatus } = access;

    const replay = await checkIdempotentReplay(
      input.idempotencyKey,
      input.instructionId,
      user,
      employeeContext,
      salaryStatus,
      now
    );
    if (replay) return replay;

    const bundle = await loadWorkspaceBundle(
      input.instructionId,
      user,
      employeeContext,
      salaryStatus,
      now
    );
    if (!bundle.ok) {
      return { ok: false, code: bundle.code, message: bundle.message };
    }

    const { row, workspace } = bundle;

    if (!workspace.capabilities.canCancel) {
      const code =
        workspace.capabilities.lockReasonCode === 'PROCESSING_LOCKED'
          ? 'INSTRUCTION_LOCKED'
          : 'INVALID_STATE_TRANSITION';
      return {
        ok: false,
        code,
        message: workspace.capabilities.lockMessage ?? M.af03CanceledBanner,
        latestWorkspace: workspace,
      };
    }

    if (row.version !== input.expectedVersion) {
      return {
        ok: false,
        code: 'VERSION_CONFLICT',
        message: 'Instruksi Anda telah diperbarui di sesi lain. Mohon tinjau data terbaru.',
        latestWorkspace: workspace,
      };
    }

    const schedule = computeManageCutoffSchedule(
      workspace.instruction.scheduleFrequency,
      workspace.instruction.scheduleDayOfMonth,
      workspace.rules.payrollCutoffLeadDays,
      now
    );

    if (
      getManageWibCalendarDayKey(new Date(input.expectedEffectiveDate)) !==
      getManageWibCalendarDayKey(new Date(schedule.effectiveDateIso))
    ) {
      return {
        ok: false,
        code: 'CUTOFF_CHANGED',
        message: M.ef05ModalBody,
        latestWorkspace: workspace,
        refreshedSchedule: schedule,
      };
    }

    const previousStatus = workspace.instruction.status;
    const nextVersion = row.version + 1;
    const changeRequestRef = generateChangeRequestRef(now);
    const reasonText = composeReasonText(
      CANCEL_REASON_LABELS[input.reasonCategory],
      input.reasonNote
    );
    const nextProcessingStatus: InstructionProcessingStatus =
      workspace.hasConnectedPayrollIntegration
        ? 'PENDING_PROCESSING'
        : 'UNCONFIRMED_INTEGRATION';
    const requestStatus: InstructionRequestStatus = workspace.hasConnectedPayrollIntegration
      ? 'SUBMITTED'
      : 'PENDING_CONFIRMATION';

    await prisma.$transaction(async (tx) => {
      await tx.investmentInstruction.update({
        where: { id: row.id },
        data: {
          status: 'CANCELED',
          processingStatus: nextProcessingStatus,
          version: nextVersion,
          canceledAt: now,
          nextExecutionDate: null,
          cutoffDate: new Date(schedule.cutoffDateIso),
          effectiveDate: new Date(schedule.effectiveDateIso),
          statusReason: reasonText,
        },
      });

      await tx.investmentInstructionHistory.create({
        data: {
          instructionId: row.id,
          actorUserId: user.id,
          companyId: row.companyId,
          changeRequestRef,
          actionType: 'CANCELED',
          versionNumber: nextVersion,
          previousStatus,
          newStatus: 'CANCELED',
          requestStatus,
          previousSnapshotJson: row.configSnapshotJson,
          newSnapshotJson: row.configSnapshotJson,
          effectiveDate: new Date(schedule.effectiveDateIso),
          cutoffDate: new Date(schedule.cutoffDateIso),
          reason: reasonText,
          idempotencyKey: input.idempotencyKey ?? null,
          ipAddress: requestMeta.ipAddress?.slice(0, 128) ?? null,
          userAgent: requestMeta.userAgent?.slice(0, 512) ?? null,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: row.companyId,
          action: ORCA_STREAM_AUDIT_ACTIONS.canceled,
          entityType: 'investment_instruction',
          entityId: row.id,
          metadata: {
            referenceCode: row.referenceCode,
            changeRequestRef,
            previousVersion: row.version,
            newVersion: nextVersion,
            previousStatus,
            newStatus: 'CANCELED',
            reasonCategory: input.reasonCategory,
            reason: reasonText,
            effectiveDate: schedule.effectiveDateIso,
            cutoffDate: schedule.cutoffDateIso,
            processingStatus: nextProcessingStatus,
            requestStatus,
          },
          ipAddress: requestMeta.ipAddress ?? null,
          userAgent: requestMeta.userAgent ?? null,
        },
        tx
      );
    });

    const refreshedBundle = await loadWorkspaceBundle(
      row.id,
      user,
      employeeContext,
      salaryStatus,
      now
    );

    if (!refreshedBundle.ok) {
      return { ok: false, code: 'SAVE_FAILED', message: M.ef02SaveBanner };
    }

    return {
      ok: true,
      mode: 'applied',
      actionType: 'CANCELED',
      changeRequestRef,
      instruction: refreshedBundle.workspace.instruction,
      workspace: refreshedBundle.workspace,
      message: formatCancelSuccessMessage(schedule.effectivePeriodLabel),
      effectivePeriodLabel: schedule.effectivePeriodLabel,
      processingStatus: nextProcessingStatus,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: false, code: 'SAVE_FAILED', message: M.submittingHint };
    }
    return { ok: false, code: 'SAVE_FAILED', message: M.ef02SaveBanner };
  }
}
