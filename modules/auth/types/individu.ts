import type { AccountStatus } from './register';

export type CustomerAffiliationType = 'independent';

export type CustomerServiceAccessTier = 'individual_standard';

export type CustomerServiceStatus =
  | 'pending_completion'
  | 'active'
  | 'restricted';

export type IndividuErrorCode =
  | 'VALIDATION'
  | 'EMAIL_TAKEN'
  | 'SERVICE_UNAVAILABLE'
  | 'SAVE_FAILED';

export type IndividuFieldName =
  | 'fullName'
  | 'email'
  | 'phoneNumber'
  | 'password'
  | 'agreedToTerms';

export type IndividuFieldErrors = Partial<Record<IndividuFieldName, string>>;

export interface IndividuFormValues {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  agreedToTerms: boolean;
}

export interface IndividuRegistrationSuccess {
  ok: true;
  userId: string;
  customerProfileId: string;
  fullName: string;
  email: string;
  accountType: 'individual';
  accountStatus: AccountStatus;
  serviceStatus: CustomerServiceStatus;
  affiliationType: CustomerAffiliationType;
  serviceAccessTier: CustomerServiceAccessTier;
  message: string;
}

export interface IndividuRegistrationFailure {
  ok: false;
  code: IndividuErrorCode;
  message: string;
  fieldErrors?: IndividuFieldErrors;
}

export type IndividuRegistrationResult =
  | IndividuRegistrationSuccess
  | IndividuRegistrationFailure;

export type CustomerServiceScopeKey =
  | 'individual_catalog'
  | 'partner_payroll_benefit';

export interface ServiceAccessCheckResult {
  allowed: boolean;
  serviceKey: CustomerServiceScopeKey;
  title: string;
  message: string;
}
