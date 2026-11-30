import {
  getTodayWibDateString,
  parseCalendarDateUtc,
} from '../constants/orca-goals';
import type {
  GoalDepositSimulation,
  GoalEditableStatus,
  GoalPaceStatus,
  GoalProgressMetrics,
  GoalsAggregateSummary,
} from '../types/orca-goals';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Menghitung selisih hari kalender dari `referenceDateStr` ke `targetDateStr` (format YYYY-MM-DD).
 * Bernilai negatif bila tenggat sudah lewat.
 */
export function computeRemainingDays(
  targetDateStr: string,
  referenceDateStr: string = getTodayWibDateString()
): number {
  const targetUtc = parseCalendarDateUtc(targetDateStr);
  const refUtc = parseCalendarDateUtc(referenceDateStr);
  if (!targetUtc || !refUtc) return 0;
  return Math.round((targetUtc.getTime() - refUtc.getTime()) / MS_PER_DAY);
}

/**
 * Membagi nilai portofolio PB-20 secara proporsional ke setiap tujuan AKTIF
 * menggunakan metode largest-remainder agar jumlah alokasi tepat sama dengan
 * `totalPortfolioIdr` tanpa penghitungan ganda lintas tujuan.
 */
export function distributePortfolioAcrossGoals(
  goals: ReadonlyArray<{ id: string; targetAmountIdr: number; status: GoalEditableStatus }>,
  totalPortfolioIdr: number
): Map<string, number> {
  const allocationMap = new Map<string, number>();
  for (const goal of goals) {
    allocationMap.set(goal.id, 0);
  }

  const safePortfolio = Math.max(0, Math.round(totalPortfolioIdr));
  if (safePortfolio <= 0) {
    return allocationMap;
  }

  const activeGoals = goals.filter(
    (g) => g.status === 'ACTIVE' && Number.isFinite(g.targetAmountIdr) && g.targetAmountIdr > 0
  );
  if (activeGoals.length === 0) {
    return allocationMap;
  }

  const totalTarget = activeGoals.reduce((sum, g) => sum + g.targetAmountIdr, 0);
  if (totalTarget <= 0) {
    return allocationMap;
  }

  const rawShares = activeGoals.map((g) => ({
    id: g.id,
    exact: (safePortfolio * g.targetAmountIdr) / totalTarget,
    target: g.targetAmountIdr,
  }));

  const floored = rawShares.map((item) => ({
    ...item,
    floorVal: Math.floor(item.exact),
    frac: item.exact - Math.floor(item.exact),
  }));

  let remainder = safePortfolio - floored.reduce((sum, item) => sum + item.floorVal, 0);

  const ranked = [...floored].sort((a, b) => b.frac - a.frac || b.target - a.target);
  for (let i = 0; i < ranked.length && remainder > 0; i += 1) {
    ranked[i].floorVal += 1;
    remainder -= 1;
  }

  for (const item of ranked) {
    allocationMap.set(item.id, item.floorVal);
  }

  return allocationMap;
}

/**
 * Menghitung persentase dan rincian progres pencapaian satu tujuan finansial
 * berdasarkan dana tercatat manual opsional + referensi porsi portofolio PB-20.
 */
export function computeGoalProgress(params: {
  targetAmountIdr: number;
  manualCurrentAmountIdr?: number | null;
  portfolioReferenceShareIdr?: number;
}): GoalProgressMetrics {
  const target = Math.max(0, Math.round(params.targetAmountIdr));
  const manual = Math.max(0, Math.round(params.manualCurrentAmountIdr ?? 0));
  const portfolioShare = Math.max(0, Math.round(params.portfolioReferenceShareIdr ?? 0));
  const totalTracked = manual + portfolioShare;
  const remaining = Math.max(0, target - totalTracked);

  const rawPercent = target > 0 ? roundTo((totalTracked / target) * 100, 1) : 0;
  const clampedPercent = Math.min(100, Math.max(0, rawPercent));

  return {
    manualCurrentAmountIdr: manual,
    portfolioReferenceShareIdr: portfolioShare,
    totalTrackedAmountIdr: totalTracked,
    remainingAmountIdr: remaining,
    progressPercent: clampedPercent,
    rawProgressPercent: rawPercent,
    isTargetReached: target > 0 && totalTracked >= target,
  };
}

/**
 * Menghitung simulasi rekomendasi setoran berkala linear (tanpa asumsi imbal hasil investasi)
 * untuk membantu pengguna memahami besaran setoran per bulan atau per 2 minggu.
 */
