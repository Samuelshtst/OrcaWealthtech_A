/**
 * Tipe domain fitur Register (PB-04).
 * Nilai konsisten dengan PB-02 Login dan kolom di db/schema.prisma.
 */

export const ACCOUNT_TYPES = ['employee', 'company_admin', 'individual'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_STATUSES = ['pending_verification', 'active', 'disabled'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export type ConsentDocumentType = 'terms_of_use' | 'privacy_notice';

/** Nilai formulir mentah di sisi klien (belum dinormalisasi). */
export interface RegisterFormValues {
  fullName: string;
  phoneNumber: string;
  email: string;
  password: string;
  companyName: string;
  jobTitle: string;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}

export type RegisterFieldName = keyof RegisterFormValues | 'accountType';
export type RegisterFieldErrors = Partial<Record<RegisterFieldName, string>>;

export type RegisterFailureCode = 'EMAIL_TAKEN' | 'SERVICE_UNAVAILABLE' | 'SAVE_FAILED';

/** Respons aman ke klien: tanpa hash password, ID internal, maupun data akun lain. */
export type RegisterResult =
  | { ok: true; accountType: AccountType; accountStatus: AccountStatus; email: string }
  | { ok: false; code: 'VALIDATION'; fieldErrors: RegisterFieldErrors }
  | { ok: false; code: RegisterFailureCode };
