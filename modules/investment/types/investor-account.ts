import type { AccountType } from '@/modules/auth/types/register';
import type { KycStatus } from '@/modules/auth/types/kyc';

export type InvestorAccountStatus =
  | 'NOT_STARTED'
  | 'PENDING'
  | 'ACTIVE'
  | 'NEEDS_ACTION'
  | 'REJECTED'
  | 'ERROR';

export type InvestorAccountLinkMode = 'OPEN_NEW' | 'LINK_EXISTING';

export type InvestorAccountOwnershipStatus =
  | 'PENDING'
  | 'MATCHED'
  | 'MISMATCH'
  | 'DUPLICATE_OWNERSHIP_CONFLICT';

export type InvestorAccountCallbackTargetStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'NEEDS_ACTION'
  | 'REJECTED'
  | 'OWNERSHIP_MISMATCH'
  | 'TIMEOUT_ERROR'
  | 'INVALID_RESPONSE';

export interface InvestorAccountPartnerOption {
  id: string;
  code: string;
  name: string;
  licenseAuthority: string | null;
  licenseNumber: string | null;
  supportsOpenNew: boolean;
  supportsLinkExisting: boolean;
  isSimulated: boolean;
}

export interface InvestorAccountKycSnapshot {
  isEligible: boolean;
  kycVerificationId: string | null;
  referenceCode: string | null;
  status: KycStatus;
  rawPartnerStatus: string | null;
  verifiedLegalName: string | null;
  maskedIdentityNumber: string | null;
  verifiedAtLabel: string | null;
  dataMismatches: string[];
}

export interface InvestorAccountLinkSummary {
  id: string;
  partnerId: string;
  partnerCode: string;
  partnerName: string;
  linkMode: InvestorAccountLinkMode;
  linkStatus: InvestorAccountStatus;
  rawPartnerStatus: string | null;
  maskedAccountLabel: string;
  externalInvestorIdRef: string;
  ifuaRef: string | null;
  statusReasonSafe: string | null;
  isSimulated: boolean;
  verifiedAtIso: string | null;
  verifiedAtLabel: string | null;
  createdAtIso: string;
  createdAtLabel: string;
}

export interface InvestorAccountRequestSummary {
  id: string;
  referenceCode: string;
  partnerId: string;
  partnerCode: string;
  partnerName: string;
  requestType: InvestorAccountLinkMode;
  status: InvestorAccountStatus;
  rawPartnerStatus: string | null;
  externalRequestRef: string | null;
  returnedExternalInvestorRef: string | null;
  ownershipValidationStatus: InvestorAccountOwnershipStatus;
  isSimulated: boolean;
  safeErrorCode: string | null;
  statusReasonSafe: string | null;
  allowResubmit: boolean;
  submittedAtIso: string | null;
  submittedAtLabel: string | null;
  completedAtIso: string | null;
  completedAtLabel: string | null;
  updatedAtLabel: string;
}

export interface InvestorAccountWorkspaceData {
  sessionUser: {
    id: string;
    fullName: string;
    email: string;
    accountType: AccountType;
  };
  kyc: InvestorAccountKycSnapshot;
  partners: InvestorAccountPartnerOption[];
  selectedPartnerId: string | null;
  consentVersion: string;
  activeLinks: InvestorAccountLinkSummary[];
  latestRequest: InvestorAccountRequestSummary | null;
  requestHistory: InvestorAccountRequestSummary[];
  overallStatus: InvestorAccountStatus;
  hasInvalidResponseWarning: boolean;
  isSandboxSimulatorEnabled: boolean;
}

export type InvestorAccountWorkspaceInitialState =
  | { kind: 'ready'; data: InvestorAccountWorkspaceData }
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
      kind: 'load_failed';
      sessionUser: {
        id: string;
        fullName: string;
        email: string;
        accountType: AccountType;
      };
      message: string;
    };

export interface InvestorAccountFieldErrors {
  partnerId?: string;
  requestType?: string;
  existingSidNumber?: string;
  consentAccepted?: string;
}

export type SubmitInvestorAccountActionResult =
  | {
      ok: true;
      workspace: InvestorAccountWorkspaceData;
      requestId: string;
      referenceCode: string;
      idempotentHit: boolean;
      hadTechnicalError: boolean;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'KYC_NOT_ELIGIBLE'
        | 'DATA_MISMATCH'
        | 'VALIDATION_ERROR'
        | 'PARTNER_UNAVAILABLE'
        | 'ALREADY_ACTIVE'
        | 'PENDING_EXISTS'
        | 'OWNERSHIP_CONFLICT'
        | 'RESUBMIT_NOT_ALLOWED'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: InvestorAccountFieldErrors;
      dataMismatches?: string[];
    };

export type SimulateInvestorAccountCallbackActionResult =
  | {
      ok: true;
      workspace: InvestorAccountWorkspaceData;
      appliedStatus: InvestorAccountStatus;
      hadTechnicalError: boolean;
      hadInvalidResponse: boolean;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'SIMULATOR_DISABLED'
        | 'VALIDATION_ERROR'
        | 'NOT_FOUND'
        | 'FORBIDDEN'
        | 'OWNERSHIP_CONFLICT'
        | 'SAVE_FAILED';
      message: string;
    };

export type ReloadInvestorAccountActionResult =
  | {
      ok: true;
      workspace: InvestorAccountWorkspaceData;
      message: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'ROLE_NOT_ALLOWED' | 'FORBIDDEN' | 'LOAD_FAILED';
      message: string;
    };

export interface InvestorAccountEligibilityCheck {
  isEligible: boolean;
  status: InvestorAccountStatus;
  activeLinkId: string | null;
  partnerId: string | null;
  partnerName: string | null;
  maskedAccountLabel: string | null;
  message: string;
  actionPath: string;
}
