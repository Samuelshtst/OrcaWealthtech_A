import {
  DEFAULT_ORCA_POD_MIN_COHORT_THRESHOLD,
  ORCA_POD_ALL_COHORTS_VALUE,
  ORCA_POD_CONSISTENCY_WINDOW_MONTHS,
  ORCA_POD_FORBIDDEN_RESPONSE_KEYS,
  ORCA_POD_GOAL_BUCKET_META,
  ORCA_POD_GOAL_CATEGORY_LABELS,
  ORCA_POD_HIDDEN_COHORT_LABEL,
  ORCA_POD_MERGED_CATEGORY_LABEL,
  ORCA_POD_MERGED_COHORT_LABEL,
  ORCA_POD_STALE_THRESHOLD_HOURS,
} from '../constants/orca-pod';
import type {
  OrcaPodCohortBreakdown,
  OrcaPodCohortRow,
  OrcaPodContributionConsistencyAggregate,
  OrcaPodFreshnessStatus,
  OrcaPodGoalBucketKey,
  OrcaPodGoalCategoryDistributionItem,
  OrcaPodGoalProgressBucket,
  OrcaPodGoalsDistributionAggregate,
  OrcaPodParticipationAggregate,
  OrcaPodTenureBand,
} from '../types/orca-pod';

export interface InternalEmployeeRecord {
  /** Kunci internal anonim (hanya dipakai di memori server untuk deduplikasi, TIDAK PERNAH dikirim ke klien). */
  anonymousKey: string;
  department: string | null;
  membershipStatus: string;
  tenureBand: Exclude<OrcaPodTenureBand, 'all'>;
  hasActiveConsent: boolean;
  hasActiveInstruction: boolean;
}

export interface InternalContributionConsistencySample {
  anonymousKey: string;
  activeInstructionCount: number;
  /** Jumlah bulan berkontribusi aktif/terkonfirmasi dalam jendela evaluasi (0..windowMonths). */
  consistentMonthCount: number;
  /** Jumlah bulan evaluasi yang berlaku bagi peserta ini (1..windowMonths). */
  expectedMonthCount: number;
}

export interface InternalGoalProgressSample {
  ownerAnonymousKey: string;
  category: string;
  progressPct: number;
  isCompleted: boolean;
}

export function classifyEmployeeTenureBand(
  joinedAt: Date,
  referenceDate: Date
): Exclude<OrcaPodTenureBand, 'all'> {
  const diffMs = Math.max(0, referenceDate.getTime() - joinedAt.getTime());
  const years = diffMs / (365.25 * 24 * 60 * 60 * 1000);
  if (years < 1) return 'lt_1y';
  if (years <= 3) return '1_to_3y';
  return 'gt_3y';
}

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Mengagregasi tingkat partisipasi karyawan (terundang vs aktif) dengan perlindungan k-anonymity (AC-1 & AC-2).
 */
export function aggregateParticipationMetrics(params: {
  invitedEmployeeCount: number;
  activeEmployeeCount: number;
  consentedParticipantCount: number;
  activeInstructionParticipantCount: number;
  privacyThreshold?: number;
}): OrcaPodParticipationAggregate {
  const threshold = Math.max(3, Math.floor(params.privacyThreshold ?? DEFAULT_ORCA_POD_MIN_COHORT_THRESHOLD));
  const invited = Math.max(0, Math.floor(params.invitedEmployeeCount));
  const active = Math.max(0, Math.min(invited, Math.floor(params.activeEmployeeCount)));
  const consented = Math.max(0, Math.min(active, Math.floor(params.consentedParticipantCount)));
  const withInstruction = Math.max(
    0,
    Math.min(active, Math.floor(params.activeInstructionParticipantCount))
  );

  if (invited < threshold) {
    return {
      meetsPrivacyThreshold: false,
      invitedEmployeeCount: null,
      activeEmployeeCount: null,
      consentedParticipantCount: null,
      activeInstructionParticipantCount: null,
      participationRatePct: null,
      participationRateBps: null,
    };
  }

  const rawRatio = invited > 0 ? active / invited : 0;
  const clampedRatio = Math.max(0, Math.min(1, rawRatio));
  const participationRateBps = Math.round(clampedRatio * 10000);
  const participationRatePct = roundToOneDecimal(clampedRatio * 100);

  return {
    meetsPrivacyThreshold: true,
    invitedEmployeeCount: invited,
    activeEmployeeCount: active,
    consentedParticipantCount: consented,
    activeInstructionParticipantCount: withInstruction,
    participationRatePct,
    participationRateBps,
  };
}

