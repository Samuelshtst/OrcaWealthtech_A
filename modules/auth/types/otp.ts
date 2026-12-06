/**
 * Tipe domain fitur Verifikasi OTP Registrasi (PB-26).
 * Selaras dengan tabel otp_verifications & otp_verification_logs di db/schema.prisma.
 */

export const OTP_PURPOSES = [
  'REGISTRATION_CONTACT',
  'EMAIL_VERIFICATION',
  'PHONE_VERIFICATION',
] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];

export const OTP_CONTACT_TYPES = ['EMAIL', 'PHONE'] as const;
export type OtpContactType = (typeof OTP_CONTACT_TYPES)[number];

export const OTP_CHANNELS = ['EMAIL', 'SMS', 'WHATSAPP'] as const;
export type OtpChannel = (typeof OTP_CHANNELS)[number];

/** Pilihan grup kanal pada antarmuka sesuai wf26 & mo26. */
export const OTP_UI_CHANNELS = ['EMAIL', 'SMS'] as const;
export type OtpUiChannel = (typeof OTP_UI_CHANNELS)[number];

export const OTP_STATUSES = [
  'PENDING',
  'VERIFIED',
  'EXPIRED',
  'SUPERSEDED',
  'LOCKED_MAX_ATTEMPTS',
  'DELIVERY_FAILED',
] as const;
export type OtpStatus = (typeof OTP_STATUSES)[number];

export const OTP_DELIVERY_STATUSES = ['PENDING', 'SENT', 'FAILED'] as const;
export type OtpDeliveryStatus = (typeof OTP_DELIVERY_STATUSES)[number];

export interface OtpChannelAvailability {
  channel: OtpChannel;
  contactType: OtpContactType;
  label: string;
  destinationMasked: string;
}

export interface OtpRuntimeConfig {
  codeLength: number;
  ttlSeconds: number;
  maxAttempts: number;
  resendCooldownSeconds: number;
  maxResends: number;
  activeChannels: OtpChannel[];
  isSandboxSimulationAllowed: boolean;
}

/** Snapshot status OTP aktif yang aman dikirim ke klien (tanpa hash/kode asli kecuali simulasi dev). */
export interface OtpChallengeState {
  otpId: string | null;
  status: OtpStatus | 'NONE';
  deliveryStatus: OtpDeliveryStatus | 'NONE';
  channel: OtpChannel;
  contactType: OtpContactType;
  destinationMasked: string;
  remainingAttempts: number;
  maxAttempts: number;
  resendCount: number;
  maxResends: number;
  expiresAtIso: string | null;
  cooldownUntilIso: string | null;
  isSimulated: boolean;
  /** Hanya terisi saat mode development/sandbox (NEVER di produksi). */
  simulatedOtpCode?: string | null;
  safeErrorCode?: string | null;
  safeErrorSummary?: string | null;
}

export interface OtpVerificationWorkspaceData {
  accountType: 'employee' | 'company_admin' | 'individual';
  accountStatus: 'pending_verification' | 'active' | 'disabled';
  emailVerified: boolean;
  phoneVerified: boolean;
  availableChannels: OtpChannelAvailability[];
  activeChallenge: OtpChallengeState | null;
  config: Pick<
    OtpRuntimeConfig,
    'codeLength' | 'ttlSeconds' | 'maxAttempts' | 'resendCooldownSeconds' | 'maxResends' | 'isSandboxSimulationAllowed'
  >;
  unverifiedWarning: boolean;
}

export type OtpPageInitialState =
  | { kind: 'ready'; data: OtpVerificationWorkspaceData }
  | { kind: 'already_verified'; accountType: 'employee' | 'company_admin' | 'individual' }
  | { kind: 'no_channels'; message: string }
  | { kind: 'invalid_session'; message: string };

export type IssueOtpFailureCode =
  | 'INVALID_SESSION'
  | 'ALREADY_VERIFIED'
  | 'NO_CHANNEL_AVAILABLE'
  | 'CHANNEL_NOT_ACTIVE'
  | 'COOLDOWN_ACTIVE'
  | 'RESEND_LIMIT_REACHED'
  | 'DELIVERY_FAILED'
  | 'VALIDATION_ERROR'
  | 'SERVICE_UNAVAILABLE';

export type IssueOtpActionResult =
  | {
      ok: true;
      challenge: OtpChallengeState;
      message: string;
      isResend: boolean;
    }
  | {
      ok: false;
      code: IssueOtpFailureCode;
      message: string;
      cooldownUntilIso?: string | null;
      alternateChannels?: OtpChannelAvailability[];
    };

export type VerifyOtpFailureCode =
  | 'INVALID_SESSION'
  | 'VALIDATION_ERROR'
  | 'INVALID_CODE'
  | 'EXPIRED'
  | 'ALREADY_USED_OR_SUPERSEDED'
  | 'LOCKED_MAX_ATTEMPTS'
  | 'NO_ACTIVE_CHALLENGE'
  | 'SERVICE_UNAVAILABLE';

export type VerifyOtpActionResult =
  | {
      ok: true;
      accountType: 'employee' | 'company_admin' | 'individual';
      verifiedChannel: OtpChannel;
      nextPath: string;
      message: string;
    }
  | {
      ok: false;
      code: VerifyOtpFailureCode;
      message: string;
      remainingAttempts?: number;
      cooldownUntilIso?: string | null;
    };
