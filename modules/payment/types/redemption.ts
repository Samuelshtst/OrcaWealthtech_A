import type { AccountType } from '@/modules/auth/types/register';

export type RedemptionMode = 'BY_UNITS' | 'BY_AMOUNT' | 'ALL_UNITS';

export type RedemptionBadgeKey =
  | 'submitted'
  | 'processing'
  | 'settled_disbursed'
  | 'rejected'
  | 'needs_review'
  | 'pending_inquiry';

export type RedemptionSimulationActionType =
  | 'MARK_PROCESSING'
  | 'SETTLE_AND_DISBURSE'
  | 'REJECT_BY_PARTNER'
  | 'MISMATCH_REVIEW'
  | 'PARTNER_TIMEOUT'
  | 'CHECK_STATUS';

export interface RedeemableHoldingPosition {
  productId: string;
  productCode: string;
  productName: string;
  partnerId: string;
  partnerName: string;
  partnerAccountLinkId: string;
  maskedInvestorAccountLabel: string;
  totalOwnedUnits: number;
  lockedUnits: number;
  availableUnits: number;
  navPerUnit: number;
  indicativeValueIdr: number;
  minRedemptionUnits: number;
  cutoffLabel: string;
  feeText: string;
  sourceUpdatedAtIso: string;
  sourceUpdatedAtLabel: string;
}

export interface RedemptionBankDestinationInfo {
  eligibility: 'READY' | 'MISSING' | 'MISMATCH_OR_UNVERIFIED';
  bankAccountId: string | null;
  bankCode: string | null;
  bankName: string | null;
  accountNumberMasked: string | null;
  holderName: string | null;
  statusMessage: string | null;
}

export interface RedemptionOrderItem {
  id: string;
  referenceCode: string;
  productId: string;
  productCode: string;
  productName: string;
  partnerName: string;
  redemptionMode: RedemptionMode;
  requestedUnits: number | null;
  requestedAmountIdr: number | null;
  indicativeAmountIdr: number | null;
  settledUnits: number | null;
  navPerUnit: number | null;
  grossPayoutAmountIdr: number | null;
  redemptionFeeAmountIdr: number | null;
  netPayoutAmountIdr: number | null;
  redemptionStatus: string;
  payoutStatus: string;
  badgeKey: RedemptionBadgeKey;
  completedStageCount: number;
  stageWarningTone: 'warning' | 'error' | null;
  bannerTone: 'info' | 'warning' | 'error' | 'success';
  bannerMessage: string;
  externalRedemptionRef: string | null;
  partnerPayoutRef: string | null;
  statusReasonSafe: string | null;
  destinationBankName: string;
  destinationAccountMasked: string;
  destinationHolderName: string;
  primaryBankChangedSinceSubmission: boolean;
  sonarHasNoAnswer: boolean;
  isSimulated: boolean;
  updatedAtLabel: string;
  createdAtLabel: string;
  disbursedAtLabel: string | null;
}

export interface RedemptionWorkspaceData {
  sessionUser: {
    id: string;
    fullName: string;
    email: string;
    accountType: AccountType;
  };
  holdings: RedeemableHoldingPosition[];
  preselectedProductId: string | null;
  bankDestination: RedemptionBankDestinationInfo;
  redemptions: RedemptionOrderItem[];
  focusedRedemption: RedemptionOrderItem | null;
}

export type RedemptionWorkspaceInitialState =
  | { kind: 'ready'; data: RedemptionWorkspaceData }
  | {
      kind: 'role_not_allowed';
      sessionUser: {
        id: string;
        fullName: string;
        email: string;
        accountType: AccountType;
      };
      message: string;
    }
  | {
      kind: 'forbidden';
      sessionUser: {
        id: string;
        fullName: string;
        email: string;
        accountType: AccountType;
      };
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: {
        id: string;
        fullName: string;
        email: string;
        accountType: AccountType;
      };
      message: string;
    };

export interface RedemptionFieldErrors {
  productId?: string;
  requestedUnits?: string;
  requestedAmount?: string;
  sonarReflection?: string;
}

export type CreateRedemptionActionResult =
  | {
      ok: true;
      redemption: RedemptionOrderItem;
      workspace: RedemptionWorkspaceData;
      idempotentHit: boolean;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'VALIDATION_ERROR'
        | 'NO_AVAILABLE_UNITS'
        | 'INSUFFICIENT_UNITS'
        | 'BANK_ACCOUNT_MISSING'
        | 'BANK_ACCOUNT_INVALID'
        | 'SONAR_INCOMPLETE'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: RedemptionFieldErrors;
    };

export type ProcessRedemptionStatusActionResult =
  | {
      ok: true;
      redemption: RedemptionOrderItem;
      workspace: RedemptionWorkspaceData;
      idempotentHit: boolean;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'FORBIDDEN'
        | 'NOT_FOUND'
        | 'VALIDATION_ERROR'
        | 'INVALID_STATE'
        | 'SAVE_FAILED';
      message: string;
    };
