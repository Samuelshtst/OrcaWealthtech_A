import type {
  GoalCategory,
  GoalEditableStatus,
  GoalPaceStatus,
  GoalSimulationFrequency,
} from '../types/orca-goals';

export const ORCA_GOALS_PATH = '/orca-goals';

export const ORCA_GOALS_MAX_NAME_LENGTH = 60;
export const ORCA_GOALS_MAX_NOTES_LENGTH = 300;
export const ORCA_GOALS_MAX_AMOUNT_IDR = 100_000_000_000; // Rp 100 miliar

export const ORCA_GOALS_AUDIT_ACTIONS = {
  created: 'investment.goal.created',
  updated: 'investment.goal.updated',
  deleted: 'investment.goal.deleted',
  accessDenied: 'investment.goal.access_denied',
} as const;

export interface GoalCategoryMeta {
  value: GoalCategory;
  label: string;
  shortLabel: string;
  description: string;
  badgeVariant: 'info' | 'success' | 'warning' | 'muted' | 'accent';
}

export const GOAL_CATEGORY_OPTIONS: readonly GoalCategoryMeta[] = [
  {
    value: 'EMERGENCY_FUND',
    label: 'Dana Darurat',
    shortLabel: 'Dana Darurat',
    description: 'Cadangan dana untuk kebutuhan mendesak 3–12 bulan pengeluaran.',
    badgeVariant: 'info',
  },
  {
    value: 'EDUCATION',
    label: 'Pendidikan',
    shortLabel: 'Pendidikan',
    description: 'Perencanaan biaya sekolah, kuliah, atau pengembangan keahlian.',
    badgeVariant: 'success',
  },
  {
    value: 'HOUSING',
    label: 'Hunian & Properti',
    shortLabel: 'Hunian',
    description: 'Uang muka rumah, renovasi, atau kebutuhan tempat tinggal.',
    badgeVariant: 'warning',
  },
  {
    value: 'RETIREMENT',
    label: 'Dana Pensiun',
    shortLabel: 'Pensiun',
    description: 'Kesiapan finansial jangka panjang saat memasuki masa purnabakti.',
    badgeVariant: 'accent',
  },
  {
    value: 'OTHER',
    label: 'Tujuan Lainnya',
    shortLabel: 'Lainnya',
    description: 'Liburan keluarga, kendaraan, atau target finansial pribadi lainnya.',
    badgeVariant: 'muted',
  },
] as const;

export const GOAL_CATEGORY_MAP: Record<GoalCategory, GoalCategoryMeta> = {
  EMERGENCY_FUND: GOAL_CATEGORY_OPTIONS[0],
  EDUCATION: GOAL_CATEGORY_OPTIONS[1],
  HOUSING: GOAL_CATEGORY_OPTIONS[2],
  RETIREMENT: GOAL_CATEGORY_OPTIONS[3],
  OTHER: GOAL_CATEGORY_OPTIONS[4],
};

export const GOAL_STATUS_LABELS: Record<
  GoalEditableStatus,
  { label: string; variant: 'info' | 'success' | 'muted' }
> = {
  ACTIVE: { label: 'Aktif', variant: 'info' },
  COMPLETED: { label: 'Tercapai', variant: 'success' },
  ARCHIVED: { label: 'Diarsipkan', variant: 'muted' },
};

export const GOAL_SIMULATION_FREQUENCY_LABELS: Record<GoalSimulationFrequency, string> = {
  MONTHLY: 'Bulanan (per bulan)',
  BIWEEKLY: 'Dua Mingguan (per 2 minggu)',
};

export const GOAL_PACE_STATUS_META: Record<
  GoalPaceStatus,
  { label: string; variant: 'success' | 'warning' | 'info' | 'muted' }
> = {
  ACHIEVED: { label: 'Target Terpenuhi', variant: 'success' },
  ON_TRACK: { label: 'Selaras Instruksi Aktif', variant: 'success' },
  NEEDS_TOPUP: { label: 'Perlu Penyesuaian Setoran', variant: 'warning' },
  PAST_DUE: { label: 'Tenggat Terlewati', variant: 'warning' },
  PLANNING_ONLY: { label: 'Simulasi Perencanaan', variant: 'info' },
};

/**
 * Seluruh microcopy baku Bahasa Indonesia (sapaan "Anda") sesuai wf21 & mo21.
 */
