import type {
  InvitationEffectiveStatus,
  ParticipantMembershipStatus,
} from '../types/participant-management';

export const PARTICIPANTS_PATH = '/peserta';

export const INVITATION_EXPIRY_DAY_OPTIONS = [7, 14, 30, 60, 90] as const;
export const DEFAULT_INVITATION_EXPIRY_DAYS = 30;
export const DEFAULT_INVITATION_MAX_USES = 50;
export const MAX_INVITATION_USES = 10000;

export const PROGRAM_AUDIT_ACTIONS = {
  INVITATION_CREATED: 'company.invitation.created',
  INVITATION_RESENT: 'company.invitation.resent',
  INVITATION_REVOKED: 'company.invitation.revoked',
  PARTICIPANT_DEACTIVATED: 'company.participant.deactivated',
} as const;

export const PARTICIPANT_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const EMPLOYEE_NUMBER_REGEX = /^[A-Za-z0-9._/-]+$/;

export const INVITATION_STATUS_LABELS: Record<InvitationEffectiveStatus, string> = {
  active: 'Aktif',
  expired: 'Kedaluwarsa',
  revoked: 'Dicabut',
  limit_reached: 'Batas Tercapai',
  delivery_failed: 'Gagal Terkirim',
};

export const PARTICIPANT_STATUS_LABELS: Record<ParticipantMembershipStatus, string> = {
  active: 'Aktif',
  pending_verification: 'Menunggu Verifikasi',
  inactive: 'Nonaktif',
  rejected: 'Ditolak',
  unavailable: 'Tidak tersedia',
};

