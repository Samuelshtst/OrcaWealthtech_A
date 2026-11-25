import { z } from 'zod';
import {
  formatManageNominalBoundsError,
  formatManagePercentageBoundsError,
} from '../constants/orca-stream-manage';
import {
  DEFAULT_ORCA_STREAM_VALIDATION_LIMITS,
  type OrcaStreamValidationLimits,
} from './orca-stream-schema';
import {
  INSTRUCTION_CONTRIBUTION_TYPES,
  INSTRUCTION_SCHEDULE_FREQUENCIES,
} from '../types/orca-stream';
import {
  CANCEL_REASON_CATEGORIES,
  PAUSE_REASON_CATEGORIES,
  type OrcaStreamManageFieldErrors,
  type OrcaStreamManageFieldKey,
} from '../types/orca-stream-manage';

const isoDateStringSchema = z
  .string({ error: 'Tanggal efektif periode wajib disertakan.' })
  .trim()
  .min(1, 'Tanggal efektif periode wajib disertakan.')
  .refine((value) => !Number.isNaN(new Date(value).getTime()), {
    message: 'Format tanggal efektif tidak valid.',
  });

const optionalIdempotencyKeySchema = z
  .string()
  .trim()
  .min(8, 'Kunci idempotensi minimal 8 karakter.')
  .max(128, 'Kunci idempotensi maksimal 128 karakter.')
  .optional();

const baseUpdateInstructionSchema = z.object({
  instructionId: z
    .string({ error: 'Identitas instruksi wajib disertakan.' })
    .trim()
    .min(1, 'Identitas instruksi tidak valid.'),
  contributionType: z.enum(INSTRUCTION_CONTRIBUTION_TYPES, {
    error: 'Pilih metode kontribusi yang valid (Nominal atau Persentase).',
  }),
  contributionAmountIdr: z
    .number({ error: 'Nominal kontribusi harus berupa bilangan bulat Rupiah.' })
    .int('Nominal kontribusi harus berupa bilangan bulat Rupiah.')
    .nullable()
    .optional(),
  contributionPercentageBps: z
    .number({ error: 'Persentase kontribusi harus berupa angka yang valid.' })
    .int('Persentase kontribusi tidak valid.')
    .nullable()
    .optional(),
  scheduleFrequency: z.enum(INSTRUCTION_SCHEDULE_FREQUENCIES, {
    error: 'Pilih frekuensi kontribusi yang valid.',
  }),
  scheduleDayOfMonth: z
    .number({ error: 'Tanggal potongan wajib dipilih.' })
    .int('Tanggal potongan harus berupa angka bulat antara 1 hingga 28.')
    .min(1, 'Tanggal potongan harus antara tanggal 1 dan 28.')
    .max(28, 'Tanggal potongan harus antara tanggal 1 dan 28.'),
  expectedEffectiveDate: isoDateStringSchema,
  expectedVersion: z
    .number({ error: 'Versi instruksi tidak valid.' })
    .int('Versi instruksi harus berupa angka bulat.')
    .min(1, 'Versi instruksi minimal 1.'),
  reason: z
    .string()
    .trim()
    .max(240, 'Catatan perubahan maksimal 240 karakter.')
    .optional(),
  idempotencyKey: optionalIdempotencyKeySchema,
});

/**
 * Skema validasi Zod PB-18 untuk pembaruan nominal, persentase, dan jadwal instruksi (AF-04).
 * Batas nominal/persentase dan metode yang diizinkan mengikuti aturan program aktif dari server.
 */
export function buildUpdateOrcaStreamInstructionSchema(
  limits: OrcaStreamValidationLimits = DEFAULT_ORCA_STREAM_VALIDATION_LIMITS
) {
  const allowedFrequencies = limits.allowedFrequencies ?? INSTRUCTION_SCHEDULE_FREQUENCIES;

  return baseUpdateInstructionSchema.superRefine((data, ctx) => {
    if (!allowedFrequencies.includes(data.scheduleFrequency)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduleFrequency'],
        message: 'Frekuensi kontribusi tidak didukung oleh program Anda.',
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
          message: formatManageNominalBoundsError(limits.minAmountIdr, limits.maxAmountIdr),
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
          message: formatManageNominalBoundsError(limits.minAmountIdr, limits.maxAmountIdr),
        });
      }
      return;
    }

    // PERSENTASE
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
        message: formatManagePercentageBoundsError(
          limits.minPercentageBps,
          limits.maxPercentageBps
        ),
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
        message: formatManagePercentageBoundsError(
          limits.minPercentageBps,
          limits.maxPercentageBps
        ),
      });
    }
  });
}

export const updateOrcaStreamInstructionSchema = buildUpdateOrcaStreamInstructionSchema();
export type UpdateOrcaStreamInstructionInput = z.infer<typeof updateOrcaStreamInstructionSchema>;

/**
 * Skema validasi Zod PB-18 untuk penonaktifan sementara (pause) instruksi.
 * Mewajibkan alasan terstruktur (+ catatan jika "lainnya") dan konfirmasi eksplisit EF-06.
 */
