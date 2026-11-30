import { z } from 'zod';
import {
  ORCA_POD_ALL_COHORTS_VALUE,
  ORCA_POD_FORBIDDEN_DRILLDOWN_KEYS,
  ORCA_POD_FORBIDDEN_DRILLDOWN_VALUES,
} from '../constants/orca-pod';

export const orcaPodTenureBandSchema = z.enum(['all', 'lt_1y', '1_to_3y', 'gt_3y']);

export const orcaPodQuerySchema = z.object({
  companyId: z.string().trim().min(1).max(128).optional(),
  orgId: z.string().trim().min(1).max(128).optional(),
  periodKey: z
    .string()
    .trim()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Format periode harus YYYY-MM.')
    .optional(),
  cohort: z.string().trim().min(1).max(80).default(ORCA_POD_ALL_COHORTS_VALUE).optional(),
  tenureBand: orcaPodTenureBandSchema.default('all').optional(),
  forceRefresh: z.boolean().optional(),
});

export type OrcaPodQueryInput = z.infer<typeof orcaPodQuerySchema>;

export const rejectOrcaPodDrilldownSchema = z.object({
  companyId: z.string().trim().min(1).max(128).optional(),
  requestedTarget: z.string().trim().min(1).max(64).default('individual_detail'),
  requestedId: z.string().trim().max(128).optional(),
});

export type RejectOrcaPodDrilldownInput = z.infer<typeof rejectOrcaPodDrilldownSchema>;

/**
 * Memeriksa apakah query string atau payload memuat percobaan drill-down ke identitas,
 * saldo portofolio, atau transaksi individu karyawan (AC-3 / A7).
 */
export function hasForbiddenOrcaPodDrilldownRequest(
  rawQuery: Record<string, string | string[] | undefined> | undefined
): boolean {
  if (!rawQuery) return false;

  for (const key of ORCA_POD_FORBIDDEN_DRILLDOWN_KEYS) {
    const rawValue = rawQuery[key];
    const single = Array.isArray(rawValue) ? rawValue[0] : rawValue;
    if (typeof single === 'string' && single.trim().length > 0) {
      return true;
    }
  }

  const inspectionKeys = ['view', 'metric', 'section', 'tab', 'detail', 'mode', 'scope'] as const;
  for (const key of inspectionKeys) {
    const rawValue = rawQuery[key];
    const single = (Array.isArray(rawValue) ? rawValue[0] : rawValue)?.trim().toLowerCase();
    if (!single) continue;
    if (
      ORCA_POD_FORBIDDEN_DRILLDOWN_VALUES.some(
        (forbidden) => single === forbidden || single.includes(forbidden)
      )
    ) {
      return true;
    }
  }

  return false;
}