/**
 * Mengagregasi rata-rata konsistensi kontribusi berkala secara agregat tanpa nominal individu.
 */
export function aggregateContributionConsistency(params: {
  samples: ReadonlyArray<InternalContributionConsistencySample>;
  totalActiveInstructions: number;
  evaluationWindowMonths?: number;
  privacyThreshold?: number;
}): OrcaPodContributionConsistencyAggregate {
  const threshold = Math.max(3, Math.floor(params.privacyThreshold ?? DEFAULT_ORCA_POD_MIN_COHORT_THRESHOLD));
  const windowMonths = Math.max(1, Math.floor(params.evaluationWindowMonths ?? ORCA_POD_CONSISTENCY_WINDOW_MONTHS));

  if (params.samples.length === 0 && params.totalActiveInstructions === 0) {
    return {
      status: 'empty',
      activeInstructionCount: 0,
      averageConsistencyPct: null,
      averageConsistentMonths: null,
      fullConsistencySharePct: null,
      evaluationWindowMonths: windowMonths,
    };
  }

  if (params.samples.length < threshold) {
    return {
      status: 'insufficient_cohort',
      activeInstructionCount: null,
      averageConsistencyPct: null,
      averageConsistentMonths: null,
      fullConsistencySharePct: null,
      evaluationWindowMonths: windowMonths,
    };
  }

  let totalRatio = 0;
  let totalMonths = 0;
  let fullConsistentCount = 0;

  for (const sample of params.samples) {
    const expected = Math.max(1, Math.min(windowMonths, Math.floor(sample.expectedMonthCount)));
    const actual = Math.max(0, Math.min(expected, Math.floor(sample.consistentMonthCount)));
    const ratio = actual / expected;
    totalRatio += ratio;
    totalMonths += actual;
    if (actual >= expected) {
      fullConsistentCount += 1;
    }
  }

  const participantCount = params.samples.length;
  const averageConsistencyPct = roundToOneDecimal((totalRatio / participantCount) * 100);
  const averageConsistentMonths = roundToOneDecimal(totalMonths / participantCount);
  const fullConsistencySharePct = roundToOneDecimal((fullConsistentCount / participantCount) * 100);

  return {
    status: 'ready',
    activeInstructionCount: Math.max(0, Math.floor(params.totalActiveInstructions)),
    averageConsistencyPct,
    averageConsistentMonths,
    fullConsistencySharePct,
    evaluationWindowMonths: windowMonths,
  };
}

function resolveGoalBucketKey(progressPct: number, isCompleted: boolean): OrcaPodGoalBucketKey {
  if (isCompleted || progressPct >= 100) return '100';
  if (progressPct >= 76) return '76_99';
  if (progressPct >= 51) return '51_75';
  if (progressPct >= 26) return '26_50';
  return '0_25';
}

/**
 * Mengagregasi distribusi pencapaian Orca Goals secara agregat tingkat organisasi (tanpa data/nominal pribadi).
 * Menerapkan ambang privasi k-anonymity pada jumlah pemilik tujuan serta pada tiap rentang/kategori kecil.
 */
