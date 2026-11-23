import { z } from 'zod';
import {
  FORBIDDEN_INDIVIDUAL_QUERY_KEYS,
  FORBIDDEN_INDIVIDUAL_VIEW_VALUES,
} from '../constants/company-dashboard';

export const companyDashboardQuerySchema = z.object({
  companyId: z.string().trim().min(1).max(128).optional(),
  orgId: z.string().trim().min(1).max(128).optional(),
  view: z.string().trim().max(64).optional(),
  metric: z.string().trim().max(64).optional(),
  section: z.string().trim().max(64).optional(),
  userId: z.string().trim().max(128).optional(),
  employeeId: z.string().trim().max(128).optional(),
  karyawanId: z.string().trim().max(128).optional(),
  memberId: z.string().trim().max(128).optional(),
  portfolioId: z.string().trim().max(128).optional(),
  balanceId: z.string().trim().max(128).optional(),
});

export type CompanyDashboardQueryInput = z.infer<typeof companyDashboardQuerySchema>;

/**
 * Memeriksa apakah parameter kueri memuat permintaan informasi saldo/portofolio individu (EF-02 / AC-4).
 */
export function hasForbiddenIndividualDataRequest(
  rawQuery: Record<string, string | string[] | undefined> | undefined
): boolean {
  if (!rawQuery) return false;

  for (const key of FORBIDDEN_INDIVIDUAL_QUERY_KEYS) {
    const val = rawQuery[key];
    const single = Array.isArray(val) ? val[0] : val;
    if (typeof single === 'string' && single.trim().length > 0) {
      return true;
    }
  }

  const inspectionKeys = ['view', 'metric', 'section', 'tab', 'detail'] as const;
  for (const key of inspectionKeys) {
    const val = rawQuery[key];
    const single = (Array.isArray(val) ? val[0] : val)?.trim().toLowerCase();
    if (!single) continue;
    if (
      FORBIDDEN_INDIVIDUAL_VIEW_VALUES.some(
        (forbidden) => single === forbidden || single.includes(forbidden)
      )
    ) {
      return true;
    }
  }

  return false;
}

export const companyIndividualAccessProbeSchema = z.object({
  targetType: z.enum(['balance', 'portfolio', 'employee_detail']),
  targetEmployeeId: z.string().trim().min(1).max(128).optional(),
});

export type CompanyIndividualAccessProbeInput = z.infer<
  typeof companyIndividualAccessProbeSchema
>;
