'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  TRANSACTION_HISTORY_COPY as C,
  TRANSACTION_HISTORY_PATH,
} from '../constants/transaction-history';
import {
  getTransactionDetailBySession,
  getTransactionHistoryWorkspaceBySession,
  simulateSandboxTransactionsBySession,
} from '../server/transaction-history-service';
import type {
  LoadTransactionDetailResult,
  LoadTransactionHistoryResult,
  SimulateSandboxTransactionsResult,
} from '../types/transaction-history';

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

function revalidateHistoryRoutes() {
  try {
    revalidatePath(TRANSACTION_HISTORY_PATH);
  } catch {
    // Aman diabaikan bila dipanggil di luar siklus request Next.js.
  }
}

/**
 * 1. Memuat daftar riwayat instruksi & transaksi PB-19 sesuai filter status, jenis, dan rentang waktu.
 */
export async function loadTransactionHistoryAction(
  filters?: Partial<Record<string, unknown>> | null
): Promise<LoadTransactionHistoryResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  return getTransactionHistoryWorkspaceBySession(session.user, filters);
}

/**
 * 2. Memuat detail satu transaksi dengan pemeriksaan ulang kepemilikan sesi di server (AF-07).
 */
export async function loadTransactionDetailAction(
  transactionId: string
): Promise<LoadTransactionDetailResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  const requestMeta = await readRequestMetadata();
  return getTransactionDetailBySession(session.user, transactionId, requestMeta);
}

/**
 * 3. Menjalankan simulasi/seed riwayat transaksi sandbox berbasis instruksi aktif pengguna.
 */
export async function simulateSandboxTransactionsAction(
  currentFilters?: Partial<Record<string, unknown>> | null
): Promise<SimulateSandboxTransactionsResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await simulateSandboxTransactionsBySession(
    session.user,
    currentFilters,
    requestMeta
  );

  if (result.ok && result.createdCount > 0) {
    revalidateHistoryRoutes();
  }

  return result;
}
