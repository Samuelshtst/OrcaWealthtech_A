'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  PAYROLL_COPY as C,
  PAYROLL_CYCLE_PATH,
  PAYROLL_SETTLEMENT_PATH,
} from '../constants/payroll-cycle';
import { payrollSettlementQuerySchema } from '../schemas/payroll-cycle-schema';
import {
  checkPayrollSettlementStatusBySession,
  disbursePayrollBatchBySession,
  getPayrollSettlementWorkspaceBySession,
} from '../server/payroll-settlement-service';
import type {
  CheckPayrollSettlementStatusResult,
  DisbursePayrollBatchResult,
  LoadPayrollSettlementResult,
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

function revalidateSettlementRoutes() {
  try {
    revalidatePath(PAYROLL_SETTLEMENT_PATH);
    revalidatePath(PAYROLL_CYCLE_PATH);
    revalidatePath('/orca-stream/portofolio');
    revalidatePath('/orca-stream/riwayat');
    revalidatePath('/notifikasi');
  } catch {
    // Aman diabaikan di luar konteks request Next.js.
  }
}

/**
 * PB-33: Memuat data penyaluran dan bukti penyelesaian dana payroll organisasi.
 */
export async function loadPayrollSettlementWorkspaceAction(
  payload?: unknown
): Promise<LoadPayrollSettlementResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  let requestedCompanyId: string | undefined;
  let batchId: string | undefined;

  if (payload && typeof payload === 'object') {
    const parsed = payrollSettlementQuerySchema.safeParse(payload);
    if (parsed.success) {
      requestedCompanyId = parsed.data.companyId ?? parsed.data.orgId;
      batchId = parsed.data.batchId;
    }
  }

  const requestMeta = await readRequestMetadata();
  return getPayrollSettlementWorkspaceBySession(session.user, {
    requestedCompanyId,
    batchId,
    ...requestMeta,
  });
}

/**
 * PB-33: Memproses penyaluran dana batch payroll ke mitra investasi (simulasi settlement),
 * memperbarui transaksi peserta menjadi SETTLED, menambahkan unit ke portofolio karyawan (PB-20),
 * serta mengirim notifikasi (PB-24).
 */
export async function disbursePayrollBatchAction(
  payload: unknown
): Promise<DisbursePayrollBatchResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await disbursePayrollBatchBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateSettlementRoutes();
  }
  return result;
}

/**
 * PB-33: Memeriksa ulang status penyaluran yang tertunda atau timeout ke mitra sandbox.
 */
export async function checkPayrollSettlementStatusAction(
  payload: unknown
): Promise<CheckPayrollSettlementStatusResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await checkPayrollSettlementStatusBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateSettlementRoutes();
  }
  return result;
}
