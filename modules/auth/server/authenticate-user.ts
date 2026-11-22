import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/shared/lib/prisma';
import { DASHBOARD_ROUTES } from '../constants/login';
import type { LoginInput } from '../schemas/login-schema';
import type { LoginResult } from '../types/login';
import type { AccountType } from '../types/register';
import { ACCOUNT_TYPES } from '../types/register';
import { verifyPassword } from './password';
import { createUserSession, setSessionCookie } from './session';

/** Kode Prisma yang menandakan database/layanan tidak dapat dijangkau (A7). */
const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

/**
 * Hash bcrypt dummy (cost 12) untuk menyamakan waktu komputasi ketika email tidak ditemukan
 * sehingga tidak membocorkan keberadaan akun melalui timing difference.
 */
const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7H4e7xH9j7rK4Q5l5n8p1q2r3s4t5u6';

function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

export type VerifiedLoginOutcome =
  | {
      ok: true;
      accountType: AccountType;
      redirectTo: string;
      token: string;
      expiresAt: Date;
      sessionId: string;
    }
  | Extract<LoginResult, { ok: false }>;

/**
 * Memverifikasi email, kata sandi (bcrypt), kelayakan akun, lalu membuat catatan UserSession + JWT.
 * Dipisahkan dari manipulasi cookie agar dapat diuji langsung secara terisolasi.
 */
export async function verifyAndCreateSession(
  input: LoginInput
): Promise<VerifiedLoginOutcome> {
  let user: {
    id: string;
    passwordHash: string;
    accountType: string;
    accountStatus: string;
    emailVerified: boolean;
  } | null = null;

  try {
    user = await prisma.user.findUnique({
      where: { email: input.email },
      select: {
        id: true,
        passwordHash: true,
        accountType: true,
        accountStatus: true,
        emailVerified: true,
      },
    });
  } catch (error) {
    return mapLookupError(error);
  }

  if (!user) {
    await verifyPassword(input.password, DUMMY_BCRYPT_HASH).catch(() => false);
    return { ok: false, code: 'INVALID_CREDENTIALS' };
  }

  const passwordValid = await verifyPassword(input.password, user.passwordHash).catch(
    () => false
  );
  if (!passwordValid) {
    return { ok: false, code: 'INVALID_CREDENTIALS' };
  }

  // Pemeriksaan status hanya dilakukan setelah kata sandi cocok.
  if (user.accountStatus === 'disabled') {
    return { ok: false, code: 'ACCOUNT_DISABLED' };
  }

  if (user.accountStatus !== 'active' || !user.emailVerified) {
    return { ok: false, code: 'ACCOUNT_PENDING' };
  }

  if (!isAccountType(user.accountType)) {
    logFailure('SESSION_FAILED', 'invalid_account_type');
    return { ok: false, code: 'SESSION_FAILED' };
  }

  try {
    const session = await createUserSession({
      id: user.id,
      accountType: user.accountType,
    });

    return {
      ok: true,
      accountType: user.accountType,
      redirectTo: DASHBOARD_ROUTES[user.accountType].path,
      token: session.token,
      expiresAt: session.expiresAt,
      sessionId: session.sessionId,
    };
  } catch (error) {
    return mapSessionCreationError(error);
  }
}

/**
 * Alur penuh login di server: verifikasi kredensial, buat sesi + JWT, dan simpan ke cookie httpOnly.
 */
export async function authenticateUser(input: LoginInput): Promise<LoginResult> {
  const outcome = await verifyAndCreateSession(input);
  if (!outcome.ok) {
    return outcome;
  }

  try {
    setSessionCookie(outcome.token, outcome.expiresAt);
  } catch (error) {
    // Jika cookie gagal diset, cabut sesi agar tidak tersisa sesi aktif tanpa cookie.
    await prisma.userSession
      .update({
        where: { id: outcome.sessionId },
        data: { revokedAt: new Date() },
      })
      .catch(() => {});
    logFailure('SESSION_FAILED', error instanceof Error ? error.name : 'cookie_error');
    return { ok: false, code: 'SESSION_FAILED' };
  }

  return {
    ok: true,
    accountType: outcome.accountType,
    redirectTo: outcome.redirectTo,
  };
}

function mapLookupError(error: unknown): Extract<LoginResult, { ok: false }> {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    logFailure('SERVICE_UNAVAILABLE', error.code);
    return { ok: false, code: 'SERVICE_UNAVAILABLE' };
  }
  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    logFailure('SERVICE_UNAVAILABLE', error.name);
    return { ok: false, code: 'SERVICE_UNAVAILABLE' };
  }
  logFailure('SERVICE_UNAVAILABLE', error instanceof Error ? error.name : 'unknown');
  return { ok: false, code: 'SERVICE_UNAVAILABLE' };
}

function mapSessionCreationError(error: unknown): Extract<LoginResult, { ok: false }> {
  if (error instanceof Prisma.PrismaClientKnownRequestError && UNAVAILABLE_CODES.has(error.code)) {
    logFailure('SERVICE_UNAVAILABLE', error.code);
    return { ok: false, code: 'SERVICE_UNAVAILABLE' };
  }
  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    logFailure('SERVICE_UNAVAILABLE', error.name);
    return { ok: false, code: 'SERVICE_UNAVAILABLE' };
  }
  logFailure('SESSION_FAILED', error instanceof Error ? error.name : 'unknown');
  return { ok: false, code: 'SESSION_FAILED' };
}

/** Log tanpa email, kata sandi, maupun token sesi. */
function logFailure(code: string, detail: string) {
  console.error(`[auth/login] ${code} (${detail})`);
}
