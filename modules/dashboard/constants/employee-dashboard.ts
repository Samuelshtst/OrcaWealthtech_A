import type {
  CompanyProgramStatus,
  DashboardShortcutKey,
  EmployeeMembershipStatus,
} from '../types/employee-dashboard';

export const EMPLOYEE_DASHBOARD_PATH = '/dashboard/karyawan';
export const EMPLOYEE_LINKING_PATH = '/daftar/karyawan';
export const EMPLOYEE_PROFILE_PATH = '/profil';

export const DASHBOARD_SHORTCUT_KEYS = ['profil', 'riwayat', 'portofolio'] as const;

export interface ShortcutDefinition {
  key: DashboardShortcutKey;
  label: string;
  href: string;
  description: string;
  /** Hanya fitur yang rutenya sudah tersedia di MVP saat ini yang bernilai true. */
  implemented: boolean;
  requiresActiveMembership: boolean;
}

/** Daftar pintasan resmi sesuai wf10-dashboard-karyawan.md & mo10-dashboard-karyawan.html. */
export const EMPLOYEE_SHORTCUT_DEFINITIONS: readonly ShortcutDefinition[] = [
  {
    key: 'profil',
    label: 'Profil Saya',
    href: EMPLOYEE_PROFILE_PATH,
    description: 'Lihat dan perbarui data profil serta pengaturan akun Anda.',
    implemented: true,
    requiresActiveMembership: false,
  },
  {
    key: 'riwayat',
    label: 'Riwayat Transaksi',
    href: '/transaksi/riwayat',
    description: 'Pantau status dan riwayat transaksi investasi Anda.',
    implemented: false,
    requiresActiveMembership: true,
  },
  {
    key: 'portofolio',
    label: 'Portofolio',
    href: '/portofolio',
    description: 'Lihat ringkasan kepemilikan dan perkembangan portofolio Anda.',
    implemented: false,
    requiresActiveMembership: true,
  },
] as const;

/** Microcopy baku Bahasa Indonesia sesuai wf10-dashboard-karyawan.md & mo10-dashboard-karyawan.html. */
export const EMPLOYEE_DASHBOARD_COPY = {
  pageTitle: 'Dashboard',
  roleLabel: 'Karyawan',
  greetingPrefix: 'Halo,',
  greetingSuffix: 'Pantau aktivitas finansial Anda.',
  loadingText: 'Memuat dashboard Anda...',

  // Kartu Status Keanggotaan
  membershipCardTitle: 'Status Keanggotaan',
  companyLabel: 'Perusahaan',
  membershipLabel: 'Keanggotaan',
  programLabel: 'Program',
  emptyCompanyValue: '-',
  completeLinkingButton: 'Selesaikan Penghubungan',

  // Kartu Ringkasan Kontribusi
  contributionCardTitle: 'Ringkasan Kontribusi',
  totalContributionLabel: 'Total Kontribusi',
  lastContributionLabel: 'Terakhir:',
  updatedPrefix: 'Diperbarui',
  stalePillLabel: 'Belum diperbarui',
  emptyTitle: 'Belum ada kontribusi investasi',
  emptyDescription: 'Mulai dengan langkah awal yang tersedia.',
  emptyCtaLabel: 'Lihat Langkah Awal',
  emptyGuidanceBanner:
    'Untuk memulai investasi, pastikan data profil Anda lengkap melalui pintasan Profil Saya. Instruksi investasi berkala akan tampil di sini setelah diaktifkan.',
  partialErrorMessage:
    'Data ini sementara tidak tersedia. Bagian lain tetap dapat Anda gunakan.',
  reloadCardButton: 'Muat Ulang',

  // Pintasan
  shortcutsHeading: 'Pintasan',
  shortcutDeniedMessage: 'Anda belum memiliki akses ke fitur ini.',

  // AF-01
  af01DefaultNotice:
    'Akun Anda belum terhubung ke perusahaan. Status: Menunggu Verifikasi.',
  af01RejectedNotice:
    'Penghubungan keanggotaan perusahaan Anda ditolak. Selesaikan penghubungan ulang dengan data dari HR Anda.',
  af01InactiveNotice:
    'Keanggotaan perusahaan Anda sedang tidak aktif. Hubungi HR atau selesaikan penghubungan kembali.',

  // AF-03
  af03BannerPrefix:
    'Data kontribusi belum diperbarui. Menampilkan data terakhir yang valid per',

  // EF-01..EF-04
  ef01Title: 'Sesi Berakhir',
  ef01Message: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  ef01Button: 'Masuk',

  ef02Title: 'Halaman Khusus Karyawan',
  ef02Message:
    'Halaman ini khusus untuk akun Karyawan. Anda akan diarahkan ke dashboard sesuai peran Anda.',
  ef02Button: 'Lanjutkan',

  ef03Title: 'Akses Ditolak',
  ef03Message:
    'Anda tidak memiliki akses ke data ini. Anda hanya dapat melihat dashboard milik Anda sendiri.',
  ef03Button: 'Kembali ke Dashboard Saya',

  ef04Title: 'Dashboard Tidak Dapat Dimuat',
  ef04Message:
    'Dashboard belum dapat dimuat karena gangguan layanan. Silakan coba lagi.',
  ef04Button: 'Coba Lagi',
} as const;

export const MEMBERSHIP_STATUS_BADGE: Record<
  EmployeeMembershipStatus,
  { label: string; tone: 'success' | 'warning' | 'error' }
> = {
  active: { label: 'Aktif', tone: 'success' },
  pending_verification: { label: 'Menunggu Verifikasi', tone: 'warning' },
  unlinked: { label: 'Menunggu Verifikasi', tone: 'warning' },
  rejected: { label: 'Ditolak', tone: 'error' },
  inactive: { label: 'Tidak Aktif', tone: 'warning' },
};

export const PROGRAM_STATUS_BADGE: Record<
  CompanyProgramStatus,
  { label: string; tone: 'success' | 'warning' | 'error' }
> = {
  active: { label: 'Aktif', tone: 'success' },
  pending_activation: { label: 'Belum Tersedia', tone: 'warning' },
  suspended: { label: 'Ditangguhkan', tone: 'error' },
  unavailable: { label: 'Belum Tersedia', tone: 'warning' },
};

const WIB_MONTHS_SHORT = [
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
 * Memformat timestamp ISO ke format baku WIB sesuai wf10/mo10:
 * contoh "23 Nov 2026, 09.00 WIB".
 */
export function formatWibDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '-';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '-';

  // WIB = UTC+7 (tanpa DST)
  const wibTime = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
  const day = wibTime.getUTCDate();
  const month = WIB_MONTHS_SHORT[wibTime.getUTCMonth()];
  const year = wibTime.getUTCFullYear();
  const hours = String(wibTime.getUTCHours()).padStart(2, '0');
  const minutes = String(wibTime.getUTCMinutes()).padStart(2, '0');

  return `${day} ${month} ${year}, ${hours}.${minutes} WIB`;
}

export function extractFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return 'Pengguna';
  return trimmed.split(/\s+/)[0] || 'Pengguna';
}

export function getUserInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
