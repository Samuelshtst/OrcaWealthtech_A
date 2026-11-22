export type CompanyRegistrationStatus =
  | 'pending_verification'
  | 'verified'
  | 'rejected';

export type CompanyProgramStatus =
  | 'pending_activation'
  | 'active'
  | 'suspended';

export type PerusahaanErrorCode =
  | 'VALIDATION'
  | 'EMAIL_ALREADY_USED'
  | 'SERVICE_UNAVAILABLE'
  | 'SAVE_FAILED';

export type PerusahaanFieldName =
  | 'legalName'
  | 'registrationNumber'
  | 'businessAddress'
  | 'companyEmail'
  | 'contactName'
  | 'contactPhone'
  | 'authorizedAgreement';

export type PerusahaanFieldErrors = Partial<Record<PerusahaanFieldName, string>>;

export interface PerusahaanFormValues {
  legalName: string;
  registrationNumber: string;
  businessAddress: string;
  companyEmail: string;
  contactName: string;
  contactPhone: string;
  authorizedAgreement: boolean;
}

export interface PerusahaanRegistrationSuccess {
  ok: true;
  companyId: string;
  legalName: string;
  registrationNumber: string;
  companyEmail: string;
  contactName: string;
  registrationStatus: CompanyRegistrationStatus;
  programStatus: CompanyProgramStatus;
  message: string;
}

export interface PerusahaanRegistrationFailure {
  ok: false;
  code: PerusahaanErrorCode;
  message: string;
  fieldErrors?: PerusahaanFieldErrors;
}

export type PerusahaanRegistrationResult =
  | PerusahaanRegistrationSuccess
  | PerusahaanRegistrationFailure;
