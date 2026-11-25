import { z } from 'zod';
import {
  CONTRIBUTION_AMOUNT_MAX_IDR,
  CONTRIBUTION_AMOUNT_MIN_IDR,
  CONTRIBUTION_PERCENTAGE_MAX_BPS,
  CONTRIBUTION_PERCENTAGE_MIN_BPS,
  PROGRAM_CONSENT_COPY as C,
} from '../constants/program-consent';
import {
  CONTRIBUTION_FREQUENCIES,
  CONTRIBUTION_TYPES,
  type ProgramConsentFieldErrors,
  type ProgramConsentFieldKey,
} from '../types/program-consent';

const baseConsentPayloadSchema = z.object({
  productId: z
    .string({ error: 'Pilih produk RDPU terlebih dahulu.' })
    .trim()
    .min(1, 'Pilih produk RDPU terlebih dahulu.'),
  contributionType: z.enum(CONTRIBUTION_TYPES, {
    error: 'Pilih metode kontribusi berkala yang valid.',
  }),
  contributionAmountIdr: z
    .number({ error: 'Nominal kontribusi harus berupa angka bulat dalam Rupiah.' })
    .int('Nominal kontribusi harus berupa bilangan bulat Rupiah.')
    .nullable()
    .optional(),
  contributionPercentageBps: z
    .number({ error: 'Persentase kontribusi harus berupa angka yang valid.' })
    .int('Persentase kontribusi tidak valid.')
    .nullable()
    .optional(),
  frequency: z.enum(CONTRIBUTION_FREQUENCIES, {
    error: 'Pilih frekuensi siklus payroll yang valid.',
  }),
  programTermId: z
    .string({ error: 'Dokumen ketentuan program wajib dipilih.' })
    .trim()
    .min(1, 'Dokumen ketentuan program tidak valid.'),
  termsVersion: z
    .string({ error: 'Versi ketentuan program wajib disertakan.' })
    .trim()
    .min(1, 'Versi ketentuan program tidak valid.')
    .max(32, 'Versi ketentuan program terlalu panjang.'),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  agreeTermsAndRisk: z.literal(true, {
    error: C.checkboxValidationHint,
  }),
  agreePayrollDeduction: z.literal(true, {
    error: 'Centang persetujuan instruksi pemotongan berkala melalui payroll untuk melanjutkan.',
  }),
  agreePersonalDecision: z.literal(true, {
    error:
      'Centang pernyataan bahwa persetujuan diberikan secara mandiri oleh Anda sendiri untuk melanjutkan.',
  }),
});

function validateContributionAmounts(
  data: z.infer<typeof baseConsentPayloadSchema>,
  ctx: z.RefinementCtx
): void {
  if (data.contributionType === 'fixed_amount') {
    if (
      data.contributionAmountIdr === null ||
      data.contributionAmountIdr === undefined ||
      Number.isNaN(data.contributionAmountIdr)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contributionAmountIdr'],
        message: 'Masukkan nominal kontribusi berkala per siklus payroll.',
      });
      return;
    }

    if (data.contributionAmountIdr < CONTRIBUTION_AMOUNT_MIN_IDR) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contributionAmountIdr'],
        message: `Nominal kontribusi minimal Rp ${CONTRIBUTION_AMOUNT_MIN_IDR.toLocaleString('id-ID')}.`,
      });
    } else if (data.contributionAmountIdr > CONTRIBUTION_AMOUNT_MAX_IDR) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contributionAmountIdr'],
        message: `Nominal kontribusi maksimal Rp ${CONTRIBUTION_AMOUNT_MAX_IDR.toLocaleString('id-ID')}.`,
      });
    }
    return;
  }

  // contributionType === 'percentage'
  if (
    data.contributionPercentageBps === null ||
    data.contributionPercentageBps === undefined ||
    Number.isNaN(data.contributionPercentageBps)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['contributionPercentageBps'],
      message: 'Masukkan persentase kontribusi berkala dari gaji per siklus payroll.',
    });
    return;
  }

  if (data.contributionPercentageBps < CONTRIBUTION_PERCENTAGE_MIN_BPS) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['contributionPercentageBps'],
      message: 'Persentase kontribusi minimal 0,50% dari gaji.',
    });
  } else if (data.contributionPercentageBps > CONTRIBUTION_PERCENTAGE_MAX_BPS) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['contributionPercentageBps'],
      message: 'Persentase kontribusi maksimal 50,00% dari gaji.',
    });
  }
}

/**
 * Skema validasi PB-16 untuk pencatatan persetujuan eksplisit program investasi berkala.
 * Mewajibkan pilihan produk RDPU, nominal/persentase berkala per siklus payroll,
 * serta seluruh checkbox persetujuan eksplisit bernilai `true`.
 */
export const submitProgramConsentSchema = baseConsentPayloadSchema.superRefine(
  validateContributionAmounts
);

export type SubmitProgramConsentInput = z.infer<typeof submitProgramConsentSchema>;

/**
 * Skema validasi perubahan nominal/persentase, produk RDPU, atau frekuensi instruksi aktif.
 * Tetap mewajibkan persetujuan eksplisit ulang agar audit trail tetap sah dan immutabel.
 */
export const updateProgramConsentSchema = baseConsentPayloadSchema
  .extend({
    activeConsentId: z
      .string({ error: 'Referensi persetujuan aktif wajib disertakan.' })
      .trim()
      .min(1, 'Referensi persetujuan aktif tidak valid.'),
  })
  .superRefine(validateContributionAmounts);

export type UpdateProgramConsentInput = z.infer<typeof updateProgramConsentSchema>;

/**
 * Skema validasi penghentian / pencabutan persetujuan instruksi investasi berkala.
 */
export const revokeProgramConsentSchema = z.object({
  consentId: z
    .string({ error: 'Referensi persetujuan aktif wajib disertakan.' })
    .trim()
    .min(1, 'Referensi persetujuan aktif tidak valid.'),
  revokeReason: z
    .string()
    .trim()
    .max(280, 'Alasan pencabutan maksimal 280 karakter.')
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  confirmRevoke: z.literal(true, {
    error: 'Centang konfirmasi pencabutan persetujuan sebelum menghentikan instruksi.',
  }),
});

export type RevokeProgramConsentInput = z.infer<typeof revokeProgramConsentSchema>;

const KNOWN_FIELD_KEYS = new Set<ProgramConsentFieldKey>([
  'productId',
  'contributionType',
  'contributionAmountIdr',
  'contributionPercentageBps',
  'frequency',
  'programTermId',
  'termsVersion',
  'agreeTermsAndRisk',
  'agreePayrollDeduction',
  'agreePersonalDecision',
  'activeConsentId',
  'consentId',
  'revokeReason',
  'confirmRevoke',
]);

export function toProgramConsentFieldErrors(error: z.ZodError): ProgramConsentFieldErrors {
  const result: ProgramConsentFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && KNOWN_FIELD_KEYS.has(key as ProgramConsentFieldKey)) {
      const typedKey = key as ProgramConsentFieldKey;
      if (!result[typedKey]) {
        result[typedKey] = issue.message;
      }
    }
  }
  return result;
}
