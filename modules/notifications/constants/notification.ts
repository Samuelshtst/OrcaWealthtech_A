import type {
  NotificationCategory,
  NotificationClassification,
  NotificationSourceFeature,
} from '../types/notification';

export const NOTIFICATIONS_PATH = '/notifikasi';

export function buildNotificationDetailPath(notificationId: string): string {
  return `${NOTIFICATIONS_PATH}/${encodeURIComponent(notificationId)}`;
}

export const DEFAULT_EXTERNAL_SAFE_BODY =
  'Ada pembaruan di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya.';

export const NOTIFICATION_CATEGORY_META: Record<
  NotificationCategory,
  { label: string; shortLabel: string; description: string }
> = {
  ALL: {
    label: 'Semua Kategori',
    shortLabel: 'Semua',
    description: 'Seluruh pemberitahuan akun dan program Anda.',
  },
  INVITATION: {
    label: 'Undangan',
    shortLabel: 'Undangan',
    description: 'Undangan peserta program dan admin perusahaan.',
  },
  INSTRUCTION: {
    label: 'Instruksi',
    shortLabel: 'Instruksi',
    description: 'Pembuatan, perubahan, jeda, atau pembatalan Orca Stream.',
  },
  TRANSACTION: {
    label: 'Transaksi',
    shortLabel: 'Transaksi',
    description: 'Pembaruan status transaksi investasi berhasil, tertunda, atau gagal.',
  },
  SECURITY: {
    label: 'Keamanan',
    shortLabel: 'Keamanan',
    description: 'Aktivitas login, perubahan kata sandi, email, dan sesi akun.',
  },
  PROGRAM_OTHER: {
    label: 'Program & Lainnya',
    shortLabel: 'Program',
    description: 'Status program, persetujuan, pengingat Orca Sonar, dan info sistem.',
  },
};

export const NOTIFICATION_CATEGORY_ORDER: ReadonlyArray<NotificationCategory> = [
  'ALL',
  'INVITATION',
  'INSTRUCTION',
  'TRANSACTION',
  'SECURITY',
  'PROGRAM_OTHER',
];

export const NOTIFICATION_EVENT_TYPES = {
  // Undangan (PB-12 / PB-13)
  PARTICIPANT_INVITED: 'invitation.participant_invited',
  COMPANY_ADMIN_INVITED: 'invitation.company_admin_invited',
  COMPANY_ADMIN_ACCEPTED: 'invitation.company_admin_accepted',
  INVITATION_REVOKED: 'invitation.revoked',

  // Perubahan Instruksi (PB-17 / PB-18)
  INSTRUCTION_CREATED: 'instruction.created',
  INSTRUCTION_UPDATED: 'instruction.updated',
  INSTRUCTION_PAUSED: 'instruction.paused',
  INSTRUCTION_RESUMED: 'instruction.resumed',
  INSTRUCTION_CANCELED: 'instruction.canceled',

  // Transaksi Berhasil / Gagal / Tertunda (PB-19)
  TRANSACTION_CONFIRMED: 'transaction.confirmed',
  TRANSACTION_FAILED: 'transaction.failed',
  TRANSACTION_DELAYED: 'transaction.delayed',

  // Aktivitas Keamanan & Verifikasi (PB-02 / PB-03 / PB-09 / PB-25 / PB-26 / PB-27)
  SECURITY_LOGIN_ALERT: 'security.login_alert',
  SECURITY_PASSWORD_CHANGED: 'security.password_changed',
  SECURITY_EMAIL_CHANGE_REQUESTED: 'security.email_change_requested',
  SECURITY_SESSION_REVOKED: 'security.session_revoked',
  AUTH_OTP_VERIFIED: 'auth.otp.verified',
  KYC_SUBMITTED: 'kyc.submitted',
  KYC_PENDING: 'kyc.pending',
  KYC_APPROVED: 'kyc.approved',
  KYC_NEEDS_CORRECTION: 'kyc.needs_correction',
  KYC_REJECTED: 'kyc.rejected',

  // Program / Persetujuan / Edukasi (PB-14 / PB-16 / PB-22)
  PROGRAM_STATUS_UPDATED: 'program.status_updated',
  CONSENT_RECORDED: 'consent.recorded',
  SONAR_BEHAVIORAL_REMINDER: 'sonar.behavioral_reminder',

  // Akun Investor (PB-28) & Pemesanan Produk Investasi (PB-29)
  INVESTOR_ACCOUNT_REQUESTED: 'investor_account.requested',
  INVESTOR_ACCOUNT_ACTIVE: 'investor_account.active',
  INVESTOR_ACCOUNT_NEEDS_ACTION: 'investor_account.needs_action',
  INVESTOR_ACCOUNT_REJECTED: 'investor_account.rejected',
  INVESTMENT_ORDER_CREATED: 'transaction.order_created',

  // Siklus Investasi Payroll (PB-32) & Penyelesaian Dana Payroll (PB-33)
  PAYROLL_CYCLE_CONFIRMED: 'payroll.cycle_confirmed',
  PAYROLL_CYCLE_FAILED: 'payroll.cycle_failed',
  PAYROLL_SETTLEMENT_SETTLED: 'transaction.payroll_settled',
  PAYROLL_SETTLEMENT_NEEDS_REVIEW: 'transaction.payroll_needs_review',
  PAYROLL_SETTLEMENT_FAILED: 'transaction.payroll_failed',

  // Penanganan Transaksi Gagal, Refund, & Rekonsiliasi (PB-35)
  TRANSACTION_INCIDENT_RECORDED: 'transaction.incident_recorded',
  TRANSACTION_RETRY_PROCESSED: 'transaction.retry_processed',
  TRANSACTION_REFUND_UPDATED: 'transaction.refund_updated',
  RECONCILIATION_RESOLVED: 'transaction.reconciliation_resolved',
} as const;

