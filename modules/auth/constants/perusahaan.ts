import type {
  CompanyProgramStatus,
  CompanyRegistrationStatus,
  PerusahaanFormValues,
} from '../types/perusahaan';

export const PERUSAHAAN_INITIAL_STATUS = {
  registration: 'pending_verification' as CompanyRegistrationStatus,
  program: 'pending_activation' as CompanyProgramStatus,
} as const;

export const PERUSAHAAN_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PERUSAHAAN_PHONE_REGEX = /^(\+62|62|0)8[0-9]{8,12}$/;
export const PERUSAHAAN_REG_NUMBER_REGEX = /^[A-Za-z0-9./ -]{3,64}$/;

export const PERUSAHAAN_INITIAL_VALUES: PerusahaanFormValues = {
  legalName: '',
  registrationNumber: '',
  businessAddress: '',
  companyEmail: '',
  contactName: '',
  contactPhone: '',
  authorizedAgreement: false,
};

export const PERUSAHAAN_MESSAGES = {
  required: 'Kolom ini wajib diisi.',
  emptyFormBanner:
    'Lengkapi seluruh kolom bertanda * sebelum mengajukan pendaftaran.',
  emailFormat: 'Format email belum sesuai. Contoh: nama@perusahaan.co.id',
  phoneFormat: 'Format nomor telepon belum sesuai. Contoh: 081234567890',
  regNumberFormat:
    'Nomor registrasi badan usaha minimal 3 karakter alfanumerik.',
  fieldTooLong: 'Jumlah karakter melebihi batas maksimum.',
  agreementRequired: 'Centang pernyataan persetujuan untuk melanjutkan.',
  emailAlreadyUsedInline: 'Email perusahaan sudah digunakan.',
  emailAlreadyUsedBanner:
    'Email perusahaan sudah digunakan. Periksa kembali email Anda atau hubungi pihak berwenang di perusahaan Anda.',
  serviceUnavailable:
    'Layanan sedang mengalami gangguan. Pengajuan Anda belum tersimpan. Silakan coba lagi.',
  successHeading: 'Pengajuan Diterima',
  successBadge: 'Menunggu Verifikasi',
  successMessage:
    'Pengajuan perusahaan Anda telah diterima dan sedang menunggu verifikasi. Kami akan menghubungi Anda setelah peninjauan.',
  infoReviewNotice: 'Pengajuan Anda akan ditinjau sebelum program aktif.',
  infoProgramActiveNotice:
    'Program perusahaan baru aktif setelah verifikasi selesai.',
  leaveModalTitle: 'Keluar dari pendaftaran?',
  leaveModalDescription:
    'Data yang sudah Anda isi belum disimpan dan akan hilang.',
  leaveConfirmText: 'Ya, Keluar',
  leaveCancelText: 'Tetap di Sini',
} as const;