export const pauseOrcaStreamInstructionSchema = z
  .object({
    instructionId: z
      .string({ error: 'Identitas instruksi wajib disertakan.' })
      .trim()
      .min(1, 'Identitas instruksi tidak valid.'),
    expectedVersion: z
      .number({ error: 'Versi instruksi tidak valid.' })
      .int('Versi instruksi harus berupa angka bulat.')
      .min(1, 'Versi instruksi minimal 1.'),
    expectedEffectiveDate: isoDateStringSchema,
    reasonCategory: z.enum(PAUSE_REASON_CATEGORIES, {
      error: 'Pilih alasan penonaktifan sementara terlebih dahulu.',
    }),
    reasonNote: z
      .string()
      .trim()
      .max(240, 'Catatan alasan maksimal 240 karakter.')
      .optional(),
    confirmPause: z.literal(true, {
      error: 'Centang konfirmasi bahwa penonaktifan hanya menghentikan periode mendatang.',
    }),
    idempotencyKey: optionalIdempotencyKeySchema,
  })
  .superRefine((data, ctx) => {
    if (data.reasonCategory === 'lainnya' && (!data.reasonNote || data.reasonNote.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reasonNote'],
        message: 'Tuliskan alasan penonaktifan minimal 5 karakter.',
      });
    }
  });

export type PauseOrcaStreamInstructionInput = z.infer<typeof pauseOrcaStreamInstructionSchema>;

/**
 * Skema validasi Zod PB-18 untuk mengaktifkan kembali instruksi yang dijeda (PAUSED -> ACTIVE).
 */
export const resumeOrcaStreamInstructionSchema = z.object({
  instructionId: z
    .string({ error: 'Identitas instruksi wajib disertakan.' })
    .trim()
    .min(1, 'Identitas instruksi tidak valid.'),
  expectedVersion: z
    .number({ error: 'Versi instruksi tidak valid.' })
    .int('Versi instruksi harus berupa angka bulat.')
    .min(1, 'Versi instruksi minimal 1.'),
  expectedEffectiveDate: isoDateStringSchema,
  reason: z
    .string()
    .trim()
    .max(240, 'Catatan aktivasi kembali maksimal 240 karakter.')
    .optional(),
  idempotencyKey: optionalIdempotencyKeySchema,
});

export type ResumeOrcaStreamInstructionInput = z.infer<typeof resumeOrcaStreamInstructionSchema>;

/**
 * Skema validasi Zod PB-18 untuk pembatalan permanen (cancel) instruksi.
 * Mewajibkan alasan pembatalan (+ catatan jika "lainnya") dan konfirmasi eksplisit sifat permanen.
 */
export const cancelOrcaStreamInstructionSchema = z
  .object({
    instructionId: z
      .string({ error: 'Identitas instruksi wajib disertakan.' })
      .trim()
      .min(1, 'Identitas instruksi tidak valid.'),
    expectedVersion: z
      .number({ error: 'Versi instruksi tidak valid.' })
      .int('Versi instruksi harus berupa angka bulat.')
      .min(1, 'Versi instruksi minimal 1.'),
    expectedEffectiveDate: isoDateStringSchema,
    reasonCategory: z.enum(CANCEL_REASON_CATEGORIES, {
      error: 'Pilih alasan pembatalan permanen terlebih dahulu.',
    }),
    reasonNote: z
      .string()
      .trim()
      .max(240, 'Catatan alasan maksimal 240 karakter.')
      .optional(),
    confirmPermanentCancel: z.literal(true, {
      error: 'Centang konfirmasi bahwa pembatalan ini bersifat permanen.',
    }),
    idempotencyKey: optionalIdempotencyKeySchema,
  })
  .superRefine((data, ctx) => {
    if (data.reasonCategory === 'lainnya' && (!data.reasonNote || data.reasonNote.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reasonNote'],
        message: 'Tuliskan alasan pembatalan minimal 5 karakter.',
      });
    }
  });

export type CancelOrcaStreamInstructionInput = z.infer<typeof cancelOrcaStreamInstructionSchema>;

const KNOWN_MANAGE_FIELD_KEYS = new Set<OrcaStreamManageFieldKey>([
  'instructionId',
  'contributionType',
  'contributionAmountIdr',
  'contributionPercentageBps',
  'scheduleFrequency',
  'scheduleDayOfMonth',
  'expectedEffectiveDate',
  'expectedVersion',
  'reasonCategory',
  'reasonNote',
  'confirmPause',
  'confirmPermanentCancel',
  'reason',
]);

export function toOrcaStreamManageFieldErrors(error: z.ZodError): OrcaStreamManageFieldErrors {
  const result: OrcaStreamManageFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && KNOWN_MANAGE_FIELD_KEYS.has(key as OrcaStreamManageFieldKey)) {
      const typedKey = key as OrcaStreamManageFieldKey;
      if (!result[typedKey]) {
        result[typedKey] = issue.message;
      }
    }
  }
  return result;
}
