import { z } from 'zod';

export const processOrderSettlementSchema = z.object({
  orderId: z.string().trim().min(1, 'ID pesanan investasi wajib diisi.'),
  action: z
    .enum([
      'SUBMIT_ACCEPTED',
      'MARK_PROCESSING',
      'SETTLE_ALLOCATE',
      'REJECT_BY_PARTNER',
      'PARTNER_TIMEOUT',
      'INVALID_ALLOCATION',
      'CHECK_STATUS',
    ])
    .default('SETTLE_ALLOCATE'),
  /**
   * Jika true pada mode simulasi/prototipe, order yang masih PENDING_PAYMENT akan sekaligus
   * mengonfirmasi pembayarannya sebelum diteruskan & di-settle oleh mitra.
   */
  confirmPaymentIfPending: z.boolean().optional().default(true),
  navPerUnitOverride: z
    .number()
    .positive('NAB per unit harus lebih besar dari 0.')
    .max(10_000_000, 'NAB per unit tidak valid.')
    .optional(),
  rejectionReason: z.string().trim().max(240).optional(),
  externalEventId: z.string().trim().max(120).optional(),
});

export type ProcessOrderSettlementInput = z.infer<typeof processOrderSettlementSchema>;
