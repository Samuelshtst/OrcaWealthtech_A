'use server';

import { headers } from 'next/headers';
import {
  perusahaanRegistrationSchema,
  toPerusahaanFieldErrors,
} from '../schemas/perusahaan-schema';
import { registerCompanyProfile } from '../server/register-company';
import type { PerusahaanRegistrationResult } from '../types/perusahaan';

export async function registerPerusahaanAction(
  payload: unknown
): Promise<PerusahaanRegistrationResult> {
  const parsed = perusahaanRegistrationSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors = toPerusahaanFieldErrors(parsed.error);
    return {
      ok: false,
      code: 'VALIDATION',
      message: parsed.error.issues[0]?.message ?? 'Validasi data pendaftaran gagal.',
      fieldErrors,
    };
  }

  const hdrs = headers();
  const forwarded = hdrs.get('x-forwarded-for');
  const ipAddress =
    forwarded?.split(',')[0]?.trim() ?? hdrs.get('x-real-ip') ?? null;
  const userAgent = hdrs.get('user-agent') ?? null;

  return registerCompanyProfile(parsed.data, { ipAddress, userAgent });
}
