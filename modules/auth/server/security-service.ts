import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/shared/lib/prisma';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { notifySecurityEvent } from '@/modules/notifications/server';
import { PRIVACY_SETTING_FIELDS, SECURITY_AUDIT_ACTIONS, SECURITY_COPY as M } from '../constants/security';
import type { ChangePasswordInput, PrivacySettingsInput } from '../schemas/security-schema';
import type { AuthenticatedSession } from '../types/login';
import type {
  ChangePasswordResult,
  PrivacySettingKey,
  PrivacySettingsState,
  SecurityOverview,
  UpdatePrivacyResult,
} from '../types/security';
import { hashPassword, verifyPassword } from './password';

export interface SecurityRequestMeta {
  ipAddress: string | null;
  userAgent: string | null;
}

const DEFAULT_PRIVACY: PrivacySettingsState = {
  shareAggregateDataEnabled: true,
  maskBalancesByDefault: false,
  securityLoginAlertEnabled: true,
  recordSessionMetadata: true,
};

const PRIVACY_SELECT = {
  shareAggregateDataEnabled: true,
  maskBalancesByDefault: true,
  securityLoginAlertEnabled: true,
  recordSessionMetadata: true,
  lastPasswordChangedAt: true,
} as const;

/** Kesalahan khusus agar kegagalan audit dapat dibedakan dari kegagalan layanan (AF-04). */
class AuditWriteError extends Error {
  constructor() {
    super('AUDIT_WRITE_FAILED');
    this.name = 'AuditWriteError';
  }
}

function pickPrivacy(row: Partial<PrivacySettingsState> | null | undefined): PrivacySettingsState {
  return {
    shareAggregateDataEnabled: row?.shareAggregateDataEnabled ?? DEFAULT_PRIVACY.shareAggregateDataEnabled,
    maskBalancesByDefault: row?.maskBalancesByDefault ?? DEFAULT_PRIVACY.maskBalancesByDefault,
    securityLoginAlertEnabled: row?.securityLoginAlertEnabled ?? DEFAULT_PRIVACY.securityLoginAlertEnabled,
    recordSessionMetadata: row?.recordSessionMetadata ?? DEFAULT_PRIVACY.recordSessionMetadata,
  };
}

/** Metadata perangkat hanya disimpan bila pengguna mengizinkan (uf25 asumsi #6). */
export async function resolveAuditRequestMeta(
  userId: string,
  meta: SecurityRequestMeta
): Promise<SecurityRequestMeta> {
  const setting = await prisma.userPrivacySecuritySetting
    .findUnique({ where: { userId }, select: { recordSessionMetadata: true } })
    .catch(() => null);
  const allowed = setting?.recordSessionMetadata ?? DEFAULT_PRIVACY.recordSessionMetadata;
  return allowed ? meta : { ipAddress: null, userAgent: null };
}

/** Ringkasan pengaturan keamanan & privasi milik pengguna yang sedang login. */
export async function getSecurityOverviewBySession(
  session: AuthenticatedSession
): Promise<SecurityOverview> {
  const setting = await prisma.userPrivacySecuritySetting.findUnique({
    where: { userId: session.user.id },
    select: PRIVACY_SELECT,
  });

  return {
    user: {
      fullName: session.user.fullName,
      email: session.user.email,
      accountType: session.user.accountType,
    },
    privacy: pickPrivacy(setting),
    lastPasswordChangedAt: setting?.lastPasswordChangedAt?.toISOString() ?? null,
  };
}

/**
 * Pembaruan kata sandi (PB-25):
 * 1. Verifikasi kata sandi lama dengan bcrypt.
 * 2. Hash kata sandi baru (bcrypt cost 12).
 * 3. Simpan hash + cabut sesi lain + catat audit dalam SATU transaksi; jika audit gagal,
 *    perubahan dibatalkan (kebijakan AF-04 untuk event kritis).
 */
