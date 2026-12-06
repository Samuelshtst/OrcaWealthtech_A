import type { AuthSessionUser } from '@/modules/auth/types/login';
import type {
  HrisAccessRole,
  HrisAuthorizedCompanyOption,
  HrisPermissionScope,
} from './hris-integration';

// =============================================================================
// PB-32: Pemrosesan Siklus Investasi Payroll (Mode Sandbox)
// =============================================================================

export type PayrollBatchStatus =
  | 'SCHEDULED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'PARTIALLY_FAILED'
  | 'FAILED'
  | 'NO_ELIGIBLE_INSTRUCTIONS';

export type PayrollValidationStatus =
  | 'PENDING'
  | 'VALID'
  | 'PARTICIPANT_MISMATCH'
  | 'PERIOD_MISMATCH'
  | 'AMOUNT_MISMATCH'
  | 'INSTRUCTION_INACTIVE'
  | 'INVALID';

export type PayrollContributionStatus =
  | 'SCHEDULED'
  | 'PROCESSING'
  | 'CONTRIBUTION_CONFIRMED'
  | 'FAILED'
  | 'NEEDS_REVIEW'
  | 'PENDING_SANDBOX_CONFIRMATION';

export type PayrollCycleSimulationScenario =
  | 'normal'
  | 'amount_mismatch'
  | 'sandbox_failed'
  | 'sandbox_delayed'
  | 'mixed_demo';

export interface PayrollContributionValidationChecks {
  participantMatched: 'ok' | 'error' | 'pending';
  companyMatched: 'ok' | 'error' | 'pending';
  periodMatched: 'ok' | 'error' | 'pending';
  instructionActive: 'ok' | 'error' | 'pending';
  amountMatched: 'ok' | 'error' | 'pending';
}

export interface PayrollCycleContributionItem {
  id: string;
  referenceCode: string;
  batchId: string;
  payrollPeriod: string;
  payrollPeriodLabel: string;
  userId: string;
  employeeProfileId: string;
  employeeName: string;
  employeeNumber: string | null;
  department: string | null;
  instructionId: string;
  instructionReferenceCode: string;
  instructionVersion: number;
  productId: string;
  productName: string;
  partnerId: string;
  partnerName: string;
  currency: string;
  expectedContributionType: 'NOMINAL' | 'PERSENTASE';
  expectedAmountIdr: number;
  expectedPercentageBps: number | null;
  deductedAmountIdr: number | null;
  amountDiscrepancyIdr: number | null;
  validationStatus: PayrollValidationStatus;
  contributionStatus: PayrollContributionStatus;
  validationChecks: PayrollContributionValidationChecks;
  externalPayrollItemRef: string | null;
  rawSandboxStatus: string | null;
  failureReasonSafe: string | null;
  isSimulated: boolean;
  hasConfirmedSettlement: boolean;
  settlementStatus: PayrollReceiptConfirmationStatus | null;
  processedAtIso: string | null;
  processedAtLabel: string | null;
  confirmedAtIso: string | null;
}

export interface PayrollCycleBatchItem {
  id: string;
  referenceCode: string;
  companyId: string;
  integrationId: string | null;
  integrationName: string | null;
  providerName: string | null;
  payrollPeriod: string;
  payrollPeriodLabel: string;
  scheduledDateIso: string;
  scheduledDateLabel: string;
  environment: 'sandbox';
  isSimulated: boolean;
  status: PayrollBatchStatus;
  totalEligibleInstructions: number;
  confirmedCount: number;
  pendingCount: number;
  failedCount: number;
  needsReviewCount: number;
  totalExpectedAmountIdr: number;
  totalConfirmedAmountIdr: number;
  settledCount: number;
  externalBatchRef: string | null;
  triggeredByName: string | null;
  startedAtIso: string | null;
  completedAtIso: string | null;
  completedAtLabel: string | null;
  contributions: PayrollCycleContributionItem[];
}

