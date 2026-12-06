import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import {
  OTP_CONTEXT_COOKIE_NAME,
  OTP_CONTEXT_TTL_SECONDS,
} from '../constants/otp';
import type { OtpPurpose } from '../types/otp';

const OTP_CTX_ISSUER = 'orca-wealthtech';
const OTP_CTX_AUDIENCE = 'orca-wealthtech-otp';

export interface OtpContextClaims {
  userId: string;
  purpose: OtpPurpose;
}

function getOtpSigningKey(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET wajib diatur pada .env dengan panjang minimal 32 karakter.');
  }
  return new TextEncoder().encode(secret);
}

/** Menandatangani token konteks registrasi OTP (JWT HS256) untuk user yang menunggu verifikasi. */
export async function signOtpContextToken(
  userId: string,
  purpose: OtpPurpose = 'REGISTRATION_CONTACT'
): Promise<{ token: string; expiresAt: Date }> {
  const expiresAt = new Date(Date.now() + OTP_CONTEXT_TTL_SECONDS * 1000);
  const token = await new SignJWT({ purpose })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(OTP_CTX_ISSUER)
    .setAudience(OTP_CTX_AUDIENCE)
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getOtpSigningKey());

  return { token, expiresAt };
}

/** Memverifikasi token konteks registrasi OTP. */
export async function verifyOtpContextToken(token: string): Promise<OtpContextClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getOtpSigningKey(), {
      issuer: OTP_CTX_ISSUER,
      audience: OTP_CTX_AUDIENCE,
      algorithms: ['HS256'],
    });
    const userId = typeof payload.sub === 'string' ? payload.sub : null;
    const purpose =
      payload.purpose === 'REGISTRATION_CONTACT' ||
      payload.purpose === 'EMAIL_VERIFICATION' ||
      payload.purpose === 'PHONE_VERIFICATION'
        ? payload.purpose
        : null;

    if (!userId || !purpose) return null;
    return { userId, purpose };
  } catch {
    return null;
  }
}

/** Menyimpan cookie httpOnly konteks OTP setelah registrasi berhasil atau login akun belum terverifikasi. */
export async function setOtpContextCookie(
  userId: string,
  purpose: OtpPurpose = 'REGISTRATION_CONTACT'
): Promise<void> {
  const { token, expiresAt } = await signOtpContextToken(userId, purpose);
  cookies().set(OTP_CONTEXT_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
    maxAge: OTP_CONTEXT_TTL_SECONDS,
  });
}

/** Membaca konteks OTP aktif dari cookie httpOnly request saat ini. */
export async function getOtpContextFromCookie(): Promise<OtpContextClaims | null> {
  const token = cookies().get(OTP_CONTEXT_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyOtpContextToken(token);
}

/** Menghapus cookie konteks OTP setelah verifikasi selesai. */
export function clearOtpContextCookie(): void {
  cookies().set(OTP_CONTEXT_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(0),
    maxAge: 0,
  });
}
