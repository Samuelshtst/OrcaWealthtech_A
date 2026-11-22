import type {
  CustomerAffiliationType,
  CustomerServiceAccessTier,
  CustomerServiceScopeKey,
  CustomerServiceStatus,
  IndividuFormValues,
} from '../types/individu';
import type { AccountStatus } from '../types/register';

export const INDIVIDU_INITIAL_STATUS = {
  account: 'pending_verification' as AccountStatus,
  serviceStatus: 'pending_completion' as CustomerServiceStatus,
  affiliationType: 'independent' as CustomerAffiliationType,
  serviceAccessTier: 'individual_standard' as CustomerServiceAccessTier,
} as const;

export const INDIVIDU_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const INDIVIDU_PHONE_REGEX = /^(\+62|62|0)8[0-9]{8,12}$/;
export const INDIVIDU_PASSWORD_MIN_LENGTH = 8;
export const INDIVIDU_BCRYPT_MAX_BYTES = 72;

export const INDIVIDU_INITIAL_VALUES: IndividuFormValues = {
  fullName: '',
  email: '',
  phoneNumber: '',
  password: '',
  agreedToTerms: false,
};

export const INDIVIDU_MESSAGES = {
  required: 'Kolom ini wajib diisi.',
  emptyFormBanner: 'Lengkapi seluruh kolom bertanda * untuk membuat akun.',
  emailFormat: 'Format email belum sesuai. Contoh: nama@email.com',
  phoneFormat: 'Format nomor belum sesuai. Contoh: 081234567890',
  passwordMin: 'Kata sandi minimal 8 karakter.',
  passwordTooLong: 'Kata sandi melebihi batas panjang maksimum.',
  fieldTooLong: 'Jumlah karakter melebihi batas maksimum.',
  agreementRequired:
    'Centang persetujuan Ketentuan Layanan dan Kebijakan Privasi untuk melanjutkan.',
  emailTakenInline: 'Email ini sudah terdaftar.',
  emailTakenBanner:
    'Email ini sudah terdaftar. Masuk ke akun Anda atau gunakan email lain.',
  serviceUnavailable:
    'Layanan sedang mengalami gangguan. Akun Anda belum dibuat. Silakan coba lagi.',
  noCompanyCodeInfo:
    'Kode perusahaan tidak diperlukan untuk akun Customer Individu.',
  limitedServiceInfo:
    'Beberapa layanan hanya tersedia lewat perusahaan mitra atau partner berizin.',
  agreementLabel:
    'Saya menyetujui Ketentuan Layanan dan Kebijakan Privasi, serta memahami batasan layanan Customer Individu.',
  successHeading: 'Akun Berhasil Dibuat',
  successMessage:
    'Akun Customer Individu Anda berhasil dibuat. Masuk untuk melihat layanan yang tersedia bagi Anda.',
  restrictedHeading: 'Layanan Dibatasi',
  restrictedMessage:
    'Layanan ini hanya tersedia melalui perusahaan mitra atau partner berizin dan belum dapat diakses oleh akun Customer Individu.',
  individualCatalogAllowed:
    'Informasi layanan dasar tersedia untuk akun Customer Individu.',
  leaveModalTitle: 'Keluar dari pendaftaran?',
  leaveModalDescription:
    'Data yang sudah Anda isi belum disimpan dan akan hilang.',
  leaveConfirmText: 'Ya, Keluar',
  leaveCancelText: 'Tetap di Sini',
} as const;

/**
 * Matriks kebijakan akses layanan untuk akun Customer Individu (AC-03 / EF-04).
 */
export const INDIVIDUAL_SERVICE_ACCESS_MAP: Record<
  CustomerServiceScopeKey,
  {
    allowIndividual: boolean;
    title: string;
    allowedMessage: string;
    deniedMessage: string;
  }
> = {
  individual_catalog: {
    allowIndividual: true,
    title: 'Informasi Layanan Individu',
    allowedMessage: INDIVIDU_MESSAGES.individualCatalogAllowed,
    deniedMessage: INDIVIDU_MESSAGES.restrictedMessage,
  },
  partner_payroll_benefit: {
    allowIndividual: false,
    title: INDIVIDU_MESSAGES.restrictedHeading,
    allowedMessage: INDIVIDU_MESSAGES.individualCatalogAllowed,
    deniedMessage: INDIVIDU_MESSAGES.restrictedMessage,
  },
};
