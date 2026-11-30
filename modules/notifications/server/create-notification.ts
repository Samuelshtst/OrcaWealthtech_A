import 'server-only';
import { Prisma } from '@prisma/client';
import type { AccountType } from '@/modules/auth/types/register';
import { recordAuditEvent, type AuditDbClient } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  DEFAULT_CLASSIFICATION_BY_SOURCE,
  NOTIFICATION_AUDIT_ACTIONS,
  NOTIFICATION_EVENT_TYPES,
} from '../constants/notification';
import {
  createNotificationSchema,
  type CreateNotificationInput,
} from '../schemas/notification-schema';
import type {
  CreateNotificationResult,
  NotificationClassification,
  NotificationExternalChannel,
} from '../types/notification';
import {
  normalizeSafeActionPath,
  sanitizeExternalNotificationBody,
} from '../utils/notification-rules';

export interface ExternalChannelDispatchOutcome {
  ok: boolean;
  providerMessageRef?: string | null;
  safeErrorCode?: string | null;
  safeErrorSummary?: string | null;
}

export type ExternalChannelDispatcher = (payload: {
  notificationId: string;
  userId: string;
  channel: NotificationExternalChannel;
  title: string;
  safeBody: string;
}) => Promise<ExternalChannelDispatchOutcome>;

export interface CreateNotificationOptions {
  /** Mendukung transaksi Prisma (`tx`) lintas modul agar atomik bila diperlukan. */
  client?: AuditDbClient;
  actorUserId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  /** Adapter pengiriman kanal eksternal opsional (email/push) untuk pengujian atau integrasi provider. */
  externalDispatcher?: ExternalChannelDispatcher;
}

const INVITATION_EVENT_PREFIX = 'invitation.';

function isPrismaUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

async function defaultExternalDispatcher(): Promise<ExternalChannelDispatchOutcome> {
  // Pada MVP lokal tanpa provider SMTP/Push aktif, pengiriman eksternal dilaporkan
  // secara jujur sebagai gagal terkirim (A6) dan tidak pernah ditandai berhasil.
  return {
    ok: false,
    safeErrorCode: 'EXTERNAL_PROVIDER_UNAVAILABLE',
    safeErrorSummary: 'Layanan pengiriman kanal eksternal belum terhubung pada lingkungan ini.',
  };
}

async function checkRecipientCompanyEligibility(
  client: AuditDbClient,
  user: { id: string; accountType: string },
  companyId: string,
  eventType: string
): Promise<boolean> {
  // Event undangan dapat ditujukan sebelum relasi organisasi penerima berstatus aktif penuh
  if (eventType.toLowerCase().startsWith(INVITATION_EVENT_PREFIX)) {
    return true;
  }

  if (user.accountType === 'company_admin') {
    const adminMembership = await client.companyAdmin.findFirst({
      where: {
        companyId,
        userId: user.id,
        status: 'active',
      },
      select: { id: true },
    });
    return Boolean(adminMembership);
  }

  if (user.accountType === 'employee') {
    const [employeeProfile, employeeReg] = await Promise.all([
      client.employeeProfile.findFirst({
        where: {
          companyId,
          userId: user.id,
          membershipStatus: { in: ['active', 'pending_verification'] },
        },
        select: { id: true },
      }),
      client.employeeRegistrationDetail.findFirst({
        where: {
          companyId,
          userId: user.id,
          membershipStatus: { in: ['active', 'pending_verification'] },
        },
        select: { userId: true },
      }),
    ]);

    return Boolean(employeeProfile || employeeReg);
  }

  // Customer individu tidak berhak menerima notifikasi berlingkup organisasi non-undangan
  return false;
}

/**
 * Layanan lintas modul PB-24 untuk membuat notifikasi pada Pusat Pemberitahuan:
 * - Memvalidasi struktur event (A2) dan mencatat penolakan ke audit_logs.
 * - Mencegah duplikasi inbox via idempotencyKey (A3).
 * - Memverifikasi peran & kewenangan organisasi penerima (AC-1 / A4).
 * - Menghormati preferensi non-esensial dari UserPrivacySecuritySetting (AC-3 / A5).
 * - Membatasi konten kanal eksternal agar bebas data finansial pribadi (AC-4 / A7).
 * - Mencatat percobaan pengiriman eksternal terpisah & jujur jika gagal (A6).
 */
