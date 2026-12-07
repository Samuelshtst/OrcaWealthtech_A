'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { ACTIVITY_PATH, SECURITY_COPY } from '@/modules/auth/constants/security';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  registerPrimaryBankAccountSchema,
  toBankAccountFieldErrors,
} from '../schemas/bank-account-schema';
import {
  getPrimaryBankAccountBySession,
  registerPrimaryBankAccountBySession,
  type BankAccountRequestMeta,
} from '../server/bank-account-service';
import type {
  LoadPrimaryBankAccountActionResult,
  RegisterBankAccountActionResult,
} from '../types/bank-account';

function readBankRequestMeta(): BankAccountRequestMeta {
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
 * Server Action memuat daftar dan rekening bank utama aktif pengguna (PB-30).
 */
export async function loadPrimaryBankAccountAction(): Promise<LoadPrimaryBankAccountActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  return getPrimaryBankAccountBySession(session);
}

/**
 * Server Action pendaftaran/penggantian rekening bank utama atas nama investor (PB-30).
 * Pada Mode Bypass Prototipe (NEXT_PUBLIC_PROTOTYPE_MODE="true"), input valid langsung
 * ditetapkan menjadi VERIFIED & ACTIVE dengan catatan AuditLog [PROTOTYPE AUTO-VERIFIED].
 */
export async function registerPrimaryBankAccountAction(
  payload: unknown
): Promise<RegisterBankAccountActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = registerPrimaryBankAccountSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Periksa kembali data rekening bank Anda.',
      fieldErrors: toBankAccountFieldErrors(parsed.error),
    };
  }

  const result = await registerPrimaryBankAccountBySession(
    session,
    parsed.data,
    readBankRequestMeta()
  );

  if (result.ok) {
    revalidatePath('/pembayaran-rekening');
    revalidatePath('/profil');
    revalidatePath('/pesan-investasi');
    revalidatePath('/notifikasi');
    revalidatePath(ACTIVITY_PATH);
  }

  return result;
}
