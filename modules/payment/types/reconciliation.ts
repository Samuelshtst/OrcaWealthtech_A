import type { AuthSessionUser } from '@/modules/auth/types/login';

export type ReconciliationAccessMode = 'user' | 'operator';

export type SourceTransactionType =
  | 'PAYMENT'
  | 'PURCHASE_ORDER'
  | 'PAYROLL_CONTRIBUTION'
  | 'PAYROLL_SETTLEMENT'
  | 'REDEMPTION'
  | 'UNKNOWN_EXTERNAL';

export type IncidentFailureCategory =
  | 'PAYMENT_FAILED'
  | 'PAYMENT_EXPIRED'
  | 'PARTNER_REJECTED'
  | 'PARTNER_FAILED'
  | 'PAYROLL_MISMATCH'
  | 'SETTLEMENT_DISCREPANCY'
  | 'TIMEOUT_UNCONFIRMED'
  | 'INVALID_CALLBACK';

export type IncidentStatus =
  | 'OPEN'
  | 'IN_REVIEW'
  | 'WAITING_PARTNER'
  | 'RESOLVED'
  | 'CLOSED';

export type CancellationRefundRequestType = 'CANCELLATION' | 'REFUND';

export type CancellationRefundRequestStatus =
  | 'REQUESTED'
  | 'SUBMITTED'
  | 'PROCESSING'
  | 'APPROVED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'FAILED';

export type CancellationRefundProviderOutcome =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'REFUND_COMPLETED'
  | 'CANCELLATION_COMPLETED'
  | 'FAILED';

export type ReconciliationSourceType =
  | 'PAYMENT_PROVIDER'
  | 'INVESTMENT_PARTNER'
  | 'PAYROLL_SETTLEMENT';

export type ReconciliationBatchStatus =
  | 'RUNNING'
  | 'COMPLETED'
  | 'INCOMPLETE'
  | 'FAILED';

export type ReconciliationMatchStatus =
  | 'MATCHED'
  | 'MISMATCH_AMOUNT'
  | 'MISMATCH_STATUS'
  | 'MISMATCH_TIMESTAMP'
  | 'MISMATCH_MULTIPLE'
  | 'UNMATCHED_INTERNAL'
  | 'UNMATCHED_EXTERNAL'
  | 'NEEDS_REVIEW';

export type ReconciliationReviewStatus =
  | 'NOT_REQUIRED'
  | 'NEEDS_REVIEW'
  | 'IN_REVIEW'
  | 'CONFIRMED_RESOLVED'
  | 'CLOSED';

export type ReconciliationFilterKey =
  | 'ALL'
  | 'MATCHED'
  | 'NEEDS_REVIEW'
  | 'INCOMPLETE'
  | 'RESOLVED';

export type FailureSimulationScenario =
  | 'payroll_received_order_failed'
  | 'redemption_transfer_failed'
  | 'payment_purchase_failed'
  | 'settlement_amount_discrepancy';

export type ReconciliationBatchScenario =
  | 'mixed_discrepancy'
  | 'all_matched'
  | 'external_unmatched'
  | 'provider_timeout';

export type ReconciliationResolutionActionType =
  | 'retry'
  | 'refund'
  | 'manual_resolve';

export type RefundProviderSimulationOutcome =
  | 'processing'
  | 'completed'
  | 'rejected';

export interface RefundRequestSummary {
  id: string;
  referenceCode: string;
  requestType: CancellationRefundRequestType;
  currency: string;
  requestedAmountIdr: number | null;
  confirmedRefundAmountIdr: number | null;
  reasonCategory: string;
  reasonDetail: string | null;
  requestStatus: CancellationRefundRequestStatus;
  providerOutcomeStatus: CancellationRefundProviderOutcome;
  providerOrPartnerName: string | null;
  externalRequestRef: string | null;
  externalOutcomeRef: string | null;
  rawProviderStatus: string | null;
  rejectionReasonSafe: string | null;
  isSimulated: boolean;
  submittedAtIso: string | null;
  submittedAtLabel: string | null;
  completedAtIso: string | null;
  completedAtLabel: string | null;
  updatedAtIso: string;
  updatedAtLabel: string;
}

export interface ReconciliationItemView {
  id: string;
  batchId: string;
  batchCode: string;
  incidentId: string | null;
  sourceTransactionType: SourceTransactionType;
  sourceTransactionLabel: string;
  internalReference: string | null;
  internalAmountIdr: number | null;
  internalStatus: string | null;
  internalTimestampIso: string | null;
  internalTimestampLabel: string | null;
  externalReference: string | null;
  externalAmountIdr: number | null;
  externalStatus: string | null;
  externalTimestampIso: string | null;
  externalTimestampLabel: string | null;
  externalEventId: string | null;
  currency: string;
  amountDifferenceIdr: number | null;
  timeDifferenceSeconds: number | null;
  matchStatus: ReconciliationMatchStatus;
  reviewStatus: ReconciliationReviewStatus;
  sourceOfTruthConfirmed: boolean;
  discrepancySummary: string | null;
  resolutionDecision: string | null;
  resolutionNotes: string | null;
  reviewedByName: string | null;
  reviewedAtIso: string | null;
  reviewedAtLabel: string | null;
  historySyncedAtIso: string | null;
  fetchedAtLabel: string;
}