export interface PayrollActiveInstructionPreview {
  instructionId: string;
  referenceCode: string;
  employeeName: string;
  employeeNumber: string | null;
  department: string | null;
  productName: string;
  contributionType: 'NOMINAL' | 'PERSENTASE';
  estimatedAmountIdr: number | null;
  percentageBps: number | null;
  effectiveDateLabel: string;
}

export interface PayrollConnectedIntegrationSummary {
  id: string;
  name: string;
  providerName: string;
  payrollCycleSchedule: string;
  status: 'connected' | 'disconnected' | 'error';
}

export interface PayrollCycleCompanyScope {
  companyId: string;
  legalName: string;
  accessRole: HrisAccessRole;
  permissionScope: HrisPermissionScope;
  canManage: boolean;
}

export interface PayrollCycleWorkspaceData {
  user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
  company: PayrollCycleCompanyScope;
  organizations: HrisAuthorizedCompanyOption[];
  activePeriod: string;
  availablePeriods: Array<{ value: string; label: string }>;
  connectedIntegrations: PayrollConnectedIntegrationSummary[];
  activeInstructionsPreview: PayrollActiveInstructionPreview[];
  batches: PayrollCycleBatchItem[];
  currentBatch: PayrollCycleBatchItem | null;
}

export type PayrollAuthFailure =
  | { ok: false; code: 'UNAUTHENTICATED'; message: string }
  | {
      ok: false;
      code: 'FORBIDDEN_NO_PERMISSION';
      message: string;
      fallbackPath: string;
      fallbackLabel: string;
    }
  | { ok: false; code: 'FORBIDDEN_ORG_SCOPE'; message: string };

export type LoadPayrollCycleResult =
  | { ok: true; data: PayrollCycleWorkspaceData }
  | PayrollAuthFailure
  | { ok: false; code: 'UNAVAILABLE'; message: string };

export type ExecutePayrollCycleResult =
  | {
      ok: true;
      batch: PayrollCycleBatchItem;
      duplicatePrevented: boolean;
      noEligibleInstructions: boolean;
      message: string;
    }
  | PayrollAuthFailure
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'NO_CONNECTED_SANDBOX'
        | 'READ_ONLY_SCOPE'
        | 'UNAVAILABLE';
      message: string;
    };

export type RevalidatePayrollContributionResult =
  | {
      ok: true;
      batch: PayrollCycleBatchItem;
      contribution: PayrollCycleContributionItem;
      message: string;
    }
  | PayrollAuthFailure
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'NOT_FOUND'
        | 'READ_ONLY_SCOPE'
        | 'ALREADY_CONFIRMED'
        | 'UNAVAILABLE';
      message: string;
    };

export type PayrollCycleInitialState =
  | { kind: 'ready'; data: PayrollCycleWorkspaceData }
  | {
      kind: 'unauthorized_role';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
      fallbackPath: string;
      fallbackLabel: string;
    }
  | {
      kind: 'cross_org_forbidden';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
    };

// =============================================================================
// PB-33: Penyaluran dan Penyelesaian Dana Payroll (Mode Sandbox)
// =============================================================================

export type PayrollDisbursementStatus =
  | 'INITIATED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'NEEDS_REVIEW'
  | 'PENDING_INQUIRY';

export type PayrollPartnerResponseStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'MATCHED'
  | 'MISMATCH'
  | 'REJECTED'
  | 'FAILED'
  | 'TIMEOUT';

export type PayrollReceiptConfirmationStatus =
  | 'UNCONFIRMED'
  | 'RECEIVED'
  | 'MISMATCH_HELD'
  | 'FAILED';

export type PayrollSettlementSimulationScenario =
  | 'settled'
  | 'processing'
  | 'amount_mismatch'
  | 'reference_mismatch'
  | 'failed'
  | 'timeout';

export interface PayrollSettlementValidationChecks {
  contributionValid: 'ok' | 'error' | 'pending';
  referenceMatched: 'ok' | 'error' | 'pending';
  amountMatched: 'ok' | 'error' | 'pending';
  currencyMatched: 'ok' | 'error' | 'pending';
}

