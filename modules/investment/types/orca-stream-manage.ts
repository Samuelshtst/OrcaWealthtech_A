import type { AuthSessionUser } from '@/modules/auth/types/login';
import type {
  InstructionContributionType,
  InstructionHistoryActionType,
  InstructionLifecycleStatus,
  InstructionProcessingStatus,
  InstructionScheduleFrequency,
  OrcaStreamConfigSnapshot,
  OrcaStreamEmployeeContext,
  OrcaStreamInstructionRecord,
  OrcaStreamProgramRules,
  OrcaStreamSalaryStatus,
} from './orca-stream';
import type { ProgramConsentRecord } from './program-consent';

export const PAUSE_REASON_CATEGORIES = [
  'kebutuhan_sementara',
  'penyesuaian_anggaran',
  'evaluasi_produk',
  'lainnya',
] as const;
export type PauseReasonCategory = (typeof PAUSE_REASON_CATEGORIES)[number];

export const CANCEL_REASON_CATEGORIES = [
  'tidak_melanjutkan',
  'beralih_instrumen',
  'perubahan_keuangan',
  'lainnya',
] as const;
export type CancelReasonCategory = (typeof CANCEL_REASON_CATEGORIES)[number];

export interface OrcaStreamManageCutoffSchedule {
  frequency: InstructionScheduleFrequency;
  scheduleDayOfMonth: number;
  currentPeriodEffectiveDateIso: string;
  currentPeriodCutoffDateIso: string;
  effectiveDateIso: string;
  cutoffDateIso: string;
  nextExecutionDateIso: string;
  isCurrentPeriodPastCutoff: boolean;
  effectivePeriodLabel: string;
  impactDescription: string;
}

export interface OrcaStreamManageCapabilities {
  canUpdate: boolean;
  canPause: boolean;
  canResume: boolean;
  canCancel: boolean;
  lockReasonCode:
    | null
    | 'PROCESSING_LOCKED'
    | 'CANCELED_TERMINAL'
    | 'CONSENT_INVALID'
    | 'PROGRAM_INACTIVE'
    | 'PAUSED_MUST_RESUME_FIRST';
  lockMessage: string | null;
}

export interface OrcaStreamInstructionHistoryDetail {
  id: string;
  instructionId: string;
  changeRequestRef: string;
  actionType: InstructionHistoryActionType;
  versionNumber: number;
  previousStatus: InstructionLifecycleStatus | null;
  newStatus: InstructionLifecycleStatus;
  requestStatus: 'SUBMITTED' | 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'REJECTED' | 'FAILED';
  effectiveDate: string;
  cutoffDate: string | null;
  reason: string | null;
  createdAt: string;
  actorName: string | null;
  summary: string;
  previousSnapshot: OrcaStreamConfigSnapshot | null;
  newSnapshot: OrcaStreamConfigSnapshot | null;
}

export interface OrcaStreamManageWorkspaceData {
  user: AuthSessionUser;
  employeeContext: OrcaStreamEmployeeContext;
  activeConsent: ProgramConsentRecord | null;
  rules: OrcaStreamProgramRules;
  productMinimumInvestmentIdr: number | null;
  productIsEligible: boolean;
  salaryStatus: OrcaStreamSalaryStatus;
  hasConnectedPayrollIntegration: boolean;
  instruction: OrcaStreamInstructionRecord;
  histories: OrcaStreamInstructionHistoryDetail[];
  currentCutoffSchedule: OrcaStreamManageCutoffSchedule;
  capabilities: OrcaStreamManageCapabilities;
  fetchedAt: string;
}

export type OrcaStreamManageInitialState =
  | {
      kind: 'ready';
      data: OrcaStreamManageWorkspaceData;
    }
  | {
      kind: 'inactive_account';
      sessionUser: AuthSessionUser;
      message: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'forbidden';
      sessionUser: AuthSessionUser;
      message: string;
      reasonDetail?: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'not_found';
      sessionUser: AuthSessionUser;
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

export type OrcaStreamManageFieldKey =
  | 'instructionId'
  | 'contributionType'
  | 'contributionAmountIdr'
  | 'contributionPercentageBps'
  | 'scheduleFrequency'
  | 'scheduleDayOfMonth'
  | 'expectedEffectiveDate'
  | 'expectedVersion'
  | 'reasonCategory'
  | 'reasonNote'
  | 'confirmPause'
  | 'confirmPermanentCancel'
  | 'reason';

export type OrcaStreamManageFieldErrors = Partial<Record<OrcaStreamManageFieldKey, string>>;

export type LoadOrcaStreamManageResult =
  | {
      ok: true;
      data: OrcaStreamManageWorkspaceData;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'INACTIVE_ACCOUNT'
        | 'ROLE_NOT_ALLOWED'
        | 'FORBIDDEN_NOT_OWNER'
        | 'NOT_FOUND'
        | 'SERVICE_UNAVAILABLE'
        | 'LOAD_FAILED';
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    };

export type MutateOrcaStreamInstructionErrorCode =
  | 'UNAUTHENTICATED'
  | 'INACTIVE_ACCOUNT'
  | 'ROLE_NOT_ALLOWED'
  | 'FORBIDDEN_NOT_OWNER'
  | 'NOT_FOUND'
  | 'PROGRAM_INACTIVE'
  | 'CONSENT_INVALID'
  | 'INSTRUCTION_LOCKED'
  | 'INVALID_STATE_TRANSITION'
  | 'PRODUCT_UNAVAILABLE'
  | 'METHOD_NOT_ALLOWED'
  | 'SALARY_DATA_UNAVAILABLE'
  | 'NO_CHANGES_DETECTED'
  | 'VERSION_CONFLICT'
  | 'CUTOFF_CHANGED'
  | 'VALIDATION_ERROR'
  | 'SAVE_FAILED';

export type MutateOrcaStreamInstructionResult =
  | {
      ok: true;
      mode: 'applied' | 'idempotent_replay';
      actionType: 'UPDATED' | 'PAUSED' | 'RESUMED' | 'CANCELED';
      changeRequestRef: string;
      instruction: OrcaStreamInstructionRecord;
      workspace: OrcaStreamManageWorkspaceData;
      message: string;
      effectivePeriodLabel: string;
      processingStatus: InstructionProcessingStatus;
    }
  | {
      ok: false;
      code: MutateOrcaStreamInstructionErrorCode;
      message: string;
      fieldErrors?: OrcaStreamManageFieldErrors;
      latestWorkspace?: OrcaStreamManageWorkspaceData;
      refreshedSchedule?: OrcaStreamManageCutoffSchedule;
    };

export interface OrcaStreamUpdatePayload {
  instructionId: string;
  contributionType: InstructionContributionType;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  scheduleFrequency: InstructionScheduleFrequency;
  scheduleDayOfMonth: number;
  expectedEffectiveDate: string;
  expectedVersion: number;
  reason?: string;
  idempotencyKey?: string;
}

export interface OrcaStreamPausePayload {
  instructionId: string;
  expectedVersion: number;
  expectedEffectiveDate: string;
  reasonCategory: PauseReasonCategory;
  reasonNote?: string;
  confirmPause: true;
  idempotencyKey?: string;
}

export interface OrcaStreamResumePayload {
  instructionId: string;
  expectedVersion: number;
  expectedEffectiveDate: string;
  reason?: string;
  idempotencyKey?: string;
}

export interface OrcaStreamCancelPayload {
  instructionId: string;
  expectedVersion: number;
  expectedEffectiveDate: string;
  reasonCategory: CancelReasonCategory;
  reasonNote?: string;
  confirmPermanentCancel: true;
  idempotencyKey?: string;
}
