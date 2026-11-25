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
  computeOrcaStreamScheduleWindows,
  formatCutoffExceededMessage,
  formatInstructionSavedMessage,
  formatOrcaStreamContribution,
  ORCA_STREAM_AUDIT_ACTIONS,
  ORCA_STREAM_COPY as C,
  ORCA_STREAM_DEFAULT_CUTOFF_LEAD_DAYS,
  ORCA_STREAM_DEFAULT_EXECUTION_DAY,
  ORCA_STREAM_FREQUENCY_LABELS,
  ORCA_STREAM_HISTORY_ACTION_LABELS,
  ORCA_STREAM_SALARY_MAX_AGE_DAYS,
} from '../constants/orca-stream';
import { formatShortWibDate } from '../constants/rdpu-catalog';
import {
  buildCreateOrcaStreamInstructionSchema,
  createOrcaStreamInstructionSchema,
  toOrcaStreamFieldErrors,
} from '../schemas/orca-stream-schema';
import type {
  CreateOrcaStreamInstructionResult,
  InstructionContributionType,
  InstructionHistoryActionType,
  InstructionLifecycleStatus,
  InstructionProcessingStatus,
  InstructionRequestStatus,
  InstructionScheduleFrequency,
  LoadOrcaStreamWorkspaceResult,
  OrcaStreamConfigSnapshot,
  OrcaStreamEmployeeContext,
  OrcaStreamInstructionHistoryItem,
  OrcaStreamInstructionRecord,
  OrcaStreamProgramRules,
  OrcaStreamSalaryStatus,
  OrcaStreamWorkspaceData,
} from '../types/orca-stream';
import type {
  ContributionFrequency,
  ContributionType,
  ProgramConsentChoiceSnapshot,
  ProgramConsentRecord,
  ProgramConsentStatus,
} from '../types/program-consent';
import type {
  RdpuProductSummary,
  RdpuRiskLevel,
  RdpuSourceSyncStatus,
} from '../types/rdpu-catalog';
import { ensureProgramTermSeeded } from './program-term-seed';
import { ensureRdpuCatalogSeeded } from './rdpu-seed';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface OrcaStreamAuditMetadata {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface LoadOrcaStreamOptions {
  preselectedProductSlug?: string | null;
  skipAutoSeed?: boolean;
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

function normalizeInstructionContributionType(value: string): InstructionContributionType {
  return value === 'PERSENTASE' ? 'PERSENTASE' : 'NOMINAL';
}

function normalizeInstructionFrequency(value: string): InstructionScheduleFrequency {
  return value === 'BIWEEKLY' ? 'BIWEEKLY' : 'MONTHLY';
}

function normalizeInstructionStatus(value: string): InstructionLifecycleStatus {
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

function normalizeHistoryActionType(value: string): InstructionHistoryActionType {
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

function normalizeRiskLevel(value: string | null | undefined): RdpuRiskLevel | null {
  if (value === 'low' || value === 'moderate' || value === 'high') return value;
  return null;
}

function normalizeSyncStatus(value: string | null | undefined): RdpuSourceSyncStatus {
  if (value === 'stale' || value === 'sync_failed' || value === 'up_to_date') return value;
  return 'up_to_date';
}

function generateReferenceCode(prefix: 'ORS' | 'ORH', now: Date): string {
  const wibYear = new Date(now.getTime() + 7 * 60 * 60 * 1000).getUTCFullYear();
  const suffix = String(randomInt(100_000, 999_999));
  return `${prefix}-${wibYear}-${suffix}`;
}

function getWibCalendarDayKey(date: Date): number {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return wib.getUTCFullYear() * 10_000 + (wib.getUTCMonth() + 1) * 100 + wib.getUTCDate();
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

/**
 * Memvalidasi sesi, keaktifan akun, peran khusus karyawan (menolak admin perusahaan & individu),
 * serta mengambil status keanggotaan & program perusahaan (AF-01, AF-02).
 */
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
      message: C.af01Message,
      actionHref: '/login',
      actionLabel: C.af01Button,
    };
  }

  if (userRecord.accountStatus !== 'active' || !userRecord.emailVerified) {
    return {
      ok: false,
      code: 'INACTIVE_ACCOUNT',
      message: C.af01Message,
      actionHref: PROFILE_PATH,
      actionLabel: 'Lihat Profil Saya',
    };
  }

  if (userRecord.accountType === 'company_admin') {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: 'Akses Orca Stream hanya untuk karyawan peserta program.',
      reasonDetail: C.af02RoleAdminDetail,
      actionHref: PROFILE_PATH,
      actionLabel: 'Lihat Profil Saya',
    };
  }

  if (userRecord.accountType !== 'employee') {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: 'Akses Orca Stream hanya untuk karyawan peserta program.',
      reasonDetail: C.af02RoleIndividualDetail,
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

  let ineligibleReason: string | null = null;
  if (!membershipActive || !programActive) {
    ineligibleReason = C.af02Banner;
  }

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
      ineligibleReason,
    },
    salaryStatus: evaluateSalaryStatus(
      profile?.baseSalaryIdr ?? null,
      profile?.salarySyncedAt ?? null,
      now
    ),
  };
}

