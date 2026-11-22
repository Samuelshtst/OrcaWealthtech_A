import 'server-only';
import { Prisma } from '@prisma/client';
import { cookies } from 'next/headers';
import { prisma } from '@/shared/lib/prisma';
import { LOGIN_PATH } from '../constants/register';
import type { LogoutResult } from '../types/login';
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  hashSessionToken,
  verifySessionJwt,
} from './session';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

/**
 * Mencabut sesi pada tabel user_sessions secara idempotent berdasarkan token JWT.
 * - A1 (tanpa token / token invalid / kedaluwarsa): diperlakukan sudah tidak aktif → session_expired.
 * - A2 (sudah dicabut sebelumnya): updateMany tetap sukses (idempotent) → logged_out.
 * - E1/E2 (DB gagal): mengembalikan kegagalan agar UI tidak menampilkan sukses palsu.
 */
export async function revokeSessionByToken(
  token: string | undefined | null
): Promise<LogoutResult> {
  if (!token) {
    return {
      ok: true,
      reason: 'session_expired',
      redirectTo: `${LOGIN_PATH}?reason=session_expired`,
    };
  }

  const claims = await verifySessionJwt(token);
  if (!claims) {
    return {
      ok: true,
      reason: 'session_expired',
      redirectTo: `${LOGIN_PATH}?reason=session_expired`,
    };
  }

  try {
    const tokenHash = hashSessionToken(claims.jti);
    await prisma.userSession.updateMany({
      where: {
        id: claims.sid,
        userId: claims.sub,
        sessionTokenHash: tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    return {
      ok: true,
      reason: 'logged_out',
      redirectTo: `${LOGIN_PATH}?reason=logged_out`,
    };
  } catch (error) {
    return mapRevokeError(error);
  }
}

/**
 * Alur penuh logout: cabut sesi di server, lalu hapus cookie httpOnly hanya setelah terkonfirmasi.
 */
export async function revokeCurrentSession(): Promise<LogoutResult> {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  const result = await revokeSessionByToken(token);

  if (result.ok) {
    clearSessionCookie();
  }

  return result;
}

function mapRevokeError(error: unknown): Extract<LogoutResult, { ok: false }> {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (UNAVAILABLE_CODES.has(error.code)) {
      logFailure('SERVICE_UNAVAILABLE', error.code);
      return { ok: false, code: 'SERVICE_UNAVAILABLE' };
    }
    logFailure('REVOKE_FAILED', error.code);
    return { ok: false, code: 'REVOKE_FAILED' };
  }
  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    logFailure('SERVICE_UNAVAILABLE', error.name);
    return { ok: false, code: 'SERVICE_UNAVAILABLE' };
  }
  logFailure('REVOKE_FAILED', error instanceof Error ? error.name : 'unknown');
  return { ok: false, code: 'REVOKE_FAILED' };
}

/** Log tanpa data pribadi maupun token sesi. */
function logFailure(code: string, detail: string) {
  console.error(`[auth/logout] ${code} (${detail})`);
}
