'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { OTP_COPY as M, OTP_VERIFY_PATH } from '../constants/otp';
import { issueOtpSchema, verifyOtpSchema } from '../schemas/otp-schema';
import { clearOtpContextCookie, getOtpContextFromCookie } from '../server/otp-context';
import {
  issueRegistrationOtpForUser,
  verifyRegistrationOtpForUser,
  type OtpRequestMeta,
} from '../server/otp-service';
import type { IssueOtpActionResult, VerifyOtpActionResult } from '../types/otp';

function readOtpRequestMeta(): OtpRequestMeta {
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
 * Server Action penerbitan/pengiriman OTP awal atau ganti kanal (PB-26).
 * Mengembalikan kode uji simulasi HANYA pada mode development/sandbox.
 */
export async function generateRegistrationOtpAction(
  payload?: unknown
): Promise<IssueOtpActionResult> {
  const ctx = await getOtpContextFromCookie();
  if (!ctx) {
    return {
      ok: false,
      code: 'INVALID_SESSION',
      message: M.a8InvalidSessionMessage,
    };
  }

  const parsed = issueOtpSchema.safeParse(payload && typeof payload === 'object' ? payload : {});
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Permintaan pengiriman OTP tidak valid.',
    };
  }

  const result = await issueRegistrationOtpForUser(
    ctx.userId,
    {
      ...parsed.data,
      isResend: false,
      purpose: ctx.purpose,
    },
    readOtpRequestMeta()
  );

  if (result.ok) {
    revalidatePath(OTP_VERIFY_PATH);
  }
  return result;
}

/**
 * Server Action pengiriman ulang OTP (PB-26 A4): menegakkan cooldown, batas kirim ulang,
 * dan membatalkan OTP lama secara atomik.
 */
export async function resendRegistrationOtpAction(
  payload?: unknown
): Promise<IssueOtpActionResult> {
  const ctx = await getOtpContextFromCookie();
  if (!ctx) {
    return {
      ok: false,
      code: 'INVALID_SESSION',
      message: M.a8InvalidSessionMessage,
    };
  }

  const parsed = issueOtpSchema.safeParse(payload && typeof payload === 'object' ? payload : {});
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Permintaan kirim ulang OTP tidak valid.',
    };
  }

  const result = await issueRegistrationOtpForUser(
    ctx.userId,
    {
      ...parsed.data,
      isResend: true,
      purpose: ctx.purpose,
    },
    readOtpRequestMeta()
  );

  if (result.ok) {
    revalidatePath(OTP_VERIFY_PATH);
  }
  return result;
}

/**
 * Server Action verifikasi kode OTP 6 digit (PB-26 AC-2 / A1..A5) untuk mengaktifkan akun.
 */
export async function verifyRegistrationOtpAction(
  payload: unknown
): Promise<VerifyOtpActionResult> {
  const ctx = await getOtpContextFromCookie();
  if (!ctx) {
    return {
      ok: false,
      code: 'INVALID_SESSION',
      message: M.a8InvalidSessionMessage,
    };
  }

  const parsed = verifyOtpSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? M.codeFormatError,
    };
  }

  const result = await verifyRegistrationOtpForUser(
    ctx.userId,
    {
      ...parsed.data,
      purpose: ctx.purpose,
    },
    readOtpRequestMeta()
  );

  if (result.ok) {
    try {
      clearOtpContextCookie();
    } catch {
      // Abaikan bila dipanggil di luar konteks cookie mutasi.
    }
    revalidatePath(OTP_VERIFY_PATH);
  }

  return result;
}
