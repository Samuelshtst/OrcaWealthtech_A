import 'server-only';
import { createHash } from 'crypto';
import { Prisma } from '@prisma/client';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { prisma } from '@/shared/lib/prisma';
import {
  buildOrcaPodPeriodOptions,
  getTrailingYearMonthKeys,
  ORCA_POD_ALL_COHORTS_VALUE,
  ORCA_POD_AUDIT_ACTIONS,
  ORCA_POD_CONSISTENCY_WINDOW_MONTHS,
  ORCA_POD_COPY as C,
  ORCA_POD_STALE_THRESHOLD_HOURS,
  resolveOrcaPodPrivacyThreshold,
} from '../constants/orca-pod';
import type {
  LoadOrcaPodResult,
  OrcaPodAvailabilityStatus,
  OrcaPodAuthorizedOrgOption,
  OrcaPodContributionConsistencyAggregate,
  OrcaPodGoalsDistributionAggregate,
  OrcaPodPeriodOption,
  OrcaPodTenureBand,
  OrcaPodWorkspaceData,
  RejectOrcaPodDrilldownResult,
} from '../types/orca-pod';
import {
  aggregateCohortParticipation,
  aggregateContributionConsistency,
  aggregateOrcaGoalsDistribution,
  aggregateParticipationMetrics,
  assertAggregatePayloadFreeOfIndividualFields,
  classifyEmployeeTenureBand,
  evaluateOrcaPodFreshness,
  type InternalContributionConsistencySample,
  type InternalEmployeeRecord,
  type InternalGoalProgressSample,
} from '../utils/orca-pod-aggregator';
import { queryCompanyAdminAuthorization } from './company-admin-auth';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

function isUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return UNAVAILABLE_CODES.has(error.code);
  }
  return false;
}

/**
 * Menghasilkan kunci anonim sekali-jalan hanya untuk deduplikasi di memori server.
 * Tidak pernah dikembalikan keluar dari service maupun disimpan ke snapshot.
 */
function toInternalAnonymousKey(rawId: string, salt: string): string {
  return createHash('sha256').update(`${salt}:${rawId}`).digest('hex').slice(0, 16);
}

export interface OrcaPodAuditMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface LoadOrcaPodOptions {
  requestedCompanyId?: string | null;
  periodKey?: string | null;
  cohort?: string | null;
  tenureBand?: OrcaPodTenureBand | null;
  attemptedIndividualDrilldown?: boolean;
  privacyThreshold?: number;
  staleThresholdHours?: number;
  referenceDate?: Date;
  auditMeta?: OrcaPodAuditMeta;
  /** Injeksi opsional untuk pengujian terisolasi jalur A5 (sumber data tidak tersedia). */
  simulateSourceUnavailable?: boolean;
}

async function recordOrcaPodDeniedAudit(params: {
  actorUserId: string;
  actorRole: string;
  companyId: string | null;
  action: string;
  denialReason: string;
  metadata?: Record<string, unknown>;
  auditMeta?: OrcaPodAuditMeta;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: params.actorUserId,
        subjectUserId: params.actorUserId,
        companyId: params.companyId,
        actorRole: params.actorRole,
        eventCategory: 'DATA_ACCESS',
        action: params.action,
        entityType: 'orca_pod',
        entityId: params.companyId ?? params.actorUserId,
        outcome: 'DENIED',
        severity: 'WARNING',
        denialReason: params.denialReason,
        visibilityScope: 'COMPANY_ADMIN',
        isSanitized: true,
        metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
        ipAddress: params.auditMeta?.ipAddress?.slice(0, 128) ?? null,
        userAgent: params.auditMeta?.userAgent?.slice(0, 512) ?? null,
      },
    });
  } catch {
    // Jangan mengganggu respons utama apabila pencatatan audit sekunder gagal.
  }
}

function resolveSelectedPeriod(
  periodOptions: ReadonlyArray<OrcaPodPeriodOption>,
  requestedPeriodKey?: string | null
): OrcaPodPeriodOption {
  const cleaned = requestedPeriodKey?.trim();
  if (cleaned) {
    const matched = periodOptions.find((option) => option.key === cleaned);
    if (matched) return matched;
  }
  return periodOptions[0];
}

function toNumberSafe(value: Prisma.Decimal | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const num = typeof value === 'number' ? value : Number(value.toString());
  return Number.isFinite(num) ? num : 0;
}

/**
 * Mengambil dan menghitung seluruh metrik agregat kesejahteraan finansial tingkat perusahaan
 * langsung di sisi server tanpa pernah mengekspos identitas, saldo portofolio, atau detail transaksi karyawan.
 */
