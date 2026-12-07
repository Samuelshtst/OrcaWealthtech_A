import 'server-only';
import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { createNotification } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import { isMatchingSandboxStaticOtp } from '@/shared/lib/prototype-mode-server';
import { LOGIN_PATH } from '../constants/register';
import {
  maskEmailForOtp,
  maskPhoneForOtp,
  OTP_AUDIT_ACTIONS,
  OTP_CHANNEL_LABELS,
  OTP_COPY as M,
  OTP_DEFAULT_CONFIG,
} from '../constants/otp';
import type { IssueOtpInput, VerifyOtpInput } from '../schemas/otp-schema';
import type {
  IssueOtpActionResult,
  OtpChallengeState,
  OtpChannel,
  OtpChannelAvailability,
  OtpContactType,
  OtpDeliveryStatus,
  OtpPageInitialState,
  OtpPurpose,
  OtpRuntimeConfig,
  OtpStatus,
  VerifyOtpActionResult,
} from '../types/otp';
import { ACCOUNT_STATUSES, ACCOUNT_TYPES, type AccountStatus, type AccountType } from '../types/register';

export interface OtpRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

const DEFAULT_PURPOSE: OtpPurpose = 'REGISTRATION_CONTACT';

function parsePositiveIntEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback;
  return parsed;
}

/**
 * Menentukan apakah kode OTP simulasi boleh dikembalikan pada respons UI untuk keperluan uji lokal/sandbox.
 * DILARANG aktif di produksi tanpa flag eksplisit ORCA_OTP_SANDBOX_MODE=true.
 */
