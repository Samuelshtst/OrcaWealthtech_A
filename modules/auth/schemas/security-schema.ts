import { z } from 'zod';
import { SECURITY_COPY as M } from '../constants/security';
import type { ChangePasswordFieldErrors, ChangePasswordFieldName } from '../types/security';

const PASSWORD_MIN = 8;
/** bcrypt hanya memproses 72 byte pertama. */
const PASSWORD_MAX = 72;

/** Skema pembaruan kata sandi (PB-25): verifikasi lama di server + aturan kekuatan baru. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, M.required).max(PASSWORD_MAX, M.passwordTooLong),
    newPassword: z
      .string()
      .min(1, M.required)
      .min(PASSWORD_MIN, M.passwordTooShort)
      .max(PASSWORD_MAX, M.passwordTooLong)
      .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), M.passwordComposition),
    confirmPassword: z.string().min(1, M.required),
  })
  .superRefine((data, ctx) => {
    if (data.confirmPassword && data.newPassword !== data.confirmPassword) {
      ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: M.passwordMismatch });
    }
    if (data.currentPassword && data.newPassword && data.currentPassword === data.newPassword) {
      ctx.addIssue({ code: 'custom', path: ['newPassword'], message: M.passwordSameAsOld });
    }
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export function toChangePasswordFieldErrors(error: z.ZodError): ChangePasswordFieldErrors {
  const out: ChangePasswordFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as ChangePasswordFieldName | undefined;
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

/** Skema preferensi privasi & berbagi data agregat (strict: tolak field tak dikenal). */
export const privacySettingsSchema = z
  .object({
    shareAggregateDataEnabled: z.boolean(),
    maskBalancesByDefault: z.boolean(),
    securityLoginAlertEnabled: z.boolean(),
    recordSessionMetadata: z.boolean(),
  })
  .strict();

export type PrivacySettingsInput = z.infer<typeof privacySettingsSchema>;

/** Query tampilan catatan aktivitas (filter jenis, periode, tab, halaman). */
export const activityLogQuerySchema = z.object({
  tab: z.enum(['me', 'audit']).catch('me'),
  type: z
    .enum(['all', 'security', 'consent', 'instruction', 'configuration', 'denied'])
    .catch('all'),
  period: z.enum(['1', '7', '30', '90']).catch('30'),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type ActivityLogQueryInput = z.infer<typeof activityLogQuerySchema>;
