'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { ACTIVITY_PATH, SECURITY_COPY } from '@/modules/auth/constants/security';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  ORDER_PROCESSING_PATH,
  PAYMENT_ACCOUNT_PATH,
  REDEMPTION_PATH,
} from '../constants/bank-account';
import {
  bankAccountIdSchema,
  checkPaymentStatusSchema,
  createPaymentInstructionSchema,
  registerPrimaryBankAccountSchema,
  simulateBankVerificationSchema,
  toBankAccountFieldErrors,
  updateBankAccountSchema,
} from '../schemas/bank-account-schema';
import {
  checkPaymentStatusBySession,
  createPaymentInstructionBySession,
  deleteBankAccountBySession,
  getPrimaryBankAccountBySession,
  registerPrimaryBankAccountBySession,
  setPrimaryBankAccountBySession,
  simulateBankAccountVerificationBySession,
  updateBankAccountBySession,
  type BankAccountRequestMeta,
} from '../server/bank-account-service';
import type {
  LoadPrimaryBankAccountActionResult,
  MutateBankAccountActionResult,
  PaymentInstructionActionResult,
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

function revalidatePaymentRoutes() {
  revalidatePath(PAYMENT_ACCOUNT_PATH);
  revalidatePath(ORDER_PROCESSING_PATH);
  revalidatePath(REDEMPTION_PATH);
  revalidatePath('/profil');
  revalidatePath('/pesan-investasi');
  revalidatePath('/notifikasi');
  revalidatePath(ACTIVITY_PATH);
}

/** Memuat daftar rekening bank, rekening utama aktif, dan konteks KYC pengguna (PB-30). */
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

/** Mendaftarkan rekening bank baru (validasi nama pemilik sesuai KYC) & menetapkan sebagai utama (PB-30). */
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
    revalidatePaymentRoutes();
  }

  return result;
}

/** Memperbarui data rekening bank milik pengguna dengan validasi ulang nama KYC (PB-30). */
export async function updateBankAccountAction(
  payload: unknown
): Promise<MutateBankAccountActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = updateBankAccountSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Periksa kembali perubahan data rekening bank Anda.',
      fieldErrors: toBankAccountFieldErrors(parsed.error),
    };
  }

  const result = await updateBankAccountBySession(session, parsed.data, readBankRequestMeta());
  if (result.ok) {
    revalidatePaymentRoutes();
  }
  return result;
}

/** Menetapkan rekening terverifikasi milik pengguna sebagai satu-satunya rekening utama aktif (PB-30). */
export async function setPrimaryBankAccountAction(
  payload: unknown
): Promise<MutateBankAccountActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = bankAccountIdSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'ID rekening bank tidak valid.',
    };
  }

  const result = await setPrimaryBankAccountBySession(session, parsed.data, readBankRequestMeta());
  if (result.ok) {
    revalidatePaymentRoutes();
  }
  return result;
}

/** Menghapus / menonaktifkan rekening bank milik pengguna (PB-30). */
export async function deleteBankAccountAction(
  payload: unknown
): Promise<MutateBankAccountActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = bankAccountIdSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'ID rekening bank tidak valid.',
    };
  }

  const result = await deleteBankAccountBySession(session, parsed.data, readBankRequestMeta());
  if (result.ok) {
    revalidatePaymentRoutes();
  }
  return result;
}

/** Mensimulasikan hasil layanan verifikasi rekening bank (PB-30 sandbox). */
export async function simulateBankAccountVerificationAction(
  payload: unknown
): Promise<MutateBankAccountActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = simulateBankVerificationSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Parameter simulasi verifikasi tidak valid.',
    };
  }

  const result = await simulateBankAccountVerificationBySession(
    session,
    parsed.data,
    readBankRequestMeta()
  );
  if (result.ok) {
    revalidatePaymentRoutes();
  }
  return result;
}

/** Membuat instruksi pembayaran untuk order pembelian yang menunggu pembayaran (PB-30). */
export async function createPaymentInstructionAction(
  payload: unknown
): Promise<PaymentInstructionActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = createPaymentInstructionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Pilih pesanan dan kanal pembayaran yang valid.',
    };
  }

  const result = await createPaymentInstructionBySession(
    session,
    parsed.data,
    readBankRequestMeta()
  );
  if (result.ok) {
    revalidatePaymentRoutes();
  }
  return result;
}

/** Memeriksa atau mensimulasikan konfirmasi status pembayaran dari penyedia (PB-30). */
export async function checkPaymentStatusAction(
  payload: unknown
): Promise<PaymentInstructionActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = checkPaymentStatusSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'ID transaksi pembayaran tidak valid.',
    };
  }

  const result = await checkPaymentStatusBySession(session, parsed.data, readBankRequestMeta());
  if (result.ok) {
    revalidatePaymentRoutes();
  }
  return result;
}