export function aggregateOrcaGoalsDistribution(params: {
  samples: ReadonlyArray<InternalGoalProgressSample>;
  activeEmployeeCount: number;
  privacyThreshold?: number;
}): OrcaPodGoalsDistributionAggregate {
  const threshold = Math.max(3, Math.floor(params.privacyThreshold ?? DEFAULT_ORCA_POD_MIN_COHORT_THRESHOLD));

  if (params.samples.length === 0) {
    return {
      status: 'empty',
      goalAdoptionRatePct: null,
      averageProgressPct: null,
      completedGoalSharePct: null,
      buckets: [],
      categories: [],
      hasPrivacySuppression: false,
    };
  }

  const distinctOwners = new Set(params.samples.map((item) => item.ownerAnonymousKey));
  if (distinctOwners.size < threshold || params.activeEmployeeCount < threshold) {
    return {
      status: 'insufficient_cohort',
      goalAdoptionRatePct: null,
      averageProgressPct: null,
      completedGoalSharePct: null,
      buckets: [],
      categories: [],
      hasPrivacySuppression: true,
    };
  }

  const totalGoals = params.samples.length;
  let totalProgress = 0;
  let completedCount = 0;

  const bucketGoals = new Map<OrcaPodGoalBucketKey, number>();
  const bucketOwners = new Map<OrcaPodGoalBucketKey, Set<string>>();
  for (const meta of ORCA_POD_GOAL_BUCKET_META) {
    bucketGoals.set(meta.key, 0);
    bucketOwners.set(meta.key, new Set<string>());
  }

  const categoryGoals = new Map<string, number>();
  const categoryOwners = new Map<string, Set<string>>();

  for (const sample of params.samples) {
    const clampedPct = sample.isCompleted ? 100 : Math.max(0, Math.min(100, sample.progressPct));
    totalProgress += clampedPct;
    if (sample.isCompleted || clampedPct >= 100) {
      completedCount += 1;
    }

    const bucketKey = resolveGoalBucketKey(clampedPct, sample.isCompleted);
    bucketGoals.set(bucketKey, (bucketGoals.get(bucketKey) ?? 0) + 1);
    bucketOwners.get(bucketKey)?.add(sample.ownerAnonymousKey);

    const catKey = sample.category || 'OTHER';
    categoryGoals.set(catKey, (categoryGoals.get(catKey) ?? 0) + 1);
    if (!categoryOwners.has(catKey)) {
      categoryOwners.set(catKey, new Set<string>());
    }
    categoryOwners.get(catKey)?.add(sample.ownerAnonymousKey);
  }

  let hasPrivacySuppression = false;

  // Evaluasi bucket progres: bucket dengan 0 goal aman ditampilkan 0%,
  // namun bucket dengan pemilik 1..(threshold - 1) disembunyikan agar tidak mengisolasi individu.
  const buckets: OrcaPodGoalProgressBucket[] = ORCA_POD_GOAL_BUCKET_META.map((meta) => {
    const ownerCount = bucketOwners.get(meta.key)?.size ?? 0;
    const goalCount = bucketGoals.get(meta.key) ?? 0;

    if (ownerCount > 0 && ownerCount < threshold) {
      hasPrivacySuppression = true;
      return {
        key: meta.key,
        label: meta.label,
        sharePct: null,
        isHiddenForPrivacy: true,
      };
    }

    return {
      key: meta.key,
      label: meta.label,
      sharePct: goalCount === 0 ? 0 : roundToOneDecimal((goalCount / totalGoals) * 100),
      isHiddenForPrivacy: false,
    };
  });

  // Evaluasi kategori tujuan: kategori di bawah ambang digabung ke "Kategori Lainnya" jika gabungan memenuhi ambang.
  const visibleCategories: OrcaPodGoalCategoryDistributionItem[] = [];
  let mergedCategoryGoalCount = 0;
  const mergedCategoryOwners = new Set<string>();

  for (const [catKey, goalCount] of Array.from(categoryGoals.entries())) {
    const owners = categoryOwners.get(catKey) ?? new Set<string>();
    if (owners.size < threshold) {
      hasPrivacySuppression = true;
      mergedCategoryGoalCount += goalCount;
      for (const owner of Array.from(owners)) {
        mergedCategoryOwners.add(owner);
      }
    } else {
      visibleCategories.push({
        categoryKey: catKey,
        label: ORCA_POD_GOAL_CATEGORY_LABELS[catKey] ?? catKey,
        sharePct: roundToOneDecimal((goalCount / totalGoals) * 100),
        isMergedGroup: false,
      });
    }
  }

  visibleCategories.sort((a, b) => b.sharePct - a.sharePct || a.label.localeCompare(b.label, 'id'));

  if (mergedCategoryGoalCount > 0 && mergedCategoryOwners.size >= threshold) {
    visibleCategories.push({
      categoryKey: 'MERGED_OTHER',
      label: ORCA_POD_MERGED_CATEGORY_LABEL,
      sharePct: roundToOneDecimal((mergedCategoryGoalCount / totalGoals) * 100),
      isMergedGroup: true,
    });
  }

  const goalAdoptionRatePct = roundToOneDecimal(
    Math.min(100, (distinctOwners.size / params.activeEmployeeCount) * 100)
  );
  const averageProgressPct = roundToOneDecimal(totalProgress / totalGoals);
  const completedGoalSharePct = roundToOneDecimal((completedCount / totalGoals) * 100);

  return {
    status: 'ready',
    goalAdoptionRatePct,
    averageProgressPct,
    completedGoalSharePct,
    buckets,
    categories: visibleCategories,
    hasPrivacySuppression,
  };
}