export const NOTIFICATION_AUDIT_ACTIONS = {
  INVALID_EVENT_REJECTED: 'notifications.event.rejected',
  RECIPIENT_DENIED: 'notifications.recipient.denied',
  DETAIL_ACCESS_DENIED: 'notifications.detail.access_denied',
  OWNERSHIP_VIOLATION: 'notifications.ownership.denied',
  PREFERENCE_UPDATED: 'notifications.preference.updated',
} as const;

/**
 * Klasifikasi default per jenis sumber apabila pemanggil tidak menentukan secara eksplisit.
 * Notifikasi keamanan, undangan, instruksi, dan transaksi bersifat ESSENTIAL agar
 * pengguna selalu menerima pembaruan penting akun sesuai kebijakan PB-24.
 */
export const DEFAULT_CLASSIFICATION_BY_SOURCE: Record<
  NotificationSourceFeature,
  NotificationClassification
> = {
  AUTH_SECURITY: 'ESSENTIAL',
  ORGANIZATION: 'ESSENTIAL',
  HRIS_SANDBOX: 'ESSENTIAL',
  INVESTMENT_CONSENT: 'ESSENTIAL',
  ORCA_STREAM: 'ESSENTIAL',
  TRANSACTION_STATUS: 'ESSENTIAL',
  PORTFOLIO: 'NON_ESSENTIAL',
  ORCA_SONAR: 'NON_ESSENTIAL',
  SYSTEM: 'ESSENTIAL',
};

/**
 * Microcopy baku Bahasa Indonesia (sapaan "Anda") selaras wf24 & mo24.
 */
export const NOTIFICATION_COPY = {
  pageTitle: 'Pusat Pemberitahuan',
  pageSubtitle: 'Pantau perubahan penting akun Anda.',
  pageSubtitleDesktop: 'Pantau perubahan penting akun dan program sesuai peran Anda.',

  tabAll: 'Semua',
  tabUnread: 'Belum Dibaca',
  markAllReadLabel: 'Tandai Semua Dibaca',
  markAllReadLoading: 'Memperbarui...',
  markOneReadLabel: 'Tandai dibaca',
  openDetailLabel: 'Buka detail',
  openingDetailLabel: 'Membuka detail...',
  viewAllLabel: 'Lihat Semua Notifikasi',

  loadingMessage: 'Memuat notifikasi...',
  emptyAllTitle: 'Belum ada notifikasi',
  emptyAllDescription:
    'Pembaruan penting akun dan program Anda akan muncul di sini.',
  emptyAllCta: 'Kembali ke Dashboard',
  emptyUnreadTitle: 'Semua notifikasi sudah Anda baca.',
  emptyUnreadCta: 'Lihat Semua Notifikasi',
  emptyCategoryTitle: 'Belum ada notifikasi pada kategori ini.',
  emptyCategoryDescription:
    'Coba pilih kategori lain atau lihat seluruh pemberitahuan Anda.',

  preferenceTitle: 'Preferensi Notifikasi',
  preferenceToggleLabel: 'Notifikasi non-esensial',
  preferenceEssentialNote: 'Notifikasi penting tetap diterima.',
  preferencePrivacyNote:
    'Detail finansial hanya dibuka di dalam aplikasi setelah Anda masuk.',
  preferenceSavedToast:
    'Preferensi tersimpan. Notifikasi penting tetap Anda terima.',
  preferenceDisabledNote:
    'Notifikasi non-esensial tidak akan dikirim kepada Anda. Notifikasi penting tetap diterima.',
  preferenceSaveFailed:
    'Preferensi belum tersimpan. Periksa koneksi Anda, lalu coba lagi.',

  retryLabel: 'Coba Lagi',
  backToNotificationsLabel: 'Kembali ke Pusat Pemberitahuan',
  loginCtaLabel: 'Masuk ke Akun',

  // Alternative & Error Flows (wf24 / mo24)
  sessionExpiredTitle: 'Sesi berakhir',
  sessionExpiredMessage: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  externalDeliveryFailedBanner:
    'Pengiriman ke kanal lain belum berhasil. Notifikasi tetap dapat Anda baca di sini.',
  detailUnavailableTitle: 'Detail tidak tersedia',
  detailUnavailableMessage: 'Detail ini sudah tidak tersedia.',
  accessDeniedTitle: 'Akses ditolak',
  accessDeniedMessage: 'Anda tidak lagi memiliki akses ke halaman ini.',
  loadFailedMessage:
    'Pusat pemberitahuan belum dapat dimuat. Periksa koneksi Anda, lalu coba lagi.',
  notOwnerTitle: 'Notifikasi tidak dapat dibuka',
  notOwnerMessage: 'Notifikasi ini tidak dapat dibuka dari akun Anda.',
  readStatusLegend: 'Catatan: titik toska belum dibaca, lingkaran abu-abu sudah dibaca.',
} as const;
