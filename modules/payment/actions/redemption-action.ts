'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { ACTIVITY_PATH, SECURITY_COPY } from '@/modules/auth/constants/security';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  buildRedemptionDetailPath,
  PAYMENT_ACCOUNT_PATH,
  REDEMPTION_PATH,
} from '../constants/bank-account';
import {
  createRedemptionOrderSchema,
  processRedemptionStatusSchema,
} from '../schemas/redemption-schema';
import {
  createRedemptionOrderBySession,
  getRedemptionWorkspaceBySession,
  processRedemptionStatusBySession,
  type RedemptionRequestMeta,
} from '../server/redemption-service';
import type {
  CreateRedemptionActionResult,
  ProcessRedemptionStatusActionResult,
  RedemptionWorkspaceInitialState,
} from '../types/redemption';

function readRedemptionMeta(): RedemptionRequestMeta {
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

function revalidateRedemptionPaths(redemptionId?: string) {
  revalidatePath(REDEMPTION_PATH);
  if (redemptionId) {
    revalidatePath(buildRedemptionDetailPath(redemptionId));
  }
  revalidatePath(PAYMENT_ACCOUNT_PATH);
  revalidatePath('/orca-stream/portofolio');
  revalidatePath('/orca-stream/riwayat');
  revalidatePath('/dashboard/karyawan');
  revalidatePath('/dashboard/individu');
  revalidatePath('/notifikasi');
  revalidatePath(ACTIVITY_PATH);
}

/** Memuat posisi unit tersedia, rekening tujuan, dan riwayat penjualan kembali (PB-34). */
export async function loadRedemptionWorkspaceAction(
  redemptionId?: string | null
): Promise<RedemptionWorkspaceInitialState | { kind: 'unauthenticated'; message: string }> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      kind: 'unauthenticated',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  return getRedemptionWorkspaceBySession(session, {
    redemptionId,
    meta: readRedemptionMeta(),
  });
}

/**
 * Server Action PB-34: Mengajukan instruksi penjualan kembali (redemption) sebagian atau seluruhnya
 * menuju snapshot rekening bank utama terverifikasi milik pengguna.
 */
export async function createRedemptionOrderAction(
  payload: unknown
): Promise<CreateRedemptionActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = createRedemptionOrderSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Periksa kembali data penjualan kembali Anda.',
    };
  }

  const result = await createRedemptionOrderBySession(session, parsed.data, readRedemptionMeta());
  if (result.ok) {
    revalidateRedemptionPaths(result.redemption.id);
  }
  return result;
}

/**
 * Server Action PB-34: Memeriksa status atau mensimulasikan penyelesaian & pencairan dana
 * redemption dari mitra ke rekening bank utama tujuan, serta memperbarui portofolio PB-20.
 */
export async function processRedemptionStatusAction(
  payload: unknown
): Promise<ProcessRedemptionStatusActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = processRedemptionStatusSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Parameter status penjualan kembali tidak valid.',
    };
  }

  const result = await processRedemptionStatusBySession(
    session,
    parsed.data,
    readRedemptionMeta()
  );
  if (result.ok) {
    revalidateRedemptionPaths(result.redemption.id);
  }
  return result;
}
