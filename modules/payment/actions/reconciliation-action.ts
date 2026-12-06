'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  RECONCILIATION_COPY as C,
  RECONCILIATION_PATH,
} from '../constants/reconciliation';
import { reconciliationWorkspaceQuerySchema } from '../schemas/reconciliation-schema';
import {
  getReconciliationWorkspaceBySession,
  refreshRefundRequestStatusBySession,
  resolveReconciliationBySession,
  runReconciliationBatchBySession,
  simulateFailedTransactionBySession,
  submitUserRefundRequestBySession,
} from '../server/reconciliation-service';
import type {
  CaptureIncidentActionResult,
  LoadReconciliationWorkspaceResult,
  RefreshRefundStatusActionResult,
  ResolveReconciliationActionResult,
  RunReconciliationBatchResult,
  SubmitUserRefundActionResult,
} from '../types/reconciliation';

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

function revalidateReconciliationRoutes() {
  try {
    revalidatePath(RECONCILIATION_PATH);
    revalidatePath('/orca-stream/riwayat');
    revalidatePath('/payroll/penyelesaian-dana');
    revalidatePath('/notifikasi');
    revalidatePath('/aktivitas');
  } catch {
    // Aman diabaikan di luar konteks request Next.js.
  }
}

/**
 * PB-35: Memuat ruang kerja Penanganan Transaksi Gagal & Rekonsiliasi sesuai peran sesi JWT.
 */
export async function loadReconciliationWorkspaceAction(
  payload?: unknown
): Promise<LoadReconciliationWorkspaceResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  let requestedCompanyId: string | undefined;
  let focusedIncidentId: string | undefined;

  if (payload && typeof payload === 'object') {
    const parsed = reconciliationWorkspaceQuerySchema.safeParse(payload);
    if (parsed.success) {
      requestedCompanyId = parsed.data.companyId ?? parsed.data.orgId;
      focusedIncidentId = parsed.data.incidentId;
    }
  }

  const requestMeta = await readRequestMetadata();
  return getReconciliationWorkspaceBySession(session.user, {
    requestedCompanyId,
    focusedIncidentId,
    ...requestMeta,
  });
}

/**
 * PB-35: Mensimulasikan dan menangkap transaksi gagal atau selisih rekonsiliasi
 * (misal: dana payroll diterima namun order mitra gagal, gagal transfer pencairan, dsb.).
 */
export async function simulateFailedTransactionAction(
  payload: unknown
): Promise<CaptureIncidentActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await simulateFailedTransactionBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateReconciliationRoutes();
  }
  return result;
}

/**
 * PB-35: Menjalankan batch rekonsiliasi manual untuk mencocokkan referensi, nominal,
 * status, dan waktu transaksi antara Orca dan penyedia pembayaran / mitra investasi.
 */
export async function runReconciliationBatchAction(
  payload: unknown
): Promise<RunReconciliationBatchResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await runReconciliationBatchBySession(
    session.user,
    payload,
    requestMeta
  );

  revalidateReconciliationRoutes();
  return result;
}

/**
 * PB-35: Tindak lanjut rekonsiliasi oleh admin operasional berwenang:
 * jalankan ulang transaksi (retry), tandai pengembalian dana (refund), atau selesaikan selisih
 * secara manual dengan catatan audit wajib (PB-25) dan pemberitahuan (PB-24).
 */
export async function resolveReconciliationAction(
  payload: unknown
): Promise<ResolveReconciliationActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await resolveReconciliationBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateReconciliationRoutes();
  }
  return result;
}

/**
 * PB-35: Pengajuan permintaan refund mandiri oleh pengguna terdampak (terpisah dari status investasi).
 */
export async function submitUserRefundRequestAction(
  payload: unknown
): Promise<SubmitUserRefundActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await submitUserRefundRequestBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateReconciliationRoutes();
  }
  return result;
}

/**
 * PB-35: Memuat ulang / memperbarui status permintaan refund dari penyedia/mitra (mode simulasi).
 */
export async function refreshRefundRequestStatusAction(
  payload: unknown
): Promise<RefreshRefundStatusActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await refreshRefundRequestStatusBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateReconciliationRoutes();
  }
  return result;
}
