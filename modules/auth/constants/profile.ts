import type { AccountStatus, AccountType } from '../types/register';

export const PROFILE_PATH = '/profil';

/** Masa berlaku permintaan verifikasi perubahan email (24 jam). */
export const EMAIL_CHANGE_TTL_MS = 24 * 60 * 60 * 1000;

export const PROFILE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PROFILE_PHONE_REGEX = /^(\+62|62|0)8[0-9]{8,12}$/;

/** Microcopy baku Bahasa Indonesia sesuai wf9-profil-dan-pengaturan-akun.md & mo9-profil-dan-pengaturan-akun.html. */
export const PROFILE_MESSAGES = {
  // Heading & subjudul
  viewTitle: 'Profil Saya',
  viewSubtitle: 'Data akun Anda ditampilkan sesuai peran.',
  editTitle: 'Edit Profil',
  editSubtitle: 'Ubah data yang diizinkan, lalu simpan.',
  accountInfoHeading: 'Informasi Akun',
  accountSettingsHeading: 'Pengaturan Akun',
  roleSectionEmployee: 'Keanggotaan Karyawan',
  roleSectionCompany: 'Informasi Perusahaan',
  roleSectionIndividual: 'Layanan Customer Individu',

  // Tombol & aksi
  editButton: 'Edit Profil',
  saveButton: 'Simpan Perubahan',
  savingButton: 'Menyimpan...',
  cancelButton: 'Batal',
  retryButton: 'Coba Lagi',
  reloadButton: 'Muat Ulang',
  loginButton: 'Masuk',
  backToProfileButton: 'Kembali ke Profil Saya',
  cancelPendingEmailButton: 'Batalkan Pengajuan',

  // State & helper
  loadingProfile: 'Memuat profil Anda...',
  emptyOptionalField: 'Belum diisi. Lengkapi lewat Edit Profil.',
  emptyUnlinkedCompany: 'Belum terhubung ke perusahaan mitra.',
  lockedFieldHint: 'Data ini tidak dapat diubah.',
  companyLockedHint: 'Pengelolaan data organisasi dilakukan melalui menu Pengelolaan Organisasi.',
  emailVerificationBadge: 'Perlu verifikasi',
  emailVerificationHelper: 'Perubahan email tidak langsung berlaku sebelum diverifikasi.',
  pendingVerificationBadge: 'Menunggu Verifikasi',
  pendingEmailPrefix: 'Permintaan perubahan:',

  // AF-01..AF-03
  ownProfileInfoNote: 'Anda hanya dapat melihat dan mengubah profil Anda sendiri.',
  updateSuccess: 'Profil berhasil diperbarui.',
  verificationPendingBanner:
    'Perubahan Anda menunggu verifikasi. Data profil aktif belum berubah sampai verifikasi berhasil.',
  pendingEmailCancelled: 'Pengajuan perubahan email telah dibatalkan.',

  // EF-01..EF-05
  sessionExpiredTitle: 'Sesi Berakhir',
  sessionExpiredMessage: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  loadFailedTitle: 'Profil Tidak Dapat Dimuat',
  loadFailedMessage: 'Profil belum dapat dimuat. Periksa koneksi Anda, lalu coba lagi.',
  accessDeniedTitle: 'Akses Ditolak',
  accessDeniedMessage:
    'Anda tidak memiliki akses ke profil ini. Anda hanya dapat melihat profil milik Anda sendiri.',
  saveFailedMessage:
    'Perubahan belum tersimpan karena gangguan layanan. Silakan coba lagi.',

  // Validasi inline (EF-03)
  required: 'Kolom ini wajib diisi.',
  phoneFormat: 'Format belum sesuai. Contoh nomor: 081234567890.',
  emailFormat: 'Format email belum sesuai. Contoh: nama@email.com',
  emailTaken: 'Email ini sudah digunakan oleh akun lain. Silakan gunakan email yang berbeda.',
  fieldTooLong: 'Teks terlalu panjang. Mohon ringkas isian Anda.',
} as const;

export const ACCOUNT_TYPE_DISPLAY_LABELS: Record<AccountType, string> = {
  employee: 'Karyawan',
  company_admin: 'Admin Perusahaan',
  individual: 'Customer Individu',
};

export const ACCOUNT_STATUS_DISPLAY: Record<
  AccountStatus,
  { label: string; variant: 'success' | 'warning' | 'error' }
> = {
  active: { label: 'Aktif', variant: 'success' },
  pending_verification: { label: 'Menunggu Verifikasi', variant: 'warning' },
  disabled: { label: 'Dinonaktifkan', variant: 'error' },
};

export function getMembershipStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'active':
      return 'Aktif';
    case 'pending_verification':
      return 'Menunggu Verifikasi';
    case 'rejected':
      return 'Ditolak';
    case 'inactive':
      return 'Tidak Aktif';
    default:
      return 'Menunggu Verifikasi';
  }
}

export function getCompanyRegistrationStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'verified':
    case 'approved':
      return 'Terverifikasi';
    case 'pending_verification':
      return 'Menunggu Verifikasi';
    case 'rejected':
      return 'Ditolak';
    default:
      return 'Belum Diajukan';
  }
}

export function getCompanyProgramStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'active':
      return 'Aktif';
    case 'pending_activation':
      return 'Menunggu Aktivasi';
    case 'suspended':
      return 'Ditangguhkan';
    default:
      return 'Belum Tersedia';
  }
}

export function getIndividualServiceStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'active':
      return 'Aktif';
    case 'pending_completion':
      return 'Menunggu Kelengkapan';
    case 'restricted':
      return 'Dibatasi';
    default:
      return 'Aktif';
  }
}

export function getIndividualAffiliationLabel(affiliation: string | null | undefined): string {
  if (affiliation === 'independent' || !affiliation) {
    return 'Mandiri (Tanpa Afiliasi Perusahaan)';
  }
  return affiliation;
}

export function getIndividualTierLabel(tier: string | null | undefined): string {
  if (tier === 'individual_standard' || !tier) {
    return 'Layanan Individu Standar';
  }
  return tier;
}