/**
 * Mengagregasi partisipasi per kelompok (departemen) dengan perlindungan A3 & A4:
 * - A4: Kombinasi filter spesifik (Kelompok spesifik + Masa Kerja spesifik) atau irisan berisiko
 *   mengisolasi individu (< ambang privasi) ditolak / disamarkan.
 * - A3: Kelompok dengan populasi < ambang privasi digabung ke "Kelompok Lainnya" (jika gabungan >= ambang)
 *   atau disembunyikan sebagai "Kelompok kecil" (Disembunyikan) jika sisa gabungan < ambang.
 */
export function aggregateCohortParticipation(params: {
  employees: ReadonlyArray<InternalEmployeeRecord>;
  selectedCohort: string;
  selectedTenureBand: OrcaPodTenureBand;
  privacyThreshold?: number;
}): {
  breakdown: OrcaPodCohortBreakdown;
  filterRiskBlocked: boolean;
  filteredEmployees: InternalEmployeeRecord[];
} {
  const threshold = Math.max(3, Math.floor(params.privacyThreshold ?? DEFAULT_ORCA_POD_MIN_COHORT_THRESHOLD));

  // Kumpulkan daftar kelompok aman untuk dropdown filter (populasi keseluruhan >= ambang)
  const overallDeptCounts = new Map<string, number>();
  for (const emp of params.employees) {
    const dept = emp.department?.trim() || '';
    if (!dept) continue;
    overallDeptCounts.set(dept, (overallDeptCounts.get(dept) ?? 0) + 1);
  }

  const availableFilterCohorts = Array.from(overallDeptCounts.entries())
    .filter(([, count]) => count >= threshold)
    .map(([dept]) => dept)
    .sort((a, b) => a.localeCompare(b, 'id'));

  if (params.employees.length === 0) {
    return {
      breakdown: {
        status: 'empty',
        rows: [],
        availableFilterCohorts: [],
        hasMergedSmallGroup: false,
        hasHiddenSmallGroup: false,
        suppressedCohortCount: 0,
      },
      filterRiskBlocked: false,
      filteredEmployees: [],
    };
  }

  const isSpecificCohort =
    params.selectedCohort !== ORCA_POD_ALL_COHORTS_VALUE && params.selectedCohort.trim().length > 0;
  const isSpecificTenure = params.selectedTenureBand !== 'all';

  // Filter berdasarkan pilihan pengguna
  const filteredEmployees = params.employees.filter((emp) => {
    if (isSpecificCohort) {
      const dept = emp.department?.trim() || '';
      if (dept.toLowerCase() !== params.selectedCohort.trim().toLowerCase()) {
        return false;
      }
    }
    if (isSpecificTenure && emp.tenureBand !== params.selectedTenureBand) {
      return false;
    }
    return true;
  });

  // A4: Kombinasi filter lintas dimensi (Kelompok + Masa Kerja) berisiko mengisolasi individu,
  // atau hasil filter menghasilkan irisan lebih kecil dari ambang privasi (atau > 0 namun < threshold).
  const isCombinedFilter = isSpecificCohort && isSpecificTenure;
  const isSmallFilteredSlice =
    (isSpecificCohort || isSpecificTenure) &&
    filteredEmployees.length > 0 &&
    filteredEmployees.length < threshold;
  const isSmallCombinedSlice =
    isCombinedFilter &&
    (filteredEmployees.length < threshold * 2 || filteredEmployees.length < threshold);

  if (isSmallFilteredSlice || isSmallCombinedSlice) {
    return {
      breakdown: {
        status: 'masked_by_filter_risk',
        rows: [],
        availableFilterCohorts,
        hasMergedSmallGroup: false,
        hasHiddenSmallGroup: true,
        suppressedCohortCount: 1,
      },
      filterRiskBlocked: true,
      filteredEmployees,
    };
  }

  if (filteredEmployees.length === 0) {
    return {
      breakdown: {
        status: 'empty',
        rows: [],
        availableFilterCohorts,
        hasMergedSmallGroup: false,
        hasHiddenSmallGroup: false,
        suppressedCohortCount: 0,
      },
      filterRiskBlocked: false,
      filteredEmployees,
    };
  }

  // Kelompokkan per departemen pada himpunan terfilter
  const grouped = new Map<string, { total: number; active: number }>();
  for (const emp of filteredEmployees) {
    const label = emp.department?.trim() || '';
    const existing = grouped.get(label) ?? { total: 0, active: 0 };
    existing.total += 1;
    if (emp.membershipStatus === 'active') {
      existing.active += 1;
    }
    grouped.set(label, existing);
  }

  const visibleRows: OrcaPodCohortRow[] = [];
  let smallTotal = 0;
  let smallActive = 0;
  let suppressedCohortCount = 0;

  for (const [label, stats] of Array.from(grouped.entries())) {
    if (!label || stats.total < threshold) {
      smallTotal += stats.total;
      smallActive += stats.active;
      suppressedCohortCount += 1;
    } else {
      const ratePct = roundToOneDecimal((stats.active / stats.total) * 100);
      visibleRows.push({
        id: `cohort-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        label,
        participationRatePct: ratePct,
        isMergedGroup: false,
        isHiddenForPrivacy: false,
      });
    }
  }

  visibleRows.sort((a, b) => {
    const rateA = a.participationRatePct ?? -1;
    const rateB = b.participationRatePct ?? -1;
    if (rateB !== rateA) return rateB - rateA;
    return a.label.localeCompare(b.label, 'id');
  });

  let hasMergedSmallGroup = false;
  let hasHiddenSmallGroup = false;

  if (smallTotal >= threshold) {
    // Gabungkan kelompok kecil menjadi "Kelompok Lainnya" (A3)
    const mergedRate = roundToOneDecimal((smallActive / smallTotal) * 100);
    visibleRows.push({
      id: 'cohort-merged-others',
      label: ORCA_POD_MERGED_COHORT_LABEL,
      participationRatePct: mergedRate,
      isMergedGroup: true,
      isHiddenForPrivacy: false,
    });
    hasMergedSmallGroup = true;
  } else if (smallTotal > 0) {
    // Jika gabungan kelompok kecil masih < threshold, sembunyikan nilainya (A3)
    visibleRows.push({
      id: 'cohort-hidden-small',
      label: ORCA_POD_HIDDEN_COHORT_LABEL,
      participationRatePct: null,
      isMergedGroup: false,
      isHiddenForPrivacy: true,
    });
    hasHiddenSmallGroup = true;
  }

  const hasAnyVisibleRate = visibleRows.some((row) => row.participationRatePct !== null);
  if (!hasAnyVisibleRate) {
    return {
      breakdown: {
        status: 'suppressed_all',
        rows: visibleRows,
        availableFilterCohorts,
        hasMergedSmallGroup: false,
        hasHiddenSmallGroup: true,
        suppressedCohortCount,
      },
      filterRiskBlocked: false,
      filteredEmployees,
    };
  }

  return {
    breakdown: {
      status: 'ready',
      rows: visibleRows,
      availableFilterCohorts,
      hasMergedSmallGroup,
      hasHiddenSmallGroup,
      suppressedCohortCount,
    },
    filterRiskBlocked: false,
    filteredEmployees,
  };
}

/**
 * Evaluasi kesegaran data sumber (AC-4 / A6).
 */
export function evaluateOrcaPodFreshness(
  sourceDataAsOf: Date | null,
  referenceNow: Date = new Date(),
  staleThresholdHours: number = ORCA_POD_STALE_THRESHOLD_HOURS
): OrcaPodFreshnessStatus {
  if (!sourceDataAsOf) return 'stale';
  const ageMs = referenceNow.getTime() - sourceDataAsOf.getTime();
  return ageMs > staleThresholdHours * 60 * 60 * 1000 ? 'stale' : 'fresh';
}

/**
 * Penjaga runtime ketat: memeriksa secara rekursif bahwa objek payload agregat
 * TIDAK memuat kunci properti sensitif milik individu (identitas, saldo, transaksi, gaji).
 */
export function assertAggregatePayloadFreeOfIndividualFields(
  payload: unknown,
  path: string = 'root'
): void {
  if (payload === null || payload === undefined || typeof payload !== 'object') {
    return;
  }

  if (Array.isArray(payload)) {
    for (let i = 0; i < payload.length; i += 1) {
      assertAggregatePayloadFreeOfIndividualFields(payload[i], `${path}[${i}]`);
    }
    return;
  }

  for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
    if (ORCA_POD_FORBIDDEN_RESPONSE_KEYS.has(key)) {
      throw new Error(
        `PRIVACY_VIOLATION: Kunci data individu terlarang "${key}" ditemukan pada ${path}.${key}`
      );
    }
    assertAggregatePayloadFreeOfIndividualFields(value, `${path}.${key}`);
  }
}
