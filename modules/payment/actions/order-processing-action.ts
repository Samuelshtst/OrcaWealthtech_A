'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { ACTIVITY_PATH, SECURITY_COPY } from '@/modules/auth/constants/security';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  buildOrderProcessingDetailPath,
  ORDER_PROCESSING_PATH,
  PAYMENT_ACCOUNT_PATH,
  REDEMPTION_PATH,
} from '../constants/bank-account';
import { processOrderSettlementSchema } from '../schemas/order-processing-schema';
import {
  getOrderProcessingWorkspaceBySession,
  processOrderPaymentAndSettlementBySession,
  type OrderProcessingRequestMeta,
} from '../server/order-processing-service';
import type {
  OrderProcessingInitialState,
  ProcessOrderSettlementActionResult,
} from '../types/order-processing';

function readOrderProcessingMeta(): OrderProcessingRequestMeta {
  try {
    const h = headers();
    const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim();
    return {
      ipAddress: forwarded || h.get('x-real-ip')?.trim() || null,
      userAgent: h.get('user-agent')?.trim() || null,
    };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/** Memuat daftar & status pemrosesan pesanan investasi pengguna (PB-31). */
export async function loadOrderProcessingWorkspaceAction(
  orderId?: string | null
): Promise<OrderProcessingInitialState | { kind: 'unauthenticated'; message: string }> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      kind: 'unauthenticated',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  return getOrderProcessingWorkspaceBySession(session, {
    orderId,
    meta: readOrderProcessingMeta(),
  });
}

/**
 * Server Action PB-31:
 * Pemrosesan pembayaran & simulasi konfirmasi settlement dari mitra (mengubah order
 * PENDING_PAYMENT / FUNDING_CONFIRMED / PROCESSING -> SETTLED/COMPLETED, menghitung unit
 * berdasarkan NAB, dan memperbarui riwayat PB-19 serta portofolio PB-20).
 */
export async function processOrderPaymentAndSettlementAction(
  payload: unknown
): Promise<ProcessOrderSettlementActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = processOrderSettlementSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Parameter pemrosesan pesanan tidak valid.',
    };
  }

  const result = await processOrderPaymentAndSettlementBySession(
    session,
    parsed.data,
    readOrderProcessingMeta()
  );

  if (result.ok) {
    revalidatePath(ORDER_PROCESSING_PATH);
    revalidatePath(buildOrderProcessingDetailPath(parsed.data.orderId));
    revalidatePath(PAYMENT_ACCOUNT_PATH);
    revalidatePath(REDEMPTION_PATH);
    revalidatePath('/pesan-investasi');
    revalidatePath(`/pesan-investasi/${parsed.data.orderId}`);
    revalidatePath('/orca-stream/portofolio');
    revalidatePath('/orca-stream/riwayat');
    revalidatePath('/dashboard/karyawan');
    revalidatePath('/dashboard/individu');
    revalidatePath('/notifikasi');
    revalidatePath(ACTIVITY_PATH);
  }

  return result;
}