export function computeGoalDepositSimulation(params: {
  targetAmountIdr: number;
  currentTrackedAmountIdr?: number;
  targetDate: string;
  referenceDate?: string;
  activeMonthlyContributionIdr?: number;
}): GoalDepositSimulation {
  const target = Math.max(0, Math.round(params.targetAmountIdr));
  const current = Math.max(0, Math.round(params.currentTrackedAmountIdr ?? 0));
  const remainingAmountIdr = Math.max(0, target - current);
  const activeMonthly = Math.max(0, Math.round(params.activeMonthlyContributionIdr ?? 0));

  const signedDays = computeRemainingDays(
    params.targetDate,
    params.referenceDate ?? getTodayWibDateString()
  );
  const isPastDue = signedDays < 0;
  const remainingDays = Math.max(0, signedDays);
  const remainingMonths = isPastDue ? 0 : Math.max(1, Math.ceil(remainingDays / 30));
  const remainingBiweeklyPeriods = isPastDue ? 0 : Math.max(1, Math.ceil(remainingDays / 14));

  const recommendedMonthlyDepositIdr =
    remainingAmountIdr === 0
      ? 0
      : remainingMonths > 0
        ? Math.ceil(remainingAmountIdr / remainingMonths)
        : remainingAmountIdr;

  const recommendedBiweeklyDepositIdr =
    remainingAmountIdr === 0
      ? 0
      : remainingBiweeklyPeriods > 0
        ? Math.ceil(remainingAmountIdr / remainingBiweeklyPeriods)
        : remainingAmountIdr;

  const monthlyGapIdr = Math.max(0, recommendedMonthlyDepositIdr - activeMonthly);
  const instructionCoveragePercent =
    recommendedMonthlyDepositIdr > 0 && activeMonthly > 0
      ? Math.min(100, Math.round((activeMonthly / recommendedMonthlyDepositIdr) * 100))
      : null;

  let paceStatus: GoalPaceStatus;
  if (remainingAmountIdr === 0 && target > 0) {
    paceStatus = 'ACHIEVED';
  } else if (isPastDue) {
    paceStatus = 'PAST_DUE';
  } else if (activeMonthly > 0 && activeMonthly >= recommendedMonthlyDepositIdr) {
    paceStatus = 'ON_TRACK';
  } else if (activeMonthly > 0) {
    paceStatus = 'NEEDS_TOPUP';
  } else {
    paceStatus = 'PLANNING_ONLY';
  }

  return {
    remainingDays,
    remainingMonths,
    remainingBiweeklyPeriods,
    isPastDue,
    remainingAmountIdr,
    recommendedMonthlyDepositIdr,
    recommendedBiweeklyDepositIdr,
    activeMonthlyContributionIdr: activeMonthly,
    monthlyGapIdr,
    instructionCoveragePercent,
    paceStatus,
  };
}

/**
 * Menghitung kontribusi bulanan ekuivalen dari satu instruksi berkala Orca Stream (PB-17/18).
 */
export function computeInstructionMonthlyEquivalentIdr(params: {
  contributionType: string;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  scheduleFrequency: string;
  baseSalaryIdr: number | null;
}): { monthlyAmountIdr: number; isEstimatedMissingSalary: boolean } {
  const multiplier = params.scheduleFrequency === 'BIWEEKLY' ? 2 : 1;

  if (params.contributionType === 'NOMINAL') {
    const perCycle = Math.max(0, params.contributionAmountIdr ?? 0);
    return {
      monthlyAmountIdr: Math.round(perCycle * multiplier),
      isEstimatedMissingSalary: false,
    };
  }

  if (
    params.contributionType === 'PERSENTASE' &&
    params.contributionPercentageBps != null &&
    params.contributionPercentageBps > 0
  ) {
    if (params.baseSalaryIdr == null || params.baseSalaryIdr <= 0) {
      return {
        monthlyAmountIdr: 0,
        isEstimatedMissingSalary: true,
      };
    }
    const perCycle = Math.round((params.baseSalaryIdr * params.contributionPercentageBps) / 10000);
    return {
      monthlyAmountIdr: Math.round(perCycle * multiplier),
      isEstimatedMissingSalary: false,
    };
  }

  return {
    monthlyAmountIdr: 0,
    isEstimatedMissingSalary: false,
  };
}

/**
 * Menghitung ringkasan agregat seluruh tujuan finansial milik pengguna.
 */
export function computeGoalsAggregateSummary(
  goals: ReadonlyArray<{
    status: GoalEditableStatus;
    targetAmountIdr: number;
    progress: GoalProgressMetrics;
    simulation: GoalDepositSimulation;
  }>,
  portfolioMarketValueIdr: number
): GoalsAggregateSummary {
  const activeGoals = goals.filter((g) => g.status === 'ACTIVE');
  const completedGoalCount = goals.filter(
    (g) => g.status === 'COMPLETED' || g.progress.isTargetReached
  ).length;

  const totalTargetAmountIdr = activeGoals.reduce((sum, g) => sum + g.targetAmountIdr, 0);
  const totalManualAmountIdr = activeGoals.reduce(
    (sum, g) => sum + g.progress.manualCurrentAmountIdr,
    0
  );
  const totalTrackedAmountIdr =
    activeGoals.length > 0
      ? totalManualAmountIdr + Math.max(0, Math.round(portfolioMarketValueIdr))
      : 0;

  const overallProgressPercent =
    totalTargetAmountIdr > 0
      ? Math.min(100, roundTo((totalTrackedAmountIdr / totalTargetAmountIdr) * 100, 1))
      : 0;

  const totalRecommendedMonthlyDepositIdr = activeGoals.reduce(
    (sum, g) => sum + g.simulation.recommendedMonthlyDepositIdr,
    0
  );

  return {
    activeGoalCount: activeGoals.length,
    completedGoalCount,
    totalTargetAmountIdr,
    totalManualAmountIdr,
    totalTrackedAmountIdr,
    overallProgressPercent,
    totalRecommendedMonthlyDepositIdr,
  };
}