export interface PayrollSettlementItem {
  id: string;
  referenceCode: string;
  batchId: string;
  batchReferenceCode: string;
  contributionId: string;
  contributionReferenceCode: string;
  payrollPeriod: string;
  payrollPeriodLabel: string;
  userId: string;
  employeeName: string;
  employeeNumber: string | null;
  partnerId: string;
  partnerName: string;
  productName: string;
  currency: string;
  expectedAmountIdr: number;
  receivedAmountIdr: number | null;
  amountDiscrepancyIdr: number | null;
  disbursementStatus: PayrollDisbursementStatus;
  partnerResponseStatus: PayrollPartnerResponseStatus;
  receiptConfirmationStatus: PayrollReceiptConfirmationStatus;
  validationChecks: PayrollSettlementValidationChecks;
  externalSettlementRef: string | null;
  externalConfirmationEventId: string | null;
  rawPartnerStatus: string | null;
  discrepancyReasonSafe: string | null;
  failureReasonSafe: string | null;
  isSimulated: boolean;
  investmentOrderId: string | null;
  investmentOrderRef: string | null;
  investmentTransactionId: string | null;
  investmentTransactionRef: string | null;
  allocatedUnits: number | null;
  navPerUnit: number | null;
  portfolioSyncedAtIso: string | null;
  dispatchedAtIso: string | null;
  receivedConfirmedAtIso: string | null;
  updatedAtIso: string;
  updatedAtLabel: string;
}

export interface PayrollSettlementBatchSummary {
  batchId: string;
  batchReferenceCode: string;
  payrollPeriod: string;
  payrollPeriodLabel: string;
  batchStatus: PayrollBatchStatus;
  confirmedContributionsCount: number;
  unsettledConfirmedCount: number;
  receivedCount: number;
  processingCount: number;
  needsReviewCount: number;
  failedCount: number;
  totalConfirmedAmountIdr: number;
  totalSettledAmountIdr: number;
  totalAllocatedUnits: number;
  partnerNames: string[];
  latestUpdatedLabel: string | null;
}

export interface PayrollSettlementWorkspaceData {
  user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
  company: PayrollCycleCompanyScope;
  organizations: HrisAuthorizedCompanyOption[];
  selectedBatchId: string | null;
  batches: PayrollSettlementBatchSummary[];
  currentBatchSummary: PayrollSettlementBatchSummary | null;
  settlements: PayrollSettlementItem[];
}

export type LoadPayrollSettlementResult =
  | { ok: true; data: PayrollSettlementWorkspaceData }
  | PayrollAuthFailure
  | { ok: false; code: 'UNAVAILABLE'; message: string };

export type DisbursePayrollBatchResult =
  | {
      ok: true;
      batchId: string;
      processedCount: number;
      settledCount: number;
      processingCount: number;
      needsReviewCount: number;
      failedCount: number;
      duplicatePreventedCount: number;
      notificationsSentCount: number;
      totalSettledAmountIdr: number;
      totalAllocatedUnits: number;
      message: string;
    }
  | PayrollAuthFailure
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'BATCH_NOT_FOUND'
        | 'CONTRIBUTION_NOT_CONFIRMED'
        | 'READ_ONLY_SCOPE'
        | 'UNAVAILABLE';
      message: string;
    };

export type CheckPayrollSettlementStatusResult =
  | {
      ok: true;
      settlement: PayrollSettlementItem;
      alreadySettled: boolean;
      message: string;
    }
  | PayrollAuthFailure
  | {
      ok: false;
      code: 'VALIDATION_ERROR' | 'NOT_FOUND' | 'READ_ONLY_SCOPE' | 'UNAVAILABLE';
      message: string;
    };

export type PayrollSettlementInitialState =
  | { kind: 'ready'; data: PayrollSettlementWorkspaceData }
  | {
      kind: 'unauthorized_role';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
      fallbackPath: string;
      fallbackLabel: string;
    }
  | {
      kind: 'cross_org_forbidden';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
    };