function mapProductRecord(row: {
  id: string;
  productCode: string;
  slug: string;
  name: string;
  summary: string | null;
  riskLevel: string | null;
  riskDisclosure: string | null;
  investmentManager: string | null;
  custodianBank: string | null;
  historicalReturn1YrBps: number | null;
  historicalReturnPeriod: string | null;
  historicalReturnAsOf: Date | null;
  managementFeeText: string | null;
  managementFeeBps: number | null;
  otherFeeText: string | null;
  minimumInvestmentIdr: number | null;
  prospectusSummary: string | null;
  prospectusUrl: string | null;
  sourceSyncStatus: string;
  sourceUpdatedAt: Date | null;
  lastSyncAttemptAt: Date | null;
  lastSyncErrorCode: string | null;
  partner: {
    id: string;
    code: string;
    name: string;
    licenseAuthority: string | null;
    licenseNumber: string | null;
    verifiedAt: Date | null;
  };
}): RdpuProductSummary {
  return {
    id: row.id,
    productCode: row.productCode,
    slug: row.slug,
    name: row.name,
    category: 'rdpu',
    summary: row.summary,
    riskLevel: normalizeRiskLevel(row.riskLevel),
    riskDisclosure: row.riskDisclosure,
    investmentManager: row.investmentManager,
    custodianBank: row.custodianBank,
    historicalReturn1YrBps: row.historicalReturn1YrBps,
    historicalReturnPeriod: row.historicalReturnPeriod,
    historicalReturnAsOf: row.historicalReturnAsOf ? row.historicalReturnAsOf.toISOString() : null,
    managementFeeText: row.managementFeeText,
    managementFeeBps: row.managementFeeBps,
    otherFeeText: row.otherFeeText,
    minimumInvestmentIdr: row.minimumInvestmentIdr,
    prospectusSummary: row.prospectusSummary,
    prospectusUrl: row.prospectusUrl,
    sourceSyncStatus: normalizeSyncStatus(row.sourceSyncStatus),
    sourceUpdatedAt: row.sourceUpdatedAt ? row.sourceUpdatedAt.toISOString() : null,
    lastSyncAttemptAt: row.lastSyncAttemptAt ? row.lastSyncAttemptAt.toISOString() : null,
    lastSyncErrorCode: row.lastSyncErrorCode,
    partner: {
      id: row.partner.id,
      code: row.partner.code,
      name: row.partner.name,
      licenseAuthority: row.partner.licenseAuthority,
      licenseNumber: row.partner.licenseNumber,
      verifiedAt: row.partner.verifiedAt ? row.partner.verifiedAt.toISOString() : null,
    },
  };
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

function mapConsentRecord(row: {
  id: string;
  userId: string;
  employeeProfileId: string;
  companyId: string;
  productId: string;
  programTermId: string;
  status: string;
  termsVersion: string;
  contributionType: string;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  frequency: string;
  productNameSnapshot: string;
  payrollProcessorSnapshot: string;
  investmentProcessorSnapshot: string;
  choiceSummaryJson: string;
  explicitAffirmation: boolean;
  consentedAt: Date;
  revokedAt: Date | null;
  revokeReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  product?: { productCode: string; slug: string } | null;
}): ProgramConsentRecord {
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

function parseConfigSnapshot(raw: string): OrcaStreamConfigSnapshot | null {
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

function summarizeHistoryEntry(
  actionType: InstructionHistoryActionType,
  snapshot: OrcaStreamConfigSnapshot | null,
  effectiveDateIso: string,
  reason: string | null
): string {
  const label = ORCA_STREAM_HISTORY_ACTION_LABELS[actionType];
  if (!snapshot) {
    return `${label} (efektif ${formatShortWibDate(effectiveDateIso)})`;
  }
  const valueText = formatOrcaStreamContribution(
    snapshot.contributionType,
    snapshot.contributionAmountIdr,
    snapshot.contributionPercentageBps
  );
  const freqLabel = ORCA_STREAM_FREQUENCY_LABELS[snapshot.scheduleFrequency];
  const base = `${label}: ${snapshot.productName} — ${valueText}, ${freqLabel}, efektif ${formatShortWibDate(effectiveDateIso)}`;
  return reason ? `${base} (${reason})` : base;
}

function mapInstructionRecord(row: {
  id: string;
  referenceCode: string;
  userId: string;
  employeeProfileId: string;
  companyId: string;
  consentId: string;
  productId: string;
  programTermId: string;
  contributionType: string;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  scheduleFrequency: string;
  scheduleDayOfMonth: number;
  cutoffDate: Date;
  effectiveDate: Date;
  nextExecutionDate: Date | null;
  status: string;
  processingStatus: string;
  version: number;
  productNameSnapshot: string;
  payrollProcessorSnapshot: string;
  investmentProcessorSnapshot: string;
  termsVersionSnapshot: string;
  configSnapshotJson: string;
  pausedAt: Date | null;
  canceledAt: Date | null;
  statusReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  product?: { productCode: string; slug: string } | null;
  histories?: {
    id: string;
    instructionId: string;
    changeRequestRef: string;
    actionType: string;
    versionNumber: number;
    previousStatus: string | null;
    newStatus: string;
    requestStatus: string;
    newSnapshotJson: string;
    effectiveDate: Date;
    cutoffDate: Date | null;
    reason: string | null;
    createdAt: Date;
  }[];
}): OrcaStreamInstructionRecord {
  const snapshot = parseConfigSnapshot(row.configSnapshotJson);
  const histories: OrcaStreamInstructionHistoryItem[] = (row.histories ?? []).map((item) => {
    const actionType = normalizeHistoryActionType(item.actionType);
    const entrySnapshot = parseConfigSnapshot(item.newSnapshotJson);
    const effectiveIso = item.effectiveDate.toISOString();
    return {
      id: item.id,
      instructionId: item.instructionId,
      changeRequestRef: item.changeRequestRef,
      actionType,
      versionNumber: item.versionNumber,
      previousStatus: item.previousStatus
        ? normalizeInstructionStatus(item.previousStatus)
        : null,
      newStatus: normalizeInstructionStatus(item.newStatus),
      requestStatus: normalizeRequestStatus(item.requestStatus),
      effectiveDate: effectiveIso,
      cutoffDate: item.cutoffDate ? item.cutoffDate.toISOString() : null,
      reason: item.reason,
      createdAt: item.createdAt.toISOString(),
      summary: summarizeHistoryEntry(actionType, entrySnapshot, effectiveIso, item.reason),
    };
  });

  return {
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
    contributionType: normalizeInstructionContributionType(row.contributionType),
    contributionAmountIdr: row.contributionAmountIdr,
    contributionPercentageBps: row.contributionPercentageBps,
    scheduleFrequency: normalizeInstructionFrequency(row.scheduleFrequency),
    scheduleDayOfMonth: row.scheduleDayOfMonth,
    cutoffDate: row.cutoffDate.toISOString(),
    effectiveDate: row.effectiveDate.toISOString(),
    nextExecutionDate: row.nextExecutionDate ? row.nextExecutionDate.toISOString() : null,
    status: normalizeInstructionStatus(row.status),
    processingStatus: normalizeProcessingStatus(row.processingStatus),
    version: row.version,
    payrollProcessorName: row.payrollProcessorSnapshot,
    investmentProcessorName: row.investmentProcessorSnapshot,
    pausedAt: row.pausedAt ? row.pausedAt.toISOString() : null,
    canceledAt: row.canceledAt ? row.canceledAt.toISOString() : null,
    statusReason: row.statusReason,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    configSnapshot: snapshot,
    histories,
  };
}

async function findActiveProgramRules(
  companyId: string | null,
  companyName: string | null,
  now: Date
): Promise<OrcaStreamProgramRules | null> {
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

  const term =
    companyTerm ??
    (await prisma.investmentProgramTerm.findFirst({
      where: { ...baseWhere, companyId: null },
      orderBy: [{ effectiveFrom: 'desc' }, { createdAt: 'desc' }],
    }));

  if (!term) {
    return null;
  }

  return {
    programTermId: term.id,
    termsVersion: term.version,
    allowNominalContribution: term.allowNominalContribution,
    allowPercentageContribution: term.allowPercentageContribution,
    minAmountIdr: term.minAmountIdr,
    maxAmountIdr: term.maxAmountIdr,
    minPercentageBps: term.minPercentageBps,
    maxPercentageBps: term.maxPercentageBps,
    allowedFrequencies: ['MONTHLY', 'BIWEEKLY'],
    payrollExecutionDay: term.payrollExecutionDay,
    payrollCutoffLeadDays: term.payrollCutoffLeadDays,
    payrollProcessorName: term.companyId
      ? term.payrollProcessorName
      : companyName
        ? `${companyName} (payroll)`
        : term.payrollProcessorName,
    investmentProcessorName: term.investmentProcessorName,
  };
}

async function loadEligibleRdpuProducts(): Promise<RdpuProductSummary[]> {
  const rows = await prisma.investmentProduct.findMany({
    where: {
      category: 'rdpu',
      isMvpEligible: true,
      status: 'active',
      availableForEmployee: true,
      partner: {
        verificationStatus: 'verified',
        isActive: true,
      },
    },
    include: {
      partner: {
        select: {
          id: true,
          code: true,
          name: true,
          licenseAuthority: true,
          licenseNumber: true,
          verifiedAt: true,
        },
      },
    },
    orderBy: [{ name: 'asc' }],
  });

  return rows.map(mapProductRecord);
}

/**
 * Memeriksa persetujuan eksplisit PB-16 yang valid & masih aktif di sisi server.
 */
async function findValidActiveProgramConsent(
  userId: string,
  companyId: string,
  now: Date
): Promise<ProgramConsentRecord | null> {
  const consentRow = await prisma.investmentProgramConsent.findFirst({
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

  return consentRow ? mapConsentRecord(consentRow) : null;
}

async function buildOrcaStreamWorkspace(
  user: AuthSessionUser,
  employeeContext: OrcaStreamEmployeeContext,
  salaryStatus: OrcaStreamSalaryStatus,
  options: { preselectedProductSlug?: string | null; now: Date }
): Promise<OrcaStreamWorkspaceData> {
  const { now, preselectedProductSlug } = options;

  const [rules, products, activeConsent, connectedIntegrationCount, instructionRows] =
    await Promise.all([
      findActiveProgramRules(employeeContext.companyId, employeeContext.companyName, now),
      loadEligibleRdpuProducts(),
      employeeContext.companyId
        ? findValidActiveProgramConsent(user.id, employeeContext.companyId, now)
        : Promise.resolve(null),
      employeeContext.companyId
        ? prisma.hrisPayrollIntegration.count({
            where: {
              companyId: employeeContext.companyId,
              environment: 'sandbox',
              status: 'connected',
            },
          })
        : Promise.resolve(0),
      prisma.investmentInstruction.findMany({
        where: {
          userId: user.id,
          ...(employeeContext.companyId ? { companyId: employeeContext.companyId } : {}),
        },
        include: {
          product: {
            select: {
              productCode: true,
              slug: true,
            },
          },
          histories: {
            orderBy: [{ createdAt: 'desc' }],
            take: 15,
          },
        },
        orderBy: [{ createdAt: 'desc' }],
        take: 25,
      }),
    ]);

  const scheduleWindows = computeOrcaStreamScheduleWindows(
    rules?.payrollExecutionDay ?? ORCA_STREAM_DEFAULT_EXECUTION_DAY,
    rules?.payrollCutoffLeadDays ?? ORCA_STREAM_DEFAULT_CUTOFF_LEAD_DAYS,
    now
  );

  const normalizedSlug = preselectedProductSlug?.trim().toLowerCase() || null;
  const matchedBySlug = normalizedSlug
    ? products.find((item) => item.slug.toLowerCase() === normalizedSlug) ?? null
    : null;
  const matchedByConsent =
    activeConsent && products.some((item) => item.id === activeConsent.productId)
      ? activeConsent.productId
      : null;

  return {
    user,
    employeeContext,
    activeConsent,
    rules,
    products,
    preselectedProductId: matchedBySlug?.id ?? matchedByConsent ?? null,
    salaryStatus,
    scheduleWindows,
    hasConnectedPayrollIntegration: connectedIntegrationCount > 0,
    instructions: instructionRows.map(mapInstructionRecord),
    fetchedAt: now.toISOString(),
  };
}

/**
 * 1. Memuat ruang kerja pengaturan Orca Stream (PB-17) beserta daftar instruksi tersimpan & riwayatnya.
 */
export async function getOrcaStreamWorkspaceBySession(
  sessionUser: AuthSessionUser,
  options: LoadOrcaStreamOptions = {}
): Promise<LoadOrcaStreamWorkspaceResult> {
  const now = options.now ?? new Date();

  try {
    const access = await resolveEmployeeContext(sessionUser, now);
    if (!access.ok) {
      return access;
    }

    if (!options.skipAutoSeed) {
      await Promise.all([ensureRdpuCatalogSeeded(prisma), ensureProgramTermSeeded(prisma)]);
    }

    const data = await buildOrcaStreamWorkspace(
      access.user,
      access.employeeContext,
      access.salaryStatus,
      {
        preselectedProductSlug: options.preselectedProductSlug,
        now,
      }
    );

    return { ok: true, data };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef02Banner,
      };
    }

    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.ef02Banner,
    };
  }
}

/**
 * 2. Menyimpan instruksi investasi berkala (Orca Stream — PB-17) secara atomik bersama
 *    entri riwayat awal (`InvestmentInstructionHistory`) dan jejak audit (`AuditLog`).
 *
 * Validasi wajib di sisi server:
 * - Sesi & akun aktif khusus peran `employee` (AF-01, admin dilarang mengatur atas nama karyawan).
 * - Keanggotaan karyawan & program perusahaan aktif (AF-02).
 * - Persetujuan eksplisit PB-16 aktif, belum dicabut/kedaluwarsa, cocok dengan konteks (AF-03, AF-04).
 * - Produk RDPU MVP eligible aktif dari partner berizin terverifikasi (AF-05).
 * - Metode kontribusi diizinkan & nilai dalam batas program + minimum produk (AF-06, AF-07).
 * - Data gaji resmi tersedia & mutakhir bila metode `PERSENTASE` (EF-01, tidak menebak gaji).
 * - Tanggal efektif belum melewati batas cut-off (AF-08).
 * - Deteksi perubahan aturan program (EF-03), deduplikasi idempotensi (EF-05), & status jujur (EF-04).
 */
export async function createOrcaStreamInstructionBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  requestMeta: OrcaStreamAuditMetadata = {},
  options: { now?: Date } = {}
): Promise<CreateOrcaStreamInstructionResult> {
  const now = options.now ?? new Date();

  const initialParse = createOrcaStreamInstructionSchema.safeParse(rawPayload);
  // Cek struktur dasar dulu (tanpa langsung gagal bila batas program perusahaan berbeda dari default).
  if (!initialParse.success) {
    // Jika hanya error batas nilai, lanjutkan ke validasi dinamis setelah aturan program dimuat;
    // namun jika struktur wajib dasar (productId/contributionType/consentId/scheduleFrequency) tidak valid, tolak segera.
    const structuralIssues = initialParse.error.issues.filter(
      (issue) =>
        issue.path[0] !== 'contributionAmountIdr' &&
        issue.path[0] !== 'contributionPercentageBps'
    );
    if (structuralIssues.length > 0) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: structuralIssues[0]?.message ?? 'Periksa kembali pengaturan instruksi Anda.',
        fieldErrors: toOrcaStreamFieldErrors(initialParse.error),
      };
    }
  }

  try {
    const access = await resolveEmployeeContext(sessionUser, now);
    if (!access.ok) {
      return {
        ok: false,
        code: access.code,
        message: access.message,
      };
    }

    const { user, employeeContext, salaryStatus } = access;

    // AF-02: Keanggotaan karyawan dan program perusahaan harus aktif.
    if (
      !employeeContext.membershipActive ||
      !employeeContext.programActive ||
      !employeeContext.employeeProfileId ||
      !employeeContext.companyId
    ) {
      return {
        ok: false,
        code: 'PROGRAM_INACTIVE',
        message: C.af02Banner,
      };
    }

    const workspace = await buildOrcaStreamWorkspace(user, employeeContext, salaryStatus, {
      now,
    });

    // EF-05: Cek idempotencyKey terlebih dahulu agar kirim berulang tidak membuat instruksi ganda.
    const candidateKey =
      rawPayload &&
      typeof rawPayload === 'object' &&
      'idempotencyKey' in rawPayload &&
      typeof (rawPayload as { idempotencyKey?: unknown }).idempotencyKey === 'string'
        ? (rawPayload as { idempotencyKey: string }).idempotencyKey.trim()
        : null;

    if (candidateKey) {
      const existingByKey = await prisma.investmentInstruction.findUnique({
        where: { idempotencyKey: candidateKey },
        include: {
          product: { select: { productCode: true, slug: true } },
          histories: { orderBy: [{ createdAt: 'desc' }], take: 15 },
        },
      });

      if (existingByKey && existingByKey.userId === user.id) {
        const mapped = mapInstructionRecord(existingByKey);
        return {
          ok: true,
          mode: 'idempotent_replay',
          instruction: mapped,
          workspace,
          message: formatInstructionSavedMessage(mapped.referenceCode),
        };
      }
    }

    // AF-03 / AF-04: Validasi wajib persetujuan eksplisit PB-16 yang masih aktif di server.
    const submittedConsentId =
      rawPayload &&
      typeof rawPayload === 'object' &&
      'consentId' in rawPayload &&
      typeof (rawPayload as { consentId?: unknown }).consentId === 'string'
        ? (rawPayload as { consentId: string }).consentId.trim()
        : '';

    if (!workspace.activeConsent) {
      // Bedakan apakah karyawan sebelumnya pernah menyetujui lalu dicabut/kedaluwarsa (AF-04) atau belum pernah (AF-03).
      const hadSubmittedConsent = submittedConsentId
        ? await prisma.investmentProgramConsent.findFirst({
            where: {
              id: submittedConsentId,
              userId: user.id,
              companyId: employeeContext.companyId,
            },
            select: { id: true, status: true },
          })
        : null;

      if (hadSubmittedConsent) {
        return {
          ok: false,
          code: 'CONSENT_REVOKED_OR_EXPIRED',
          message: C.af04ModalBody,
          latestWorkspace: workspace,
        };
      }

      return {
        ok: false,
        code: 'CONSENT_REQUIRED',
        message: C.af03Banner,
        latestWorkspace: workspace,
      };
    }

    if (submittedConsentId && workspace.activeConsent.id !== submittedConsentId) {
      return {
        ok: false,
        code: 'CONSENT_REVOKED_OR_EXPIRED',
        message: C.af04ModalBody,
        latestWorkspace: workspace,
      };
    }

    // EF-03: Validasi ketersediaan & kecocokan aturan program terbaru.
    if (!workspace.rules) {
      return {
        ok: false,
        code: 'RULES_CHANGED',
        message: C.ef03ModalBody,
        latestWorkspace: workspace,
      };
    }

    const rules = workspace.rules;

    // Validasi penuh Zod dengan batas konfigurasi program aktif.
    const dynamicSchema = buildCreateOrcaStreamInstructionSchema({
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
        message:
          parsed.error.issues[0]?.message ?? 'Periksa kembali nilai dan pengaturan instruksi Anda.',
        fieldErrors: toOrcaStreamFieldErrors(parsed.error),
      };
    }

    const input = parsed.data;

    // EF-03: Pastikan aturan program tidak berubah di tengah proses pengisian.
    if (
      input.programTermId !== rules.programTermId ||
      input.termsVersion !== rules.termsVersion
    ) {
      return {
        ok: false,
        code: 'RULES_CHANGED',
        message: C.ef03ModalBody,
        latestWorkspace: workspace,
      };
    }

    // AF-05: Validasi produk RDPU tersedia dan eligible untuk karyawan.
    const selectedProduct = workspace.products.find((item) => item.id === input.productId);
    if (!selectedProduct) {
      return {
        ok: false,
        code: 'PRODUCT_UNAVAILABLE',
        message: C.af05ProductError,
        fieldErrors: {
          productId: C.af05ProductError,
        },
        latestWorkspace: workspace,
      };
    }

    // Validasi minimum investasi produk RDPU terpilih bila metode NOMINAL.
    if (
      input.contributionType === 'NOMINAL' &&
      selectedProduct.minimumInvestmentIdr !== null &&
      (input.contributionAmountIdr ?? 0) < selectedProduct.minimumInvestmentIdr
    ) {
      const minText = formatRupiah(selectedProduct.minimumInvestmentIdr);
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: `Nominal kontribusi untuk ${selectedProduct.name} minimal ${minText}.`,
        fieldErrors: {
          contributionAmountIdr: `Nominal minimal untuk produk ini adalah ${minText}.`,
        },
      };
    }

    // EF-01: Jika metode PERSENTASE, data gaji resmi wajib tersedia & mutakhir (tidak boleh menebak gaji).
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

    // AF-08: Validasi jadwal & batas pengajuan (payroll cut-off).
    const activeWindow = workspace.scheduleWindows[input.scheduleFrequency];
    const submittedEffectiveDate = new Date(input.effectiveDate);
    const earliestAllowedEffective = new Date(activeWindow.effectiveDateIso);
    const nextPeriodEffective = new Date(activeWindow.nextPeriodEffectiveDateIso);

    const submittedDayKey = getWibCalendarDayKey(submittedEffectiveDate);
    const earliestAllowedDayKey = getWibCalendarDayKey(earliestAllowedEffective);
    const nextPeriodDayKey = getWibCalendarDayKey(nextPeriodEffective);

    let resolvedEffectiveDate: Date;
    let resolvedCutoffDate: Date;
    let resolvedNextExecutionDate: Date;

    if (submittedDayKey === earliestAllowedDayKey) {
      resolvedEffectiveDate = earliestAllowedEffective;
      resolvedCutoffDate = new Date(activeWindow.cutoffDateIso);
      resolvedNextExecutionDate = nextPeriodEffective;
    } else if (submittedDayKey === nextPeriodDayKey) {
      resolvedEffectiveDate = nextPeriodEffective;
      resolvedCutoffDate = new Date(activeWindow.nextPeriodCutoffDateIso);
      const afterNext = new Date(nextPeriodEffective);
      if (input.scheduleFrequency === 'MONTHLY') {
        afterNext.setUTCMonth(afterNext.getUTCMonth() + 1);
      } else {
        afterNext.setUTCDate(afterNext.getUTCDate() + 14);
      }
      resolvedNextExecutionDate = afterNext;
    } else {
      const suggestedIso = activeWindow.effectiveDateIso;
      return {
        ok: false,
        code: 'SCHEDULE_PAST_CUTOFF',
        message: formatCutoffExceededMessage(suggestedIso),
        fieldErrors: {
          effectiveDate: formatCutoffExceededMessage(suggestedIso),
        },
        nextEffectiveDateIso: suggestedIso,
        nextCutoffDateIso: activeWindow.cutoffDateIso,
        latestWorkspace: workspace,
      };
    }

    const normalizedAmountIdr =
      input.contributionType === 'NOMINAL' ? input.contributionAmountIdr ?? null : null;
    const normalizedPercentageBps =
      input.contributionType === 'PERSENTASE' ? input.contributionPercentageBps ?? null : null;
    const estimatedAmountFromSalaryIdr =
      input.contributionType === 'PERSENTASE' &&
      salaryStatus.baseSalaryIdr !== null &&
      normalizedPercentageBps !== null
        ? Math.round((salaryStatus.baseSalaryIdr * normalizedPercentageBps) / 10_000)
        : null;

    const referenceCode = generateReferenceCode('ORS', now);
    const changeRequestRef = generateReferenceCode('ORH', now);
    const payrollProcessorSnapshot = `${employeeContext.companyName ?? 'Perusahaan Mitra'} (payroll)`;
    const investmentProcessorSnapshot = selectedProduct.partner.name;

    // EF-04: Status pemrosesan jujur — tidak boleh menyatakan pemotongan payroll berhasil.
    const processingStatus: InstructionProcessingStatus =
      workspace.hasConnectedPayrollIntegration
        ? 'PENDING_PROCESSING'
        : 'UNCONFIRMED_INTEGRATION';

    const configSnapshot: OrcaStreamConfigSnapshot = {
      referenceCode,
      productId: selectedProduct.id,
      productCode: selectedProduct.productCode,
      productSlug: selectedProduct.slug,
      productName: selectedProduct.name,
      partnerName: selectedProduct.partner.name,
      consentId: workspace.activeConsent.id,
      consentTermsVersion: workspace.activeConsent.termsVersion,
      programTermId: rules.programTermId,
      termsVersion: rules.termsVersion,
      contributionType: input.contributionType,
      contributionAmountIdr: normalizedAmountIdr,
      contributionPercentageBps: normalizedPercentageBps,
      estimatedAmountFromSalaryIdr,
      scheduleFrequency: input.scheduleFrequency,
      scheduleDayOfMonth: activeWindow.scheduleDayOfMonth,
      cutoffDate: resolvedCutoffDate.toISOString(),
      effectiveDate: resolvedEffectiveDate.toISOString(),
      payrollProcessorName: payrollProcessorSnapshot,
      investmentProcessorName: investmentProcessorSnapshot,
      rulesSnapshot: {
        minAmountIdr: rules.minAmountIdr,
        maxAmountIdr: rules.maxAmountIdr,
        minPercentageBps: rules.minPercentageBps,
        maxPercentageBps: rules.maxPercentageBps,
        payrollExecutionDay: rules.payrollExecutionDay,
        payrollCutoffLeadDays: rules.payrollCutoffLeadDays,
      },
    };

    const configSnapshotJson = JSON.stringify(configSnapshot);
    const contributionDisplay = formatOrcaStreamContribution(
      input.contributionType,
      normalizedAmountIdr,
      normalizedPercentageBps
    );

    const createdInstruction = await prisma.$transaction(async (tx) => {
      const instructionRow = await tx.investmentInstruction.create({
        data: {
          referenceCode,
          userId: user.id,
          employeeProfileId: employeeContext.employeeProfileId!,
          companyId: employeeContext.companyId!,
          consentId: workspace.activeConsent!.id,
          productId: selectedProduct.id,
          programTermId: rules.programTermId,
          contributionType: input.contributionType,
          contributionAmountIdr: normalizedAmountIdr,
          contributionPercentageBps: normalizedPercentageBps,
          scheduleFrequency: input.scheduleFrequency,
          scheduleDayOfMonth: activeWindow.scheduleDayOfMonth,
          cutoffDate: resolvedCutoffDate,
          effectiveDate: resolvedEffectiveDate,
          nextExecutionDate: resolvedNextExecutionDate,
          status: 'ACTIVE',
          processingStatus,
          version: 1,
          idempotencyKey: input.idempotencyKey ?? null,
          productNameSnapshot: selectedProduct.name,
          payrollProcessorSnapshot,
          investmentProcessorSnapshot,
          termsVersionSnapshot: rules.termsVersion,
          configSnapshotJson,
        },
        include: {
          product: {
            select: {
              productCode: true,
              slug: true,
            },
          },
        },
      });

      const historyRow = await tx.investmentInstructionHistory.create({
        data: {
          instructionId: instructionRow.id,
          actorUserId: user.id,
          companyId: employeeContext.companyId!,
          changeRequestRef,
          actionType: 'CREATED',
          versionNumber: 1,
          previousStatus: null,
          newStatus: 'ACTIVE',
          requestStatus: 'PENDING_CONFIRMATION',
          previousSnapshotJson: null,
          newSnapshotJson: configSnapshotJson,
          effectiveDate: resolvedEffectiveDate,
          cutoffDate: resolvedCutoffDate,
          reason: null,
          idempotencyKey: input.idempotencyKey ? `${input.idempotencyKey}:v1` : null,
          ipAddress: requestMeta.ipAddress?.slice(0, 128) ?? null,
          userAgent: requestMeta.userAgent?.slice(0, 512) ?? null,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: employeeContext.companyId!,
          action: ORCA_STREAM_AUDIT_ACTIONS.created,
          entityType: 'investment_instruction',
          entityId: instructionRow.id,
          metadata: {
            referenceCode,
            changeRequestRef,
            userId: user.id,
            consentId: workspace.activeConsent!.id,
            productId: selectedProduct.id,
            productName: selectedProduct.name,
            contributionType: input.contributionType,
            contributionAmountIdr: normalizedAmountIdr,
            contributionPercentageBps: normalizedPercentageBps,
            contributionDisplay,
            scheduleFrequency: input.scheduleFrequency,
            effectiveDate: resolvedEffectiveDate.toISOString(),
            cutoffDate: resolvedCutoffDate.toISOString(),
            status: 'ACTIVE',
            processingStatus,
          },
          ipAddress: requestMeta.ipAddress ?? null,
          userAgent: requestMeta.userAgent ?? null,
        },
        tx
      );

      return {
        ...instructionRow,
        histories: [historyRow],
      };
    });

    const mappedInstruction = mapInstructionRecord(createdInstruction);
    const updatedWorkspace = await buildOrcaStreamWorkspace(
      user,
      employeeContext,
      salaryStatus,
      {
        preselectedProductSlug: selectedProduct.slug,
        now,
      }
    );

    const message =
      processingStatus === 'UNCONFIRMED_INTEGRATION'
        ? C.ef04ResultBody
        : formatInstructionSavedMessage(mappedInstruction.referenceCode);

    return {
      ok: true,
      mode: 'created',
      instruction: mappedInstruction,
      workspace: updatedWorkspace,
      message,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return {
        ok: false,
        code: 'SAVE_FAILED',
        message: C.ef05SubmittingHint,
      };
    }

    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: C.ef02Banner,
    };
  }
}