export async function changePasswordBySession(
  session: AuthenticatedSession,
  input: ChangePasswordInput,
  rawMeta: SecurityRequestMeta
): Promise<ChangePasswordResult> {
  const userId = session.user.id;
  const meta = await resolveAuditRequestMeta(userId, rawMeta);

  let user: { passwordHash: string } | null;
  try {
    user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  } catch (error) {
    logFailure('lookup', error);
    return { ok: false, code: 'SERVICE_UNAVAILABLE', message: M.invalidChange };
  }

  if (!user) {
    return { ok: false, code: 'UNAUTHENTICATED', message: M.sessionExpiredMessage };
  }

  const currentValid = await verifyPassword(input.currentPassword, user.passwordHash).catch(() => false);
  if (!currentValid) {
    await recordAuditEvent({
      actorUserId: userId,
      subjectUserId: userId,
      actorRole: session.user.accountType,
      action: SECURITY_AUDIT_ACTIONS.passwordChangeFailed,
      entityType: 'user_account',
      entityId: userId,
      eventCategory: 'SECURITY',
      outcome: 'FAILED',
      severity: 'WARNING',
      denialReason: 'INVALID_CURRENT_PASSWORD',
      metadata: { reason: 'invalid_current_password' },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    }).catch((error) => logFailure('audit_failed_attempt', error));

    return {
      ok: false,
      code: 'INVALID_CURRENT_PASSWORD',
      message: M.currentPasswordWrong,
      fieldErrors: { currentPassword: M.currentPasswordWrong },
    };
  }

  const newHash = await hashPassword(input.newPassword);
  const changedAt = new Date();

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { passwordHash: newHash } });

      await tx.userPrivacySecuritySetting.upsert({
        where: { userId },
        create: { userId, lastPasswordChangedAt: changedAt, updatedByIp: meta.ipAddress },
        update: { lastPasswordChangedAt: changedAt, updatedByIp: meta.ipAddress },
      });

      const revoked = await tx.userSession.updateMany({
        where: { userId, revokedAt: null, id: { not: session.sessionId } },
        data: { revokedAt: changedAt, revokeReason: 'password_changed' },
      });

      try {
        await recordAuditEvent(
          {
            actorUserId: userId,
            subjectUserId: userId,
            actorRole: session.user.accountType,
            action: SECURITY_AUDIT_ACTIONS.passwordChanged,
            entityType: 'user_account',
            entityId: userId,
            eventCategory: 'SECURITY',
            outcome: 'SUCCESS',
            severity: 'CRITICAL',
            metadata: { otherSessionsRevoked: revoked.count },
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
          },
          tx
        );
      } catch {
        throw new AuditWriteError();
      }
    });
  } catch (error) {
    if (error instanceof AuditWriteError) {
      logFailure('audit_write', error);
      return { ok: false, code: 'AUDIT_UNAVAILABLE', message: M.auditUnavailable };
    }
    logFailure('transaction', error);
    return { ok: false, code: 'SERVICE_UNAVAILABLE', message: M.auditUnavailable };
  }

  // Notifikasi keamanan esensial (PB-24) — best effort, tidak membatalkan perubahan.
  await notifySecurityEvent({
    recipientUserId: userId,
    recipientRole: session.user.accountType,
    activityType: 'password_changed',
    activityRefId: `${userId}:${changedAt.getTime()}`,
  }).catch((error) => logFailure('notify', error));

  return { ok: true, message: M.passwordChanged, changedAt: changedAt.toISOString() };
}

/** Pembaruan preferensi privasi & berbagi data agregat dengan jejak audit atomik. */
export async function updatePrivacySettingsBySession(
  session: AuthenticatedSession,
  input: PrivacySettingsInput,
  rawMeta: SecurityRequestMeta
): Promise<UpdatePrivacyResult> {
  const userId = session.user.id;

  try {
    const existing = await prisma.userPrivacySecuritySetting.findUnique({
      where: { userId },
      select: PRIVACY_SELECT,
    });
    const before = pickPrivacy(existing);
    const after: PrivacySettingsState = { ...input };

    const changedKeys = PRIVACY_SETTING_FIELDS.map((f) => f.key).filter(
      (key: PrivacySettingKey) => before[key] !== after[key]
    );

    if (changedKeys.length === 0) {
      return { ok: true, changed: false, message: M.privacyUnchanged, privacy: before };
    }

    // Jika pengguna menonaktifkan pencatatan perangkat, perubahan ini pun tidak menyimpan IP/UA.
    const meta = after.recordSessionMetadata ? rawMeta : { ipAddress: null, userAgent: null };

    await prisma.$transaction(async (tx) => {
      await tx.userPrivacySecuritySetting.upsert({
        where: { userId },
        create: { userId, ...after, updatedByIp: meta.ipAddress },
        update: { ...after, updatedByIp: meta.ipAddress },
      });

      try {
        await recordAuditEvent(
          {
            actorUserId: userId,
            subjectUserId: userId,
            actorRole: session.user.accountType,
            action: SECURITY_AUDIT_ACTIONS.privacyUpdated,
            entityType: 'user_privacy_security_setting',
            entityId: userId,
            eventCategory: 'PRIVACY',
            outcome: 'SUCCESS',
            metadata: {
              changes: changedKeys.map((key) => ({ field: key, before: before[key], after: after[key] })),
            },
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
          },
          tx
        );
      } catch {
        throw new AuditWriteError();
      }
    });

    return { ok: true, changed: true, message: M.privacySaved, privacy: after };
  } catch (error) {
    if (error instanceof AuditWriteError) {
      logFailure('privacy_audit_write', error);
      return { ok: false, code: 'AUDIT_UNAVAILABLE', message: M.auditUnavailable };
    }
    logFailure('privacy_update', error);
    return { ok: false, code: 'SERVICE_UNAVAILABLE', message: M.auditUnavailable };
  }
}

/** Log tanpa kata sandi, hash, maupun token (uf25 catatan implementasi). */
function logFailure(stage: string, error: unknown) {
  const detail =
    error instanceof Prisma.PrismaClientKnownRequestError
      ? error.code
      : error instanceof Error
        ? error.name
        : 'unknown';
  console.error(`[auth/security] ${stage} (${detail})`);
}
