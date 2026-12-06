import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/shared/lib/prisma';
import { DASHBOARD_ROUTES } from '../constants/login';
import { LOGIN_PATH } from '../constants/register';
import type { AccountStatus, AccountType } from '../types/register';
import { ACCOUNT_STATUSES, ACCOUNT_TYPES } from '../types/register';
import type { AuthenticatedSession } from '../types/login';

export const SESSION_COOKIE_NAME = 'orca_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

const JWT_ISSUER = 'orca-wealthtech';
const JWT_AUDIENCE = 'orca-wealthtech-web';
const LAST_SEEN_THROTTLE_MS = 5 * 60 * 1000; // perbarui maksimal tiap 5 menit

export interface SessionJwtClaims {
  sub: string;
  sid: string;
  jti: string;
  accountType: AccountType;
}

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET wajib diatur pada .env dengan panjang minimal 32 karakter.');
  }
  return new TextEncoder().encode(secret);
}

function isAccountType(value: unknown): value is AccountType {
  return typeof value === 'string' && (ACCOUNT_TYPES as readonly string[]).includes(value);
}

function isAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === 'string' && (ACCOUNT_STATUSES as readonly string[]).includes(value);
}

/** Hash token sesi (SHA-256 hex) agar token aktif tidak pernah disimpan terbuka di database. */
export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function constantTimeHashEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function signSessionJwt(
  claims: SessionJwtClaims,
  expiresAt: Date
): Promise<string> {
  const secretKey = getJwtSecretKey();
  return new SignJWT({
    sid: claims.sid,
    accountType: claims.accountType,
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setSubject(claims.sub)
    .setJti(claims.jti)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(secretKey);
}

export async function verifySessionJwt(token: string): Promise<SessionJwtClaims | null> {
  try {
    const secretKey = getJwtSecretKey();
    const { payload } = await jwtVerify(token, secretKey, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: ['HS256'],
    });

    const sub = typeof payload.sub === 'string' ? payload.sub : null;
    const jti = typeof payload.jti === 'string' ? payload.jti : null;
    const sid = typeof payload.sid === 'string' ? payload.sid : null;
    const accountType = isAccountType(payload.accountType) ? payload.accountType : null;

    if (!sub || !jti || !sid || !accountType) {
      return null;
    }

    return { sub, sid, jti, accountType };
  } catch {
    return null;
  }
}

/** Membuat baris UserSession + menandatangani JWT HS256 untuk pengguna terverifikasi. */
export async function createUserSession(user: {
  id: string;
  accountType: AccountType;
}): Promise<{ token: string; expiresAt: Date; sessionId: string }> {
  const rawToken = randomBytes(32).toString('hex');
  const sessionTokenHash = hashSessionToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);

  // Pastikan JWT_SECRET valid sebelum membuat baris sesi agar tidak ada sesi yatim.
  getJwtSecretKey();

  const session = await prisma.userSession.create({
    data: {
      userId: user.id,
      sessionTokenHash,
      expiresAt,
      lastSeenAt: now,
    },
    select: { id: true },
  });

  try {
    const token = await signSessionJwt(
      {
        sub: user.id,
        sid: session.id,
        jti: rawToken,
        accountType: user.accountType,
      },
      expiresAt
    );

    return { token, expiresAt, sessionId: session.id };
  } catch (error) {
    // Jika penandatanganan gagal, cabut baris sesi yang baru dibuat.
    await prisma.userSession
      .update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      })
      .catch(() => {});
    throw error;
  }
}

export function setSessionCookie(token: string, expiresAt: Date): void {
  const cookieStore = cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(): void {
  const cookieStore = cookies();
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(0),
    maxAge: 0,
  });
}

/**
 * Memvalidasi token JWT terhadap tanda tangan, masa berlaku, catatan UserSession
 * (belum dicabut & belum kedaluwarsa), dan kelayakan akun aktif.
 */
export async function validateSessionToken(token: string): Promise<AuthenticatedSession | null> {
  if (!token) return null;

  const claims = await verifySessionJwt(token);
  if (!claims) return null;

  const session = await prisma.userSession.findUnique({
    where: { id: claims.sid },
    select: {
      id: true,
      userId: true,
      sessionTokenHash: true,
      expiresAt: true,
      revokedAt: true,
      lastSeenAt: true,
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          accountType: true,
          accountStatus: true,
          emailVerified: true,
          phoneVerified: true,
        },
      },
    },
  });

  if (!session) return null;

  const now = new Date();
  if (session.userId !== claims.sub) return null;
  if (session.revokedAt !== null) return null;
  if (session.expiresAt <= now) return null;

  const expectedHash = hashSessionToken(claims.jti);
  if (!constantTimeHashEqual(session.sessionTokenHash, expectedHash)) return null;

  if (
    !isAccountType(session.user.accountType) ||
    !isAccountStatus(session.user.accountStatus)
  ) {
    return null;
  }

  // Akun yang dinonaktifkan atau belum terverifikasi (email maupun ponsel via PB-26) tidak boleh mempertahankan akses privat.
  if (
    session.user.accountStatus !== 'active' ||
    (!session.user.emailVerified && !session.user.phoneVerified)
  ) {
    return null;
  }

  if (
    !session.lastSeenAt ||
    now.getTime() - session.lastSeenAt.getTime() > LAST_SEEN_THROTTLE_MS
  ) {
    void prisma.userSession
      .update({
        where: { id: session.id },
        data: { lastSeenAt: now },
      })
      .catch(() => {});
  }

  return {
    sessionId: session.id,
    expiresAt: session.expiresAt,
    user: {
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.fullName,
      accountType: session.user.accountType,
      accountStatus: session.user.accountStatus,
    },
  };
}

/** Membaca dan memvalidasi sesi aktif dari cookie httpOnly pada request saat ini. */
export async function getCurrentSession(): Promise<AuthenticatedSession | null> {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    return await validateSessionToken(token);
  } catch {
    return null;
  }
}

/**
 * Penjaga akses halaman privat (Server Component).
 * Menolak sesi tidak valid/dicabut dan mengarahkan ke halaman Login (US3 AC2).
 */
export async function requireSession(
  allowedRoles?: ReadonlyArray<AccountType>
): Promise<AuthenticatedSession> {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  if (allowedRoles && !allowedRoles.includes(session.user.accountType)) {
    redirect(DASHBOARD_ROUTES[session.user.accountType].path);
  }

  return session;
}