export function isOtpSimulationDisplayAllowed(): boolean {
  // Pada Mode Bypass Prototipe, angka OTP statis DILARANG dikirim atau ditampilkan di frontend UI.
  if (isPrototypeModeEnabled()) return false;
  if (process.env.ORCA_OTP_SANDBOX_MODE === 'false') return false;
  if (process.env.ORCA_OTP_SANDBOX_MODE === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

/** Membaca konfigurasi runtime OTP yang dapat dikustomisasi lewat environment variables. */
export function getOtpRuntimeConfig(): OtpRuntimeConfig {
  const rawChannels = process.env.ORCA_OTP_CHANNELS?.trim();
  let activeChannels: OtpChannel[];
  if (rawChannels === undefined || rawChannels === '') {
    activeChannels = ['EMAIL', 'SMS'];
  } else if (rawChannels.toUpperCase() === 'NONE') {
    activeChannels = [];
  } else {
    const parsed = rawChannels
      .split(',')
      .map((item) => item.trim().toUpperCase())
      .filter((item): item is OtpChannel => item === 'EMAIL' || item === 'SMS' || item === 'WHATSAPP');
    activeChannels = Array.from(new Set(parsed));
  }

  return {
    codeLength: OTP_DEFAULT_CONFIG.codeLength,
    ttlSeconds: parsePositiveIntEnv('ORCA_OTP_TTL_SECONDS', OTP_DEFAULT_CONFIG.ttlSeconds, 30, 1800),
    maxAttempts: parsePositiveIntEnv('ORCA_OTP_MAX_ATTEMPTS', OTP_DEFAULT_CONFIG.maxAttempts, 1, 10),
    resendCooldownSeconds: parsePositiveIntEnv(
      'ORCA_OTP_RESEND_COOLDOWN_SECONDS',
      OTP_DEFAULT_CONFIG.resendCooldownSeconds,
      5,
      600
    ),
    maxResends: parsePositiveIntEnv('ORCA_OTP_MAX_RESENDS', OTP_DEFAULT_CONFIG.maxResends, 1, 20),
    activeChannels,
    isSandboxSimulationAllowed: isOtpSimulationDisplayAllowed(),
  };
}

function getOtpHmacSecret(): string {
  const secret = process.env.OTP_HMAC_SECRET?.trim() || process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET atau OTP_HMAC_SECRET wajib diatur pada .env.');
  }
  return secret;
}

/**
 * Menghasilkan hash HMAC-SHA256 kode OTP terikat pada (otpId, userId, purpose).
 * Kode OTP asli DILARANG disimpan dalam bentuk plaintext di database maupun log.
 */
export function hashOtpCode(
  otpId: string,
  userId: string,
  purpose: OtpPurpose,
  code: string
): string {
  return createHmac('sha256', getOtpHmacSecret())
    .update(`orca:otp:v1:${otpId}:${userId}:${purpose}:${code}`)
    .digest('hex');
}

export function verifyOtpHashConstantTime(expectedHash: string, candidateHash: string): boolean {
  const bufA = Buffer.from(expectedHash, 'utf8');
  const bufB = Buffer.from(candidateHash, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** Hash SHA-256 kontak ternormalisasi untuk validasi konsistensi tanpa menggandakan PII mentah. */
export function hashOtpDestination(contactType: OtpContactType, rawDestination: string): string {
  const normalized =
    contactType === 'EMAIL'
      ? rawDestination.trim().toLowerCase()
      : rawDestination.replace(/[\s()-]/g, '').trim();
  return createHash('sha256')
    .update(`orca:otp-dest:${contactType}:${normalized}`)
    .digest('hex');
}

export function generateNumericOtpCode(length: number = OTP_DEFAULT_CONFIG.codeLength): string {
  const max = 10 ** length;
  return randomInt(0, max).toString().padStart(length, '0');
}

function resolveContactType(channel: OtpChannel): OtpContactType {
  return channel === 'EMAIL' ? 'EMAIL' : 'PHONE';
}

function isAccountType(val: string): val is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(val);
}

function isAccountStatus(val: string): val is AccountStatus {
  return (ACCOUNT_STATUSES as readonly string[]).includes(val);
}

function normalizeOtpStatus(val: string): OtpStatus {
  switch (val) {
    case 'VERIFIED':
    case 'EXPIRED':
    case 'SUPERSEDED':
    case 'LOCKED_MAX_ATTEMPTS':
    case 'DELIVERY_FAILED':
      return val;
    default:
      return 'PENDING';
  }
}

function normalizeDeliveryStatus(val: string): OtpDeliveryStatus {
  if (val === 'SENT' || val === 'FAILED') return val;
  return 'PENDING';
}

function normalizeChannel(val: string): OtpChannel {
  if (val === 'SMS' || val === 'WHATSAPP') return val;
  return 'EMAIL';
}

function buildAvailableChannelsForUser(
  user: { email: string; phoneNumber: string },
  activeChannels: OtpChannel[]
): OtpChannelAvailability[] {
  const result: OtpChannelAvailability[] = [];

  for (const channel of activeChannels) {
    if (channel === 'EMAIL' && user.email?.trim()) {
      result.push({
        channel: 'EMAIL',
        contactType: 'EMAIL',
        label: OTP_CHANNEL_LABELS.EMAIL,
        destinationMasked: maskEmailForOtp(user.email),
      });
    } else if ((channel === 'SMS' || channel === 'WHATSAPP') && user.phoneNumber?.trim()) {
      result.push({
        channel,
        contactType: 'PHONE',
        label: OTP_CHANNEL_LABELS[channel],
        destinationMasked: maskPhoneForOtp(user.phoneNumber),
      });
    }
  }

  return result;
}

function mapChallengeRowToState(
  row: {
    id: string;
    status: string;
    deliveryStatus: string;
    channel: string;
    contactType: string;
    destinationMasked: string;
    attemptCount: number;
    maxAttempts: number;
    resendCount: number;
    expiresAt: Date;
    cooldownUntil: Date | null;
    isSimulated: boolean;
    safeErrorCode: string | null;
    safeErrorSummary: string | null;
  },
  maxResends: number,
  simulatedOtpCode?: string | null
): OtpChallengeState {
  const now = new Date();
  let status = normalizeOtpStatus(row.status);
  if (status === 'PENDING' && row.expiresAt <= now) {
    status = 'EXPIRED';
  }

  const channel = normalizeChannel(row.channel);
  const contactType: OtpContactType = row.contactType === 'PHONE' ? 'PHONE' : 'EMAIL';

  return {
    otpId: row.id,
    status,
    deliveryStatus: normalizeDeliveryStatus(row.deliveryStatus),
    channel,
    contactType,
    destinationMasked: row.destinationMasked,
    remainingAttempts: Math.max(0, row.maxAttempts - row.attemptCount),
    maxAttempts: row.maxAttempts,
    resendCount: row.resendCount,
    maxResends,
    expiresAtIso: row.expiresAt.toISOString(),
    cooldownUntilIso: row.cooldownUntil ? row.cooldownUntil.toISOString() : null,
    isSimulated: row.isSimulated,
    simulatedOtpCode: simulatedOtpCode ?? null,
    safeErrorCode: row.safeErrorCode,
    safeErrorSummary: row.safeErrorSummary,
  };
}

/**
 * Memuat state awal halaman /verifikasi-otp berdasarkan userId pada konteks pendaftaran.
 */
export async function getOtpWorkspaceForUser(
  userId: string,
  options: { unverifiedWarning?: boolean; purpose?: OtpPurpose } = {}
): Promise<OtpPageInitialState> {
  const purpose = options.purpose ?? DEFAULT_PURPOSE;
  const config = getOtpRuntimeConfig();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      phoneNumber: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      phoneVerified: true,
    },
  });

  if (!user || !isAccountType(user.accountType) || !isAccountStatus(user.accountStatus)) {
    return {
      kind: 'invalid_session',
      message: M.a8InvalidSessionMessage,
    };
  }

  if (user.accountStatus === 'disabled') {
    return {
      kind: 'invalid_session',
      message: M.a8InvalidSessionMessage,
    };
  }

  if (user.accountStatus === 'active' && (user.emailVerified || user.phoneVerified)) {
    return {
      kind: 'already_verified',
      accountType: user.accountType,
    };
  }

  const availableChannels = buildAvailableChannelsForUser(user, config.activeChannels);
  if (availableChannels.length === 0) {
    return {
      kind: 'no_channels',
      message: M.a7NoChannelAvailable,
    };
  }

  const latestOtp = await prisma.otpVerification.findFirst({
    where: { userId: user.id, purpose },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      status: true,
      deliveryStatus: true,
      channel: true,
      contactType: true,
      destinationMasked: true,
      attemptCount: true,
      maxAttempts: true,
      resendCount: true,
      expiresAt: true,
      cooldownUntil: true,
      isSimulated: true,
      safeErrorCode: true,
      safeErrorSummary: true,
    },
  });

  return {
    kind: 'ready',
    data: {
      accountType: user.accountType,
      accountStatus: user.accountStatus,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      availableChannels,
      activeChallenge: latestOtp ? mapChallengeRowToState(latestOtp, config.maxResends) : null,
      config: {
        codeLength: config.codeLength,
        ttlSeconds: config.ttlSeconds,
        maxAttempts: config.maxAttempts,
        resendCooldownSeconds: config.resendCooldownSeconds,
        maxResends: config.maxResends,
        isSandboxSimulationAllowed: config.isSandboxSimulationAllowed,
      },
      unverifiedWarning: Boolean(options.unverifiedWarning),
    },
  };
}

