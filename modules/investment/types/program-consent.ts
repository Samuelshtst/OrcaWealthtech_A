import type { AuthSessionUser } from '@/modules/auth/types/login';
import type { RdpuProductSummary } from './rdpu-catalog';

export const CONTRIBUTION_TYPES = ['fixed_amount', 'percentage'] as const;
export type ContributionType = (typeof CONTRIBUTION_TYPES)[number];

export const CONTRIBUTION_FREQUENCIES = ['monthly', 'biweekly'] as const;
export type ContributionFrequency = (typeof CONTRIBUTION_FREQUENCIES)[number];

export const PROGRAM_CONSENT_STATUSES = ['active', 'superseded', 'revoked', 'expired'] as const;
export type ProgramConsentStatus = (typeof PROGRAM_CONSENT_STATUSES)[number];

export interface ProgramTermSummary {
  id: string;
  companyId: string | null;
  productId: string | null;
  version: string;
  title: string;
  summaryText: string;
  fullContent: string;
  riskDisclosureText: string;
  payrollProcessorName: string;
  investmentProcessorName: string;
  defaultContributionType: ContributionType;
  defaultAmountIdr: number | null;
  defaultPercentageBps: number | null;
  defaultFrequency: ContributionFrequency;
  effectiveFrom: string;
}

export interface EmployeeProgramEligibility {
  userId: string;
  employeeProfileId: string;
  companyId: string;
  companyName: string;
  companyCode: string | null;
  employeeNumber: string | null;
  department: string | null;
  jobPosition: string | null;
  membershipStatus: 'active';
  programStatus: 'active';
  verifiedAt: string | null;
}

export interface ProgramConsentChoiceSnapshot {
  productId: string;
  productCode: string;
  productSlug: string;
  productName: string;
  partnerName: string;
  contributionType: ContributionType;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  frequency: ContributionFrequency;
  termsVersion: string;
  payrollProcessorName: string;
  investmentProcessorName: string;
  explicitCheckboxes: {
    agreeTermsAndRisk: true;
    agreePayrollDeduction: true;
    agreePersonalDecision: true;
  };
  recordedMode: 'initial' | 'update';
  previousConsentId?: string | null;
}

export interface ProgramConsentRecord {
  id: string;
  userId: string;
  employeeProfileId: string;
  companyId: string;
  productId: string;
  productCode: string | null;
  productSlug: string | null;
  productName: string;
  programTermId: string;
  termsVersion: string;
  status: ProgramConsentStatus;
  contributionType: ContributionType;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  frequency: ContributionFrequency;
  payrollProcessorName: string;
  investmentProcessorName: string;
  explicitAffirmation: boolean;
  consentedAt: string;
  revokedAt: string | null;
  revokeReason: string | null;
  createdAt: string;
  updatedAt: string;
  choiceSummary: ProgramConsentChoiceSnapshot | null;
}

export interface ProgramConsentAuditItem {
  id: string;
  action: string;
  entityId: string;
  createdAt: string;
  summary: string;
}

export interface ProgramConsentWorkspaceData {
  user: AuthSessionUser;
  eligibility: EmployeeProgramEligibility;
  products: RdpuProductSummary[];
  preselectedProductId: string | null;
  activeTerm: ProgramTermSummary;
  activeConsent: ProgramConsentRecord | null;
  consentHistory: ProgramConsentRecord[];
  auditTrail: ProgramConsentAuditItem[];
  fetchedAt: string;
}

export type ProgramConsentInitialState =
  | {
      kind: 'ready';
      data: ProgramConsentWorkspaceData;
    }
  | {
      kind: 'inactive_account';
      sessionUser: AuthSessionUser;
      message: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'not_eligible';
      sessionUser: AuthSessionUser;
      message: string;
      reasonDetail?: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'no_terms';
      sessionUser: AuthSessionUser;
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

export type ProgramConsentFieldKey =
  | 'productId'
  | 'contributionType'
  | 'contributionAmountIdr'
  | 'contributionPercentageBps'
  | 'frequency'
  | 'programTermId'
  | 'termsVersion'
  | 'agreeTermsAndRisk'
  | 'agreePayrollDeduction'
  | 'agreePersonalDecision'
  | 'activeConsentId'
  | 'consentId'
  | 'revokeReason'
  | 'confirmRevoke';

export type ProgramConsentFieldErrors = Partial<Record<ProgramConsentFieldKey, string>>;

export type LoadProgramConsentWorkspaceResult =
  | {
      ok: true;
      data: ProgramConsentWorkspaceData;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'INACTIVE_ACCOUNT'
        | 'NOT_ELIGIBLE'
        | 'NO_TERMS'
        | 'SERVICE_UNAVAILABLE'
        | 'LOAD_FAILED';
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    };

export type SubmitProgramConsentResult =
  | {
      ok: true;
      mode: 'created' | 'idempotent_replay' | 'already_active';
      consent: ProgramConsentRecord;
      workspace: ProgramConsentWorkspaceData;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'INACTIVE_ACCOUNT'
        | 'NOT_ELIGIBLE'
        | 'VALIDATION_ERROR'
        | 'PRODUCT_UNAVAILABLE'
        | 'TERMS_VERSION_CHANGED'
        | 'NO_TERMS'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: ProgramConsentFieldErrors;
      latestTerm?: ProgramTermSummary;
    };

export type UpdateProgramConsentResult =
  | {
      ok: true;
      consent: ProgramConsentRecord;
      workspace: ProgramConsentWorkspaceData;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'INACTIVE_ACCOUNT'
        | 'NOT_ELIGIBLE'
        | 'VALIDATION_ERROR'
        | 'NO_ACTIVE_CONSENT'
        | 'PRODUCT_UNAVAILABLE'
        | 'TERMS_VERSION_CHANGED'
        | 'NO_TERMS'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: ProgramConsentFieldErrors;
      latestTerm?: ProgramTermSummary;
    };

export type RevokeProgramConsentResult =
  | {
      ok: true;
      revokedConsent: ProgramConsentRecord;
      workspace: ProgramConsentWorkspaceData;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'INACTIVE_ACCOUNT'
        | 'NOT_ELIGIBLE'
        | 'VALIDATION_ERROR'
        | 'NO_ACTIVE_CONSENT'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: ProgramConsentFieldErrors;
    };
