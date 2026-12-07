import { z } from 'zod';
import type { BankAccountFieldErrors } from '../types/bank-account';

export const registerPrimaryBankAccountSchema = z.object({
  bankCode: z
    .string()
    .trim()
    .min(2, 'Kode bank wajib diisi minimal 2 karakter.')
    .max(20, 'Kode bank maksimal 20 karakter.')
    .regex(/^[A-Za-z0-9_-]+$/, 'Kode bank hanya boleh berisi huruf, angka, garis bawah, atau tanda hubung.')
    .transform((val) => val.toUpperCase()),
  bankName: z
    .string()
    .trim()
    .min(2, 'Nama bank wajib diisi minimal 2 karakter.')
    .max(100, 'Nama bank maksimal 100 karakter.'),
  accountNumber: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => /^\d{8,20}$/.test(val), {
      message: 'Nomor rekening harus terdiri dari 8 hingga 20 digit angka.',
    }),
  accountHolderName: z
    .string()
    .trim()
    .min(2, 'Nama pemilik rekening wajib diisi sesuai identitas Anda.')
    .max(120, 'Nama pemilik rekening maksimal 120 karakter.'),
});

export type RegisterPrimaryBankAccountInput = z.infer<typeof registerPrimaryBankAccountSchema>;

export function toBankAccountFieldErrors(error: z.ZodError): BankAccountFieldErrors {
  const fieldErrors: BankAccountFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (
      (key === 'bankCode' ||
        key === 'bankName' ||
        key === 'accountNumber' ||
        key === 'accountHolderName') &&
      !fieldErrors[key]
    ) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
