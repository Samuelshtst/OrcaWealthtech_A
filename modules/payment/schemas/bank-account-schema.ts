import { z } from 'zod';
import type { BankAccountFieldErrors } from '../types/bank-account';

export const registerPrimaryBankAccountSchema = z.object({
  bankCode: z
    .string()
    .trim()
    .min(2, 'Kode bank wajib diisi minimal 2 karakter.')
    .max(20, 'Kode bank maksimal 20 karakter.')
    .regex(
      /^[A-Za-z0-9_-]+$/,
      'Kode bank hanya boleh berisi huruf, angka, garis bawah, atau tanda hubung.'
    )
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
      message: 'Nomor rekening harus terdiri dari 8 hingga 20 digit angka tanpa spasi.',
    }),
  accountHolderName: z
    .string()
    .trim()
    .min(2, 'Nama pemilik rekening wajib diisi sesuai identitas KYC Anda.')
    .max(120, 'Nama pemilik rekening maksimal 120 karakter.'),
  setAsPrimary: z.boolean().optional().default(true),
});

export type RegisterPrimaryBankAccountInput = z.infer<typeof registerPrimaryBankAccountSchema>;

export const updateBankAccountSchema = registerPrimaryBankAccountSchema.extend({
  accountId: z.string().trim().min(1, 'ID rekening bank wajib diisi.'),
});

export type UpdateBankAccountInput = z.infer<typeof updateBankAccountSchema>;

export const bankAccountIdSchema = z.object({
  accountId: z.string().trim().min(1, 'ID rekening bank wajib diisi.'),
});

export type BankAccountIdInput = z.infer<typeof bankAccountIdSchema>;

export const simulateBankVerificationSchema = z.object({
  accountId: z.string().trim().min(1, 'ID rekening bank wajib diisi.'),
  outcome: z
    .enum(['VERIFIED', 'NAME_MISMATCH', 'FAILED', 'UNCONFIRMED_TIMEOUT'])
    .default('VERIFIED'),
  activateAsPrimary: z.boolean().optional().default(true),
});

export type SimulateBankVerificationInput = z.infer<typeof simulateBankVerificationSchema>;

export const createPaymentInstructionSchema = z.object({
  orderId: z.string().trim().min(1, 'ID pesanan investasi wajib dipilih.'),
  paymentChannelCode: z.string().trim().min(2, 'Pilih kanal metode pembayaran yang tersedia.'),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
  simulateProviderError: z.boolean().optional().default(false),
});

export type CreatePaymentInstructionInput = z.infer<typeof createPaymentInstructionSchema>;

export const checkPaymentStatusSchema = z.object({
  paymentTransactionId: z.string().trim().min(1, 'ID transaksi pembayaran wajib diisi.'),
  simulatedOutcome: z
    .enum(['CONFIRMED', 'EXPIRED', 'FAILED', 'UNCONFIRMED_TIMEOUT', 'DUPLICATE_CALLBACK'])
    .optional(),
});

export type CheckPaymentStatusInput = z.infer<typeof checkPaymentStatusSchema>;

export function toBankAccountFieldErrors(error: z.ZodError): BankAccountFieldErrors {
  const fieldErrors: BankAccountFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (
      (key === 'bankCode' ||
        key === 'bankName' ||
        key === 'accountNumber' ||
        key === 'accountHolderName' ||
        key === 'accountId') &&
      !fieldErrors[key]
    ) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
