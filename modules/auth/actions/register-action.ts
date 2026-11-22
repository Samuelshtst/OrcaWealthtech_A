'use server';

import { headers } from 'next/headers';
import { registerSchema, toFieldErrors } from '../schemas/register-schema';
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

  return registerAccount(parsed.data, { ipAddress, userAgent });
}
