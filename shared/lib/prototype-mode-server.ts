import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { isPrototypeModeEnabled } from './prototype-mode';

const DEFAULT_SANDBOX_STATIC_OTP = '123456';

/**
 * Membaca nilai SANDBOX_STATIC_OTP khusus di sisi server.
 * Nilai ini DILARANG dikirim ke respons client atau ditampilkan di UI.
 */
export function getSandboxStaticOtp(): string | null {
  if (!isPrototypeModeEnabled()) return null;
  const raw = process.env.SANDBOX_STATIC_OTP?.trim() || DEFAULT_SANDBOX_STATIC_OTP;
  if (!/^\d{6}$/.test(raw)) return DEFAULT_SANDBOX_STATIC_OTP;
  return raw;
}

/**
 * Memvalidasi kode OTP input terhadap SANDBOX_STATIC_OTP secara constant-time di server.
 */
export function isMatchingSandboxStaticOtp(candidateCode: string): boolean {
  const staticOtp = getSandboxStaticOtp();
  if (!staticOtp) return false;
  const normalized = candidateCode.trim();
  const bufExpected = Buffer.from(staticOtp, 'utf8');
  const bufCandidate = Buffer.from(normalized, 'utf8');
  if (bufExpected.length !== bufCandidate.length) return false;
  return timingSafeEqual(bufExpected, bufCandidate);
}
