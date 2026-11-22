/**
 * Indikator kekuatan kata sandi (UI saja; kebijakan otoritatif ada di Zod).
 * Level ≥ 2 setara kebijakan minimum: ≥ 8 karakter, huruf, dan angka.
 */
export type PasswordStrength = 0 | 1 | 2 | 3;

export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return 0;
  if (password.length < 8 || !/[a-z]/i.test(password) || !/\d/.test(password)) return 1;
  const strong =
    (password.length >= 12 && /[a-z]/.test(password) && /[A-Z]/.test(password)) ||
    (password.length >= 10 && /[^a-z0-9]/i.test(password));
  return strong ? 3 : 2;
}

export const PASSWORD_STRENGTH_META: Record<
  Exclude<PasswordStrength, 0>,
  { label: string; segments: number; barClass: string; textClass: string }
> = {
  1: { label: 'Lemah', segments: 1, barClass: 'bg-orca-status-error', textClass: 'text-orca-status-error' },
  2: { label: 'Sedang', segments: 3, barClass: 'bg-orca-status-warning', textClass: 'text-orca-status-warning' },
  3: { label: 'Kuat', segments: 4, barClass: 'bg-orca-status-success', textClass: 'text-orca-status-success' },
};
