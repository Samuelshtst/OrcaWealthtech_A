'use server';

import { getCurrentSession } from '@/modules/auth/server/session';
import { COMPANY_DASHBOARD_COPY as C } from '../constants/company-dashboard';
import {
  companyDashboardQuerySchema,
  companyIndividualAccessProbeSchema,
} from '../schemas/company-dashboard-schema';
import {
  getCompanyDashboardBySession,
  reloadCompanyDivisionsBySession,
} from '../server/company-dashboard-service';
import type {
  LoadCompanyDashboardResult,
  ReloadCompanyDivisionsResult,
} from '../types/company-dashboard';

/**
 * Memuat ulang seluruh data Dashboard Perusahaan berbasis sesi JWT aktif (tombol "Muat Ulang").
 */
export async function reloadCompanyDashboardAction(
  payload?: unknown
): Promise<LoadCompanyDashboardResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  let requestedCompanyId: string | undefined;
  if (payload && typeof payload === 'object') {
    const parsed = companyDashboardQuerySchema.safeParse(payload);
    if (parsed.success) {
      requestedCompanyId = parsed.data.companyId ?? parsed.data.orgId;
    }
  }

  return getCompanyDashboardBySession(session.user, {
    requestedCompanyId,
  });
}

/**
 * Memuat ulang khusus kartu Partisipasi per Divisi tanpa mengganggu bagian lain (EF-01).
 */
export async function reloadCompanyDivisionsAction(
  payload?: unknown
): Promise<ReloadCompanyDivisionsResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  let requestedCompanyId: string | undefined;
  if (payload && typeof payload === 'object') {
    const parsed = companyDashboardQuerySchema.safeParse(payload);
    if (parsed.success) {
      requestedCompanyId = parsed.data.companyId ?? parsed.data.orgId;
    }
  }

  return reloadCompanyDivisionsBySession(session.user, {
    requestedCompanyId,
  });
}

/**
 * Penjaga eksplisit sisi server untuk memastikan setiap permintaan akses
 * saldo atau portofolio individu karyawan dari Dashboard Perusahaan selalu ditolak (EF-02 / AC-4).
 */
export async function rejectIndividualInvestmentAccessAction(payload: unknown): Promise<{
  ok: false;
  code: 'UNAUTHENTICATED' | 'FORBIDDEN_INDIVIDUAL_DATA';
  message: string;
}> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  companyIndividualAccessProbeSchema.safeParse(payload);

  return {
    ok: false,
    code: 'FORBIDDEN_INDIVIDUAL_DATA',
    message: C.ef02Message,
  };
}
