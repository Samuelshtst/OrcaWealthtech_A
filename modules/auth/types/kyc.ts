import type { AuthSessionUser } from './login';

/**
 * Tipe domain fitur Verifikasi KYC melalui Mitra (PB-27).
 * Selaras dengan kyc_verifications, kyc_documents, & kyc_verification_events di db/schema.prisma.
 */

export const KYC_STATUSES = [
  'NOT_STARTED',
  'PENDING',
  'APPROVED',
  'NEEDS_CORRECTION',
  'REJECTED',
  'ERROR',
] as const;
export type KycStatus = (typeof KYC_STATUSES)[number];

/** Status callback mitra (mendukung pemetaan VERIFIED -> APPROVED secara terstandar). */
export const KYC_PARTNER_CALLBACK_TARGETS = [
  'PENDING',
  'VERIFIED',
  'APPROVED',
  'NEEDS_CORRECTION',
  'REJECTED',
  'TIMEOUT_ERROR',
  'INVALID_CALLBACK',
] as const;
export type KycPartnerCallbackTarget = (typeof KYC_PARTNER_CALLBACK_TARGETS)[number];

export const KYC_DOCUMENT_TYPES = ['KTP', 'SELFIE_LIVENESS', 'NPWP', 'PASSPORT', 'OTHER'] as const;
export type KycDocumentType = (typeof KYC_DOCUMENT_TYPES)[number];

export const KYC_DOCUMENT_VERIFICATION_STATUSES = [
  'UPLOADED',
  'SUBMITTED',
  'VERIFIED',
  'NEEDS_CORRECTION',
  'REJECTED',
  'EXPIRED',
  'PURGED',
] as const;
export type KycDocumentVerificationStatus = (typeof KYC_DOCUMENT_VERIFICATION_STATUSES)[number];

export const KYC_EVENT_SOURCES = [
  'INTERNAL_ORCA',
  'PARTNER_API',
  'PARTNER_WEBHOOK',
  'SIMULATOR',
] as const;
export type KycEventSource = (typeof KYC_EVENT_SOURCES)[number];

export const KYC_INGESTION_STATUSES = [
  'APPLIED',
  'IGNORED_DUPLICATE',
  'QUARANTINED_INVALID',
] as const;
export type KycIngestionStatus = (typeof KYC_INGESTION_STATUSES)[number];

export type KycFormFieldName =
  | 'consentAccepted'
  | 'fullName'
  | 'nik'
  | 'dateOfBirth'
  | 'documentFile';

export type KycFormFieldErrors = Partial<Record<KycFormFieldName, string>>;

export interface KycDocumentSummary {
  id: string;
  documentType: KycDocumentType;
  fileNameHint: string;
  fileMimeType: string | null;
  fileSizeBytes: number | null;
  verificationStatus: KycDocumentVerificationStatus;
  rejectionReasonSafe: string | null;
  createdAtIso: string;
}

export interface KycHistoryEventItem {
  id: string;
  eventSource: KycEventSource;
  previousStatus: KycStatus | null;
  newStatus: KycStatus;
  rawPartnerStatus: string | null;
  ingestionStatus: KycIngestionStatus;
  safeMessage: string | null;
  receivedAtIso: string;
  receivedAtLabel: string;
}

export interface KycSubmissionSummary {
  id: string;
  referenceCode: string;
  submissionNumber: number;
  isLatest: boolean;
  kycProviderCode: string;
  kycProviderName: string;
  externalRequestRef: string | null;
  status: KycStatus;
  rawPartnerStatus: string | null;
  technicalErrorCode: string | null;
  technicalErrorSummary: string | null;
  correctionItems: string[];
  reasonSafe: string | null;
  verifiedLegalName: string | null;
  maskedIdentityNumber: string | null;
  isSimulated: boolean;
  allowResubmit: boolean;
  submittedAtIso: string | null;
  submittedAtLabel: string | null;
  verifiedAtIso: string | null;
  verifiedAtLabel: string | null;
  sourceUpdatedAtIso: string | null;
  sourceUpdatedAtLabel: string | null;
  documents: KycDocumentSummary[];
  events: KycHistoryEventItem[];
}

export interface KycWorkspaceData {
  sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
  partner: {
    code: string;
    name: string;
    isSimulated: boolean;
  };
  consentVersion: string;
  latestSubmission: KycSubmissionSummary | null;
  submissionHistory: Array<{
    id: string;
    referenceCode: string;
    submissionNumber: number;
    status: KycStatus;
    submittedAtLabel: string;
    updatedAtLabel: string;
    reasonSafe: string | null;
  }>;
  hasQuarantinedCallbackWarning: boolean;
  isEligibleForTransactions: boolean;
  isSandboxSimulatorEnabled: boolean;
}

export type KycWorkspaceInitialState =
  | { kind: 'ready'; data: KycWorkspaceData }
  | {
      kind: 'role_not_allowed';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      message: string;
    }
  | { kind: 'load_failed'; message: string };

export interface KycEligibilityResult {
  isEligible: boolean;
  status: KycStatus;
  referenceCode: string | null;
  message: string;
  actionPath: string;
}

export type SubmitKycActionResult =
  | {
      ok: true;
      workspace: KycWorkspaceData;
      idempotentHit: boolean;
      hadTechnicalError: boolean;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'VALIDATION_ERROR'
        | 'ALREADY_APPROVED'
        | 'PENDING_EXISTS'
        | 'RESUBMIT_NOT_ALLOWED'
        | 'SAVE_FAILED';
      message: string;
      fieldErrors?: KycFormFieldErrors;
    };

export type SimulateKycCallbackActionResult =
  | {
      ok: true;
      workspace: KycWorkspaceData;
      ingestionStatus: KycIngestionStatus;
      appliedStatus: KycStatus;
      hadTechnicalError: boolean;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'SIMULATOR_DISABLED'
        | 'VALIDATION_ERROR'
        | 'NO_SUBMISSION'
        | 'CALLBACK_FAILED';
      message: string;
    };

export type ReloadKycStatusActionResult =
  | {
      ok: true;
      workspace: KycWorkspaceData;
      message: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'ROLE_NOT_ALLOWED' | 'LOAD_FAILED';
      message: string;
    };
