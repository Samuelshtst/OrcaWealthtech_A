export type KaryawanVerificationMethod = 'company_identifier' | 'invite_code';

export type KaryawanMembershipStatus =
  | 'pending_verification'
  | 'active'
  | 'rejected'
  | 'inactive'
  | 'unavailable';

export type KaryawanErrorCode =
  | 'VALIDATION'
  | 'NOT_FOUND'
  | 'INVITATION_INVALID'
  | 'PROGRAM_INACTIVE'
  | 'ALREADY_LINKED_SAME'
  | 'ALREADY_LINKED_OTHER'
  | 'SERVICE_UNAVAILABLE';

export interface KaryawanVerificationSuccess {
  ok: true;
  companyName: string;
  companyCode?: string;
  membershipStatus: KaryawanMembershipStatus;
  message: string;
  isExisting?: boolean;
}

export interface KaryawanVerificationFailure {
  ok: false;
  code: KaryawanErrorCode;
  message: string;
  fieldErrors?: Record<string, string>;
  companyName?: string;
  membershipStatus?: KaryawanMembershipStatus;
}

export type KaryawanVerificationResult =
  | KaryawanVerificationSuccess
  | KaryawanVerificationFailure;

export interface KaryawanStatusState {
  companyName: string | null;
  membershipStatus: KaryawanMembershipStatus | null;
  statusLabel?: string;
  tone?: 'success' | 'warning' | 'info';
}
