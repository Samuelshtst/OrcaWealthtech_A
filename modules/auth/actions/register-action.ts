'use server';

import { headers } from 'next/headers';
import { prisma } from '@/shared/lib/prisma';
import { registerSchema, toFieldErrors } from '../schemas/register-schema';
import { setOtpContextCookie } from '../server/otp-context';
import { registerAccount } from '../server/register-account';
import type { RegisterResult } from '../types/register';

/**
 * Server action Register. Selalu memvalidasi ulang di server, walaupun
 * klien sudah memvalidasi.
 */
export async function registerAction(payload: unknown): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', fieldErrors: toFieldErrors(parsed.error) };
  }

  const h = headers();
  const ipAddress =
    h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null;
  const userAgent = h.get('user-agent')?.slice(0, 512) ?? null;

  const result = await registerAccount(parsed.data, { ipAddress, userAgent });

  // PB-26: siapkan cookie konteks verifikasi OTP bertanda tangan bagi akun yang baru dibuat.
  if (result.ok) {
    try {
      const createdUser = await prisma.user.findUnique({
        where: { email: result.email },
        select: { id: true },
      });
      if (createdUser) {
        await setOtpContextCookie(createdUser.id, 'REGISTRATION_CONTACT');
      }
    } catch {
      // Jangan menggagalkan registrasi bila cookie belum dapat diset.
    }
  }

  return result;
}
