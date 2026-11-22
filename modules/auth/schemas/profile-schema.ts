import { z } from 'zod';
import {
  PROFILE_EMAIL_REGEX,
  PROFILE_MESSAGES as M,
  PROFILE_PHONE_REGEX,
} from '../constants/profile';
import type { ProfileFieldErrors, ProfileFieldName } from '../types/profile';

/** Normalisasi nomor telepon Indonesia (08... / 628... / +628...) ke format E.164 (+628...). */
export function normalizeProfilePhone(digits: string): string {
  if (digits.startsWith('+62')) return digits;
  if (digits.startsWith('62')) return `+${digits}`;
  return `+62${digits.slice(1)}`;
}

/** Ubah format E.164 (+628...) menjadi format lokal ramah baca (08...) untuk form edit/tampilan. */
export function formatPhoneForDisplay(phone: string): string {
  const cleaned = phone.trim();
  if (cleaned.startsWith('+628')) {
    return `0${cleaned.slice(3)}`;
  }
  if (cleaned.startsWith('628')) {
    return `0${cleaned.slice(2)}`;
  }
  return cleaned;
}

const optionalShortText = z
  .string()
  .trim()
  .max(80, M.fieldTooLong)
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    return val.length === 0 ? null : val;
  });

/**
 * Skema validasi pembaruan profil PB-09.
 * Field terkunci (accountType, role, accountStatus, companyId, employeeNumber, dll.)
 * tidak didefinisikan pada skema sehingga otomatis dibuang (strip) oleh Zod.
 */
export const profileUpdateSchema = z.object({
  targetUserId: z.string().trim().min(1).optional(),
  fullName: z
    .string({ error: M.required })
    .trim()
    .min(1, M.required)
    .max(120, M.fieldTooLong),
  phoneNumber: z
    .string({ error: M.required })
    .trim()
    .min(1, M.required)
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => PROFILE_PHONE_REGEX.test(val), M.phoneFormat)
    .transform(normalizeProfilePhone),
  email: z
    .string({ error: M.required })
    .trim()
    .toLowerCase()
    .min(1, M.required)
    .max(254, M.emailFormat)
    .refine((val) => PROFILE_EMAIL_REGEX.test(val), M.emailFormat)
    .pipe(z.email(M.emailFormat)),
  department: optionalShortText,
  jobPosition: optionalShortText,
  submitterJobTitle: optionalShortText,
});

export type ProfileUpdateInput = z.output<typeof profileUpdateSchema>;

export const cancelEmailChangeSchema = z.object({
  requestId: z.string({ error: M.required }).trim().min(1, M.required),
});

/** Ambil satu pesan galat pertama per field untuk tampilan validasi inline. */
export function toProfileFieldErrors(error: z.ZodError): ProfileFieldErrors {
  const result: ProfileFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as ProfileFieldName | undefined;
    if (
      key &&
      (key === 'fullName' ||
        key === 'phoneNumber' ||
        key === 'email' ||
        key === 'department' ||
        key === 'jobPosition' ||
        key === 'submitterJobTitle') &&
      !(key in result)
    ) {
      result[key] = issue.message;
    }
  }
  return result;
}
