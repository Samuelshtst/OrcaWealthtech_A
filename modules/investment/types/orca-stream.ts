import type { AuthSessionUser } from '@/modules/auth/types/login';
import type { ProgramConsentRecord } from './program-consent';
import type { RdpuProductSummary } from './rdpu-catalog';

export const INSTRUCTION_CONTRIBUTION_TYPES = ['NOMINAL', 'PERSENTASE'] as const;
export type InstructionContributionType = (typeof INSTRUCTION_CONTRIBUTION_TYPES)[number];

export const INSTRUCTION_SCHEDULE_FREQUENCIES = ['MONTHLY', 'BIWEEKLY'] as const;
export type InstructionScheduleFrequency = (typeof INSTRUCTION_SCHEDULE_FREQUENCIES)[number];

export const INSTRUCTION_LIFECYCLE_STATUSES = ['ACTIVE', 'PAUSED', 'CANCELED'] as const;
export type InstructionLifecycleStatus = (typeof INSTRUCTION_LIFECYCLE_STATUSES)[number];

export const INSTRUCTION_PROCESSING_STATUSES = [
  'PENDING_PROCESSING',
  'UNCONFIRMED_INTEGRATION',
  'SUBMITTED_SANDBOX',
  'CONFIRMED',
  'FAILED',
] as const;
export type InstructionProcessingStatus = (typeof INSTRUCTION_PROCESSING_STATUSES)[number];

export const INSTRUCTION_HISTORY_ACTION_TYPES = [
  'CREATED',
  'UPDATED',
  'PAUSED',
  'RESUMED',
  'CANCELED',
] as const;
export type InstructionHistoryActionType = (typeof INSTRUCTION_HISTORY_ACTION_TYPES)[number];

export const INSTRUCTION_REQUEST_STATUSES = [
  'SUBMITTED',
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'REJECTED',
  'FAILED',
] as const;
export type InstructionRequestStatus = (typeof INSTRUCTION_REQUEST_STATUSES)[number];

export interface OrcaStreamProgramRules {
  programTermId: string;
  termsVersion: string;
  allowNominalContribution: boolean;
  allowPercentageContribution: boolean;
  minAmountIdr: number;
  maxAmountIdr: number;
  minPercentageBps: number;
  maxPercentageBps: number;
  allowedFrequencies: InstructionScheduleFrequency[];
  payrollExecutionDay: number;
  payrollCutoffLeadDays: number;
  payrollProcessorName: string;
  investmentProcessorName: string;
}

export interface OrcaStreamSalaryStatus {
  status: 'available' | 'missing' | 'stale';
  baseSalaryIdr: number | null;
  salarySyncedAt: string | null;
}

export interface OrcaStreamScheduleWindow {
  frequency: InstructionScheduleFrequency;
  scheduleDayOfMonth: number;
  effectiveDateIso: string;
  cutoffDateIso: string;
  nextPeriodEffectiveDateIso: string;
  nextPeriodCutoffDateIso: string;
  isCurrentPeriodPastCutoff: boolean;
}

export interface OrcaStreamEmployeeContext {
  userId: string;
  employeeProfileId: string | null;
  companyId: string | null;
  companyName: string | null;
  companyCode: string | null;
  employeeNumber: string | null;
  department: string | null;
  jobPosition: string | null;
  membershipActive: boolean;
  programActive: boolean;
  ineligibleReason: string | null;
}

export interface OrcaStreamConfigSnapshot {
  referenceCode: string;
  productId: string;
  productCode: string;
  productSlug: string;
  productName: string;
  partnerName: string;
  consentId: string;
  consentTermsVersion: string;
  programTermId: string;
  termsVersion: string;
  contributionType: InstructionContributionType;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  estimatedAmountFromSalaryIdr: number | null;
  scheduleFrequency: InstructionScheduleFrequency;
  scheduleDayOfMonth: number;
  cutoffDate: string;
  effectiveDate: string;
  payrollProcessorName: string;
  investmentProcessorName: string;
  rulesSnapshot: {
    minAmountIdr: number;
    maxAmountIdr: number;
    minPercentageBps: number;
    maxPercentageBps: number;
    payrollExecutionDay: number;
    payrollCutoffLeadDays: number;
  };
}

