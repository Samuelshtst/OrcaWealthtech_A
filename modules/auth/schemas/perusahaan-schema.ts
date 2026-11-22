import { z } from 'zod';
import {
  PERUSAHAAN_EMAIL_REGEX,
  PERUSAHAAN_MESSAGES as M,
  PERUSAHAAN_PHONE_REGEX,
  PERUSAHAAN_REG_NUMBER_REGEX,
} from '../constants/perusahaan';
import type {
  PerusahaanFieldErrors,
  PerusahaanFieldName,
} from '../types/perusahaan';

/** Normalisasi nomor telepon Indonesia (08.../628.../+628...) ke format E.164 (+628...). */
export function normalizeCompanyPhone(digits: string): string {
  if (digits.startsWith('+62')) return digits;
  if (digits.startsWith('62')) return `+${digits}`;
  return `+62${digits.slice(1)}`;
}

export const perusahaanRegistrationSchema = z.object({
  legalName: z
    .string({ error: M.required })
    .trim()
    .min(1, M.required)
    .max(160, M.fieldTooLong),
  registrationNumber: z
    .string({ error: M.required })
    .trim()
    .min(1, M.required)
    .max(64, M.fieldTooLong)
    .refine((val) => PERUSAHAAN_REG_NUMBER_REGEX.test(val), M.regNumberFormat),
  businessAddress: z
    .string({ error: M.required })
    .trim()
    .min(1, M.required)
    .max(500, M.fieldTooLong),
  companyEmail: z
    .string({ error: M.required })
    .trim()
    .toLowerCase()
    .min(1, M.required)
    .max(254, M.emailFormat)
    .refine((val) => PERUSAHAAN_EMAIL_REGEX.test(val), M.emailFormat)
    .pipe(z.email(M.emailFormat)),
  contactName: z
    .string({ error: M.required })
    .trim()
    .min(1, M.required)
    .max(120, M.fieldTooLong),
  contactPhone: z
    .string({ error: M.required })
    .trim()
    .min(1, M.required)
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => PERUSAHAAN_PHONE_REGEX.test(val), M.phoneFormat)
    .transform(normalizeCompanyPhone),
  authorizedAgreement: z.literal(true, {
    error: M.agreementRequired,
  }),
});

/** Payload tervalidasi dan ternormalisasi (email lowercase, telepon E.164). */
export type PerusahaanRegistrationInput = z.output<
  typeof perusahaanRegistrationSchema
>;

/** Ambil satu pesan galat pertama per field untuk tampilan form. */
export function toPerusahaanFieldErrors(
  error: z.ZodError
): PerusahaanFieldErrors {
  const result: PerusahaanFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as PerusahaanFieldName | undefined;
    if (key && !(key in result)) {
      result[key] = issue.message;
    }
  }
  return result;
}