export async function createNotification(
  rawInput: CreateNotificationInput,
  options: CreateNotificationOptions = {}
): Promise<CreateNotificationResult> {
  const client = options.client ?? prisma;

  // 1. Validasi payload peristiwa (A2)
  const parsed = createNotificationSchema.safeParse(rawInput);
  if (!parsed.success) {
    await recordAuditEvent(
      {
        actorUserId: options.actorUserId ?? null,
        action: NOTIFICATION_AUDIT_ACTIONS.INVALID_EVENT_REJECTED,
        entityType: 'user_notification',
        entityId: typeof rawInput?.userId === 'string' && rawInput.userId ? rawInput.userId : 'invalid_event',
        metadata: {
          eventCategory: 'GENERAL',
          outcome: 'FAILED',
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
        ipAddress: options.ipAddress ?? null,
        userAgent: options.userAgent ?? null,
      },
      client
    ).catch(() => {});

    return {
      ok: false,
      status: 'INVALID_EVENT',
      reason: 'Peristiwa notifikasi tidak valid dan ditolak.',
    };
  }

  const input = parsed.data;
  const classification: NotificationClassification =
    input.classification ?? DEFAULT_CLASSIFICATION_BY_SOURCE[input.sourceFeature];

  // 2. Pemeriksaan idempotensi untuk mencegah duplikasi (A3)
  if (input.idempotencyKey) {
    const existing = await client.userNotification.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      select: { id: true, externalSafeBody: true },
    });

    if (existing) {
      return {
        ok: true,
        status: 'DUPLICATE_SKIPPED',
        notificationId: existing.id,
        externalSafeBody: existing.externalSafeBody ?? undefined,
      };
    }
  }

  // 3. Validasi keberadaan, peran, dan kewenangan penerima (AC-1 / A4)
  const recipient = await client.user.findUnique({
    where: { id: input.userId },
    select: {
      id: true,
      accountType: true,
      accountStatus: true,
      privacySecuritySetting: {
        select: {
          nonEssentialInAppEnabled: true,
          nonEssentialEmailEnabled: true,
          nonEssentialPushEnabled: true,
        },
      },
    },
  });

  if (!recipient || recipient.accountStatus === 'disabled') {
    await recordAuditEvent(
      {
        actorUserId: options.actorUserId ?? null,
        companyId: input.companyId ?? null,
        action: NOTIFICATION_AUDIT_ACTIONS.RECIPIENT_DENIED,
        entityType: 'user_notification',
        entityId: input.userId,
        metadata: {
          reason: recipient ? 'RECIPIENT_DISABLED' : 'RECIPIENT_NOT_FOUND',
          eventType: input.eventType,
        },
        ipAddress: options.ipAddress ?? null,
        userAgent: options.userAgent ?? null,
      },
      client
    ).catch(() => {});

    return {
      ok: false,
      status: 'RECIPIENT_NOT_ELIGIBLE',
      reason: 'Penerima tidak ditemukan atau tidak aktif.',
    };
  }

  if (input.targetRole && recipient.accountType !== input.targetRole) {
    await recordAuditEvent(
      {
        actorUserId: options.actorUserId ?? null,
        companyId: input.companyId ?? null,
        action: NOTIFICATION_AUDIT_ACTIONS.RECIPIENT_DENIED,
        entityType: 'user_notification',
        entityId: recipient.id,
        metadata: {
          reason: 'ROLE_MISMATCH',
          expectedRole: input.targetRole,
          actualRole: recipient.accountType,
          eventType: input.eventType,
        },
        ipAddress: options.ipAddress ?? null,
        userAgent: options.userAgent ?? null,
      },
      client
    ).catch(() => {});

    return {
      ok: false,
      status: 'RECIPIENT_NOT_ELIGIBLE',
      reason: 'Peran penerima tidak sesuai dengan target notifikasi.',
    };
  }

  if (input.companyId) {
    const eligibleInCompany = await checkRecipientCompanyEligibility(
      client,
      recipient,
      input.companyId,
      input.eventType
    );

    if (!eligibleInCompany) {
      await recordAuditEvent(
        {
          actorUserId: options.actorUserId ?? null,
          companyId: input.companyId,
          action: NOTIFICATION_AUDIT_ACTIONS.RECIPIENT_DENIED,
          entityType: 'user_notification',
          entityId: recipient.id,
          metadata: {
            reason: 'COMPANY_AUTHORIZATION_MISMATCH',
            eventType: input.eventType,
          },
          ipAddress: options.ipAddress ?? null,
          userAgent: options.userAgent ?? null,
        },
        client
      ).catch(() => {});

      return {
        ok: false,
        status: 'RECIPIENT_NOT_ELIGIBLE',
        reason: 'Penerima tidak memiliki kewenangan pada organisasi terkait.',
      };
    }
  }

  // 4. Evaluasi preferensi pengguna untuk notifikasi non-esensial (AC-3 / A5)
  const preference = recipient.privacySecuritySetting ?? {
    nonEssentialInAppEnabled: true,
    nonEssentialEmailEnabled: false,
    nonEssentialPushEnabled: false,
  };

  if (classification === 'NON_ESSENTIAL' && !preference.nonEssentialInAppEnabled) {
    return {
      ok: true,
      status: 'SUPPRESSED_BY_PREFERENCE',
      reason: 'Notifikasi non-esensial ditahan sesuai preferensi pengguna.',
    };
  }

  // 5. Sanitasi konten kanal eksternal (AC-4 / A7) & normalisasi rute aman
  const { safeBody } = sanitizeExternalNotificationBody(
    input.externalSafeBody ?? input.body
  );
  const safeActionPath = normalizeSafeActionPath(input.actionPath);

  // 6. Simpan notifikasi inbox
  let createdNotification: { id: string };
  try {
    createdNotification = await client.userNotification.create({
      data: {
        userId: recipient.id,
        companyId: input.companyId ?? null,
        targetRole: input.targetRole ?? (recipient.accountType as AccountType),
        sourceFeature: input.sourceFeature,
        eventType: input.eventType,
        sourceEntityType: input.sourceEntityType ?? null,
        sourceEntityId: input.sourceEntityId ?? null,
        classification,
        title: input.title,
        body: input.body,
        externalSafeBody: safeBody,
        actionPath: safeActionPath,
        isRead: false,
        idempotencyKey: input.idempotencyKey ?? null,
      },
      select: { id: true },
    });
  } catch (error) {
    if (input.idempotencyKey && isPrismaUniqueViolation(error)) {
      const existing = await client.userNotification.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        select: { id: true, externalSafeBody: true },
      });
      if (existing) {
        return {
          ok: true,
          status: 'DUPLICATE_SKIPPED',
          notificationId: existing.id,
          externalSafeBody: existing.externalSafeBody ?? undefined,
        };
      }
    }

    return {
      ok: false,
      status: 'ERROR',
      reason: 'Gagal menyimpan notifikasi ke pusat pemberitahuan.',
    };
  }

  // 7. Pengiriman kanal eksternal opsional (terpisah dari inbox; gagal dicatat jujur — A6)
  const deliveryAttemptIds: string[] = [];
  const requestedChannels = input.externalChannels ?? [];

  if (requestedChannels.length > 0) {
    const dispatcher = options.externalDispatcher ?? defaultExternalDispatcher;

    for (const channel of requestedChannels) {
      const isChannelSuppressed =
        classification === 'NON_ESSENTIAL' &&
        ((channel === 'EMAIL' && !preference.nonEssentialEmailEnabled) ||
          (channel === 'PUSH' && !preference.nonEssentialPushEnabled));

      if (isChannelSuppressed) {
        const skipped = await client.notificationDeliveryAttempt.create({
          data: {
            notificationId: createdNotification.id,
            channel,
            status: 'SKIPPED_BY_PREFERENCE',
            attemptNumber: 1,
            isSanitized: true,
          },
          select: { id: true },
        });
        deliveryAttemptIds.push(skipped.id);
        continue;
      }

      let outcome: ExternalChannelDispatchOutcome;
      try {
        outcome = await dispatcher({
          notificationId: createdNotification.id,
          userId: recipient.id,
          channel,
          title: input.title,
          safeBody,
        });
      } catch {
        outcome = {
          ok: false,
          safeErrorCode: 'EXTERNAL_DISPATCH_EXCEPTION',
          safeErrorSummary: 'Terjadi gangguan saat meneruskan notifikasi ke kanal eksternal.',
        };
      }

      const attempt = await client.notificationDeliveryAttempt.create({
        data: {
          notificationId: createdNotification.id,
          channel,
          status: outcome.ok ? 'SENT' : 'FAILED',
          attemptNumber: 1,
          isSanitized: true,
          providerMessageRef: outcome.ok ? (outcome.providerMessageRef ?? null) : null,
          safeErrorCode: outcome.ok ? null : (outcome.safeErrorCode ?? 'DELIVERY_FAILED'),
          safeErrorSummary: outcome.ok
            ? null
            : (outcome.safeErrorSummary ?? 'Pengiriman ke kanal eksternal belum berhasil.'),
          sentAt: outcome.ok ? new Date() : null,
          nextRetryAt: outcome.ok ? null : new Date(Date.now() + 15 * 60 * 1000),
        },
        select: { id: true },
      });

      deliveryAttemptIds.push(attempt.id);
    }
  }

  return {
    ok: true,
    status: 'CREATED',
    notificationId: createdNotification.id,
    externalSafeBody: safeBody,
    deliveryAttemptIds,
  };
}

