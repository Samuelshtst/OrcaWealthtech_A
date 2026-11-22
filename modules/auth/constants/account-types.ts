import { Briefcase, Building2, UserCheck, type LucideIcon } from 'lucide-react';
import type { AccountType } from '../types/register';

export interface AccountTypeOption {
  value: AccountType;
  label: string;
  description: string;
  subtitle: string;
  requirement: string;
  redirectNotice: string;
  targetPath: string;
  cta: string;
  loadingText: string;
  icon: LucideIcon;
}

export const ACCOUNT_TYPE_ERRORS = {
  REQUIRED: 'Pilih salah satu jenis akun untuk melanjutkan.',
  INVALID_OPTION: 'Pilihan jenis akun tidak valid. Silakan pilih ulang salah satu dari tiga jenis akun.',
  FAILED_TO_LOAD: 'Informasi jenis akun belum dapat dimuat. Periksa koneksi Anda, lalu coba lagi.',
} as const;

/** Pilihan jenis akun lengkap (PB-04 & PB-05 / mo5-pemilihan-dan-validasi-jenis-akun.html). */
export const ACCOUNT_TYPE_OPTIONS: ReadonlyArray<AccountTypeOption> = [
  {
    value: 'employee',
    label: 'Karyawan',
    description: 'Untuk karyawan perusahaan mitra yang mengikuti program investasi potong gaji.',
    subtitle: 'Lengkapi data dasar Anda untuk memulai.',
    requirement: 'Identitas perusahaan atau kode undangan dari HR.',
    redirectNotice: 'Mengarahkan Anda ke pendaftaran karyawan...',
    targetPath: '/daftar/karyawan',
    cta: 'Buat Akun',
    loadingText: 'Memproses...',
    icon: Briefcase,
  },
  {
    value: 'company_admin',
    label: 'Perusahaan',
    description: 'Untuk perwakilan perusahaan (HR) yang mendaftarkan badan usaha dan mengelola program karyawan.',
    subtitle: 'Isi data perwakilan dan informasi awal perusahaan Anda.',
    requirement: 'Data badan usaha dan kontak perwakilan resmi.',
    redirectNotice: 'Mengarahkan Anda ke pendaftaran perusahaan...',
    targetPath: '/daftar/perusahaan',
    cta: 'Ajukan Pendaftaran',
    loadingText: 'Mengirim Pengajuan...',
    icon: Building2,
  },
  {
    value: 'individual',
    label: 'Customer Individu',
    description: 'Untuk pekerja mandiri yang berinvestasi pribadi tanpa kantor.',
    subtitle: 'Lengkapi data dasar Anda untuk berinvestasi secara mandiri.',
    requirement: 'Tanpa kode perusahaan.',
    redirectNotice: 'Mengarahkan Anda ke pendaftaran customer individu. Kode perusahaan tidak diperlukan.',
    targetPath: '/daftar/individu',
    cta: 'Buat Akun',
    loadingText: 'Memproses...',
    icon: UserCheck,
  },
];

export function getAccountTypeOption(type: AccountType): AccountTypeOption {
  return ACCOUNT_TYPE_OPTIONS.find((o) => o.value === type) ?? ACCOUNT_TYPE_OPTIONS[0];
}

export function isValidAccountType(value: unknown): value is AccountType {
  return typeof value === 'string' && ACCOUNT_TYPE_OPTIONS.some((o) => o.value === value);
}