/**
 * Menerbitkan dan mengirim kode OTP baru (atau kirim ulang), membatalkan OTP lama secara atomik,
 * serta menyimpan hash HMAC (tanpa plaintext) + log & jejak audit PB-25.
 */
export async function issueRegistrationOtpForUser(
  userId: string,
  input: IssueOtpInput & { isResend?: boolean; purpose?: OtpPurpose } = {},
  meta: OtpRequestMeta = {}
): Promise<IssueOtpActionResult> {
  const purpose = input.purpose ?? DEFAULT_PURPOSE;
  const config = getOtpRuntimeConfig();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      phoneNumber: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      phoneVerified: true,
    },
  });

  if (!user || !isAccountType(user.accountType) || user.accountStatus === 'disabled') {
    return {
      ok: false,
      code: 'INVALID_SESSION',
      message: M.a8InvalidSessionMessage,
    };
  }

  if (user.accountStatus === 'active' && (user.emailVerified || user.phoneVerified)) {
    return {
      ok: false,
      code: 'ALREADY_VERIFIED',
      message: M.successTitle,
    };
  }

  const availableChannels = buildAvailableChannelsForUser(user, config.activeChannels);
  if (availableChannels.length === 0) {
    return {
      ok: false,
      code: 'NO_CHANNEL_AVAILABLE',
      message: M.a7NoChannelAvailable,
    };
  }

  const targetChannel = input.channel ?? availableChannels[0].channel;
  const matchedChannel = availableChannels.find((item) => item.channel === targetChannel);
  if (!matchedChannel) {
    return {
      ok: false,
      code: 'CHANNEL_NOT_ACTIVE',
      message: M.a7NoChannelAvailable,
      alternateChannels: availableChannels,
    };
  }

  const now = new Date();
  const latestOtp = await prisma.otpVerification.findFirst({
    where: { userId: user.id, purpose },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      channel: true,
      status: true,
      deliveryStatus: true,
      resendCount: true,
      cooldownUntil: true,
      expiresAt: true,
    },
  });

  const isResend = Boolean(input.isResend || latestOtp !== null);

  // Periksa batas pengiriman ulang (A4) & cooldown — kecuali jika percobaan terakhir gagal kirim provider (A6).
  if (latestOtp && latestOtp.status !== 'DELIVERY_FAILED') {
    const switchingChannel = latestOtp.channel !== matchedChannel.channel;
    const isCooldownActive = Boolean(latestOtp.cooldownUntil && latestOtp.cooldownUntil > now);

    if (latestOtp.resendCount >= config.maxResends) {
      return {
        ok: false,
        code: 'RESEND_LIMIT_REACHED',
        message: M.a4ResendLimit,
      };
    }

    if (isCooldownActive && !switchingChannel) {
      const secondsLeft = Math.max(
        1,
        Math.ceil(((latestOtp.cooldownUntil as Date).getTime() - now.getTime()) / 1000)
      );
      return {
        ok: false,
        code: 'COOLDOWN_ACTIVE',
        message: `${M.a4CooldownPrefix} ${secondsLeft} detik.`,
        cooldownUntilIso: (latestOtp.cooldownUntil as Date).toISOString(),
      };
    }
  }

  const contactType = resolveContactType(matchedChannel.channel);
  const rawDestination = contactType === 'EMAIL' ? user.email : user.phoneNumber;
  const destinationHash = hashOtpDestination(contactType, rawDestination);
  const otpId = randomUUID();
  const rawCode = generateNumericOtpCode(config.codeLength);
  const otpHash = hashOtpCode(otpId, user.id, purpose, rawCode);
  const expiresAt = new Date(now.getTime() + config.ttlSeconds * 1000);
  const cooldownUntil = new Date(now.getTime() + config.resendCooldownSeconds * 1000);
  const nextResendCount = latestOtp
    ? latestOtp.status === 'DELIVERY_FAILED'
      ? latestOtp.resendCount
      : latestOtp.resendCount + 1
    : 0;

  // Simulasi kegagalan provider (A6) hanya jika diminta saat mode sandbox aktif.
  const shouldSimulateFailure =
    Boolean(input.simulateProviderFailure) && config.isSandboxSimulationAllowed;
  const isSimulated = config.isSandboxSimulationAllowed;
  const providerName = isSimulated
    ? `ORCA_${matchedChannel.channel}_SIMULATOR`
    : `ORCA_${matchedChannel.channel}_PROVIDER`;

  try {
    const created = await prisma.$transaction(async (tx) => {
      // Batalkan semua OTP PENDING sebelumnya untuk proses verifikasi yang sama (Aturan Bisnis PB-26).
      const activePrev = await tx.otpVerification.findMany({
        where: {
          userId: user.id,
          purpose,
          status: 'PENDING',
        },
        select: { id: true, channel: true },
      });

      if (activePrev.length > 0) {
        await tx.otpVerification.updateMany({
          where: {
            id: { in: activePrev.map((row) => row.id) },
            status: 'PENDING',
          },
          data: {
            status: 'SUPERSEDED',
            invalidatedAt: now,
          },
        });

        await tx.otpVerificationLog.createMany({
          data: activePrev.map((row) => ({
            otpVerificationId: row.id,
            userId: user.id,
            eventType: 'SUPERSEDED',
            channel: row.channel,
            safeMessage: 'OTP sebelumnya dibatalkan karena kode baru diterbitkan.',
            ipAddress: meta.ipAddress?.slice(0, 128) ?? null,
            userAgent: meta.userAgent?.slice(0, 512) ?? null,
          })),
        });
      }

      const otpRecord = await tx.otpVerification.create({
        data: {
          id: otpId,
          userId: user.id,
          purpose,
          contactType,
          channel: matchedChannel.channel,
          destinationMasked: matchedChannel.destinationMasked,
          destinationHash,
          otpHash,
          status: shouldSimulateFailure ? 'DELIVERY_FAILED' : 'PENDING',
          deliveryStatus: shouldSimulateFailure ? 'FAILED' : 'SENT',
          isSimulated,
          providerName,
          providerMessageRef: shouldSimulateFailure ? null : `SIM-${otpId.slice(0, 8).toUpperCase()}`,
          safeErrorCode: shouldSimulateFailure ? 'PROVIDER_TIMEOUT' : null,
          safeErrorSummary: shouldSimulateFailure
            ? 'Penyedia layanan OTP tidak merespons tepat waktu.'
            : null,
          attemptCount: 0,
          maxAttempts: config.maxAttempts,
          resendCount: nextResendCount,
          cooldownUntil: shouldSimulateFailure ? null : cooldownUntil,
          expiresAt,
          sentAt: shouldSimulateFailure ? null : now,
          ipAddress: meta.ipAddress?.slice(0, 128) ?? null,
          userAgent: meta.userAgent?.slice(0, 512) ?? null,
        },
        select: {
          id: true,
          status: true,
          deliveryStatus: true,
          channel: true,
          contactType: true,
          destinationMasked: true,
          attemptCount: true,
          maxAttempts: true,
          resendCount: true,
          expiresAt: true,
          cooldownUntil: true,
          isSimulated: true,
          safeErrorCode: true,
          safeErrorSummary: true,
        },
      });

      await tx.otpVerificationLog.create({
        data: {
          otpVerificationId: otpRecord.id,
          userId: user.id,
          eventType: 'ISSUED',
          channel: matchedChannel.channel,
          providerStatus: shouldSimulateFailure ? 'FAILED' : 'DISPATCHED',
          safeMessage: 'Kode OTP baru diterbitkan.',
          ipAddress: meta.ipAddress?.slice(0, 128) ?? null,
          userAgent: meta.userAgent?.slice(0, 512) ?? null,
        },
      });

      await tx.otpVerificationLog.create({
        data: {
          otpVerificationId: otpRecord.id,
          userId: user.id,
          eventType: shouldSimulateFailure ? 'DELIVERY_FAILED' : 'DELIVERY_SENT',
          channel: matchedChannel.channel,
          providerStatus: shouldSimulateFailure ? 'TIMEOUT' : 'SENT',
          safeErrorCode: shouldSimulateFailure ? 'PROVIDER_TIMEOUT' : null,
          safeMessage: shouldSimulateFailure
            ? 'Pengiriman kode OTP gagal pada penyedia layanan.'
            : 'Kode OTP berhasil dikirim ke kanal tujuan.',
          ipAddress: meta.ipAddress?.slice(0, 128) ?? null,
          userAgent: meta.userAgent?.slice(0, 512) ?? null,
        },
      });

      // Catat audit tanpa kode OTP mentah (PB-25 / PB-26 Aturan Bisnis).
      await recordAuditEvent(
        {
          actorUserId: user.id,
          subjectUserId: user.id,
          actorRole: user.accountType,
          action: shouldSimulateFailure
            ? OTP_AUDIT_ACTIONS.deliveryFailed
            : OTP_AUDIT_ACTIONS.issued,
          entityType: 'otp_verification',
          entityId: otpRecord.id,
          eventCategory: 'SECURITY',
          outcome: shouldSimulateFailure ? 'FAILED' : 'SUCCESS',
          severity: shouldSimulateFailure ? 'WARNING' : 'INFO',
          metadata: {
            purpose,
            channel: matchedChannel.channel,
            contactType,
            destinationMasked: matchedChannel.destinationMasked,
            isResend,
            isSimulated,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return otpRecord;
    });

    if (shouldSimulateFailure) {
      const alternates = availableChannels.filter((c) => c.channel !== matchedChannel.channel);
      return {
        ok: false,
        code: 'DELIVERY_FAILED',
        message: M.a6ProviderFailed(alternates.map((c) => c.label)),
        alternateChannels: alternates,
      };
    }

    const challenge = mapChallengeRowToState(
      created,
      config.maxResends,
      config.isSandboxSimulationAllowed ? rawCode : null
    );

    return {
      ok: true,
      challenge,
      isResend,
      message: isResend
        ? M.resendSuccessTemplate(matchedChannel.destinationMasked)
        : `${M.sentSubtitlePrefix} ${matchedChannel.destinationMasked}.`,
    };
  } catch (error) {
    console.error(
      `[auth/otp] issue_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: M.a7NoChannelAvailable,
    };
  }
}

/**
 * Memverifikasi kode OTP 6 digit dari pengguna:
 * - Menolak jika salah (A1), kedaluwarsa (A2), sudah dipakai/dibatalkan (A3), atau terkunci (A5).
 * - Jika valid: menandai OTP VERIFIED (sekali pakai), memperbarui emailVerified/phoneVerified
 *   & mengaktifkan status akun (`active`), mencatat audit PB-25, dan mengirim notifikasi PB-24.
 */
export async function verifyRegistrationOtpForUser(
  userId: string,
  input: VerifyOtpInput & { purpose?: OtpPurpose },
  meta: OtpRequestMeta = {}
): Promise<VerifyOtpActionResult> {
  const purpose = input.purpose ?? DEFAULT_PURPOSE;
  const now = new Date();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      phoneVerified: true,
    },
  });

  if (!user || !isAccountType(user.accountType) || user.accountStatus === 'disabled') {
    return {
      ok: false,
      code: 'INVALID_SESSION',
      message: M.a8InvalidSessionMessage,
    };
  }

  const latestOtp = await prisma.otpVerification.findFirst({
    where: { userId: user.id, purpose },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      channel: true,
      contactType: true,
      destinationMasked: true,
      otpHash: true,
      status: true,
      attemptCount: true,
      maxAttempts: true,
      cooldownUntil: true,
      expiresAt: true,
    },
  });

  if (!latestOtp || latestOtp.status === 'DELIVERY_FAILED') {
    return {
      ok: false,
      code: 'NO_ACTIVE_CHALLENGE',
      message: M.a3SupersededOrUsed,
    };
  }

  if (latestOtp.status === 'VERIFIED' || latestOtp.status === 'SUPERSEDED') {
    return {
      ok: false,
      code: 'ALREADY_USED_OR_SUPERSEDED',
      message: M.a3SupersededOrUsed,
    };
  }

  const isPrototypeActive = isPrototypeModeEnabled();
  const isStaticPrototypeMatch = isPrototypeActive && isMatchingSandboxStaticOtp(input.code);

  if (
    !isStaticPrototypeMatch &&
    (latestOtp.status === 'LOCKED_MAX_ATTEMPTS' ||
      latestOtp.attemptCount >= latestOtp.maxAttempts)
  ) {
    return {
      ok: false,
      code: 'LOCKED_MAX_ATTEMPTS',
      message: M.a5LockedGeneric,
      remainingAttempts: 0,
      cooldownUntilIso: latestOtp.cooldownUntil ? latestOtp.cooldownUntil.toISOString() : null,
    };
  }

  if (!isStaticPrototypeMatch && (latestOtp.status === 'EXPIRED' || latestOtp.expiresAt <= now)) {
    if (latestOtp.status === 'PENDING') {
      await prisma
        .$transaction(async (tx) => {
          await tx.otpVerification.updateMany({
            where: { id: latestOtp.id, status: 'PENDING' },
            data: { status: 'EXPIRED', invalidatedAt: now },
          });
          await tx.otpVerificationLog.create({
            data: {
              otpVerificationId: latestOtp.id,
              userId: user.id,
              eventType: 'VERIFY_FAILED_EXPIRED',
              channel: latestOtp.channel,
              safeMessage: 'Percobaan verifikasi pada kode yang sudah kedaluwarsa.',
              ipAddress: meta.ipAddress?.slice(0, 128) ?? null,
              userAgent: meta.userAgent?.slice(0, 512) ?? null,
            },
          });
        })
        .catch(() => {});
    }

    return {
      ok: false,
      code: 'EXPIRED',
      message: M.a2Expired,
    };
  }

  const candidateHash = hashOtpCode(latestOtp.id, user.id, purpose, input.code);
  const isMatch =
    verifyOtpHashConstantTime(latestOtp.otpHash, candidateHash) || isStaticPrototypeMatch;

  if (!isMatch) {
    const nextAttemptCount = latestOtp.attemptCount + 1;
    const isNowLocked = nextAttemptCount >= latestOtp.maxAttempts;
    const remainingAttempts = Math.max(0, latestOtp.maxAttempts - nextAttemptCount);

    await prisma
      .$transaction(async (tx) => {
        await tx.otpVerification.update({
          where: { id: latestOtp.id },
          data: {
            attemptCount: nextAttemptCount,
            ...(isNowLocked
              ? {
                  status: 'LOCKED_MAX_ATTEMPTS',
                  invalidatedAt: now,
                }
              : {}),
          },
        });

        await tx.otpVerificationLog.create({
          data: {
            otpVerificationId: latestOtp.id,
            userId: user.id,
            eventType: isNowLocked ? 'LOCKED' : 'VERIFY_FAILED_MISMATCH',
            channel: latestOtp.channel,
            safeMessage: isNowLocked
              ? 'Kode OTP dinonaktifkan karena batas percobaan tercapai.'
              : 'Kode OTP tidak sesuai.',
            ipAddress: meta.ipAddress?.slice(0, 128) ?? null,
            userAgent: meta.userAgent?.slice(0, 512) ?? null,
          },
        });

        await recordAuditEvent(
          {
            actorUserId: user.id,
            subjectUserId: user.id,
            actorRole: user.accountType,
            action: isNowLocked ? OTP_AUDIT_ACTIONS.locked : OTP_AUDIT_ACTIONS.verifyFailed,
            entityType: 'otp_verification',
            entityId: latestOtp.id,
            eventCategory: 'SECURITY',
            outcome: 'FAILED',
            severity: 'WARNING',
            metadata: {
              channel: latestOtp.channel,
              attemptCount: nextAttemptCount,
              remainingAttempts,
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );
      })
      .catch(() => {});

    if (isNowLocked) {
      return {
        ok: false,
        code: 'LOCKED_MAX_ATTEMPTS',
        message: M.a5LockedGeneric,
        remainingAttempts: 0,
        cooldownUntilIso: latestOtp.cooldownUntil ? latestOtp.cooldownUntil.toISOString() : null,
      };
    }

    return {
      ok: false,
      code: 'INVALID_CODE',
      message: M.a1WrongCode(remainingAttempts),
      remainingAttempts,
    };
  }

  // OTP valid: tandai terverifikasi secara atomik & aktifkan status akun.
  try {
    const consumed = await prisma.$transaction(async (tx) => {
      const updatedOtp = await tx.otpVerification.updateMany({
        where: {
          id: latestOtp.id,
          status: isStaticPrototypeMatch
            ? { in: ['PENDING', 'EXPIRED', 'LOCKED_MAX_ATTEMPTS'] }
            : 'PENDING',
        },
        data: {
          status: 'VERIFIED',
          verifiedAt: now,
        },
      });

      if (updatedOtp.count === 0) {
        return false;
      }

      const updateUserData: {
        emailVerified?: boolean;
        phoneVerified?: boolean;
        accountStatus?: string;
      } = {};

      if (latestOtp.contactType === 'EMAIL') {
        updateUserData.emailVerified = true;
      } else {
        updateUserData.phoneVerified = true;
      }

      if (user.accountStatus === 'pending_verification') {
        updateUserData.accountStatus = 'active';
      }

      await tx.user.update({
        where: { id: user.id },
        data: updateUserData,
      });

      await tx.otpVerificationLog.create({
        data: {
          otpVerificationId: latestOtp.id,
          userId: user.id,
          eventType: 'VERIFY_SUCCESS',
          channel: latestOtp.channel,
          safeMessage: isStaticPrototypeMatch
            ? `Kontak berhasil diverifikasi melalui OTP ${PROTOTYPE_AUTO_VERIFIED_NOTE}.`
            : 'Kontak berhasil diverifikasi melalui OTP.',
          ipAddress: meta.ipAddress?.slice(0, 128) ?? null,
          userAgent: meta.userAgent?.slice(0, 512) ?? null,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: user.id,
          subjectUserId: user.id,
          actorRole: user.accountType,
          action: OTP_AUDIT_ACTIONS.verified,
          entityType: 'otp_verification',
          entityId: latestOtp.id,
          eventCategory: 'SECURITY',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            purpose,
            channel: latestOtp.channel,
            contactType: latestOtp.contactType,
            destinationMasked: latestOtp.destinationMasked,
            accountActivated: user.accountStatus === 'pending_verification',
            ...(isStaticPrototypeMatch
              ? {
                  note: PROTOTYPE_AUTO_VERIFIED_NOTE,
                  prototypeStaticOtpUsed: true,
                }
              : {}),
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return true;
    });

    if (!consumed) {
      return {
        ok: false,
        code: 'ALREADY_USED_OR_SUPERSEDED',
        message: M.a3SupersededOrUsed,
      };
    }

    // Kirim notifikasi keamanan PB-24 (non-blocking).
    await createNotification({
      userId: user.id,
      targetRole: user.accountType,
      sourceFeature: 'AUTH_SECURITY',
      eventType: 'auth.otp.verified',
      sourceEntityType: 'otp_verification',
      sourceEntityId: latestOtp.id,
      classification: 'ESSENTIAL',
      title: 'Kontak akun berhasil diverifikasi',
      body: `Kepemilikan kontak (${latestOtp.destinationMasked}) telah berhasil diverifikasi dan akun Anda siap digunakan.`,
      externalSafeBody: 'Verifikasi kontak akun Orca Anda telah berhasil diselesaikan.',
      actionPath: '/profil',
      idempotencyKey: `otp:verified:${latestOtp.id}:${user.id}`,
    }).catch(() => {});

    return {
      ok: true,
      accountType: user.accountType,
      verifiedChannel: normalizeChannel(latestOtp.channel),
      nextPath: LOGIN_PATH,
      message: `${M.successTitle}. ${M.successSubtitle}`,
    };
  } catch (error) {
    console.error(
      `[auth/otp] verify_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Verifikasi belum dapat diproses saat ini. Silakan coba lagi.',
    };
  }
}
