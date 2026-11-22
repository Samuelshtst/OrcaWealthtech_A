'use server';

import { loginSchema, toLoginFieldErrors } from '../schemas/login-schema';
import { authenticateUser } from '../server/authenticate-user';
import type { LoginResult } from '../types/login';

/**
 * Server action Login (PB-02).
 * Selalu memvalidasi ulang input di server sebelum mengecek kredensial.
 */
export async function loginAction(payload: unknown): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION',
      fieldErrors: toLoginFieldErrors(parsed.error),
    };
  }

  return authenticateUser(parsed.data);
}
