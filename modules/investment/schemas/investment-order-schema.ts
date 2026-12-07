import { z } from 'zod';
import {
  INVESTMENT_ORDER_COPY as C,
  INVESTMENT_ORDER_LIMITS,
} from '../constants/investment-order';
import type { InvestmentOrderFieldErrors } from '../types/investment-order';

export interface ProductNominalRules {
  minAmountIdr: number;
  maxAmountIdr?: number;
  stepAmountIdr?: number;
}

/**
 * Validasi nominal pembelian terhadap ketentuan minimum, maksimum, dan kelipatan produk RDPU (AC-1 & AC-2).
 */
export function validateOrderNominalAgainstProduct(
  amountIdr: number | null | undefined,
  rules: ProductNominalRules
): string | null {
  const maxAmount = rules.maxAmountIdr ?? INVESTMENT_ORDER_LIMITS.maxAmountIdr;
  const stepAmount = rules.stepAmountIdr ?? INVESTMENT_ORDER_LIMITS.stepAmountIdr;

  if (amountIdr === null || amountIdr === undefined || !Number.isFinite(amountIdr) || amountIdr <= 0) {
    return C.nominalRequired;
  }

  if (!Number.isInteger(amountIdr)) {
    return C.nominalInvalidStep(stepAmount);
  }

  if (amountIdr < rules.minAmountIdr) {
    return C.nominalBelowMin(rules.minAmountIdr);
  }

  if (amountIdr > maxAmount) {
    return C.nominalAboveMax(maxAmount);
  }

  if (stepAmount > 0 && amountIdr % stepAmount !== 0) {
    return C.nominalInvalidStep(stepAmount);
  }

  return null;
}

export const sonarReflectionSchema = z
  .object({
    q1Answer: z.boolean({
      message: C.sonarIncompleteHint,
    }),
    q2Answer: z.boolean({
      message: C.sonarIncompleteHint,
    }),
    q3Answer: z.boolean({
      message: C.sonarIncompleteHint,
    }),
    reminderAcknowledged: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    const hasNo = !data.q1Answer || !data.q2Answer || !data.q3Answer;
    if (hasNo && !data.reminderAcknowledged) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reminderAcknowledged'],
        message: C.sonarAcknowledgeError,
      });
    }
  });

/**
 * Skema Zod dasar pembuatan order pembelian produk RDPU (PB-29):
 * - Memeriksa produk, nominal positif & batas maksimum/kelipatan standar,
 * - Memeriksa status akun investor aktif,
 * - Memeriksa persetujuan syarat pembelian wajib,
 * - Memeriksa 3 refleksi Orca Sonar (non-blocking),
 * - Mendukung preferensi kanal pembayaran PB-30 & kunci idempotensi.
 */
export const createInvestmentOrderSchema = z.object({
  productId: z.string().trim().min(1, 'Pilih produk RDPU yang tersedia terlebih dahulu.'),
  orderAmount: z
    .number({
      message: C.nominalRequired,
    })
    .finite(C.nominalRequired)
    .int(C.nominalInvalidStep(INVESTMENT_ORDER_LIMITS.stepAmountIdr))
    .positive(C.nominalRequired)
    .max(
      INVESTMENT_ORDER_LIMITS.maxAmountIdr,
      C.nominalAboveMax(INVESTMENT_ORDER_LIMITS.maxAmountIdr)
    )
    .refine((value) => value % INVESTMENT_ORDER_LIMITS.stepAmountIdr === 0, {
      message: C.nominalInvalidStep(INVESTMENT_ORDER_LIMITS.stepAmountIdr),
    }),
  investorAccountStatus: z.literal('ACTIVE', {
    message: C.investorAccountRequired,
  }),
  purchaseTermsAccepted: z.boolean().refine((value) => value === true, {
    message: C.purchaseTermsRequiredError,
  }),
  paymentChannelCode: z.string().trim().min(1).max(64).optional().nullable(),
  sonarReflection: sonarReflectionSchema,
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

/**
 * Factory skema Zod yang juga memvalidasi batas minimum pembelian spesifik produk RDPU (PB-15).
 */
export function createProductOrderSchema(rules: ProductNominalRules) {
  return createInvestmentOrderSchema.superRefine((data, ctx) => {
    const nominalError = validateOrderNominalAgainstProduct(data.orderAmount, rules);
    if (nominalError) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['orderAmount'],
        message: nominalError,
      });
    }
  });
}

export type CreateInvestmentOrderInput = z.infer<typeof createInvestmentOrderSchema>;

export const simulateOrderSettlementSchema = z.object({
  orderId: z.string().trim().min(1, 'ID pesanan investasi tidak valid.'),
});

export type SimulateOrderSettlementInput = z.infer<typeof simulateOrderSettlementSchema>;

export function toInvestmentOrderFieldErrors(
  error: z.ZodError
): InvestmentOrderFieldErrors {
  const fieldErrors: InvestmentOrderFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (
      (key === 'productId' ||
        key === 'orderAmount' ||
        key === 'investorAccountStatus' ||
        key === 'purchaseTermsAccepted' ||
        key === 'paymentChannelCode' ||
        key === 'sonarReflection') &&
      !fieldErrors[key]
    ) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
