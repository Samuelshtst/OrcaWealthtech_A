import 'server-only';
import { Prisma } from '@prisma/client';
import { headers } from 'next/headers';
import { prisma } from '@/shared/lib/prisma';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { notifySecurityEvent } from '@/modules/notifications/server';
import { DASHBOARD_ROUTES } from '../constants/login';
import { SECURITY_AUDIT_ACTIONS } from '../constants/security';
import type { LoginInput } from '../schemas/login-schema';
import type { LoginResult } from '../types/login';
import type { AccountType } from '../types/register';
import { ACCOUNT_TYPES } from '../types/register';
import { setOtpContextCookie } from './otp-context';
import { ensurePrototypeDemoEmployeeMembership } from './link-employee-company';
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
    phoneVerified: boolean;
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
        phoneVerified: true,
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
    // PB-25: catat percobaan masuk gagal pada akun yang ada (tanpa email/kata sandi di metadata).
    await recordAuditEvent({
      actorUserId: null,
      subjectUserId: user.id,
      actorRole: 'anonymous',
      action: SECURITY_AUDIT_ACTIONS.loginFailed,
      entityType: 'user_account',
      entityId: user.id,
      eventCategory: 'SECURITY',
      outcome: 'FAILED',
      severity: 'WARNING',
      denialReason: 'INVALID_CREDENTIALS',
    }).catch(() => logFailure('AUDIT_FAILED', 'login_failed_event'));
    return { ok: false, code: 'INVALID_CREDENTIALS' };
  }

  // Pemeriksaan status hanya dilakukan setelah kata sandi cocok.
  if (user.accountStatus === 'disabled') {
    return { ok: false, code: 'ACCOUNT_DISABLED' };
  }

  if (user.accountStatus !== 'active' || (!user.emailVerified && !user.phoneVerified)) {
    return { ok: false, code: 'ACCOUNT_PENDING' };
  }

  if (!isAccountType(user.accountType)) {
    logFailure('SESSION_FAILED', 'invalid_account_type');
    return { ok: false, code: 'SESSION_FAILED' };
  }

  // Mode Bypass Prototipe (PB-06 / PB-13):
  // Jika karyawan masuk tanpa undangan admin sebelumnya, otomatis tautkan ke organisasi demo default ACTIVE.
  if (user.accountType === 'employee') {
    await ensurePrototypeDemoEmployeeMembership(user.id, {
      trigger: 'login',
    }).catch(() => logFailure('PROTOTYPE_AUTOLINK_FAILED', 'employee_demo_link'));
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
    // PB-26 (A9): bila kata sandi benar namun akun masih menunggu verifikasi kontak,
    // siapkan cookie konteks OTP agar pengguna dapat langsung melanjutkan verifikasi.
    if (outcome.code === 'ACCOUNT_PENDING') {
      try {
        const pendingUser = await prisma.user.findUnique({
          where: { email: input.email },
          select: { id: true, accountStatus: true },
        });
        if (pendingUser && pendingUser.accountStatus === 'pending_verification') {
          await setOtpContextCookie(pendingUser.id, 'REGISTRATION_CONTACT');
        }
      } catch {
        // Abaikan bila cookie tidak dapat diset di luar konteks request.
      }
    }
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

  await recordLoginSucceeded(outcome).catch(() =>
    logFailure('AUDIT_FAILED', 'login_succeeded_event')
  );

  return {
    ok: true,
    accountType: outcome.accountType,
    redirectTo: outcome.redirectTo,
  };
}

/**
 * PB-25: jejak audit login berhasil + peringatan masuk (bila diaktifkan pengguna).
 * Metadata perangkat hanya disimpan bila preferensi `recordSessionMetadata` aktif.
 */
async function recordLoginSucceeded(
  outcome: Extract<VerifiedLoginOutcome, { ok: true }>
): Promise<void> {
  const session = await prisma.userSession.findUnique({
    where: { id: outcome.sessionId },
    select: { userId: true },
  });
  if (!session) return;

  const setting = await prisma.userPrivacySecuritySetting.findUnique({
    where: { userId: session.userId },
    select: { recordSessionMetadata: true, securityLoginAlertEnabled: true },
  });
  const recordMeta = setting?.recordSessionMetadata ?? true;

  let ipAddress: string | null = null;
  let userAgent: string | null = null;
  if (recordMeta) {
    try {
      const h = headers();
      ipAddress = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null;
      userAgent = h.get('user-agent')?.trim() || null;
    } catch {
      // headers() tidak tersedia di luar konteks request.
    }
    if (ipAddress || userAgent) {
      await prisma.userSession
        .update({
          where: { id: outcome.sessionId },
          data: { ipAddress: ipAddress?.slice(0, 128), userAgent: userAgent?.slice(0, 512) },
        })
        .catch(() => {});
    }
  }

  await recordAuditEvent({
    actorUserId: session.userId,
    subjectUserId: session.userId,
    actorRole: outcome.accountType,
    action: SECURITY_AUDIT_ACTIONS.loginSucceeded,
    entityType: 'user_session',
    entityId: outcome.sessionId,
    eventCategory: 'SECURITY',
    outcome: 'SUCCESS',
    ipAddress,
    userAgent,
  });

  if (setting?.securityLoginAlertEnabled ?? true) {
    await notifySecurityEvent({
      recipientUserId: session.userId,
      recipientRole: outcome.accountType,
      activityType: 'login_alert',
      activityRefId: outcome.sessionId,
    }).catch(() => logFailure('NOTIFY_FAILED', 'login_alert'));
  }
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
