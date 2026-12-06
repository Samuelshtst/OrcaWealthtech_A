'use server';

import { headers } from 'next/headers';
import { INDIVIDU_MESSAGES as M } from '../constants/individu';
import {
  individuRegistrationSchema,
  serviceAccessCheckSchema,
  toIndividuFieldErrors,
} from '../schemas/individu-schema';
import {
  evaluateCustomerServiceAccess,
  registerCustomerIndividu,
} from '../server/register-customer';
import { setOtpContextCookie } from '../server/otp-context';
import { getCurrentSession } from '../server/session';
import type {
  IndividuRegistrationResult,
  ServiceAccessCheckResult,
} from '../types/individu';

/**
 * Server Action Pendaftaran Customer Individu (PB-08).
 * Selalu memvalidasi ulang payload di server melalui Zod sebelum menulis ke database.
 */
export async function registerCustomerAction(
  payload: unknown
): Promise<IndividuRegistrationResult> {
  const parsed = individuRegistrationSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors = toIndividuFieldErrors(parsed.error);
    return {
      ok: false,
      code: 'VALIDATION',
      message:
        parsed.error.issues[0]?.message ?? 'Validasi data pendaftaran gagal.',
      fieldErrors,
    };
  }

  const hdrs = headers();
  const forwarded = hdrs.get('x-forwarded-for');
  const ipAddress =
    forwarded?.split(',')[0]?.trim() ?? hdrs.get('x-real-ip') ?? null;
  const userAgent = hdrs.get('user-agent')?.slice(0, 512) ?? null;

  const result = await registerCustomerIndividu(parsed.data, { ipAddress, userAgent });
  if (result.ok && result.userId) {
    try {
      await setOtpContextCookie(result.userId, 'REGISTRATION_CONTACT');
    } catch {
      // Jangan menggagalkan pendaftaran bila cookie OTP belum dapat diset.
    }
  }
  return result;
}

/**
 * Server Action pemeriksaan hak akses layanan untuk Customer Individu (AC-03 / EF-04).
 * Menjamin layanan mitra perusahaan atau partner berizin ditolak oleh server bagi akun individu.
 */
export async function checkIndividualServiceAccessAction(
  payload: unknown
): Promise<ServiceAccessCheckResult> {
  const parsed = serviceAccessCheckSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      allowed: false,
      serviceKey: 'partner_payroll_benefit',
      title: M.restrictedHeading,
      message: M.restrictedMessage,
    };
  }

  const session = await getCurrentSession();
  const effectiveAccountType = session?.user.accountType ?? 'individual';

  return evaluateCustomerServiceAccess(
    effectiveAccountType,
    parsed.data.serviceKey
  );
}
