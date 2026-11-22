import type { KaryawanVerificationMethod } from '../types/karyawan';

export const KARYAWAN_IDENTIFIER_REGEX = /^[A-Za-z0-9-]{4,}$/;
export const KARYAWAN_INVITE_CODE_REGEX = /^[A-Za-z0-9-]{6,}$/;

export const KARYAWAN_METHOD_TABS = [
  {
    id: 'company_identifier' as KaryawanVerificationMethod,
    label: 'Identitas Perusahaan',
    placeholder: 'Contoh: ID perusahaan dari HR Anda',
    helpText: 'Masukkan identitas perusahaan sesuai informasi dari HR Anda.',
    minLen: 4,
  },
  {
    id: 'invite_code' as KaryawanVerificationMethod,
    label: 'Kode Undangan',
    placeholder: 'Masukkan kode undangan',
    helpText: 'Masukkan kode undangan yang Anda terima dari HR.',
    minLen: 6,
  },
] as const;

export const KARYAWAN_MESSAGES = {
  required: 'Kolom ini wajib diisi.',
  invalidFormat: 'Format tidak sesuai. Periksa kembali penulisan Anda.',
  notFound:
    'Identitas perusahaan atau kode undangan tidak ditemukan. Periksa kembali, lalu coba lagi.',
  invitationInvalid:
    'Undangan sudah kedaluwarsa, dicabut, atau mencapai batas penggunaan. Hubungi perusahaan Anda untuk memperoleh undangan yang valid.',
  programInactive:
    'Program perusahaan Anda belum aktif, sehingga keanggotaan belum dapat dibuat.',
  alreadyLinkedSame:
    'Akun Anda sudah terhubung dengan perusahaan ini. Status keanggotaan: Aktif.',
  alreadyLinkedOther:
    'Akun Anda sudah terhubung dengan perusahaan lain, sehingga permintaan ini tidak dapat diproses.',
  serviceUnavailable:
    'Layanan sedang mengalami gangguan. Data Anda belum tersimpan. Silakan coba lagi.',
  success:
    'Akun Anda berhasil terhubung ke perusahaan. Status keanggotaan: Aktif.',
} as const;
