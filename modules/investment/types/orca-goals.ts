import type { AuthSessionUser } from '@/modules/auth/types/login';

export const GOAL_CATEGORIES = [
  'EMERGENCY_FUND',
  'EDUCATION',
  'HOUSING',
  'RETIREMENT',
  'OTHER',
] as const;

export type GoalCategory = (typeof GOAL_CATEGORIES)[number];

export const GOAL_STATUSES = ['ACTIVE', 'COMPLETED', 'ARCHIVED', 'DELETED'] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export const GOAL_EDITABLE_STATUSES = ['ACTIVE', 'COMPLETED', 'ARCHIVED'] as const;
export type GoalEditableStatus = (typeof GOAL_EDITABLE_STATUSES)[number];

export const GOAL_SIMULATION_FREQUENCIES = ['MONTHLY', 'BIWEEKLY'] as const;
export type GoalSimulationFrequency = (typeof GOAL_SIMULATION_FREQUENCIES)[number];

export type GoalPaceStatus =
  | 'ACHIEVED'
  | 'PAST_DUE'
  | 'ON_TRACK'
  | 'NEEDS_TOPUP'
  | 'PLANNING_ONLY';

/**
 * Hasil kalkulasi simulasi rekomendasi setoran berkala linear (0% asumsi imbal hasil,
 * selaras AC-5 bahwa Orca Goals hanya alat perencanaan dan tidak menjamin hasil investasi).
 */
export interface GoalDepositSimulation {
  remainingDays: number;
  remainingMonths: number;
  remainingBiweeklyPeriods: number;
  isPastDue: boolean;
  remainingAmountIdr: number;
  recommendedMonthlyDepositIdr: number;
  recommendedBiweeklyDepositIdr: number;
  activeMonthlyContributionIdr: number;
  monthlyGapIdr: number;
  instructionCoveragePercent: number | null;
  paceStatus: GoalPaceStatus;
}

/**
 * Rincian progres pencapaian satu tujuan finansial terhadap portofolio PB-20
 * (alokasi proporsional ternormalisasi) dan catatan dana manual opsional pengguna.
 */
export interface GoalProgressMetrics {
  manualCurrentAmountIdr: number;
  portfolioReferenceShareIdr: number;
  totalTrackedAmountIdr: number;
  remainingAmountIdr: number;
  /** Dibatasi 0..100 untuk tampilan progress bar */
  progressPercent: number;
  /** Persentase mentah (dapat >100 bila dana melebihi target) */
  rawProgressPercent: number;
  isTargetReached: boolean;
}

export interface FinancialGoalItem {
  id: string;
  name: string;
  category: GoalCategory;
  currency: string;
  targetAmountIdr: number;
  manualCurrentAmountIdr: number | null;
  /** Format tanggal kalender YYYY-MM-DD (WIB) untuk input date dan tampilan deterministik */
  targetDate: string;
  notes: string | null;
  status: GoalEditableStatus;
  createdAt: string;
  updatedAt: string;
  progress: GoalProgressMetrics;
  simulation: GoalDepositSimulation;
}

/**
 * Ringkasan referensi portofolio (PB-20) dan instruksi berkala aktif (PB-17/18)
 * untuk konteks pemantauan progres di halaman Orca Goals.
 */
export interface GoalsReferenceContext {
  portfolioMarketValueIdr: number;
  portfolioInvestedCostIdr: number;
  hasPortfolioData: boolean;
  portfolioSourceLabel: string;
  portfolioAsOf: string | null;
  activeInstructionCount: number;
  activeMonthlyContributionIdr: number;
  hasUnestimatedPercentageInstruction: boolean;
}

export interface GoalsAggregateSummary {
  activeGoalCount: number;
  completedGoalCount: number;
  totalTargetAmountIdr: number;
  totalManualAmountIdr: number;
  totalTrackedAmountIdr: number;
  overallProgressPercent: number;
  totalRecommendedMonthlyDepositIdr: number;
}

export interface OrcaGoalsWorkspaceData {
  sessionUser: AuthSessionUser;
  companyName: string | null;
  referenceContext: GoalsReferenceContext;
  summary: GoalsAggregateSummary;
  goals: FinancialGoalItem[];
  selectedGoalId: string | null;
}

export type GoalFieldKey =
  | 'name'
  | 'category'
  | 'targetAmountIdr'
  | 'targetDate'
  | 'manualCurrentAmountIdr'
  | 'notes'
  | 'simulationFrequency';

export type GoalFieldErrors = Partial<Record<GoalFieldKey, string>>;

export type OrcaGoalsErrorCode =
  | 'UNAUTHENTICATED'
  | 'INACTIVE_ACCOUNT'
  | 'ROLE_NOT_ALLOWED'
  | 'FORBIDDEN_OWNER'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'UNAVAILABLE';

export type LoadOrcaGoalsResult =
  | {
      ok: true;
      data: OrcaGoalsWorkspaceData;
    }
  | {
      ok: false;
      code: Exclude<OrcaGoalsErrorCode, 'VALIDATION_ERROR'>;
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    };

export type GoalDetailResult =
  | {
      ok: true;
      goal: FinancialGoalItem;
      workspace: OrcaGoalsWorkspaceData;
    }
  | {
      ok: false;
      code: Exclude<OrcaGoalsErrorCode, 'VALIDATION_ERROR'>;
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    };

export type SaveFinancialGoalResult =
  | {
      ok: true;
      goal: FinancialGoalItem;
      workspace: OrcaGoalsWorkspaceData;
      message: string;
    }
  | {
      ok: false;
      code: OrcaGoalsErrorCode;
      message: string;
      fieldErrors?: GoalFieldErrors;
    };

export type DeleteFinancialGoalResult =
  | {
      ok: true;
      deletedGoalId: string;
      workspace: OrcaGoalsWorkspaceData;
      message: string;
    }
  | {
      ok: false;
      code: OrcaGoalsErrorCode;
      message: string;
    };