export interface OrcaStreamInstructionHistoryItem {
  id: string;
  instructionId: string;
  changeRequestRef: string;
  actionType: InstructionHistoryActionType;
  versionNumber: number;
  previousStatus: InstructionLifecycleStatus | null;
  newStatus: InstructionLifecycleStatus;
  requestStatus: InstructionRequestStatus;
  effectiveDate: string;
  cutoffDate: string | null;
  reason: string | null;
  createdAt: string;
  summary: string;
}

export interface OrcaStreamInstructionRecord {
  id: string;
  referenceCode: string;
  userId: string;
  employeeProfileId: string;
  companyId: string;
  consentId: string;
  productId: string;
  productCode: string | null;
  productSlug: string | null;
  productName: string;
  programTermId: string;
  termsVersion: string;
  contributionType: InstructionContributionType;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  scheduleFrequency: InstructionScheduleFrequency;
  scheduleDayOfMonth: number;
  cutoffDate: string;
  effectiveDate: string;
  nextExecutionDate: string | null;
  status: InstructionLifecycleStatus;
  processingStatus: InstructionProcessingStatus;
  version: number;
  payrollProcessorName: string;
  investmentProcessorName: string;
  pausedAt: string | null;
  canceledAt: string | null;
  statusReason: string | null;
  createdAt: string;
  updatedAt: string;
  configSnapshot: OrcaStreamConfigSnapshot | null;
  histories: OrcaStreamInstructionHistoryItem[];
}

export interface OrcaStreamWorkspaceData {
  user: AuthSessionUser;
  employeeContext: OrcaStreamEmployeeContext;
  activeConsent: ProgramConsentRecord | null;
  rules: OrcaStreamProgramRules | null;
  products: RdpuProductSummary[];
  preselectedProductId: string | null;
  salaryStatus: OrcaStreamSalaryStatus;
  scheduleWindows: Record<InstructionScheduleFrequency, OrcaStreamScheduleWindow>;
  hasConnectedPayrollIntegration: boolean;
  instructions: OrcaStreamInstructionRecord[];
  fetchedAt: string;
}

export type OrcaStreamInitialState =
  | {
      kind: 'ready';
      data: OrcaStreamWorkspaceData;
    }
  | {
      kind: 'inactive_account';
      sessionUser: AuthSessionUser;
      message: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'role_not_allowed';
      sessionUser: AuthSessionUser;
      message: string;
      reasonDetail?: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

export type OrcaStreamFieldKey =
  | 'contributionType'
  | 'contributionAmountIdr'
  | 'contributionPercentageBps'
  | 'productId'
  | 'scheduleFrequency'
  | 'effectiveDate'
  | 'consentId'
  | 'programTermId'
  | 'termsVersion';

export type OrcaStreamFieldErrors = Partial<Record<OrcaStreamFieldKey, string>>;

export type LoadOrcaStreamWorkspaceResult =
  | {
      ok: true;
      data: OrcaStreamWorkspaceData;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'INACTIVE_ACCOUNT'
        | 'ROLE_NOT_ALLOWED'
        | 'SERVICE_UNAVAILABLE'
        | 'LOAD_FAILED';
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    };

export type CreateOrcaStreamInstructionResult =
  | {
      ok: true;
      mode: 'created' | 'idempotent_replay';
      instruction: OrcaStreamInstructionRecord;
      workspace: OrcaStreamWorkspaceData;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'INACTIVE_ACCOUNT'
        | 'ROLE_NOT_ALLOWED'
        | 'PROGRAM_INACTIVE'
        | 'CONSENT_REQUIRED'
        | 'CONSENT_REVOKED_OR_EXPIRED'
        | 'PRODUCT_UNAVAILABLE'
        | 'METHOD_NOT_ALLOWED'
        | 'SALARY_DATA_UNAVAILABLE'
        | 'SCHEDULE_PAST_CUTOFF'
        | 'RULES_CHANGED'
        | 'VALIDATION_ERROR'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: OrcaStreamFieldErrors;
      nextEffectiveDateIso?: string;
      nextCutoffDateIso?: string;
      latestWorkspace?: OrcaStreamWorkspaceData;
    };
