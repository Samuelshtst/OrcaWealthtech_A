'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { ACTIVITY_PATH, SECURITY_COPY } from '@/modules/auth/constants/security';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  INVESTMENT_ORDER_PATH,
  PAYMENT_HANDOFF_PATH,
} from '../constants/investment-order';
import {
  createInvestmentOrderSchema,
  simulateOrderSettlementSchema,
  toInvestmentOrderFieldErrors,
} from '../schemas/investment-order-schema';
import {
  createInvestmentOrderBySession,
  reloadInvestmentOrderWorkspaceBySession,
  simulateOrderSettlementBySession,
  type InvestmentOrderRequestMeta,
} from '../server/investment-order-service';
import type {
  CreateInvestmentOrderActionResult,
  ReloadInvestmentOrderActionResult,
  SimulateOrderSettlementActionResult,
} from '../types/investment-order';

function readRequestMeta(): InvestmentOrderRequestMeta {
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

/**
 * Server Action pembuatan order pembelian produk RDPU langsung (PB-29):
 * - Memvalidasi sesi JWT & payload Zod (minimum/kelipatan produk, akun investor aktif, persetujuan syarat pembelian, 3 refleksi Sonar).
 * - Menghasilkan nomor referensi pesanan unik (ORD-YYYY-XXXXXX) berstatus awal PENDING_PAYMENT.
 * - Terhubung dengan kanal metode pembayaran PB-30 dan menyiapkan handoff `/pembayaran-rekening`.
 */
export async function createInvestmentOrderAction(
  payload: unknown
): Promise<CreateInvestmentOrderActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = createInvestmentOrderSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message:
        parsed.error.issues[0]?.message ??
        'Periksa kembali pilihan produk, nominal, refleksi Sonar, dan persetujuan syarat pembelian Anda.',
      fieldErrors: toInvestmentOrderFieldErrors(parsed.error),
    };
  }

  const result = await createInvestmentOrderBySession(
    session,
    parsed.data,
    readRequestMeta()
  );

  if (result.ok) {
    revalidatePath(INVESTMENT_ORDER_PATH);
    revalidatePath(PAYMENT_HANDOFF_PATH);
    revalidatePath('/notifikasi');
    revalidatePath(ACTIVITY_PATH);
  }

  return result;
}

/** Server Action muat ulang ruang kerja pemesanan produk PB-29. */
export async function reloadInvestmentOrderWorkspaceAction(
  preselectedProductSlug?: string
): Promise<ReloadInvestmentOrderActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  return reloadInvestmentOrderWorkspaceBySession(session, preselectedProductSlug);
}

/**
 * Server Action simulasi konfirmasi pembayaran & settlement order (PB-31 — Mode Prototipe).
 * Menyelesaikan pembayaran, mengalokasikan unit RDPU, dan menyinkronkan portofolio (PB-20).
 */
export async function simulateOrderSettlementAction(
  payload: unknown
): Promise<SimulateOrderSettlementActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = simulateOrderSettlementSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'ID pesanan tidak valid.',
    };
  }

  const result = await simulateOrderSettlementBySession(
    session,
    parsed.data,
    readRequestMeta()
  );

  if (result.ok) {
    revalidatePath(INVESTMENT_ORDER_PATH);
    revalidatePath(`${INVESTMENT_ORDER_PATH}/${result.order.id}`);
    revalidatePath('/orca-stream/portofolio');
    revalidatePath('/orca-stream/riwayat');
    revalidatePath('/notifikasi');
    revalidatePath(ACTIVITY_PATH);
  }

  return result;
}