async function computeOrganizationWellnessAggregates(params: {
  companyId: string;
  period: OrcaPodPeriodOption;
  selectedCohort: string;
  selectedTenureBand: OrcaPodTenureBand;
  privacyThreshold: number;
  now: Date;
}) {
  const { companyId, period, selectedCohort, selectedTenureBand, privacyThreshold, now } = params;
  const periodEnd = new Date(period.periodEndIso);
  const windowMonthKeys = getTrailingYearMonthKeys(
    period.key,
    ORCA_POD_CONSISTENCY_WINDOW_MONTHS
  );
  const salt = `${companyId}:${period.key}`;

  // 1. Ambil sumber resmi program (HANYA kolom minimum untuk agregasi; tanpa nama, email user, gaji, atau nominal transaksi).
  const [
    employeeProfiles,
    employeeRegistrations,
    pendingInvitations,
    activeConsents,
    companyInstructions,
    windowTransactions,
  ] = await Promise.all([
    prisma.employeeProfile.findMany({
      where: {
        companyId,
        createdAt: { lte: periodEnd },
      },
      select: {
        userId: true,
        department: true,
        membershipStatus: true,
        verifiedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.employeeRegistrationDetail.findMany({
      where: {
        companyId,
        createdAt: { lte: periodEnd },
      },
      select: {
        userId: true,
        membershipStatus: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.companyInvitation.findMany({
      where: {
        companyId,
        status: 'active',
        usedCount: 0,
        inviteeEmail: { not: null },
        createdAt: { lte: periodEnd },
      },
      select: {
        id: true,
        department: true,
        inviteeEmail: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.investmentProgramConsent.findMany({
      where: {
        companyId,
        status: 'active',
        consentedAt: { lte: periodEnd },
      },
      select: {
        userId: true,
        consentedAt: true,
        updatedAt: true,
      },
    }),
    prisma.investmentInstruction.findMany({
      where: {
        companyId,
        createdAt: { lte: periodEnd },
      },
      select: {
        id: true,
        userId: true,
        status: true,
        effectiveDate: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.investmentTransaction.findMany({
      where: {
        companyId,
        periodYearMonth: { in: windowMonthKeys },
      },
      select: {
        userId: true,
        periodYearMonth: true,
        payrollStatus: true,
        partnerTransactionStatus: true,
        isPartnerConfirmed: true,
        updatedAt: true,
      },
    }),
  ]);

  let latestSourceDate: Date | null = null;
  const trackSourceDate = (candidate: Date | null | undefined) => {
    if (!candidate) return;
    if (!latestSourceDate || candidate.getTime() > latestSourceDate.getTime()) {
      latestSourceDate = candidate;
    }
  };

  // Deduplikasi karyawan terdaftar per userId di memori server
  const consentedUserIds = new Set<string>();
  for (const consent of activeConsents) {
    consentedUserIds.add(consent.userId);
    trackSourceDate(consent.updatedAt);
    trackSourceDate(consent.consentedAt);
  }

  const activeInstructionCountByUser = new Map<string, number>();
  const instructionStartByUser = new Map<string, Date>();
  for (const inst of companyInstructions) {
    trackSourceDate(inst.updatedAt);
    if (inst.status === 'ACTIVE') {
      activeInstructionCountByUser.set(
        inst.userId,
        (activeInstructionCountByUser.get(inst.userId) ?? 0) + 1
      );
      const prevStart = instructionStartByUser.get(inst.userId);
      const candidateStart = inst.effectiveDate ?? inst.createdAt;
      if (!prevStart || candidateStart.getTime() < prevStart.getTime()) {
        instructionStartByUser.set(inst.userId, candidateStart);
      }
    }
  }

  const employeeMap = new Map<
    string,
    {
      userId: string;
      department: string | null;
      membershipStatus: string;
      joinedAt: Date;
    }
  >();

  for (const reg of employeeRegistrations) {
    trackSourceDate(reg.updatedAt);
    employeeMap.set(reg.userId, {
      userId: reg.userId,
      department: null,
      membershipStatus: reg.membershipStatus,
      joinedAt: reg.createdAt,
    });
  }

  for (const profile of employeeProfiles) {
    trackSourceDate(profile.updatedAt);
    trackSourceDate(profile.verifiedAt);
    employeeMap.set(profile.userId, {
      userId: profile.userId,
      department: profile.department,
      membershipStatus: profile.membershipStatus,
      joinedAt: profile.verifiedAt ?? profile.createdAt,
    });
  }

  const internalEmployees: InternalEmployeeRecord[] = [];
  const anonymousToUserId = new Map<string, string>();
  const referenceForTenure = periodEnd.getTime() < now.getTime() ? periodEnd : now;

  for (const emp of Array.from(employeeMap.values())) {
    // Abaikan karyawan yang ditolak dari populasi terundang aktif
    if (emp.membershipStatus === 'rejected') continue;
    const anonKey = toInternalAnonymousKey(emp.userId, salt);
    anonymousToUserId.set(anonKey, emp.userId);

    internalEmployees.push({
      anonymousKey: anonKey,
      department: emp.department,
      membershipStatus: emp.membershipStatus,
      tenureBand: classifyEmployeeTenureBand(emp.joinedAt, referenceForTenure),
      hasActiveConsent: emp.membershipStatus === 'active' && consentedUserIds.has(emp.userId),
      hasActiveInstruction:
        emp.membershipStatus === 'active' && (activeInstructionCountByUser.get(emp.userId) ?? 0) > 0,
    });
  }

  // Tambahkan undangan aktif yang belum diterima/didaftarkan (terdeduplikasi per hash email) ke populasi terundang
  const seenPendingInviteEmails = new Set<string>();
  for (const inv of pendingInvitations) {
    trackSourceDate(inv.updatedAt);
    const normalizedEmail = inv.inviteeEmail?.trim().toLowerCase();
    if (!normalizedEmail) continue;
    const emailHash = toInternalAnonymousKey(normalizedEmail, salt);
    if (seenPendingInviteEmails.has(emailHash)) continue;
    seenPendingInviteEmails.add(emailHash);

    internalEmployees.push({
      anonymousKey: `inv-${emailHash}`,
      department: inv.department,
      membershipStatus: 'invited',
      tenureBand: 'lt_1y',
      hasActiveConsent: false,
      hasActiveInstruction: false,
    });
  }

  // 2. Agregasi partisipasi per kelompok & evaluasi risiko kombinasi filter (A3 & A4)
  const cohortResult = aggregateCohortParticipation({
    employees: internalEmployees,
    selectedCohort,
    selectedTenureBand,
    privacyThreshold,
  });

  if (internalEmployees.length === 0) {
    return {
      availabilityStatus: 'EMPTY' as OrcaPodAvailabilityStatus,
      filterRiskBlocked: false,
      eligibleEmployeeCountRaw: 0,
      participation: aggregateParticipationMetrics({
        invitedEmployeeCount: 0,
        activeEmployeeCount: 0,
        consentedParticipantCount: 0,
        activeInstructionParticipantCount: 0,
        privacyThreshold,
      }),
      contributionConsistency: {
        status: 'empty',
        activeInstructionCount: 0,
        averageConsistencyPct: null,
        averageConsistentMonths: null,
        fullConsistencySharePct: null,
        evaluationWindowMonths: ORCA_POD_CONSISTENCY_WINDOW_MONTHS,
      } satisfies OrcaPodContributionConsistencyAggregate,
      goalsDistribution: {
        status: 'empty',
        goalAdoptionRatePct: null,
        averageProgressPct: null,
        completedGoalSharePct: null,
        buckets: [],
        categories: [],
        hasPrivacySuppression: false,
      } satisfies OrcaPodGoalsDistributionAggregate,
      cohortBreakdown: cohortResult.breakdown,
      sourceDataAsOf: latestSourceDate as Date | null,
    };
  }

  const scopedEmployees = cohortResult.filterRiskBlocked
    ? []
    : cohortResult.filteredEmployees;

  const scopedActiveEmployees = scopedEmployees.filter((emp) => emp.membershipStatus === 'active');
  const scopedConsentedCount = scopedActiveEmployees.filter((emp) => emp.hasActiveConsent).length;
  const scopedWithInstructionCount = scopedActiveEmployees.filter(
    (emp) => emp.hasActiveInstruction
  ).length;

  // 3. Agregasi partisipasi (terundang vs aktif)
  const participation = cohortResult.filterRiskBlocked
    ? {
        meetsPrivacyThreshold: false,
        invitedEmployeeCount: null,
        activeEmployeeCount: null,
        consentedParticipantCount: null,
        activeInstructionParticipantCount: null,
        participationRatePct: null,
        participationRateBps: null,
      }
    : aggregateParticipationMetrics({
        invitedEmployeeCount: scopedEmployees.length,
        activeEmployeeCount: scopedActiveEmployees.length,
        consentedParticipantCount: scopedConsentedCount,
        activeInstructionParticipantCount: scopedWithInstructionCount,
        privacyThreshold,
      });

  // 4. Agregasi rata-rata konsistensi kontribusi berkala (agregat)
  const scopedActiveUserIds = new Set<string>();
  for (const emp of scopedActiveEmployees) {
    const uid = anonymousToUserId.get(emp.anonymousKey);
    if (uid) scopedActiveUserIds.add(uid);
  }

  const consistentMonthsByUser = new Map<string, Set<string>>();
  for (const tx of windowTransactions) {
    trackSourceDate(tx.updatedAt);
    if (!scopedActiveUserIds.has(tx.userId)) continue;
    if (!tx.periodYearMonth) continue;
    const isExecuted =
      tx.isPartnerConfirmed ||
      tx.partnerTransactionStatus === 'CONFIRMED' ||
      tx.payrollStatus === 'PAYROLL_CONFIRMED' ||
      tx.payrollStatus === 'SUBMITTED_SANDBOX';
    if (!isExecuted) continue;

    if (!consistentMonthsByUser.has(tx.userId)) {
      consistentMonthsByUser.set(tx.userId, new Set<string>());
    }
    consistentMonthsByUser.get(tx.userId)?.add(tx.periodYearMonth);
  }

  const consistencySamples: InternalContributionConsistencySample[] = [];
  let totalScopedActiveInstructions = 0;

  for (const emp of scopedActiveEmployees) {
    const uid = anonymousToUserId.get(emp.anonymousKey);
    if (!uid) continue;

    const instCount = activeInstructionCountByUser.get(uid) ?? 0;
    const executedMonths = consistentMonthsByUser.get(uid)?.size ?? 0;

    if (instCount === 0 && executedMonths === 0) continue;

    totalScopedActiveInstructions += instCount;

    // Tentukan jumlah bulan evaluasi wajar bagi peserta dalam jendela 3 bulan
    const startRef = instructionStartByUser.get(uid);
    let expectedMonths = windowMonthKeys.length;
    if (startRef) {
      const startYm = `${startRef.getUTCFullYear()}-${String(startRef.getUTCMonth() + 1).padStart(2, '0')}`;
      const applicable = windowMonthKeys.filter((ym) => ym >= startYm).length;
      expectedMonths = Math.max(1, Math.min(windowMonthKeys.length, applicable || 1));
    }

    // Jika peserta punya instruksi aktif pada bulan laporan namun transaksi sandbox belum dijalankan,
    // gunakan transaksi terkonfirmasi; bila belum ada transaksi sama sekali di periode awal, nilai 0 tidak dikarang.
    consistencySamples.push({
      anonymousKey: emp.anonymousKey,
      activeInstructionCount: instCount,
      consistentMonthCount: Math.min(expectedMonths, executedMonths),
      expectedMonthCount: expectedMonths,
    });
  }

  const contributionConsistency: OrcaPodContributionConsistencyAggregate =
    cohortResult.filterRiskBlocked
      ? {
          status: 'insufficient_cohort',
          activeInstructionCount: null,
          averageConsistencyPct: null,
          averageConsistentMonths: null,
          fullConsistencySharePct: null,
          evaluationWindowMonths: ORCA_POD_CONSISTENCY_WINDOW_MONTHS,
        }
      : aggregateContributionConsistency({
          samples: consistencySamples,
          totalActiveInstructions: totalScopedActiveInstructions,
          evaluationWindowMonths: ORCA_POD_CONSISTENCY_WINDOW_MONTHS,
          privacyThreshold,
        });

  // 5. Agregasi distribusi pencapaian Orca Goals (strictly aggregate-only, tanpa mengekspos saldo/nominal/nama)
  let goalsDistribution: OrcaPodGoalsDistributionAggregate;
  if (cohortResult.filterRiskBlocked || scopedActiveUserIds.size < privacyThreshold) {
    goalsDistribution = {
      status: scopedActiveUserIds.size === 0 ? 'empty' : 'insufficient_cohort',
      goalAdoptionRatePct: null,
      averageProgressPct: null,
      completedGoalSharePct: null,
      buckets: [],
      categories: [],
      hasPrivacySuppression: scopedActiveUserIds.size > 0,
    };
  } else {
    const activeUserIdList = Array.from(scopedActiveUserIds);
    const rawGoals = await prisma.financialGoal.findMany({
      where: {
        userId: { in: activeUserIdList },
        deletedAt: null,
        status: { in: ['ACTIVE', 'COMPLETED'] },
        createdAt: { lte: periodEnd },
      },
      select: {
        userId: true,
        category: true,
        targetAmount: true,
        manualCurrentAmount: true,
        status: true,
        updatedAt: true,
      },
    });

    const goalOwnerUserIds = Array.from(new Set(rawGoals.map((goal) => goal.userId)));

    // Hanya membaca totalMarketValue di sisi server untuk menghitung rasio progres 0..100%;
    // nilai Rupiah langsung dibuang setelah rasio progres dihitung dan tidak pernah keluar dari service.
    const latestPortfolioSnapshots =
      goalOwnerUserIds.length >= privacyThreshold
        ? await prisma.portfolioSummarySnapshot.findMany({
            where: {
              userId: { in: goalOwnerUserIds },
              isLatest: true,
              availabilityStatus: 'AVAILABLE',
            },
            select: {
              userId: true,
              totalMarketValue: true,
              receivedAt: true,
            },
          })
        : [];

    const portfolioValueByUser = new Map<string, number>();
    for (const snap of latestPortfolioSnapshots) {
      trackSourceDate(snap.receivedAt);
      const val = toNumberSafe(snap.totalMarketValue);
      if (val > 0) {
        portfolioValueByUser.set(snap.userId, (portfolioValueByUser.get(snap.userId) ?? 0) + val);
      }
    }

    // Kelompokkan target aktif per pemilik untuk pembagian porsi portofolio proporsional (selaras PB-21)
    const activeTargetSumByUser = new Map<string, number>();
    for (const goal of rawGoals) {
      trackSourceDate(goal.updatedAt);
      if (goal.status === 'ACTIVE') {
        const target = Math.max(0, toNumberSafe(goal.targetAmount));
        activeTargetSumByUser.set(
          goal.userId,
          (activeTargetSumByUser.get(goal.userId) ?? 0) + target
        );
      }
    }

    const goalSamples: InternalGoalProgressSample[] = rawGoals.map((goal) => {
      const target = Math.max(1, toNumberSafe(goal.targetAmount));
      const manual = Math.max(0, toNumberSafe(goal.manualCurrentAmount));
      const isCompleted = goal.status === 'COMPLETED';

      let portfolioShare = 0;
      if (!isCompleted) {
        const userPortfolio = portfolioValueByUser.get(goal.userId) ?? 0;
        const userTargetSum = activeTargetSumByUser.get(goal.userId) ?? 0;
        if (userPortfolio > 0 && userTargetSum > 0) {
          portfolioShare = (target / userTargetSum) * userPortfolio;
        }
      }

      const progressPct = isCompleted
        ? 100
        : Math.max(0, Math.min(100, ((manual + portfolioShare) / target) * 100));

      return {
        ownerAnonymousKey: toInternalAnonymousKey(goal.userId, salt),
        category: goal.category ?? 'OTHER',
        progressPct,
        isCompleted,
      };
    });

    goalsDistribution = aggregateOrcaGoalsDistribution({
      samples: goalSamples,
      activeEmployeeCount: scopedActiveEmployees.length,
      privacyThreshold,
    });
  }

  let availabilityStatus: OrcaPodAvailabilityStatus = 'AVAILABLE';
  if (!cohortResult.filterRiskBlocked && scopedEmployees.length === 0) {
    availabilityStatus = 'EMPTY';
  } else if (!cohortResult.filterRiskBlocked && !participation.meetsPrivacyThreshold) {
    availabilityStatus = 'INSUFFICIENT_COHORT';
  }

  return {
    availabilityStatus,
    filterRiskBlocked: cohortResult.filterRiskBlocked,
    eligibleEmployeeCountRaw: scopedEmployees.length,
    participation,
    contributionConsistency,
    goalsDistribution,
    cohortBreakdown: cohortResult.breakdown,
    sourceDataAsOf: latestSourceDate as Date | null,
  };
}

/**
 * Menyimpan snapshot agregat tingkat organisasi ke `company_wellness_aggregate_snapshots`
 * secara ketat tanpa baris, ID, nominal, maupun saldo individu (us23 bagian 7).
 */
async function persistOrganizationAggregateSnapshot(params: {
  companyId: string;
  period: OrcaPodPeriodOption;
  privacyThreshold: number;
  eligibleEmployeeCountRaw: number;
  availabilityStatus: OrcaPodAvailabilityStatus;
  participation: OrcaPodWorkspaceData['participation'];
  contributionConsistency: OrcaPodContributionConsistencyAggregate;
  goalsDistribution: OrcaPodGoalsDistributionAggregate;
  cohortBreakdown: OrcaPodWorkspaceData['cohortBreakdown'];
  sourceDataAsOf: Date;
  computedAt: Date;
}): Promise<string | null> {
  const snapshotAvailability =
    params.availabilityStatus === 'AVAILABLE'
      ? 'AVAILABLE'
      : params.availabilityStatus === 'INSUFFICIENT_COHORT'
        ? 'INSUFFICIENT_COHORT'
        : 'SOURCE_UNAVAILABLE';

  const aggregateJsonPayload = {
    version: 1,
    cohortRows: params.cohortBreakdown.rows,
    contributionConsistency: params.contributionConsistency,
    goalsDistribution: params.goalsDistribution,
  };

  // Defense-in-depth: pastikan JSON snapshot bebas field sensitif individu sebelum ditulis ke DB.
  assertAggregatePayloadFreeOfIndividualFields(aggregateJsonPayload, 'snapshotPayload');

  try {
    const created = await prisma.$transaction(async (tx) => {
      await tx.companyWellnessAggregateSnapshot.updateMany({
        where: {
          companyId: params.companyId,
          periodType: 'MONTHLY',
          periodKey: params.period.key,
          isLatest: true,
        },
        data: { isLatest: false },
      });

      return tx.companyWellnessAggregateSnapshot.create({
        data: {
          companyId: params.companyId,
          periodType: 'MONTHLY',
          periodKey: params.period.key,
          periodStart: new Date(params.period.periodStartIso),
          periodEnd: new Date(params.period.periodEndIso),
          privacyMinCohortThreshold: params.privacyThreshold,
          meetsPrivacyThreshold: params.participation.meetsPrivacyThreshold,
          eligibleEmployeeCount: params.eligibleEmployeeCountRaw,
          consentedParticipantCount: params.participation.consentedParticipantCount,
          activeInstructionParticipantCount:
            params.participation.activeInstructionParticipantCount,
          participationRateBps: params.participation.participationRateBps,
          suppressedCohortCount: params.cohortBreakdown.suppressedCohortCount,
          cohortMetricsJson: JSON.stringify(aggregateJsonPayload),
          availabilityStatus: snapshotAvailability,
          sourceDataAsOf: params.sourceDataAsOf,
          computedAt: params.computedAt,
          isLatest: true,
        },
        select: { id: true },
      });
    });

    return created.id;
  } catch {
    return null;
  }
}

/**
 * Fetcher utama PB-23: Orca Pod — Dashboard Agregat Kesejahteraan Finansial.
 * - Validasi ketat sesi JWT & peran `company_admin` terverifikasi (A1 & A2).
 * - Validasi cakupan organisasi di server tanpa mempercayai `companyId` browser (A2 / lintas organisasi).
 * - Tolak seluruh percobaan drill-down data individu & catat ke `audit_logs` (AC-3 / A7).
 * - Hanya mengembalikan angka agregat/statistik tingkat organisasi dengan k-anonymity (AC-1 & AC-2).
 */
export async function getOrcaPodBySession(
  sessionUser: AuthSessionUser,
  options: LoadOrcaPodOptions = {}
): Promise<LoadOrcaPodResult> {
  if (sessionUser.accountType !== 'company_admin') {
    const fallback = DASHBOARD_ROUTES[sessionUser.accountType];
    await recordOrcaPodDeniedAudit({
      actorUserId: sessionUser.id,
      actorRole: sessionUser.accountType,
      companyId: null,
      action: ORCA_POD_AUDIT_ACTIONS.accessDenied,
      denialReason: 'ROLE_FORBIDDEN',
      metadata: { requestedCompanyId: options.requestedCompanyId ?? null },
      auditMeta: options.auditMeta,
    });

    return {
      ok: false,
      code: 'UNAUTHORIZED_ORG',
      message: C.a2Message,
      fallbackPath: fallback.path,
      fallbackLabel: fallback.label,
    };
  }

  const privacyThreshold =
    options.privacyThreshold ?? resolveOrcaPodPrivacyThreshold();
  const staleThresholdHours =
    options.staleThresholdHours ?? ORCA_POD_STALE_THRESHOLD_HOURS;
  const now = options.referenceDate ?? new Date();

  try {
    const authContext = await queryCompanyAdminAuthorization(sessionUser.id);
    if (
      !authContext ||
      authContext.user.accountStatus !== 'active' ||
      !authContext.user.emailVerified
    ) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.a1Message,
      };
    }

    if (authContext.user.accountType !== 'company_admin') {
      const fallback = DASHBOARD_ROUTES[authContext.user.accountType];
      await recordOrcaPodDeniedAudit({
        actorUserId: authContext.user.id,
        actorRole: authContext.user.accountType,
        companyId: null,
        action: ORCA_POD_AUDIT_ACTIONS.accessDenied,
        denialReason: 'ROLE_FORBIDDEN',
        auditMeta: options.auditMeta,
      });

      return {
        ok: false,
        code: 'UNAUTHORIZED_ORG',
        message: C.a2Message,
        fallbackPath: fallback.path,
        fallbackLabel: fallback.label,
      };
    }

    if (authContext.verifiedCompanies.length === 0) {
      await recordOrcaPodDeniedAudit({
        actorUserId: authContext.user.id,
        actorRole: 'company_admin',
        companyId: null,
        action: ORCA_POD_AUDIT_ACTIONS.accessDenied,
        denialReason: 'NO_VERIFIED_COMPANY_AUTHORITY',
        auditMeta: options.auditMeta,
      });

      return {
        ok: false,
        code: 'UNAUTHORIZED_ORG',
        message: C.a2Message,
      };
    }

    const requestedCompanyId = options.requestedCompanyId?.trim() || null;
    let selectedScope = authContext.verifiedCompanies[0];

    if (requestedCompanyId) {
      const matched = authContext.verifiedCompanies.find(
        (item) => item.companyId === requestedCompanyId
      );
      if (!matched) {
        await recordOrcaPodDeniedAudit({
          actorUserId: authContext.user.id,
          actorRole: 'company_admin',
          companyId: null,
          action: ORCA_POD_AUDIT_ACTIONS.crossOrgDenied,
          denialReason: 'CROSS_ORG_ACCESS_FORBIDDEN',
          metadata: { requestedCompanyId },
          auditMeta: options.auditMeta,
        });

        return {
          ok: false,
          code: 'FORBIDDEN_CROSS_ORG',
          message: C.a2Message,
        };
      }
      selectedScope = matched;
    }

    // Catat upaya drill-down individu bila terdeteksi dari URL/query (AC-3 / A7)
    if (options.attemptedIndividualDrilldown) {
      await recordOrcaPodDeniedAudit({
        actorUserId: authContext.user.id,
        actorRole: 'company_admin',
        companyId: selectedScope.companyId,
        action: ORCA_POD_AUDIT_ACTIONS.individualDrilldownDenied,
        denialReason: 'INDIVIDUAL_DRILLDOWN_FORBIDDEN',
        metadata: { source: 'query_or_view_probe' },
        auditMeta: options.auditMeta,
      });
    }

    const authorizedOrganizations: OrcaPodAuthorizedOrgOption[] =
      authContext.verifiedCompanies.map((item) => ({
        companyId: item.companyId,
        companyName: item.companyName,
      }));

    const periodOptions = buildOrcaPodPeriodOptions(now, 4);
    const selectedPeriod = resolveSelectedPeriod(periodOptions, options.periodKey);
    const selectedCohort = options.cohort?.trim() || ORCA_POD_ALL_COHORTS_VALUE;
    const selectedTenureBand: OrcaPodTenureBand = options.tenureBand ?? 'all';

    // Jalur A5: Data sumber belum tersedia
    if (options.simulateSourceUnavailable) {
      return {
        ok: true,
        data: {
          user: {
            id: authContext.user.id,
            fullName: authContext.user.fullName,
            email: authContext.user.email,
            accountType: 'company_admin',
            accountStatus: 'active',
          },
          organization: {
            companyId: selectedScope.companyId,
            companyName: selectedScope.companyName,
            companyCode: selectedScope.companyCode,
            programStatus: selectedScope.programStatus,
          },
          authorizedOrganizations,
          availabilityStatus: 'SOURCE_UNAVAILABLE',
          privacyMinCohortThreshold: privacyThreshold,
          selectedFilter: {
            periodKey: selectedPeriod.key,
            cohort: selectedCohort,
            tenureBand: selectedTenureBand,
          },
          periodOptions,
          filterRiskBlocked: false,
          blockedDrilldownMessage: options.attemptedIndividualDrilldown
            ? C.a7Message
            : undefined,
          participation: {
            meetsPrivacyThreshold: false,
            invitedEmployeeCount: null,
            activeEmployeeCount: null,
            consentedParticipantCount: null,
            activeInstructionParticipantCount: null,
            participationRatePct: null,
            participationRateBps: null,
          },
          contributionConsistency: {
            status: 'unavailable',
            activeInstructionCount: null,
            averageConsistencyPct: null,
            averageConsistentMonths: null,
            fullConsistencySharePct: null,
            evaluationWindowMonths: ORCA_POD_CONSISTENCY_WINDOW_MONTHS,
          },
          goalsDistribution: {
            status: 'unavailable',
            goalAdoptionRatePct: null,
            averageProgressPct: null,
            completedGoalSharePct: null,
            buckets: [],
            categories: [],
            hasPrivacySuppression: false,
          },
          cohortBreakdown: {
            status: 'unavailable',
            rows: [],
            availableFilterCohorts: [],
            hasMergedSmallGroup: false,
            hasHiddenSmallGroup: false,
            suppressedCohortCount: 0,
          },
          sourceDataAsOf: null,
          computedAt: now.toISOString(),
          freshnessStatus: 'stale',
          snapshotId: null,
        },
      };
    }

    const computed = await computeOrganizationWellnessAggregates({
      companyId: selectedScope.companyId,
      period: selectedPeriod,
      selectedCohort,
      selectedTenureBand,
      privacyThreshold,
      now,
    });

    const effectiveSourceDate =
      computed.availabilityStatus === 'EMPTY'
        ? null
        : computed.sourceDataAsOf ?? selectedScope.companyUpdatedAt;

    const freshnessStatus = evaluateOrcaPodFreshness(
      effectiveSourceDate,
      now,
      staleThresholdHours
    );

    // Simpan snapshot agregat ke `company_wellness_aggregate_snapshots` untuk tampilan tingkat organisasi penuh
    let snapshotId: string | null = null;
    if (
      selectedCohort === ORCA_POD_ALL_COHORTS_VALUE &&
      selectedTenureBand === 'all' &&
      !computed.filterRiskBlocked &&
      effectiveSourceDate
    ) {
      snapshotId = await persistOrganizationAggregateSnapshot({
        companyId: selectedScope.companyId,
        period: selectedPeriod,
        privacyThreshold,
        eligibleEmployeeCountRaw: computed.eligibleEmployeeCountRaw,
        availabilityStatus: computed.availabilityStatus,
        participation: computed.participation,
        contributionConsistency: computed.contributionConsistency,
        goalsDistribution: computed.goalsDistribution,
        cohortBreakdown: computed.cohortBreakdown,
        sourceDataAsOf: effectiveSourceDate,
        computedAt: now,
      });
    }

    const hasAnyCohortPrivacySuppression =
      !computed.filterRiskBlocked &&
      (computed.cohortBreakdown.hasMergedSmallGroup ||
        computed.cohortBreakdown.hasHiddenSmallGroup);

    const workspaceData: OrcaPodWorkspaceData = {
      user: {
        id: authContext.user.id,
        fullName: authContext.user.fullName,
        email: authContext.user.email,
        accountType: 'company_admin',
        accountStatus: 'active',
      },
      organization: {
        companyId: selectedScope.companyId,
        companyName: selectedScope.companyName,
        companyCode: selectedScope.companyCode,
        programStatus: selectedScope.programStatus,
      },
      authorizedOrganizations,
      availabilityStatus: computed.availabilityStatus,
      privacyMinCohortThreshold: privacyThreshold,
      selectedFilter: {
        periodKey: selectedPeriod.key,
        cohort:
          selectedCohort === ORCA_POD_ALL_COHORTS_VALUE ||
          computed.cohortBreakdown.availableFilterCohorts.some(
            (item) => item.toLowerCase() === selectedCohort.toLowerCase()
          )
            ? selectedCohort
            : ORCA_POD_ALL_COHORTS_VALUE,
        tenureBand: selectedTenureBand,
      },
      periodOptions,
      filterRiskBlocked: computed.filterRiskBlocked,
      filterRiskMessage: computed.filterRiskBlocked ? C.a4Banner : undefined,
      privacySuppressionMessage: hasAnyCohortPrivacySuppression ? C.a3Banner : undefined,
      blockedDrilldownMessage: options.attemptedIndividualDrilldown
        ? C.a7Message
        : undefined,
      participation: computed.participation,
      contributionConsistency: computed.contributionConsistency,
      goalsDistribution: computed.goalsDistribution,
      cohortBreakdown: computed.cohortBreakdown,
      sourceDataAsOf: effectiveSourceDate ? effectiveSourceDate.toISOString() : null,
      computedAt: now.toISOString(),
      freshnessStatus,
      snapshotId,
    };

    // Defense-in-depth: pastikan seluruh metrik respons tidak membawa kunci sensitif individu.
    assertAggregatePayloadFreeOfIndividualFields(
      {
        participation: workspaceData.participation,
        contributionConsistency: workspaceData.contributionConsistency,
        goalsDistribution: workspaceData.goalsDistribution,
        cohortBreakdown: workspaceData.cohortBreakdown,
      },
      'orcaPodResponse'
    );

    return {
      ok: true,
      data: workspaceData,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.a8Banner,
      };
    }
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.a8Banner,
    };
  }
}

/**
 * Penjaga eksplisit sisi server untuk menolak setiap permintaan drill-down data individu
 * dari Orca Pod (AC-3 / A7) beserta pencatatan ke tabel audit bersama PB-25.
 */
export async function rejectOrcaPodDrilldownBySession(
  sessionUser: AuthSessionUser,
  params: {
    companyId?: string | null;
    requestedTarget?: string;
    auditMeta?: OrcaPodAuditMeta;
  } = {}
): Promise<RejectOrcaPodDrilldownResult> {
  await recordOrcaPodDeniedAudit({
    actorUserId: sessionUser.id,
    actorRole: sessionUser.accountType,
    companyId: params.companyId ?? null,
    action: ORCA_POD_AUDIT_ACTIONS.individualDrilldownDenied,
    denialReason: 'INDIVIDUAL_DRILLDOWN_FORBIDDEN',
    metadata: {
      requestedTarget: params.requestedTarget ?? 'individual_detail',
    },
    auditMeta: params.auditMeta,
  });

  return {
    ok: false,
    code: 'FORBIDDEN_INDIVIDUAL_DRILLDOWN',
    message: C.a7Message,
  };
}
