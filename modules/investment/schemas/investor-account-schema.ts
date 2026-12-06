import { z } from 'zod';
import { INVESTOR_ACCOUNT_COPY as C } from '../constants/investor-account';
import type { InvestorAccountFieldErrors } from '../types/investor-account';

const SID_PATTERN = /^[A-Za-z0-9-]{8,24}$/;

export const investorAccountLinkModeSchema = z.enum(['OPEN_NEW', 'LINK_EXISTING']);

export const investorAccountRequestSchema = z
  .object({
    partnerId: z
      .string()
      .trim()
      .min(1, 'Pilih mitra investasi berizin terlebih dahulu.'),
    requestType: investorAccountLinkModeSchema,
    existingSidNumber: z
      .string()
      .trim()
      .max(32, C.sidFormatError)
      .optional()
      .nullable(),
    consentAccepted: z.boolean().refine((value) => value === true, {
      message: C.consentRequiredError,
    }),
    idempotencyKey: z.string().trim().min(8).max(128).optional(),
    simulateTimeout: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.requestType === 'LINK_EXISTING') {
      const sid = data.existingSidNumber?.trim() ?? '';
      if (!sid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['existingSidNumber'],
          message: C.sidRequiredError,
        });
      } else if (!SID_PATTERN.test(sid)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['existingSidNumber'],
          message: C.sidFormatError,
        });
      }
    }
  });

export type InvestorAccountRequestInput = z.infer<typeof investorAccountRequestSchema>;

export const investorAccountCallbackSchema = z.object({
  requestId: z.string().trim().min(1, 'Referensi pengajuan akun investor tidak valid.').optional(),
  targetStatus: z.enum([
    'PENDING',
    'ACTIVE',
    'NEEDS_ACTION',
    'REJECTED',
    'OWNERSHIP_MISMATCH',
    'TIMEOUT_ERROR',
    'INVALID_RESPONSE',
  ]),
  reasonSafe: z.string().trim().max(300).optional(),
  allowResubmit: z.boolean().optional(),
  externalInvestorRef: z.string().trim().max(64).optional(),
  externalEventId: z.string().trim().max(120).optional(),
});

export type InvestorAccountCallbackInput = z.infer<typeof investorAccountCallbackSchema>;

export function toInvestorAccountFieldErrors(
  error: z.ZodError
): InvestorAccountFieldErrors {
  const fieldErrors: InvestorAccountFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (
      (key === 'partnerId' ||
        key === 'requestType' ||
        key === 'existingSidNumber' ||
        key === 'consentAccepted') &&
      !fieldErrors[key]
    ) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
