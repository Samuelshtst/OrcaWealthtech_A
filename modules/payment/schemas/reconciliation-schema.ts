import { z } from 'zod';
import { RECONCILIATION_COPY as C } from '../constants/reconciliation';

export const reconciliationWorkspaceQuerySchema = z.object({
  companyId: z.string().trim().min(1).max(120).optional(),
  orgId: z.string().trim().min(1).max(120).optional(),
  incidentId: z.string().trim().min(1).max(120).optional(),
});

export const simulateFailedTransactionSchema = z.object({
  companyId: z.string().trim().min(1).max(120).optional(),
  scenario: z.enum([
    'payroll_received_order_failed',
    'redemption_transfer_failed',
    'payment_purchase_failed',
    'settlement_amount_discrepancy',
  ]),
  idempotencyKey: z.string().trim().min(4).max(120).optional(),
});

export const runReconciliationBatchSchema = z.object({
  companyId: z.string().trim().min(1).max(120).optional(),
  sourceType: z.enum([
    'PAYMENT_PROVIDER',
    'INVESTMENT_PARTNER',
    'PAYROLL_SETTLEMENT',
  ]),
  scenario: z
    .enum([
      'mixed_discrepancy',
      'all_matched',
      'external_unmatched',
      'provider_timeout',
    ])
    .default('mixed_discrepancy'),
});

export const resolveReconciliationSchema = z
  .object({
    incidentId: z.string().trim().min(1, 'ID insiden transaksi wajib diisi.'),
    reconciliationItemId: z.string().trim().min(1).optional(),
    companyId: z.string().trim().min(1).max(120).optional(),
    actionType: z.enum(['retry', 'refund', 'manual_resolve']),
    resolutionNotes: z
      .string()
      .trim()
      .min(10, C.notesRequiredError)
      .max(1000, 'Catatan pemeriksaan maksimal 1.000 karakter.'),
    sourceOfTruthConfirmed: z.boolean().default(false),
    manualFinalOutcome: z
      .enum(['CONFIRM_MATCHED_RESOLVED', 'KEEP_FAILED_CLOSED', 'ESCALATE_WAITING_PARTNER'])
      .optional(),
    idempotencyKey: z.string().trim().min(4).max(120).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.actionType === 'manual_resolve' && !data.sourceOfTruthConfirmed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sourceOfTruthConfirmed'],
        message: C.sourceConfirmationRequiredError,
      });
    }
  });

export const submitUserRefundSchema = z.object({
  incidentId: z.string().trim().min(1, 'ID transaksi bermasalah wajib diisi.'),
  reasonDetail: z
    .string()
    .trim()
    .max(400, 'Keterangan tambahan maksimal 400 karakter.')
    .optional(),
  idempotencyKey: z.string().trim().min(4).max(120).optional(),
});

export const refreshRefundStatusSchema = z.object({
  refundRequestId: z.string().trim().min(1, 'ID permintaan refund wajib diisi.'),
  simulateOutcome: z.enum(['processing', 'completed', 'rejected']).optional(),
});

export type SimulateFailedTransactionInput = z.infer<
  typeof simulateFailedTransactionSchema
>;
export type RunReconciliationBatchInput = z.infer<
  typeof runReconciliationBatchSchema
>;
export type ResolveReconciliationInput = z.infer<
  typeof resolveReconciliationSchema
>;
export type SubmitUserRefundInput = z.infer<typeof submitUserRefundSchema>;
export type RefreshRefundStatusInput = z.infer<typeof refreshRefundStatusSchema>;
