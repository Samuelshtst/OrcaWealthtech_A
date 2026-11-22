import { z } from 'zod';
import {
  KARYAWAN_IDENTIFIER_REGEX,
  KARYAWAN_INVITE_CODE_REGEX,
  KARYAWAN_MESSAGES,
} from '../constants/karyawan';

export const karyawanVerificationSchema = z
  .object({
    method: z.enum(['company_identifier', 'invite_code'] as const, {
      error: 'Metode identifikasi wajib dipilih.',
    }),
    value: z.string().trim().min(1, KARYAWAN_MESSAGES.required),
    userId: z.string().optional(),
    userEmail: z.string().email().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.method === 'company_identifier') {
      if (!KARYAWAN_IDENTIFIER_REGEX.test(data.value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['value'],
          message:
            data.value.length < 4
              ? 'Identitas perusahaan minimal 4 karakter alfanumerik.'
              : KARYAWAN_MESSAGES.invalidFormat,
        });
      }
    } else if (data.method === 'invite_code') {
      if (!KARYAWAN_INVITE_CODE_REGEX.test(data.value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['value'],
          message:
            data.value.length < 6
              ? 'Kode undangan minimal 6 karakter alfanumerik.'
              : KARYAWAN_MESSAGES.invalidFormat,
        });
      }
    }
  });

export type KaryawanVerificationInput = z.infer<typeof karyawanVerificationSchema>;
