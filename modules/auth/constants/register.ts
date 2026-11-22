import type { AccountStatus, AccountType, ConsentDocumentType } from '../types/register';

/** Microcopy validasi & status, sesuai wf4-register.md (State & Validasi SA). */
export const REGISTER_MESSAGES = {
  accountTypeRequired: 'Pilih salah satu jenis akun.',
  fullNameRequired: 'Nama lengkap wajib diisi.',
  phoneRequired: 'Nomor ponsel wajib diisi.',
  phoneFormat: 'Format nomor ponsel belum sesuai. Contoh: 0812 3456 7890',
  emailRequired: 'Email wajib diisi.',
  emailFormat: 'Format email belum sesuai. Contoh: nama@perusahaan.com',
  passwordRequired: 'Kata sandi wajib diisi.',
  passwordWeak:
    'Kata sandi belum memenuhi syarat. Gunakan minimal 8 karakter dengan huruf dan angka.',
  companyRequired: 'Nama perusahaan wajib diisi.',
  jobTitleRequired: 'Jabatan wajib diisi.',
  termsRequired: 'Anda perlu menyetujui Syarat Penggunaan Orca untuk melanjutkan.',
  privacyRequired: 'Anda perlu membaca Pemberitahuan Privasi untuk melanjutkan.',
  fieldTooLong: 'Isian terlalu panjang.',
} as const;

/** Dokumen persetujuan wajib yang ditampilkan dan dicatat pada registration_consents. */
export const CONSENT_DOCUMENTS: ReadonlyArray<{
  type: ConsentDocumentType;
  version: string;
  label: string;
  href: string;
}> = [
  {
    type: 'terms_of_use',
    version: '2026-11-v1',
    label: 'Syarat Penggunaan Orca',
    href: '/syarat-penggunaan',
  },
  {
    type: 'privacy_notice',
    version: '2026-11-v1',
    label: 'Pemberitahuan Privasi',
    href: '/pemberitahuan-privasi',
  },
];

/** Status awal hasil pendaftaran (PB-04). */
export const INITIAL_STATUS = {
  account: 'pending_verification',
  employeeMembership: 'pending_verification',
  individualService: 'pending_completion',
  companyRequest: 'pending_verification',
} as const satisfies Record<string, string>;

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  pending_verification: 'Menunggu Verifikasi',
  active: 'Aktif',
  disabled: 'Nonaktif',
};

/** Pesan konfirmasi & langkah berikutnya per jenis akun. */
export const REGISTER_SUCCESS_COPY: Record<AccountType, { title: string; body: string }> = {
  employee: {
    title: 'Akun dibuat',
    body: 'Langkah berikutnya: verifikasi keanggotaan Anda dengan kode undangan.',
  },
  company_admin: {
    title: 'Pengajuan diterima',
    body: 'Data perusahaan Anda akan diperiksa terlebih dahulu.',
  },
  individual: {
    title: 'Akun dibuat',
    body: 'Langkah berikutnya: lengkapi persyaratan layanan Customer Individu.',
  },
};

/** Banner error dari server (A2, E3, E4). */
export const REGISTER_ALERTS = {
  EMAIL_TAKEN: {
    title: 'Email tidak dapat digunakan',
    body: 'Email ini tidak dapat digunakan untuk mendaftar. Masuk ke akun Anda atau hubungi bantuan.',
  },
  SERVICE_UNAVAILABLE: {
    title: 'Layanan sedang terganggu',
    body: 'Pendaftaran belum dapat diproses karena layanan sedang terganggu. Silakan coba lagi.',
  },
  SAVE_FAILED: {
    title: 'Pendaftaran belum berhasil',
    body: 'Pendaftaran belum berhasil disimpan. Data Anda belum tercatat, silakan coba lagi.',
  },
} as const;

export const LOGIN_PATH = '/login';
