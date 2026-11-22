import { z } from 'zod';
import { LOGIN_MESSAGES as M } from '../constants/login';
import type { LoginFieldErrors, LoginFieldName } from '../types/login';
import { emailSchema } from './register-schema';

/**
 * Skema validasi Login (PB-02): dipakai di klien dan diverifikasi ulang di server.
 * Email dinormalisasi (trim + lowercase) agar konsisten dengan Register (PB-04).
 */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ error: M.passwordRequired }).min(1, M.passwordRequired),
});

export type LoginInput = z.output<typeof loginSchema>;

export function toLoginFieldErrors(error: z.ZodError): LoginFieldErrors {
  const result: LoginFieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'email') as LoginFieldName;
    if ((key === 'email' || key === 'password') && !(key in result)) {
      result[key] = issue.message;
    }
  }
  return result;
}
