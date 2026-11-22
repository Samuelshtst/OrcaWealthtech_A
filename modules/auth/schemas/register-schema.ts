import { z } from 'zod';
import { REGISTER_MESSAGES as M } from '../constants/register';
import type { RegisterFieldErrors, RegisterFieldName } from '../types/register';

/**
 * Skema validasi Register: dipakai di klien (UX) dan di server (otoritatif).
 * z.object membuang key yang tidak dikenal, sehingga field khusus satu jenis
 * akun tidak pernah ikut tersimpan untuk jenis akun lain (US4 AC4 / UF4 A1).
 */

const PHONE_PATTERN = /^(\+62|62|0)8\d{8,11}$/;
const BCRYPT_MAX_BYTES = 72;

/** 0812…/62812…/+62812… → +62812… (E.164). */
export function toE164Phone(digits: string): string {
  if (digits.startsWith('+62')) return digits;
  if (digits.startsWith('62')) return `+${digits}`;
  return `+62${digits.slice(1)}`;
}

export const phoneSchema = z
  .string()
  .trim()
  .min(1, M.phoneRequired)
  .transform((v) => v.replace(/[\s-]/g, ''))
  .refine((v) => PHONE_PATTERN.test(v), M.phoneFormat)
  .transform(toE164Phone);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, M.emailRequired)
  .max(254, M.emailFormat)
  .pipe(z.email(M.emailFormat));

export const passwordSchema = z
  .string()
  .min(1, M.passwordRequired)
  .min(8, M.passwordWeak)
  .regex(/[A-Za-z]/, M.passwordWeak)
  .regex(/\d/, M.passwordWeak)
  .refine((v) => new TextEncoder().encode(v).length <= BCRYPT_MAX_BYTES, M.passwordWeak);

const baseFields = {
  fullName: z.string().trim().min(1, M.fullNameRequired).max(120, M.fieldTooLong),
  phoneNumber: phoneSchema,
  email: emailSchema,
  password: passwordSchema,
  acceptTerms: z.literal(true, { error: M.termsRequired }),
  acceptPrivacy: z.literal(true, { error: M.privacyRequired }),
};

export const registerSchema = z.discriminatedUnion(
  'accountType',
  [
    z.object({ accountType: z.literal('employee'), ...baseFields }),
    z.object({ accountType: z.literal('individual'), ...baseFields }),
    z.object({
      accountType: z.literal('company_admin'),
      ...baseFields,
      companyName: z.string({ error: M.companyRequired }).trim().min(1, M.companyRequired).max(160, M.fieldTooLong),
      jobTitle: z.string({ error: M.jobTitleRequired }).trim().min(1, M.jobTitleRequired).max(100, M.fieldTooLong),
    }),
  ],
  { error: M.accountTypeRequired }
);

/** Data yang sudah tervalidasi & ternormalisasi (email lowercase, ponsel E.164). */
export type RegisterInput = z.output<typeof registerSchema>;

/** Ambil pesan pertama per field agar UI menampilkan satu galat per input. */
export function toFieldErrors(error: z.ZodError): RegisterFieldErrors {
  const result: RegisterFieldErrors = {};
  for (const issue of error.issues) {
    const key = (issue.path.length ? String(issue.path[0]) : 'accountType') as RegisterFieldName;
    if (!(key in result)) result[key] = issue.message;
  }
  return result;
}