// =============================================================================
// Helper Preset Lintas Modul: Undangan, Instruksi, Transaksi, dan Keamanan
// =============================================================================

export interface InvitationNotificationPayload {
  recipientUserId: string;
  recipientRole: AccountType;
  companyId?: string | null;
  invitationType: 'participant' | 'company_admin' | 'admin_accepted' | 'revoked';
  invitationId: string;
  companyName: string;
  actionPath?: string | null;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk event undangan (peserta program PB-13 & admin perusahaan PB-12).
 */
export async function notifyInvitationEvent(
  payload: InvitationNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  const templates: Record<
    InvitationNotificationPayload['invitationType'],
    { eventType: string; title: string; body: string; defaultPath: string }
  > = {
    participant: {
      eventType: NOTIFICATION_EVENT_TYPES.PARTICIPANT_INVITED,
      title: 'Undangan program manfaat karyawan baru',
      body: `Anda mendapatkan undangan bergabung pada program ${payload.companyName}. Buka untuk melihat detailnya.`,
      defaultPath: '/dashboard/karyawan',
    },
    company_admin: {
      eventType: NOTIFICATION_EVENT_TYPES.COMPANY_ADMIN_INVITED,
      title: 'Undangan admin perusahaan baru',
      body: `Anda diundang sebagai admin organisasi untuk ${payload.companyName}. Buka untuk meninjau undangan.`,
      defaultPath: '/organisasi',
    },
    admin_accepted: {
      eventType: NOTIFICATION_EVENT_TYPES.COMPANY_ADMIN_ACCEPTED,
      title: 'Undangan admin perusahaan telah diterima',
      body: `Penetapan admin baru untuk ${payload.companyName} telah aktif. Buka pengaturan organisasi untuk detailnya.`,
      defaultPath: '/organisasi',
    },
    revoked: {
      eventType: NOTIFICATION_EVENT_TYPES.INVITATION_REVOKED,
      title: 'Status undangan diperbarui',
      body: `Undangan terkait ${payload.companyName} telah dibatalkan. Buka untuk melihat status terbaru.`,
      defaultPath: payload.recipientRole === 'company_admin' ? '/peserta' : '/profil',
    },
  };

  const tpl = templates[payload.invitationType];

  return createNotification(
    {
      userId: payload.recipientUserId,
      companyId: payload.companyId ?? null,
      targetRole: payload.recipientRole,
      sourceFeature: 'ORGANIZATION',
      eventType: tpl.eventType,
      sourceEntityType:
        payload.invitationType === 'company_admin' || payload.invitationType === 'admin_accepted'
          ? 'company_admin_invitation'
          : 'company_invitation',
      sourceEntityId: payload.invitationId,
      classification: 'ESSENTIAL',
      title: tpl.title,
      body: tpl.body,
      externalSafeBody: 'Ada pembaruan undangan di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya.',
      actionPath: payload.actionPath ?? tpl.defaultPath,
      idempotencyKey:
        payload.idempotencyKey ??
        `invitation:${payload.invitationType}:${payload.invitationId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}

export interface InstructionNotificationPayload {
  recipientUserId: string;
  companyId?: string | null;
  instructionId: string;
  referenceCode: string;
  action: 'created' | 'updated' | 'paused' | 'resumed' | 'canceled';
  effectiveDateLabel?: string | null;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk event perubahan instruksi investasi berkala Orca Stream (PB-17 / PB-18).
 */
export async function notifyInstructionEvent(
  payload: InstructionNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  const effectiveSuffix = payload.effectiveDateLabel
    ? ` Mulai berlaku ${payload.effectiveDateLabel}.`
    : '';

  const templates: Record<
    InstructionNotificationPayload['action'],
    { eventType: string; title: string; body: string }
  > = {
    created: {
      eventType: NOTIFICATION_EVENT_TYPES.INSTRUCTION_CREATED,
      title: 'Instruksi Orca Stream berhasil dicatat',
      body: `Instruksi investasi berkala (${payload.referenceCode}) telah tercatat.${effectiveSuffix} Buka untuk melihat detailnya.`,
    },
    updated: {
      eventType: NOTIFICATION_EVENT_TYPES.INSTRUCTION_UPDATED,
      title: 'Perubahan instruksi Orca Stream tercatat',
      body: `Pembaruan instruksi (${payload.referenceCode}) telah diterima.${effectiveSuffix} Buka untuk melihat rincian perubahan.`,
    },
    paused: {
      eventType: NOTIFICATION_EVENT_TYPES.INSTRUCTION_PAUSED,
      title: 'Instruksi Orca Stream dijeda',
      body: `Instruksi berkala (${payload.referenceCode}) berada dalam status jeda.${effectiveSuffix} Anda dapat mengaktifkannya kembali kapan saja.`,
    },
    resumed: {
      eventType: NOTIFICATION_EVENT_TYPES.INSTRUCTION_RESUMED,
      title: 'Instruksi Orca Stream diaktifkan kembali',
      body: `Instruksi berkala (${payload.referenceCode}) kembali aktif.${effectiveSuffix} Buka untuk meninjau jadwal berikutnya.`,
    },
    canceled: {
      eventType: NOTIFICATION_EVENT_TYPES.INSTRUCTION_CANCELED,
      title: 'Instruksi Orca Stream dibatalkan',
      body: `Instruksi berkala (${payload.referenceCode}) telah dibatalkan.${effectiveSuffix} Buka untuk melihat riwayat instruksi Anda.`,
    },
  };

  const tpl = templates[payload.action];

  return createNotification(
    {
      userId: payload.recipientUserId,
      companyId: payload.companyId ?? null,
      targetRole: 'employee',
      sourceFeature: 'ORCA_STREAM',
      eventType: tpl.eventType,
      sourceEntityType: 'investment_instruction',
      sourceEntityId: payload.instructionId,
      classification: 'ESSENTIAL',
      title: tpl.title,
      body: tpl.body,
      externalSafeBody:
        'Ada pembaruan status instruksi di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya.',
      actionPath: `/orca-stream/instruksi/${encodeURIComponent(payload.instructionId)}`,
      idempotencyKey:
        payload.idempotencyKey ??
        `instruction:${payload.action}:${payload.instructionId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}

export interface TransactionNotificationPayload {
  recipientUserId: string;
  recipientRole: 'employee' | 'individual';
  companyId?: string | null;
  transactionId: string;
  referenceCode: string;
  outcome: 'confirmed' | 'failed' | 'delayed';
  summaryNote?: string | null;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk event status transaksi investasi berhasil, tertunda, atau gagal (PB-19).
 */
export async function notifyTransactionEvent(
  payload: TransactionNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  const templates: Record<
    TransactionNotificationPayload['outcome'],
    { eventType: string; title: string; body: string }
  > = {
    confirmed: {
      eventType: NOTIFICATION_EVENT_TYPES.TRANSACTION_CONFIRMED,
      title: 'Transaksi investasi telah terkonfirmasi',
      body:
        payload.summaryNote?.trim() ||
        `Transaksi (${payload.referenceCode}) telah dikonfirmasi oleh mitra investasi. Buka untuk melihat rincian di dalam aplikasi.`,
    },
    failed: {
      eventType: NOTIFICATION_EVENT_TYPES.TRANSACTION_FAILED,
      title: 'Transaksi investasi tidak berhasil diproses',
      body:
        payload.summaryNote?.trim() ||
        `Transaksi (${payload.referenceCode}) gagal diproses. Buka halaman riwayat untuk melihat alasan dan langkah tindak lanjut.`,
    },
    delayed: {
      eventType: NOTIFICATION_EVENT_TYPES.TRANSACTION_DELAYED,
      title: 'Pemrosesan transaksi sedang tertunda',
      body:
        payload.summaryNote?.trim() ||
        `Transaksi (${payload.referenceCode}) memerlukan waktu pemrosesan tambahan dari mitra. Buka untuk memantau status terkini.`,
    },
  };

  const tpl = templates[payload.outcome];

  return createNotification(
    {
      userId: payload.recipientUserId,
      companyId: payload.companyId ?? null,
      targetRole: payload.recipientRole,
      sourceFeature: 'TRANSACTION_STATUS',
      eventType: tpl.eventType,
      sourceEntityType: 'investment_transaction',
      sourceEntityId: payload.transactionId,
      classification: 'ESSENTIAL',
      title: tpl.title,
      body: tpl.body,
      externalSafeBody:
        'Ada pembaruan status transaksi di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya.',
      actionPath: '/orca-stream/riwayat',
      idempotencyKey:
        payload.idempotencyKey ??
        `transaction:${payload.outcome}:${payload.transactionId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}

export interface SecurityNotificationPayload {
  recipientUserId: string;
  recipientRole: AccountType;
  activityType:
    | 'login_alert'
    | 'password_changed'
    | 'email_change_requested'
    | 'session_revoked';
  activityRefId: string;
  detailText?: string | null;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk event aktivitas keamanan akun (PB-02, PB-03, PB-09, PB-25).
 */
export async function notifySecurityEvent(
  payload: SecurityNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  const templates: Record<
    SecurityNotificationPayload['activityType'],
    { eventType: string; title: string; body: string }
  > = {
    login_alert: {
      eventType: NOTIFICATION_EVENT_TYPES.SECURITY_LOGIN_ALERT,
      title: 'Aktivitas masuk baru pada akun Anda',
      body:
        payload.detailText?.trim() ||
        'Terdeteksi sesi masuk baru pada akun Orca Anda. Jika bukan Anda, segera tinjau pengaturan akun dan keamanan.',
    },
    password_changed: {
      eventType: NOTIFICATION_EVENT_TYPES.SECURITY_PASSWORD_CHANGED,
      title: 'Kata sandi akun telah diperbarui',
      body:
        payload.detailText?.trim() ||
        'Kata sandi akun Orca Anda baru saja diubah. Jika Anda tidak melakukan perubahan ini, segera hubungi dukungan.',
    },
    email_change_requested: {
      eventType: NOTIFICATION_EVENT_TYPES.SECURITY_EMAIL_CHANGE_REQUESTED,
      title: 'Permintaan perubahan email akun',
      body:
        payload.detailText?.trim() ||
        'Permintaan perubahan alamat email Anda sedang menunggu verifikasi. Buka profil akun untuk meninjau statusnya.',
    },
    session_revoked: {
      eventType: NOTIFICATION_EVENT_TYPES.SECURITY_SESSION_REVOKED,
      title: 'Sesi perangkat lain telah diakhiri',
      body:
        payload.detailText?.trim() ||
        'Satu atau lebih sesi perangkat pada akun Anda telah diakhiri. Buka profil untuk memeriksa aktivitas keamanan Anda.',
    },
  };

  const tpl = templates[payload.activityType];

  return createNotification(
    {
      userId: payload.recipientUserId,
      targetRole: payload.recipientRole,
      sourceFeature: 'AUTH_SECURITY',
      eventType: tpl.eventType,
      sourceEntityType: 'user_security',
      sourceEntityId: payload.activityRefId,
      classification: 'ESSENTIAL',
      title: tpl.title,
      body: tpl.body,
      externalSafeBody:
        'Ada pemberitahuan keamanan di akun Orca Anda. Masuk ke aplikasi untuk memeriksa detailnya.',
      actionPath: '/profil',
      idempotencyKey:
        payload.idempotencyKey ??
        `security:${payload.activityType}:${payload.activityRefId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}
