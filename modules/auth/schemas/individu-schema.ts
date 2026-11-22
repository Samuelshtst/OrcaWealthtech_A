import { z } from 'zod';
import {
  INDIVIDU_BCRYPT_MAX_BYTES,
  INDIVIDU_EMAIL_REGEX,
  INDIVIDU_MESSAGES as M,
  INDIVIDU_PASSWORD_MIN_LENGTH,
  INDIVIDU_PHONE_REGEX,
} from '../constants/individu';
import type {
  IndividuFieldErrors,
  IndividuFieldName,
} from '../types/individu';

/** Normalisasi nomor kontak Indonesia (08.../628.../+628...) ke format E.164 (+628...). */
export function normalizeIndividuPhone(digits: string): string {
  if (digits.startsWith('+62')) return digits;
  if (digits.startsWith('62')) return `+${digits}`;
  return `+62${digits.slice(1)}`;
}

/**
 * Skema validasi Pendaftaran Customer Individu (PB-08).
 * z.object membuang field tak dikenal (seperti companyCode/companyId)
 * sehingga kode perusahaan tidak pernah diwajibkan maupun diproses (AC-01).
 */
export const individuRegistrationSchema = z.object({
  fullName: z
    .string({ error: M.required })
    .trim()
    .min(1, M.required)
    .max(120, M.fieldTooLong),
  email: z
    .string({ error: M.required })
    .trim()
    .toLowerCase()
    .min(1, M.required)
    .max(254, M.emailFormat)
    .refine((val) => INDIVIDU_EMAIL_REGEX.test(val), M.emailFormat)
    .pipe(z.email(M.emailFormat)),
  phoneNumber: z
    .string({ error: M.required })
    .trim()
    .min(1, M.required)
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => INDIVIDU_PHONE_REGEX.test(val), M.phoneFormat)
    .transform(normalizeIndividuPhone),
  password: z
    .string({ error: M.required })
    .min(1, M.required)
    .min(INDIVIDU_PASSWORD_MIN_LENGTH, M.passwordMin)
    .refine(
      (val) => new TextEncoder().encode(val).length <= INDIVIDU_BCRYPT_MAX_BYTES,
      M.passwordTooLong
    ),
  agreedToTerms: z.literal(true, {
    error: M.agreementRequired,
  }),
});

export type IndividuRegistrationInput = z.output<
  typeof individuRegistrationSchema
>;

export const serviceAccessCheckSchema = z.object({
  serviceKey: z.enum(['individual_catalog', 'partner_payroll_benefit']),
});

/** Ambil satu pesan galat pertama per field untuk tampilan form. */
export function toIndividuFieldErrors(error: z.ZodError): IndividuFieldErrors {
  const result: IndividuFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as IndividuFieldName | undefined;
    if (key && !(key in result)) {
      result[key] = issue.message;
    }
  }
  return result;
}
