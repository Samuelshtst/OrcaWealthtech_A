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

export interface KycNotificationPayload {
  recipientUserId: string;
  recipientRole: 'employee' | 'individual';
  kycVerificationId: string;
  referenceCode: string;
  outcome: 'submitted' | 'pending' | 'approved' | 'needs_correction' | 'rejected';
  partnerName?: string | null;
  safeReason?: string | null;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk event pengajuan & perubahan status verifikasi KYC (PB-27).
 * Konten tidak pernah menyertakan NIK mentah atau detail dokumen identitas sensitif.
 */
export async function notifyKycEvent(
  payload: KycNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  const partnerLabel = payload.partnerName?.trim() || 'mitra KYC';
  const reasonSuffix = payload.safeReason?.trim() ? ` ${payload.safeReason.trim()}` : '';

  const templates: Record<
    KycNotificationPayload['outcome'],
    { eventType: string; title: string; body: string }
  > = {
    submitted: {
      eventType: NOTIFICATION_EVENT_TYPES.KYC_SUBMITTED,
      title: 'Pengajuan verifikasi KYC diterima',
      body: `Pengajuan verifikasi identitas (${payload.referenceCode}) sedang diteruskan ke ${partnerLabel}. Buka halaman KYC untuk memantau statusnya.`,
    },
    pending: {
      eventType: NOTIFICATION_EVENT_TYPES.KYC_PENDING,
      title: 'Verifikasi KYC sedang diperiksa mitra',
      body: `Pengajuan KYC (${payload.referenceCode}) berstatus Menunggu Verifikasi oleh ${partnerLabel}.`,
    },
    approved: {
      eventType: NOTIFICATION_EVENT_TYPES.KYC_APPROVED,
      title: 'Verifikasi identitas (KYC) berhasil',
      body: `Verifikasi identitas (${payload.referenceCode}) dinyatakan berhasil oleh ${partnerLabel}. Anda dapat melanjutkan ke tahap investasi berikutnya.`,
    },
    needs_correction: {
      eventType: NOTIFICATION_EVENT_TYPES.KYC_NEEDS_CORRECTION,
      title: 'Verifikasi KYC memerlukan perbaikan data',
      body: `Pengajuan KYC (${payload.referenceCode}) memerlukan perbaikan.${reasonSuffix} Buka halaman KYC untuk memperbarui data Anda.`,
    },
    rejected: {
      eventType: NOTIFICATION_EVENT_TYPES.KYC_REJECTED,
      title: 'Verifikasi identitas (KYC) ditolak',
      body: `Pengajuan KYC (${payload.referenceCode}) tidak dapat dilanjutkan oleh ${partnerLabel}.${reasonSuffix} Buka halaman KYC untuk melihat informasi selanjutnya.`,
    },
  };

  const tpl = templates[payload.outcome];

  return createNotification(
    {
      userId: payload.recipientUserId,
      targetRole: payload.recipientRole,
      sourceFeature: 'AUTH_SECURITY',
      eventType: tpl.eventType,
      sourceEntityType: 'kyc_verification',
      sourceEntityId: payload.kycVerificationId,
      classification: 'ESSENTIAL',
      title: tpl.title,
      body: tpl.body,
      externalSafeBody:
        'Ada pembaruan status verifikasi identitas (KYC) di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya.',
      actionPath: '/verifikasi-kyc',
      idempotencyKey:
        payload.idempotencyKey ??
        `kyc:${payload.outcome}:${payload.kycVerificationId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}

export interface InvestorAccountNotificationPayload {
  recipientUserId: string;
  recipientRole: 'employee' | 'individual';
  requestId: string;
  referenceCode: string;
  outcome: 'requested' | 'active' | 'needs_action' | 'rejected';
  partnerName?: string | null;
  maskedAccountLabel?: string | null;
  safeReason?: string | null;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk event pengajuan & aktivasi akun investor/SID (PB-28).
 * Konten eksternal bebas dari nomor SID atau informasi finansial sensitif.
 */
export async function notifyInvestorAccountEvent(
  payload: InvestorAccountNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  const partnerLabel = payload.partnerName?.trim() || 'mitra investasi';
  const reasonSuffix = payload.safeReason?.trim() ? ` ${payload.safeReason.trim()}` : '';
  const maskedLabel = payload.maskedAccountLabel?.trim();

  const templates: Record<
    InvestorAccountNotificationPayload['outcome'],
    { eventType: string; title: string; body: string }
  > = {
    requested: {
      eventType: NOTIFICATION_EVENT_TYPES.INVESTOR_ACCOUNT_REQUESTED,
      title: 'Pengajuan akun investor diterima',
      body: `Permintaan akun investor (${payload.referenceCode}) sedang diteruskan ke ${partnerLabel}. Status saat ini: Menunggu.`,
    },
    active: {
      eventType: NOTIFICATION_EVENT_TYPES.INVESTOR_ACCOUNT_ACTIVE,
      title: 'Akun investor telah terhubung',
      body: `Akun investor Anda${maskedLabel ? ` (${maskedLabel})` : ''} telah aktif dan terhubung dengan ${partnerLabel}. Anda dapat melanjutkan pemesanan produk RDPU.`,
    },
    needs_action: {
      eventType: NOTIFICATION_EVENT_TYPES.INVESTOR_ACCOUNT_NEEDS_ACTION,
      title: 'Akun investor memerlukan tindak lanjut',
      body: `Pengajuan akun investor (${payload.referenceCode}) memerlukan tindak lanjut dari ${partnerLabel}.${reasonSuffix}`,
    },
    rejected: {
      eventType: NOTIFICATION_EVENT_TYPES.INVESTOR_ACCOUNT_REJECTED,
      title: 'Pengajuan akun investor ditolak',
      body: `Pengajuan akun investor (${payload.referenceCode}) tidak dapat dilanjutkan oleh ${partnerLabel}.${reasonSuffix}`,
    },
  };

  const tpl = templates[payload.outcome];

  return createNotification(
    {
      userId: payload.recipientUserId,
      targetRole: payload.recipientRole,
      sourceFeature: 'INVESTMENT_CONSENT',
      eventType: tpl.eventType,
      sourceEntityType: 'investor_account_request',
      sourceEntityId: payload.requestId,
      classification: 'ESSENTIAL',
      title: tpl.title,
      body: tpl.body,
      externalSafeBody:
        'Ada pembaruan status akun investor di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya.',
      actionPath: '/akun-investor',
      idempotencyKey:
        payload.idempotencyKey ??
        `investor-account:${payload.outcome}:${payload.requestId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}

export interface InvestmentOrderNotificationPayload {
  recipientUserId: string;
  recipientRole: 'employee' | 'individual';
  orderId: string;
  referenceCode: string;
  productName: string;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk event pembuatan pesanan pembelian produk investasi (PB-29).
 * Tidak pernah menyatakan transaksi telah berhasil sebelum pembayaran & konfirmasi mitra.
 */
export async function notifyInvestmentOrderEvent(
  payload: InvestmentOrderNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  return createNotification(
    {
      userId: payload.recipientUserId,
      targetRole: payload.recipientRole,
      sourceFeature: 'TRANSACTION_STATUS',
      eventType: NOTIFICATION_EVENT_TYPES.INVESTMENT_ORDER_CREATED,
      sourceEntityType: 'investment_order',
      sourceEntityId: payload.orderId,
      classification: 'ESSENTIAL',
      title: 'Pesanan pembelian menunggu pembayaran',
      body: `Pesanan ${payload.referenceCode} untuk produk ${payload.productName} telah dibuat dengan status Menunggu Pembayaran. Lanjutkan pembayaran pada langkah berikutnya.`,
      externalSafeBody:
        'Pesanan investasi baru tercatat di akun Orca Anda dan menunggu pembayaran. Masuk ke aplikasi untuk melihat detailnya.',
      actionPath: `/pesan-investasi/${encodeURIComponent(payload.orderId)}`,
      idempotencyKey:
        payload.idempotencyKey ??
        `investment-order:created:${payload.orderId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}

export interface PayrollCycleNotificationPayload {
  recipientUserId: string;
  recipientRole: 'employee' | 'company_admin';
  companyId: string;
  contributionId: string;
  referenceCode: string;
  payrollPeriodLabel: string;
  outcome: 'confirmed' | 'failed' | 'needs_review';
  safeReason?: string | null;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk event pemrosesan siklus investasi payroll (PB-32).
 * Tidak mengklaim dana telah diterima mitra atau investasi telah berhasil.
 */
export async function notifyPayrollCycleEvent(
  payload: PayrollCycleNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  const reasonSuffix = payload.safeReason?.trim() ? ` ${payload.safeReason.trim()}` : '';

  const templates: Record<
    PayrollCycleNotificationPayload['outcome'],
    { eventType: string; title: string; body: string }
  > = {
    confirmed: {
      eventType: NOTIFICATION_EVENT_TYPES.PAYROLL_CYCLE_CONFIRMED,
      title: `Kontribusi payroll ${payload.payrollPeriodLabel} terkonfirmasi`,
      body: `Pemotongan payroll simulasi (${payload.referenceCode}) untuk periode ${payload.payrollPeriodLabel} telah terkonfirmasi dan siap diteruskan ke tahap penyelesaian dana.`,
    },
    needs_review: {
      eventType: NOTIFICATION_EVENT_TYPES.PAYROLL_CYCLE_FAILED,
      title: `Kontribusi payroll ${payload.payrollPeriodLabel} perlu pemeriksaan`,
      body: `Kontribusi payroll (${payload.referenceCode}) periode ${payload.payrollPeriodLabel} memerlukan pemeriksaan lebih lanjut.${reasonSuffix}`,
    },
    failed: {
      eventType: NOTIFICATION_EVENT_TYPES.PAYROLL_CYCLE_FAILED,
      title: `Pemotongan payroll ${payload.payrollPeriodLabel} tidak berhasil`,
      body: `Pemotongan simulasi (${payload.referenceCode}) periode ${payload.payrollPeriodLabel} gagal diproses dan tidak diteruskan ke penyelesaian dana.${reasonSuffix}`,
    },
  };

  const tpl = templates[payload.outcome];
  const actionPath =
    payload.recipientRole === 'company_admin'
      ? '/payroll/siklus'
      : '/orca-stream/riwayat';

  return createNotification(
    {
      userId: payload.recipientUserId,
      companyId: payload.companyId,
      targetRole: payload.recipientRole,
      sourceFeature: 'HRIS_SANDBOX',
      eventType: tpl.eventType,
      sourceEntityType: 'payroll_cycle_contribution',
      sourceEntityId: payload.contributionId,
      classification: 'ESSENTIAL',
      title: tpl.title,
      body: tpl.body,
      externalSafeBody:
        'Ada pembaruan status siklus payroll di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya.',
      actionPath,
      idempotencyKey:
        payload.idempotencyKey ??
        `payroll-cycle:${payload.outcome}:${payload.contributionId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}

export interface PayrollSettlementNotificationPayload {
  recipientUserId: string;
  recipientRole: 'employee' | 'company_admin';
  companyId: string;
  settlementId: string;
  referenceCode: string;
  payrollPeriodLabel: string;
  productName?: string | null;
  partnerName?: string | null;
  outcome: 'settled' | 'needs_review' | 'failed';
  safeReason?: string | null;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk event penyaluran dan penyelesaian dana payroll (PB-33).
 * Konten kanal eksternal dibatasi bebas nominal Rupiah, saldo, unit, atau NAB (PB-24 AC-4).
 */
export async function notifyPayrollSettlementEvent(
  payload: PayrollSettlementNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  const partnerLabel = payload.partnerName?.trim() || 'mitra investasi';
  const productSuffix = payload.productName?.trim() ? ` pada ${payload.productName.trim()}` : '';
  const reasonSuffix = payload.safeReason?.trim() ? ` ${payload.safeReason.trim()}` : '';

  const templates: Record<
    PayrollSettlementNotificationPayload['outcome'],
    { eventType: string; title: string; body: string }
  > = {
    settled: {
      eventType: NOTIFICATION_EVENT_TYPES.PAYROLL_SETTLEMENT_SETTLED,
      title:
        payload.recipientRole === 'company_admin'
          ? `Penyelesaian dana payroll ${payload.payrollPeriodLabel} selesai`
          : `Dana payroll ${payload.payrollPeriodLabel} selesai & unit ditambahkan`,
      body:
        payload.recipientRole === 'company_admin'
          ? `Penyaluran dana payroll (${payload.referenceCode}) periode ${payload.payrollPeriodLabel} telah dikonfirmasi diterima oleh ${partnerLabel} dalam mode sandbox.`
          : `Dana kontribusi payroll (${payload.referenceCode}) periode ${payload.payrollPeriodLabel} telah diselesaikan oleh ${partnerLabel}${productSuffix} (mode sandbox). Unit telah ditambahkan ke portofolio Anda.`,
    },
    needs_review: {
      eventType: NOTIFICATION_EVENT_TYPES.PAYROLL_SETTLEMENT_NEEDS_REVIEW,
      title: `Penyelesaian dana payroll ${payload.payrollPeriodLabel} perlu pemeriksaan`,
      body: `Konfirmasi penyelesaian dana (${payload.referenceCode}) periode ${payload.payrollPeriodLabel} ditahan untuk pemeriksaan.${reasonSuffix}`,
    },
    failed: {
      eventType: NOTIFICATION_EVENT_TYPES.PAYROLL_SETTLEMENT_FAILED,
      title: `Penyaluran dana payroll ${payload.payrollPeriodLabel} gagal`,
      body: `Penyaluran dana payroll (${payload.referenceCode}) periode ${payload.payrollPeriodLabel} gagal diproses oleh ${partnerLabel} dan tidak diteruskan ke investasi.${reasonSuffix}`,
    },
  };

  const tpl = templates[payload.outcome];
  const actionPath =
    payload.recipientRole === 'company_admin'
      ? '/payroll/penyelesaian-dana'
      : payload.outcome === 'settled'
        ? '/orca-stream/portofolio'
        : '/orca-stream/riwayat';

  return createNotification(
    {
      userId: payload.recipientUserId,
      companyId: payload.companyId,
      targetRole: payload.recipientRole,
      sourceFeature: 'TRANSACTION_STATUS',
      eventType: tpl.eventType,
      sourceEntityType: 'payroll_fund_settlement',
      sourceEntityId: payload.settlementId,
      classification: 'ESSENTIAL',
      title: tpl.title,
      body: tpl.body,
      externalSafeBody:
        'Ada pembaruan penyelesaian dana payroll di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya.',
      actionPath,
      idempotencyKey:
        payload.idempotencyKey ??
        `payroll-settlement:${payload.outcome}:${payload.settlementId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}

export interface TransactionResolutionNotificationPayload {
  recipientUserId: string;
  recipientRole: AccountType;
  companyId?: string | null;
  incidentId: string;
  ticketCode: string;
  internalReference?: string | null;
  providerOrPartnerName?: string | null;
  eventKind:
    | 'incident_recorded'
    | 'retry_processed'
    | 'refund_requested'
    | 'refund_processing'
    | 'refund_completed'
    | 'refund_rejected'
    | 'manual_resolved';
  safeReason?: string | null;
  refundReferenceCode?: string | null;
  idempotencyKey?: string;
  externalChannels?: NotificationExternalChannel[];
}

/**
 * Helper lintas modul untuk pemberitahuan PB-35 (transaksi gagal, refund, retry, dan rekonsiliasi).
 * Konten kanal eksternal dijaga bebas nominal Rupiah, saldo, unit, rekening, atau data sensitif (PB-24 AC-4).
 */
export async function notifyTransactionResolutionEvent(
  payload: TransactionResolutionNotificationPayload,
  options?: CreateNotificationOptions
): Promise<CreateNotificationResult> {
  const refLabel = payload.internalReference?.trim() || payload.ticketCode;
  const providerLabel = payload.providerOrPartnerName?.trim() || 'penyedia/mitra terkait';
  const reasonSuffix = payload.safeReason?.trim() ? ` ${payload.safeReason.trim()}` : '';
  const refundSuffix = payload.refundReferenceCode?.trim()
    ? ` (ID Permintaan: ${payload.refundReferenceCode.trim()})`
    : '';

  const templates: Record<
    TransactionResolutionNotificationPayload['eventKind'],
    { eventType: string; title: string; body: string }
  > = {
    incident_recorded: {
      eventType: NOTIFICATION_EVENT_TYPES.TRANSACTION_INCIDENT_RECORDED,
      title: 'Transaksi memerlukan tindak lanjut',
      body: `Transaksi ${refLabel} (${payload.ticketCode}) tercatat bermasalah pada ${providerLabel}.${reasonSuffix} Buka halaman Penanganan Transaksi untuk melihat langkah tindak lanjut.`,
    },
    retry_processed: {
      eventType: NOTIFICATION_EVENT_TYPES.TRANSACTION_RETRY_PROCESSED,
      title: 'Tindak lanjut kirim ulang transaksi diproses',
      body: `Transaksi ${refLabel} (${payload.ticketCode}) telah dijadwalkan/dijalankan ulang ke ${providerLabel} dalam mode simulasi.${reasonSuffix}`,
    },
    refund_requested: {
      eventType: NOTIFICATION_EVENT_TYPES.TRANSACTION_REFUND_UPDATED,
      title: 'Permintaan pengembalian dana diajukan',
      body: `Permintaan refund${refundSuffix} untuk transaksi ${refLabel} telah diteruskan ke ${providerLabel}. Status refund dicatat terpisah dari status investasi.`,
    },
    refund_processing: {
      eventType: NOTIFICATION_EVENT_TYPES.TRANSACTION_REFUND_UPDATED,
      title: 'Permintaan refund sedang diproses penyedia',
      body: `Permintaan refund${refundSuffix} untuk transaksi ${refLabel} sedang diproses oleh ${providerLabel}. Dana belum dikembalikan sampai ada konfirmasi resmi.`,
    },
    refund_completed: {
      eventType: NOTIFICATION_EVENT_TYPES.TRANSACTION_REFUND_UPDATED,
      title: 'Pengembalian dana dikonfirmasi penyedia',
      body: `Permintaan refund${refundSuffix} untuk transaksi ${refLabel} telah dikonfirmasi selesai oleh ${providerLabel} (mode simulasi).`,
    },
    refund_rejected: {
      eventType: NOTIFICATION_EVENT_TYPES.TRANSACTION_REFUND_UPDATED,
      title: 'Permintaan pengembalian dana ditolak penyedia',
      body: `Permintaan refund${refundSuffix} untuk transaksi ${refLabel} ditolak oleh ${providerLabel}.${reasonSuffix} Status transaksi tetap mengikuti sumber.`,
    },
    manual_resolved: {
      eventType: NOTIFICATION_EVENT_TYPES.RECONCILIATION_RESOLVED,
      title: 'Hasil rekonsiliasi transaksi dikonfirmasi',
      body: `Pemeriksaan dan rekonsiliasi transaksi ${refLabel} (${payload.ticketCode}) telah diselesaikan berdasarkan konfirmasi sumber berwenang. Riwayat transaksi Anda telah diperbarui.`,
    },
  };

  const tpl = templates[payload.eventKind];
  const actionPath = `/penanganan-transaksi/${encodeURIComponent(payload.incidentId)}`;

  return createNotification(
    {
      userId: payload.recipientUserId,
      companyId: payload.companyId ?? null,
      targetRole: payload.recipientRole,
      sourceFeature: 'TRANSACTION_STATUS',
      eventType: tpl.eventType,
      sourceEntityType: 'failed_transaction_incident',
      sourceEntityId: payload.incidentId,
      classification: 'ESSENTIAL',
      title: tpl.title,
      body: tpl.body,
      externalSafeBody:
        'Ada pembaruan penanganan transaksi atau rekonsiliasi di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya.',
      actionPath,
      idempotencyKey:
        payload.idempotencyKey ??
        `pb35:${payload.eventKind}:${payload.incidentId}:${payload.recipientUserId}`,
      externalChannels: payload.externalChannels,
    },
    options
  );
}