export const ORCA_GOALS_COPY = {
  pageTitle: 'Orca Goals',
  breadcrumbParentEmployee: 'Orca Stream',
  breadcrumbParentIndividual: 'Orca Wealthtech',
  breadcrumbCurrent: 'Orca Goals',
  listSectionTitle: 'Tujuan Saya',
  addButton: 'Tambah Tujuan',
  createFirstButton: 'Buat Tujuan Pertama',
  formTitleCreate: 'Tambah Tujuan',
  formTitleEdit: 'Ubah Tujuan',
  detailTitle: 'Detail Tujuan',
  backToGoals: 'Orca Goals',
  backButton: 'Kembali',
  viewDetailButton: 'Lihat Detail',
  editButton: 'Ubah',
  editGoalButton: 'Ubah Tujuan',
  deleteButton: 'Hapus',
  deleteGoalButton: 'Hapus Tujuan',
  saveButton: 'Simpan',
  savingButton: 'Menyimpan...',
  cancelButton: 'Batalkan',
  retryButton: 'Coba Lagi',
  loadingText: 'Memuat tujuan Anda...',
  // AC-5: Batasan perencanaan wajib tampil di daftar, formulir, dan detail
  disclaimerMain:
    'Orca Goals hanya alat perencanaan dan tidak menjamin hasil investasi.',
  disclaimerForm:
    'Tujuan hanya alat perencanaan, bukan transaksi atau jaminan hasil.',
  disclaimerDetail:
    'Hanya alat perencanaan. Tidak menjamin target tercapai atau hasil investasi.',
  simulationDisclaimer:
    'Simulasi setoran dihitung secara linear tanpa asumsi imbal hasil investasi dan tidak menjadi instruksi pemotongan otomatis.',
  // A1: Empty state
  emptyTitle: 'Belum ada tujuan finansial',
  emptyDescription: 'Buat tujuan pertama Anda untuk merencanakan target.',
  // A2: Pesan validasi
  errNameRequired: 'Nama tujuan wajib diisi.',
  errTargetAmountPositive: 'Target nominal harus lebih besar dari Rp 0.',
  errTargetDateInvalid: 'Masukkan tanggal target waktu yang valid.',
  errTargetDatePast: 'Target waktu harus hari ini atau tanggal mendatang.',
  // A3: Modal batal pengisian
  discardTitle: 'Batalkan pengisian?',
  discardDescription: 'Data yang Anda isi tidak akan disimpan.',
  discardConfirm: 'Ya, Batalkan',
  discardCancel: 'Lanjutkan Mengisi',
  // A5: Modal hapus
  deleteModalTitle: 'Hapus tujuan ini?',
  deleteConfirmButton: 'Ya, Hapus',
  deletingButton: 'Menghapus...',
  // Toast sukses (AC-2, A4, A5)
  toastSaved: 'Tujuan berhasil disimpan dan kini muncul di daftar Anda.',
  toastUpdated: 'Perubahan tujuan berhasil disimpan.',
  toastDeleted: 'Tujuan berhasil dihapus.',
  // A6 / AC-4 / A7 / A8 / Peran
  a8SessionExpired:
    'Sesi Anda telah berakhir. Silakan masuk kembali untuk mengelola tujuan Anda.',
  roleNotAllowedTitle: 'Orca Goals tidak tersedia',
  roleNotAllowedMessage:
    'Orca Goals hanya tersedia untuk karyawan dan customer individu.',
  roleNotAllowedAdminDetail:
    'Admin perusahaan tidak memiliki akses terhadap tujuan finansial pribadi karyawan.',
  a6ForbiddenTitle: 'Akses ditolak',
  a6ForbiddenMessage: 'Anda tidak memiliki akses ke tujuan ini.',
  notFoundTitle: 'Tujuan tidak ditemukan',
  notFoundMessage: 'Tujuan finansial yang Anda cari tidak ditemukan atau telah dihapus.',
  inactiveAccountTitle: 'Akun belum aktif',
  inactiveAccountMessage:
    'Status akun Anda saat ini belum aktif untuk mengelola Orca Goals.',
  a7LoadError: 'Tujuan belum dapat dimuat. Silakan coba lagi.',
  a7SaveError: 'Tujuan belum tersimpan. Periksa koneksi Anda lalu coba lagi.',
  a7DeleteError: 'Tujuan belum berhasil dihapus. Silakan coba lagi.',
  backToCompanyDashboardCta: 'Kembali ke Dashboard Perusahaan',
  backToGoalsCta: 'Kembali ke Orca Goals',
  viewProfileCta: 'Lihat Profil Saya',
} as const;

const MONTHS_ID = [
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

export function normalizeGoalCategory(raw: string | null | undefined): GoalCategory {
  if (!raw) return 'OTHER';
  const upper = raw.trim().toUpperCase();
  if (
    upper === 'EMERGENCY_FUND' ||
    upper === 'EDUCATION' ||
    upper === 'HOUSING' ||
    upper === 'RETIREMENT' ||
    upper === 'OTHER'
  ) {
    return upper;
  }
  return 'OTHER';
}

export function getGoalCategoryMeta(category: GoalCategory | string | null | undefined): GoalCategoryMeta {
  return GOAL_CATEGORY_MAP[normalizeGoalCategory(category)];
}

/**
 * Mengambil tanggal hari ini dalam format YYYY-MM-DD menurut zona waktu WIB (Asia/Jakarta).
 */
export function getTodayWibDateString(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

/**
 * Memformat tanggal YYYY-MM-DD menjadi "31 Des 2027" sesuai wf21 & mo21.
 */
export function formatGoalTargetDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Tidak tersedia';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return 'Tidak tersedia';
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) return 'Tidak tersedia';
  return `${day} ${MONTHS_ID[monthIdx]} ${year}`;
}

/**
 * Konversi Date (UTC/DB) menjadi string tanggal kalender YYYY-MM-DD secara stabil.
 */
export function toGoalDateString(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parsing string tanggal YYYY-MM-DD menjadi Date UTC midnight (validasi kalender ketat).
 */
export function parseCalendarDateUtc(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2150 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

/**
 * Format persentase progres Indonesia (contoh: "42,5%" atau "100%").
 */
export function formatGoalProgressPercent(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0%';
  const decimals = Number.isInteger(value) ? 0 : 1;
  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  return `${formatted}%`;
}

/**
 * Parsing input teks angka Rupiah (contoh "30.000.000" -> 30000000).
 */
export function parseRupiahDigits(raw: string): number {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 0;
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Format angka bulat tanpa prefix "Rp" untuk kolom input (contoh "30.000.000").
 */
export function formatThousandId(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount) || amount <= 0) return '';
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}
