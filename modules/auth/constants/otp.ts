import type { OtpChannel } from '../types/otp';

export const OTP_VERIFY_PATH = '/verifikasi-otp';
export const OTP_CONTEXT_COOKIE_NAME = 'orca_otp_ctx';
export const OTP_CONTEXT_TTL_SECONDS = 60 * 30; // 30 menit

export const OTP_DEFAULT_CONFIG = {
  codeLength: 6,
  ttlSeconds: 300, // 5 menit
  maxAttempts: 5,
  resendCooldownSeconds: 60, // 60 detik
  maxResends: 5,
} as const;

export const OTP_CHANNEL_LABELS: Record<OtpChannel, string> = {
  EMAIL: 'Email',
  SMS: 'SMS/WhatsApp',
  WHATSAPP: 'WhatsApp',
};

/** Nama aksi audit PB-26 (tanpa pernah mencatat kode OTP mentah). */
export const OTP_AUDIT_ACTIONS = {
  issued: 'auth.otp.issued',
  deliveryFailed: 'auth.otp.delivery_failed',
  verified: 'auth.otp.verified',
  verifyFailed: 'auth.otp.verify_failed',
  locked: 'auth.otp.locked',
} as const;

/** Microcopy baku Bahasa Indonesia (sapaan "Anda") sesuai wf26 & mo26. */
export const OTP_COPY = {
  shellHeading: 'Satu langkah lagi',
  shellDescription: 'Verifikasi kontak Anda agar akun dapat diaktifkan dengan aman.',
  shellBullets: [
    'Kode hanya dikirim ke kontak Anda',
    'Kode berlaku singkat dan hanya sekali pakai',
    'Ini bukan verifikasi identitas (KYC)',
  ] as const,

  pageTitle: 'Verifikasi Kontak Anda',
  channelLabel: 'Kirim lewat',
  codeLabel: 'Kode OTP',
  verifyButton: 'Verifikasi',
  verifyingButton: 'Memverifikasi...',
  resendButton: 'Kirim Ulang Kode',
  resendingButton: 'Mengirim...',
  retryButton: 'Coba Lagi',
  helpButton: 'Hubungi Bantuan',
  continueButton: 'Lanjutkan',
  backToRegisterButton: 'Ke Pendaftaran',

  sendingInitial: 'Mengirim kode...',
  codeFormatError: 'Masukkan 6 digit kode OTP.',
  successTitle: 'Kontak berhasil diverifikasi',
  successSubtitle: 'Lanjutkan ke tahap berikutnya.',
  resendSuccessTemplate: (maskedDestination: string) =>
    `Kode baru telah dikirim ke ${maskedDestination}. Kode sebelumnya tidak berlaku lagi.`,
  sentSubtitlePrefix: 'Kami mengirim kode 6 digit ke',

  // Alternative & Error Flows A1..A9
  a1WrongCode: (remainingAttempts: number) =>
    `Kode tidak sesuai. Periksa kembali kode Anda. Sisa percobaan: ${remainingAttempts}.`,
  a2Expired: 'Kode sudah kedaluwarsa. Silakan kirim ulang kode baru.',
  a3SupersededOrUsed: 'Kode ini sudah tidak berlaku. Silakan minta kode baru.',
  a4ResendLimit: 'Batas pengiriman ulang tercapai. Silakan coba lagi nanti atau hubungi bantuan.',
  a4CooldownPrefix: 'Tersedia dalam',
  a4ReadyToResend: 'Anda dapat meminta kode baru.',
  a5LockedPrefix: 'Percobaan terlalu banyak. Kode dinonaktifkan. Kirim ulang kode setelah',
  a5LockedGeneric: 'Percobaan terlalu banyak. Kode dinonaktifkan. Silakan kirim ulang kode baru setelah jeda berakhir.',
  a6ProviderFailed: (alternateLabels: string[]) =>
    alternateLabels.length > 0
      ? `Kode belum dapat dikirim. Silakan coba lagi atau gunakan kanal lain: ${alternateLabels.join(', ')}.`
      : 'Kode belum dapat dikirim. Silakan coba lagi beberapa saat lagi.',
  a7NoChannelAvailable:
    'Verifikasi belum dapat dikirim saat ini. Silakan coba lagi nanti atau hubungi bantuan.',
  a8InvalidSessionTitle: 'Sesi pendaftaran tidak valid',
  a8InvalidSessionMessage: 'Sesi pendaftaran tidak valid. Silakan ulangi pendaftaran.',
  a9UnverifiedWarning: 'Kontak Anda belum terverifikasi. Masukkan kode OTP untuk melanjutkan.',

  simulationBanner: 'Mode simulasi: kode uji hanya tampil di lingkungan pengembangan.',
  prototypeOtpInstruction:
    'Petunjuk Sandbox: Masukkan 6 digit kode verifikasi sandbox untuk mengaktifkan kontak akun Anda.',
  verificationScopeNote: 'Langkah ini hanya memverifikasi kepemilikan kontak Anda.',
  codeDeactivated: 'Kode dinonaktifkan.',
  codeExpiredShort: 'Kode sudah tidak berlaku.',
} as const;

/** Menyamarkan email menjadi format aman, contoh: b***@email.com. */
export function maskEmailForOtp(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return '***';
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  if (!domain) return '***';
  const prefix = local.slice(0, Math.min(1, local.length));
  return `${prefix}***@${domain}`;
}

/** Menyamarkan nomor ponsel menjadi format aman, contoh: +62 812-****-3456. */
export function maskPhoneForOtp(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, '');
  if (digits.length < 7) return '+62 ****';
  const tail = digits.slice(-4);
  if (digits.startsWith('62') && digits.length >= 10) {
    const carrier = digits.slice(2, 5);
    return `+62 ${carrier}-****-${tail}`;
  }
  const head = digits.slice(0, 3);
  return `+${head} ****-${tail}`;
}