export interface FailedTransactionIncidentItem {
  id: string;
  ticketCode: string;
  userId: string | null;
  userFullName: string | null;
  companyId: string | null;
  companyName: string | null;
  sourceTransactionType: SourceTransactionType;
  sourceTransactionLabel: string;
  internalReference: string | null;
  externalReference: string | null;
  providerOrPartnerName: string | null;
  failureCategory: IncidentFailureCategory;
  failureCategoryLabel: string;
  failureCode: string | null;
  failureReasonSafe: string;
  followUpAction: string | null;
  status: IncidentStatus;
  amountIdr: number | null;
  resolutionNotes: string | null;
  resolvedByName: string | null;
  isSimulated: boolean;
  occurredAtIso: string;
  occurredAtLabel: string;
  resolvedAtIso: string | null;
  resolvedAtLabel: string | null;
  refundEligible: boolean;
  refundIneligibleReason: string | null;
  latestRefundRequest: RefundRequestSummary | null;
  latestReconciliationItem: ReconciliationItemView | null;
}

export interface ReconciliationBatchSummary {
  id: string;
  batchCode: string;
  sourceType: ReconciliationSourceType;
  sourceTypeLabel: string;
  providerName: string;
  triggerMode: 'SCHEDULED' | 'MANUAL';
  status: ReconciliationBatchStatus;
  totalRecordsChecked: number;
  matchedCount: number;
  mismatchCount: number;
  unmatchedCount: number;
  needsReviewCount: number;
  resolvedCount: number;
  isSimulated: boolean;
  safeErrorCode: string | null;
  safeErrorSummary: string | null;
  startedAtIso: string;
  startedAtLabel: string;
  completedAtIso: string | null;
  completedAtLabel: string | null;
  triggeredByName: string | null;
}

export interface ReconciliationSummaryMetrics {
  totalIncidents: number;
  openIncidentsCount: number;
  inReviewCount: number;
  matchedCount: number;
  needsReviewCount: number;
  incompleteCount: number;
  resolvedCount: number;
  activeRefundsCount: number;
}

export interface OperatorCompanyOption {
  companyId: string;
  legalName: string;
  accessRole: 'company_admin' | 'integration_officer';
}

export interface ReconciliationWorkspaceData {
  accessMode: ReconciliationAccessMode;
  user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
  company: OperatorCompanyOption | null;
  organizations: OperatorCompanyOption[];
  focusedIncidentId: string | null;
  metrics: ReconciliationSummaryMetrics;
  incidents: FailedTransactionIncidentItem[];
  latestBatch: ReconciliationBatchSummary | null;
  batches: ReconciliationBatchSummary[];
  reconciliationItems: ReconciliationItemView[];
}

export type ReconciliationInitialState =
  | { kind: 'ready'; data: ReconciliationWorkspaceData }
  | {
      kind: 'forbidden';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      title: string;
      message: string;
      fallbackPath: string;
      fallbackLabel: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      message: string;
    };

export type LoadReconciliationWorkspaceResult =
  | { ok: true; data: ReconciliationWorkspaceData }
  | { ok: false; code: 'UNAUTHENTICATED'; message: string }
  | {
      ok: false;
      code: 'FORBIDDEN_ACCESS' | 'FORBIDDEN_ORG_SCOPE' | 'INCIDENT_NOT_FOUND';
      message: string;
      fallbackPath: string;
      fallbackLabel: string;
    }
  | { ok: false; code: 'LOAD_FAILED'; message: string };

export type CaptureIncidentActionResult =
  | {
      ok: true;
      incidentId: string;
      ticketCode: string;
      reconciliationItemId: string | null;
      message: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'VALIDATION_ERROR' | 'FAILED';
      message: string;
    };

export type RunReconciliationBatchResult =
  | {
      ok: true;
      batchId: string;
      batchCode: string;
      status: ReconciliationBatchStatus;
      matchedCount: number;
      needsReviewCount: number;
      unmatchedCount: number;
      message: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'VALIDATION_ERROR' | 'PROVIDER_UNAVAILABLE' | 'FAILED';
      message: string;
      batchId?: string;
      batchCode?: string;
    };

export type ResolveReconciliationActionResult =
  | {
      ok: true;
      incidentId: string;
      ticketCode: string;
      actionType: ReconciliationResolutionActionType;
      incidentStatus: IncidentStatus;
      refundReferenceCode: string | null;
      notifiedUserCount: number;
      auditLogId: string;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'FORBIDDEN'
        | 'NOT_FOUND'
        | 'VALIDATION_ERROR'
        | 'NOT_ELIGIBLE'
        | 'FAILED';
      message: string;
      fieldErrors?: Partial<Record<'resolutionNotes' | 'sourceOfTruthConfirmed' | 'actionType', string>>;
    };

export type SubmitUserRefundActionResult =
  | {
      ok: true;
      refundRequestId: string;
      referenceCode: string;
      requestStatus: CancellationRefundRequestStatus;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'FORBIDDEN'
        | 'NOT_FOUND'
        | 'NOT_ELIGIBLE'
        | 'VALIDATION_ERROR'
        | 'FAILED';
      message: string;
    };

export type RefreshRefundStatusActionResult =
  | {
      ok: true;
      refundRequestId: string;
      referenceCode: string;
      requestStatus: CancellationRefundRequestStatus;
      providerOutcomeStatus: CancellationRefundProviderOutcome;
      message: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION_ERROR' | 'FAILED';
      message: string;
    };
