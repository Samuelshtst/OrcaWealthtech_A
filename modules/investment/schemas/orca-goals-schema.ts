import { z } from 'zod';
import {
  getTodayWibDateString,
  ORCA_GOALS_COPY as C,
  ORCA_GOALS_MAX_AMOUNT_IDR,
  ORCA_GOALS_MAX_NAME_LENGTH,
  ORCA_GOALS_MAX_NOTES_LENGTH,
  parseCalendarDateUtc,
} from '../constants/orca-goals';
import {
  GOAL_CATEGORIES,
  GOAL_EDITABLE_STATUSES,
  GOAL_SIMULATION_FREQUENCIES,
  type GoalFieldErrors,
  type GoalFieldKey,
} from '../types/orca-goals';

const targetDateFieldSchema = z
  .string({ error: C.errTargetDateInvalid })
  .trim()
  .min(1, C.errTargetDateInvalid)
  .refine((val) => parseCalendarDateUtc(val) !== null, {
    message: C.errTargetDateInvalid,
  });

const baseGoalFields = {
  name: z
    .string({ error: C.errNameRequired })
    .trim()
    .min(1, C.errNameRequired)
    .max(
      ORCA_GOALS_MAX_NAME_LENGTH,
      `Nama tujuan maksimal ${ORCA_GOALS_MAX_NAME_LENGTH} karakter.`
    ),
  category: z
    .enum(GOAL_CATEGORIES, {
      error: 'Pilih kategori tujuan finansial yang valid.',
    })
    .default('OTHER'),
  targetAmountIdr: z
    .number({ error: C.errTargetAmountPositive })
    .finite(C.errTargetAmountPositive)
    .refine((value) => value > 0, {
      message: C.errTargetAmountPositive,
    })
    .refine((value) => value <= ORCA_GOALS_MAX_AMOUNT_IDR, {
      message: 'Target nominal melebihi batas maksimum perencanaan (Rp 100 miliar).',
    }),
  targetDate: targetDateFieldSchema,
  manualCurrentAmountIdr: z
    .number({ error: 'Dana awal manual harus berupa angka yang valid.' })
    .finite('Dana awal manual harus berupa angka yang valid.')
    .min(0, 'Dana awal manual tidak boleh bernilai negatif.')
    .max(
      ORCA_GOALS_MAX_AMOUNT_IDR,
      'Dana awal manual melebihi batas maksimum perencanaan.'
    )
    .nullable()
    .optional(),
  notes: z
    .string()
    .trim()
    .max(
      ORCA_GOALS_MAX_NOTES_LENGTH,
      `Catatan maksimal ${ORCA_GOALS_MAX_NOTES_LENGTH} karakter.`
    )
    .nullable()
    .optional(),
  simulationFrequency: z
    .enum(GOAL_SIMULATION_FREQUENCIES, {
      error: 'Pilih frekuensi simulasi setoran yang valid.',
    })
    .default('MONTHLY'),
};

/**
 * Skema validasi Zod pembuatan target finansial baru (PB-21).
 * Menegakkan:
 * - Nama tujuan wajib diisi (1..60 karakter)
 * - Kategori valid
 * - Target nominal > Rp 0
 * - Tenggat waktu berupa tanggal kalender valid dan tidak sebelum hari ini (WIB)
 * - Dana manual opsional >= 0 dan pilihan frekuensi simulasi setoran berkala
 */
export const createFinancialGoalSchema = z
  .object(baseGoalFields)
  .superRefine((data, ctx) => {
    const todayWib = getTodayWibDateString();
    if (data.targetDate < todayWib) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetDate'],
        message: C.errTargetDatePast,
      });
    }
  });

export type CreateFinancialGoalInput = z.infer<typeof createFinancialGoalSchema>;

/**
 * Skema validasi Zod pembaruan target finansial milik pengguna (PB-21).
 */
export const updateFinancialGoalSchema = z.object({
  goalId: z
    .string({ error: 'ID tujuan wajib disertakan.' })
    .trim()
    .min(1, 'ID tujuan wajib disertakan.'),
  ...baseGoalFields,
  status: z
    .enum(GOAL_EDITABLE_STATUSES, {
      error: 'Status tujuan tidak valid.',
    })
    .optional(),
});

export type UpdateFinancialGoalInput = z.infer<typeof updateFinancialGoalSchema>;

/**
 * Skema validasi Zod penghapusan tujuan finansial terkonfirmasi (A5).
 */
export const deleteFinancialGoalSchema = z.object({
  goalId: z
    .string({ error: 'ID tujuan wajib disertakan.' })
    .trim()
    .min(1, 'ID tujuan wajib disertakan.'),
  confirmDelete: z.literal(true, {
    error: 'Konfirmasi penghapusan wajib diberikan sebelum menghapus tujuan.',
  }),
});

export type DeleteFinancialGoalInput = z.infer<typeof deleteFinancialGoalSchema>;

/**
 * Skema validasi Zod input kalkulator simulasi rekomendasi setoran berkala.
 */
export const goalSimulationInputSchema = z.object({
  targetAmountIdr: z
    .number({ error: C.errTargetAmountPositive })
    .finite(C.errTargetAmountPositive)
    .refine((value) => value > 0, { message: C.errTargetAmountPositive }),
  currentTrackedAmountIdr: z
    .number({ error: 'Dana tercatat harus berupa angka.' })
    .finite()
    .min(0, 'Dana tercatat tidak boleh negatif.')
    .default(0),
  targetDate: targetDateFieldSchema,
  frequency: z.enum(GOAL_SIMULATION_FREQUENCIES).default('MONTHLY'),
  activeMonthlyContributionIdr: z.number().finite().min(0).default(0),
});

export type GoalSimulationInput = z.infer<typeof goalSimulationInputSchema>;

const KNOWN_GOAL_FIELD_KEYS = new Set<GoalFieldKey>([
  'name',
  'category',
  'targetAmountIdr',
  'targetDate',
  'manualCurrentAmountIdr',
  'notes',
  'simulationFrequency',
]);

export function toGoalFieldErrors(error: z.ZodError): GoalFieldErrors {
  const result: GoalFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && KNOWN_GOAL_FIELD_KEYS.has(key as GoalFieldKey)) {
      const typedKey = key as GoalFieldKey;
      if (!result[typedKey]) {
        result[typedKey] = issue.message;
      }
    }
  }
  return result;
}
