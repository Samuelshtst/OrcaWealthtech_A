import { z } from 'zod';

export const createRedemptionOrderSchema = z
  .object({
    productId: z.string().trim().min(1, 'Pilih produk RDPU yang ingin dijual kembali.'),
    redemptionMode: z.enum(['BY_UNITS', 'BY_AMOUNT', 'ALL_UNITS']),
    requestedUnits: z.number().positive('Jumlah unit harus lebih dari 0.').optional(),
    requestedAmount: z.number().positive('Nominal penjualan harus lebih dari 0.').optional(),
    sonarReflection: z.object({
      q1Answer: z.boolean(),
      q2Answer: z.boolean(),
      q3Answer: z.boolean(),
      reminderAcknowledged: z.boolean().optional().default(false),
    }),
    idempotencyKey: z.string().trim().min(8).max(120).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.redemptionMode === 'BY_UNITS' && (val.requestedUnits == null || val.requestedUnits <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['requestedUnits'],
        message: 'Masukkan jumlah unit yang ingin dijual kembali.',
      });
    }
    if (
      val.redemptionMode === 'BY_AMOUNT' &&
      (val.requestedAmount == null || val.requestedAmount <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['requestedAmount'],
        message: 'Masukkan nominal Rupiah yang ingin dijual kembali.',
      });
    }
  });

export type CreateRedemptionOrderInput = z.infer<typeof createRedemptionOrderSchema>;

export const processRedemptionStatusSchema = z.object({
  redemptionId: z.string().trim().min(1, 'ID permintaan penjualan kembali wajib diisi.'),
  action: z
    .enum([
      'MARK_PROCESSING',
      'SETTLE_AND_DISBURSE',
      'REJECT_BY_PARTNER',
      'MISMATCH_REVIEW',
      'PARTNER_TIMEOUT',
      'CHECK_STATUS',
    ])
    .default('SETTLE_AND_DISBURSE'),
  navPerUnitOverride: z
    .number()
    .positive('NAB per unit harus lebih dari 0.')
    .max(10_000_000)
    .optional(),
  rejectionReason: z.string().trim().max(240).optional(),
});

export type ProcessRedemptionStatusInput = z.infer<typeof processRedemptionStatusSchema>;
