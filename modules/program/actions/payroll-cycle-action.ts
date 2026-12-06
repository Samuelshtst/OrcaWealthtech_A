'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  PAYROLL_COPY as C,
  PAYROLL_CYCLE_PATH,
  PAYROLL_SETTLEMENT_PATH,
} from '../constants/payroll-cycle';
import { payrollCycleQuerySchema } from '../schemas/payroll-cycle-schema';
import {
  executePayrollCycleBySession,
  getPayrollCycleWorkspaceBySession,
  revalidatePayrollContributionBySession,
} from '../server/payroll-cycle-service';
import type {
  ExecutePayrollCycleResult,
  LoadPayrollCycleResult,
  RevalidatePayrollContributionResult,
} from '../types/payroll-cycle';

async function readRequestMetadata(): Promise<{
  ipAddress: string | null;
  userAgent: string | null;
}> {
  try {
    const headerStore = await headers();
    const forwardedFor = headerStore.get('x-forwarded-for');
    const ipAddress =
      forwardedFor?.split(',')[0]?.trim() ||
      headerStore.get('x-real-ip')?.trim() ||
      null;
    const userAgent = headerStore.get('user-agent')?.trim() || null;
    return { ipAddress, userAgent };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

function revalidatePayrollRoutes() {
  try {
    revalidatePath(PAYROLL_CYCLE_PATH);
    revalidatePath(PAYROLL_SETTLEMENT_PATH);
    revalidatePath('/orca-stream/riwayat');
    revalidatePath('/notifikasi');
  } catch {
    // Aman diabaikan di luar konteks request Next.js (mis. skrip verifikasi lokal).
  }
}

/**
 * PB-32: Memuat data pemantauan siklus investasi payroll organisasi.
 */
export async function loadPayrollCycleWorkspaceAction(
  payload?: unknown
): Promise<LoadPayrollCycleResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  let requestedCompanyId: string | undefined;
  let period: string | undefined;

  if (payload && typeof payload === 'object') {
    const parsed = payrollCycleQuerySchema.safeParse(payload);
    if (parsed.success) {
      requestedCompanyId = parsed.data.companyId ?? parsed.data.orgId;
      period = parsed.data.period;
    }
  }

  const requestMeta = await readRequestMetadata();
  return getPayrollCycleWorkspaceBySession(session.user, {
    requestedCompanyId,
    period,
    ...requestMeta,
  });
}

/**
 * PB-32: Menjalankan agregasi & eksekusi siklus payroll simulasi untuk seluruh instruksi
 * investasi berkala ACTIVE dalam satu organisasi pada periode payroll terpilih.
 */
export async function executePayrollCycleAction(
  payload: unknown
): Promise<ExecutePayrollCycleResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await executePayrollCycleBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidatePayrollRoutes();
  }
  return result;
}

/**
 * PB-32: Memvalidasi ulang kontribusi peserta yang tertunda atau perlu pemeriksaan.
 */
export async function revalidatePayrollContributionAction(
  payload: unknown
): Promise<RevalidatePayrollContributionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await revalidatePayrollContributionBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidatePayrollRoutes();
  }
  return result;
}