export const PARTICIPANT_COPY = {
  pageTitle: 'Undangan dan Peserta',
  pageSubtitle: 'Kelola undangan dan pantau peserta karyawan.',
  tabInvitations: 'Undangan',
  tabParticipants: 'Peserta',
  loadingText: 'Memuat undangan dan peserta...',
  summaryActiveInvitationsLabel: 'Undangan aktif',
  summaryTotalParticipantsLabel: 'Total peserta',

  invitationsHeading: 'Daftar Undangan',
  emptyInvitationsTitle: 'Belum ada undangan',
  emptyInvitationsBody:
    'Belum ada undangan. Buat undangan pertama untuk mengundang karyawan.',
  createInvitationButton: 'Buat Undangan',
  creatingInvitationButton: 'Membuat Undangan...',

  formTitle: 'Buat Undangan',
  formSubtitle: 'Atur masa berlaku dan batas penggunaan.',
  formExpiryLabel: 'Masa Berlaku',
  formExpiryPlaceholder: 'Pilih masa berlaku',
  formMaxUsesLabel: 'Batas Penggunaan',
  formMaxUsesPlaceholder: 'Contoh: 50',
  formTargetToggleLabel: 'Tujukan ke karyawan tertentu (opsional)',
  formTargetHelper:
    'Isi bila ingin mengirim undangan ke email karyawan spesifik dan mencegah duplikasi email aktif.',
  formEmailLabel: 'Email Karyawan',
  formEmailPlaceholder: 'nama@perusahaan.co.id',
  formNameLabel: 'Nama Karyawan',
  formNamePlaceholder: 'Contoh: Budi Santoso',
  formEmployeeNumberLabel: 'NIK / ID Karyawan',
  formEmployeeNumberPlaceholder: 'Contoh: EMP-2026-001',
  formDepartmentLabel: 'Divisi',
  formDepartmentPlaceholder: 'Contoh: Operasional',
  formJobPositionLabel: 'Jabatan',
  formJobPositionPlaceholder: 'Contoh: Staf Operasional',
  formOneTimeNotice: 'Kode undangan hanya tampil sekali setelah dibuat.',

  participantsHeading: 'Daftar Peserta',
  emptyParticipantsTitle: 'Belum ada peserta',
  emptyParticipantsBody:
    'Belum ada peserta. Peserta akan tampil setelah karyawan bergabung melalui undangan.',
  viewInvitationsCta: 'Lihat Undangan',
  privacyNotice: 'Saldo dan portofolio karyawan tidak ditampilkan.',

  codeDialogTitle: 'Kode Undangan',
  codeDialogHelper: 'Salin kode sekarang. Kode tidak akan ditampilkan lagi.',
  copyCodeButton: 'Salin Kode',
  copiedCodeButton: 'Tersalin',
  doneButton: 'Selesai',

  revokeModalTitle: 'Cabut undangan ini?',
  revokeModalDescription: 'Undangan tidak dapat digunakan lagi.',
  revokeModalCancel: 'Tetap Aktif',
  revokeModalConfirm: 'Ya, Cabut',
  revokingInvitationLabel: 'Mencabut...',

  deactivateModalTitle: 'Nonaktifkan peserta ini?',
  deactivateModalDescription:
    'Status keanggotaan peserta akan diubah menjadi Nonaktif. Data historis tidak dihapus.',
  deactivateModalCancel: 'Batal',
  deactivateModalConfirm: 'Ya, Nonaktifkan',
  deactivatingParticipantLabel: 'Menonaktifkan...',

  requiredFieldError: 'Kolom ini wajib diisi.',
  positiveNumberError: 'Masukkan angka lebih dari 0.',
  maxUsesExceededError: `Maksimal ${MAX_INVITATION_USES.toLocaleString('id-ID')} penggunaan per kode undangan.`,
  invalidExpiryError: 'Pilih masa berlaku undangan yang tersedia.',
  invalidEmailError: 'Format email karyawan tidak valid.',
  nameRequiredWithEmailError: 'Nama karyawan wajib diisi jika email karyawan dicantumkan.',
  invalidEmployeeNumberError:
    'NIK / ID karyawan hanya boleh berisi huruf, angka, titik, garis miring, atau tanda hubung.',
  validationSummary: 'Periksa kembali kolom yang masih perlu diperbaiki.',

  createSuccess:
    'Undangan berhasil dibuat. Salin kode sekarang; kode tidak akan ditampilkan lagi.',
  af03DeliveryFailed:
    'Undangan sudah dibuat, tetapi pengiriman belum berhasil. Kami belum dapat memastikan undangan diterima karyawan.',
  resendSuccess:
    'Undangan berhasil dikirim ulang dengan kode undangan baru. Salin kode sekarang bila diperlukan.',
  resendFailed:
    'Pengiriman ulang undangan belum berhasil. Silakan coba lagi beberapa saat lagi.',
  revokeSuccess: 'Undangan berhasil dicabut dan tidak dapat digunakan lagi.',
  deactivateSuccess: 'Status keanggotaan peserta berhasil dinonaktifkan.',

  duplicateActiveInvitationError:
    'Email karyawan ini sudah memiliki undangan aktif di organisasi Anda.',
  alreadyParticipantError:
    'Karyawan ini sudah menjadi peserta aktif atau menunggu verifikasi di organisasi Anda.',
  programInactiveError:
    'Program manfaat karyawan perusahaan sedang ditangguhkan sehingga undangan baru belum dapat diterbitkan.',
  invitationNotFoundError: 'Undangan tidak ditemukan pada organisasi Anda.',
  invitationAlreadyRevokedError: 'Undangan ini sudah dicabut sebelumnya.',
  invitationNotResendableError:
    'Undangan yang sudah kedaluwarsa, dicabut, atau mencapai batas penggunaan tidak dapat dikirim ulang.',
  participantNotFoundError: 'Data peserta tidak ditemukan pada organisasi Anda.',
  participantAlreadyInactiveError: 'Status keanggotaan peserta ini sudah Nonaktif.',

  af01SessionExpired: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  af02NonAdminForbidden:
    'Halaman ini hanya dapat dibuka oleh admin perusahaan aktif yang berwenang atas organisasi ini.',
  af04ExpiredOrRevokedHint:
    'Undangan ini sudah tidak berlaku. Buat undangan baru bila diperlukan.',
  af05LimitReachedHint: 'Batas penggunaan tercapai. Undangan tidak dapat digunakan lagi.',
  ef01ServiceError: 'Proses belum berhasil karena gangguan layanan. Silakan coba lagi.',
  ef02CrossOrgForbidden: 'Anda tidak memiliki akses ke undangan dan peserta organisasi ini.',
  ef03PartialParticipantData: 'Sebagian data peserta sementara tidak tersedia.',
} as const;

const SHORT_ID_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

/**
 * Format tanggal deterministik WIB (contoh: "30 Des 2026") sesuai wf13 & mo13.
 */
export function formatShortIdDate(isoOrDate: string | Date | null | undefined): string {
  if (!isoOrDate) return '-';
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return '-';

  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const day = wib.getUTCDate();
  const month = SHORT_ID_MONTHS[wib.getUTCMonth()];
  const year = wib.getUTCFullYear();
  return `${day} ${month} ${year}`;
}
