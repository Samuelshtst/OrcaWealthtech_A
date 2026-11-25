import { z } from 'zod';
import {
  formatNominalBoundsError,
  formatPercentageBoundsError,
  ORCA_STREAM_DEFAULT_MAX_AMOUNT_IDR,
  ORCA_STREAM_DEFAULT_MAX_PERCENTAGE_BPS,
  ORCA_STREAM_DEFAULT_MIN_AMOUNT_IDR,
  ORCA_STREAM_DEFAULT_MIN_PERCENTAGE_BPS,
} from '../constants/orca-stream';
import {
  INSTRUCTION_CONTRIBUTION_TYPES,
  INSTRUCTION_SCHEDULE_FREQUENCIES,
  type InstructionScheduleFrequency,
  type OrcaStreamFieldErrors,
  type OrcaStreamFieldKey,
} from '../types/orca-stream';

export interface OrcaStreamValidationLimits {
  allowNominalContribution: boolean;
  allowPercentageContribution: boolean;
  minAmountIdr: number;
  maxAmountIdr: number;
  minPercentageBps: number;
  maxPercentageBps: number;
  allowedFrequencies?: readonly InstructionScheduleFrequency[];
}

export const DEFAULT_ORCA_STREAM_VALIDATION_LIMITS: OrcaStreamValidationLimits = {
  allowNominalContribution: true,
  allowPercentageContribution: true,
  minAmountIdr: ORCA_STREAM_DEFAULT_MIN_AMOUNT_IDR,
  maxAmountIdr: ORCA_STREAM_DEFAULT_MAX_AMOUNT_IDR,
  minPercentageBps: ORCA_STREAM_DEFAULT_MIN_PERCENTAGE_BPS,
  maxPercentageBps: ORCA_STREAM_DEFAULT_MAX_PERCENTAGE_BPS,
  allowedFrequencies: INSTRUCTION_SCHEDULE_FREQUENCIES,
};

const baseCreateInstructionSchema = z.object({
  contributionType: z.enum(INSTRUCTION_CONTRIBUTION_TYPES, {
    error: 'Pilih metode kontribusi yang valid (Nominal Tetap atau Persentase Gaji).',
  }),
  contributionAmountIdr: z
    .number({ error: 'Nilai kontribusi harus berupa angka bulat dalam Rupiah.' })
    .int('Nilai kontribusi harus berupa bilangan bulat Rupiah.')
    .nullable()
    .optional(),
  contributionPercentageBps: z
    .number({ error: 'Persentase gaji harus berupa angka yang valid.' })
    .int('Persentase gaji tidak valid.')
    .nullable()
    .optional(),
  productId: z
    .string({ error: 'Pilih produk RDPU terlebih dahulu.' })
    .trim()
    .min(1, 'Pilih produk RDPU terlebih dahulu.'),
  scheduleFrequency: z.enum(INSTRUCTION_SCHEDULE_FREQUENCIES, {
    error: 'Pilih jadwal kontribusi berkala yang valid.',
  }),
  effectiveDate: z
    .string({ error: 'Tanggal efektif kontribusi wajib tersedia.' })
    .trim()
    .min(1, 'Tanggal efektif kontribusi wajib tersedia.')
    .refine((value) => !Number.isNaN(new Date(value).getTime()), {
      message: 'Format tanggal efektif tidak valid.',
    }),
  consentId: z
    .string({ error: 'Persetujuan program PB-16 yang valid diperlukan.' })
    .trim()
    .min(1, 'Persetujuan program PB-16 yang valid diperlukan.'),
  programTermId: z
    .string({ error: 'Referensi aturan program wajib disertakan.' })
    .trim()
    .min(1, 'Referensi aturan program tidak valid.'),
  termsVersion: z
    .string({ error: 'Versi aturan program wajib disertakan.' })
    .trim()
    .min(1, 'Versi aturan program tidak valid.')
    .max(32, 'Versi aturan program terlalu panjang.'),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

/**
 * Membangun skema validasi Zod PB-17 yang menegakkan aturan konfigurasi program:
 * - Metode kontribusi yang diizinkan (NOMINAL / PERSENTASE) (AF-06)
 * - Batas minimum/maksimum nominal Rupiah atau persentase gaji (AF-07)
 * - Pilihan jadwal eksekusi berkala (MONTHLY / BIWEEKLY)
 * - Kelengkapan produk RDPU, tanggal efektif, dan referensi persetujuan PB-16
 */
export function buildCreateOrcaStreamInstructionSchema(
  limits: OrcaStreamValidationLimits = DEFAULT_ORCA_STREAM_VALIDATION_LIMITS
) {
  const allowedFrequencies = limits.allowedFrequencies ?? INSTRUCTION_SCHEDULE_FREQUENCIES;

  return baseCreateInstructionSchema.superRefine((data, ctx) => {
    if (!allowedFrequencies.includes(data.scheduleFrequency)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduleFrequency'],
        message: 'Jadwal kontribusi yang dipilih tidak didukung oleh program Anda.',
      });
    }

    if (data.contributionType === 'NOMINAL') {
      if (!limits.allowNominalContribution) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contributionType'],
          message: 'Metode Nominal Tetap tidak diizinkan oleh aturan program Anda.',
        });
        return;
      }

      if (
        data.contributionAmountIdr === null ||
        data.contributionAmountIdr === undefined ||
        Number.isNaN(data.contributionAmountIdr)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contributionAmountIdr'],
          message: 'Nilai kontribusi wajib diisi.',
        });
        return;
      }

      if (
        data.contributionAmountIdr < limits.minAmountIdr ||
        data.contributionAmountIdr > limits.maxAmountIdr
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contributionAmountIdr'],
          message: formatNominalBoundsError(limits.minAmountIdr, limits.maxAmountIdr),
        });
      }
      return;
    }

    // contributionType === 'PERSENTASE'
    if (!limits.allowPercentageContribution) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contributionType'],
        message: 'Metode Persentase Gaji tidak diizinkan oleh aturan program Anda.',
      });
      return;
    }

    if (
      data.contributionPercentageBps === null ||
      data.contributionPercentageBps === undefined ||
      Number.isNaN(data.contributionPercentageBps)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contributionPercentageBps'],
        message: 'Nilai kontribusi wajib diisi.',
      });
      return;
    }

    if (
      data.contributionPercentageBps < limits.minPercentageBps ||
      data.contributionPercentageBps > limits.maxPercentageBps
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contributionPercentageBps'],
        message: formatPercentageBoundsError(limits.minPercentageBps, limits.maxPercentageBps),
      });
    }
  });
}

export const createOrcaStreamInstructionSchema = buildCreateOrcaStreamInstructionSchema();

export type CreateOrcaStreamInstructionInput = z.infer<
  typeof createOrcaStreamInstructionSchema
>;

const KNOWN_FIELD_KEYS = new Set<OrcaStreamFieldKey>([
  'contributionType',
  'contributionAmountIdr',
  'contributionPercentageBps',
  'productId',
  'scheduleFrequency',
  'effectiveDate',
  'consentId',
  'programTermId',
  'termsVersion',
]);

export function toOrcaStreamFieldErrors(error: z.ZodError): OrcaStreamFieldErrors {
  const result: OrcaStreamFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && KNOWN_FIELD_KEYS.has(key as OrcaStreamFieldKey)) {
      const typedKey = key as OrcaStreamFieldKey;
      if (!result[typedKey]) {
        result[typedKey] = issue.message;
      }
    }
  }
  return result;
}
