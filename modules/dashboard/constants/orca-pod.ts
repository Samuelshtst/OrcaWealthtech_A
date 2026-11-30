import type {
  OrcaPodGoalBucketKey,
  OrcaPodPeriodOption,
  OrcaPodTenureBand,
} from '../types/orca-pod';

export const ORCA_POD_PATH = '/orca-pod';

/**
 * Ambang ukuran kelompok minimum default (k-anonymity) untuk PB-23 Orca Pod (AC-1 & AC-2).
 * Dapat dikonfigurasi lewat env `ORCA_POD_MIN_COHORT_THRESHOLD` (atau fallback `COMPANY_DASHBOARD_MIN_GROUP_SIZE`),
 * namun tidak boleh kurang dari 5 secara default agar tidak memungkinkan identifikasi langsung/tidak langsung.
 */
export const DEFAULT_ORCA_POD_MIN_COHORT_THRESHOLD = 5;

/** Batas kesegaran data default dalam jam (lebih dari 24 jam ditandai A6 "Belum Diperbarui"). */
export const ORCA_POD_STALE_THRESHOLD_HOURS = 24;

/** Jendela evaluasi rata-rata konsistensi kontribusi berkala (dalam jumlah bulan kalender). */
export const ORCA_POD_CONSISTENCY_WINDOW_MONTHS = 3;

export const ORCA_POD_MERGED_COHORT_LABEL = 'Kelompok Lainnya';
export const ORCA_POD_HIDDEN_COHORT_LABEL = 'Kelompok kecil';
export const ORCA_POD_MERGED_CATEGORY_LABEL = 'Kategori Lainnya';

export const ORCA_POD_ALL_COHORTS_VALUE = 'all';

export const ORCA_POD_TENURE_OPTIONS: ReadonlyArray<{
  value: OrcaPodTenureBand;
  label: string;
}> = [
  { value: 'all', label: 'Semua' },
  { value: 'lt_1y', label: '< 1 tahun' },
  { value: '1_to_3y', label: '1–3 tahun' },
  { value: 'gt_3y', label: '> 3 tahun' },
];

export const ORCA_POD_GOAL_BUCKET_META: ReadonlyArray<{
  key: OrcaPodGoalBucketKey;
  label: string;
}> = [
  { key: '0_25', label: '0–25% (Tahap Awal)' },
  { key: '26_50', label: '26–50% (Bertumbuh)' },
  { key: '51_75', label: '51–75% (Separuh Jalan)' },
  { key: '76_99', label: '76–99% (Mendekati Target)' },
  { key: '100', label: '100% (Tercapai)' },
];

export const ORCA_POD_GOAL_CATEGORY_LABELS: Record<string, string> = {
  EMERGENCY_FUND: 'Dana Darurat',
  EDUCATION: 'Pendidikan',
  HOUSING: 'Hunian',
  RETIREMENT: 'Dana Pensiun',
  OTHER: 'Tujuan Lainnya',
};

/**
 * Parameter query atau payload yang menandakan upaya drill-down ke data individu (AC-3 / A7).
 */
export const ORCA_POD_FORBIDDEN_DRILLDOWN_KEYS = [
  'userId',
  'employeeId',
  'karyawanId',
  'memberId',
  'participantId',
  'portfolioId',
  'balanceId',
  'transactionId',
  'goalId',
  'instructionId',
  'drilldown',
  'raw',
  'export',
] as const;

export const ORCA_POD_FORBIDDEN_DRILLDOWN_VALUES = [
  'balance',
  'saldo',
  'portfolio',
  'portofolio',
  'transaction',
  'transaksi',
  'individual',
  'individu',
  'employee',
  'karyawan',
  'detail',
  'drilldown',
  'identity',
  'identitas',
  'salary',
  'gaji',
  'raw',
] as const;

/**
 * Daftar kunci properti sensitif individu yang DILARANG KERAS muncul di payload respons Orca Pod.
 */
export const ORCA_POD_FORBIDDEN_RESPONSE_KEYS = new Set<string>([
  'userId',
  'employeeId',
  'employeeProfileId',
  'employeeNumber',
  'fullName',
  'email',
  'phoneNumber',
  'baseSalaryIdr',
  'totalMarketValue',
  'totalInvestedCost',
  'unrealizedGainLoss',
  'requestedAmount',
  'confirmedAmount',
  'contributionAmountIdr',
  'contributionPercentageBps',
  'manualCurrentAmount',
  'targetAmount',
  'transactionId',
  'portfolioId',
  'goalId',
  'holdings',
  'transactions',
]);

export const ORCA_POD_AUDIT_ACTIONS = {
  accessDenied: 'dashboard.orca_pod.access_denied',
  crossOrgDenied: 'dashboard.orca_pod.cross_org_denied',
  individualDrilldownDenied: 'dashboard.orca_pod.individual_drilldown_denied',
  snapshotComputed: 'dashboard.orca_pod.snapshot_computed',
} as const;

/** Microcopy Bahasa Indonesia baku (sapaan "Anda") sesuai wf23 & mo23. */
export const ORCA_POD_COPY = {
  pageTitle: 'Orca Pod',
  pageSubtitle:
    'Lihat ringkasan partisipasi dan indikator program tanpa mengakses data pribadi karyawan.',
  breadcrumb: 'Dashboard › Orca Pod',
  privacyNoticeBanner:
    'Data bersifat agregat. Identitas, saldo, portofolio, dan transaksi individu tidak ditampilkan.',

  // Filter & kesegaran
  periodLabel: 'Periode Laporan',
  cohortLabel: 'Kelompok',
  allCohortsLabel: 'Semua Kelompok',
  tenureLabel: 'Masa Kerja',
  organizationLabel: 'Organisasi',
  reloadButton: 'Muat Ulang Data',
  reloadingButton: 'Memuat Ulang...',
  updatedPrefix: 'Diperbarui:',
  freshBadge: 'Data Terkini',
  staleBadge: 'Belum Diperbarui',
  staleBannerPrefix: 'Data belum diperbarui. Pembaruan terakhir:',
  loadSuccessPrefix: 'Data berhasil dimuat. Diperbarui:',

  // Loading & Empty & Unavailable
  loadingText: 'Memuat data agregat program...',
  emptyTitle: 'Belum Ada Data Periode Ini',
  emptyDescription:
    'Belum ada data program pada periode ini. Pilih periode lain untuk melihat ringkasan.',
  emptyAction: 'Pilih Periode Lain',
  unavailableTitle: 'Data Belum Tersedia',
  unavailableDescription: 'Data belum tersedia saat ini. Silakan coba lagi nanti.',
  retryButton: 'Coba Lagi',
  insufficientCohortTitle: 'Metrik Agregat Disamarkan demi Privasi',
  insufficientCohortDescription:
    'Jumlah karyawan pada cakupan ini masih di bawah ambang minimum privasi organisasi sehingga angka agregat tidak ditampilkan untuk mencegah identifikasi individu.',

  // KPI cards
  activeParticipantsTitle: 'Peserta Program Aktif',
  activeParticipantsUnit: 'orang',
  invitedVsActiveCaption: 'dari total terundang',
  participationRateTitle: 'Tingkat Partisipasi',
  participationRateUnit: '%',
  activeInstructionsTitle: 'Instruksi Berkala Aktif (agregat)',
  activeInstructionsUnit: 'instruksi',
  consistencyTitle: 'Rata-Rata Konsistensi Kontribusi',
  consistencyUnit: '%',
  consistencyCaption: 'Rata-rata keaktifan kontribusi berkala (agregat)',

  // Partisipasi per Kelompok
  cohortChartTitle: 'Partisipasi per Kelompok',
  cohortChartEmpty: 'Belum ada data partisipasi kelompok pada periode ini.',
  cohortPrivacyFootnote:
    'Kelompok kecil disembunyikan atau digabung demi menjaga privasi karyawan.',
  cohortHiddenLabel: 'Disembunyikan',
  cohortMergedBadge: 'Digabung',
  cohortMaskedTitle: 'Hasil disamarkan',
  cohortMaskedDescription: 'Kelompok kecil disamarkan sesuai aturan privasi.',
  cohortSuppressedAllNote:
    'Seluruh rincian kelompok disembunyikan karena ukuran masing-masing kelompok masih di bawah ambang privasi karyawan.',

  // Distribusi Orca Goals
  goalsCardTitle: 'Distribusi Pencapaian Orca Goals (Agregat)',
  goalsCardSubtitle:
    'Sebaran progres tujuan finansial karyawan secara agregat tanpa nominal maupun rincian pribadi.',
  goalsAdoptionLabel: 'Adopsi Orca Goals',
  goalsAverageProgressLabel: 'Rata-Rata Progres',
  goalsCompletedShareLabel: 'Target Tercapai (100%)',
  goalsBucketsHeading: 'Sebaran Rentang Pencapaian',
  goalsCategoriesHeading: 'Kategori Tujuan Utama (Agregat)',
  goalsEmpty: 'Belum ada data Orca Goals yang tercatat pada periode ini.',
  goalsInsufficientCohort:
    'Distribusi Orca Goals disembunyikan karena jumlah pemilik tujuan masih di bawah ambang minimum privasi karyawan.',
  goalsPrivacyFootnote:
    'Hanya menampilkan distribusi persentase agregat. Target nominal, judul pribadi, dan saldo portofolio tidak pernah ditampilkan.',

  // State A1..A8 sesuai wf23 & mo23
  a1Title: 'Sesi Anda Berakhir',
  a1Message: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  a1Button: 'Masuk ke Akun',

  a2Title: 'Akses Dibatasi',
  a2Message:
    'Anda tidak memiliki kewenangan atas organisasi ini, sehingga Orca Pod tidak dapat dibuka.',
  a2Button: 'Kembali ke Dashboard',

  a3Banner:
    'Kelompok ini disembunyikan atau digabung demi menjaga privasi karyawan.',

  a4Banner:
    'Kombinasi filter ini dapat mengungkap data individu. Silakan ubah pilihan filter Anda.',

  a7Title: 'Akses Ditolak',
  a7Message:
    'Akses ditolak. Orca Pod hanya menampilkan data agregat, bukan identitas, saldo, atau transaksi individu.',
  a7Button: 'Mengerti',

  a8Banner: 'Metrik gagal dimuat. Silakan coba lagi.',
  chartLoadError: 'Grafik belum dapat ditampilkan.',
} as const;

const ID_MONTH_FULL = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const ID_MONTH_SHORT = [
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

export function resolveOrcaPodPrivacyThreshold(rawValue?: string): number {
  const candidate = rawValue ?? process.env.ORCA_POD_MIN_COHORT_THRESHOLD ?? process.env.COMPANY_DASHBOARD_MIN_GROUP_SIZE;
  if (!candidate) return DEFAULT_ORCA_POD_MIN_COHORT_THRESHOLD;
  const parsed = Number.parseInt(candidate, 10);
  if (!Number.isFinite(parsed) || parsed < 3) {
    return DEFAULT_ORCA_POD_MIN_COHORT_THRESHOLD;
  }
  return parsed;
}

/**
 * Menghasilkan daftar pilihan periode bulanan (default 4 bulan terakhir berdasarkan WIB).
 */
export function buildOrcaPodPeriodOptions(
  referenceDate: Date = new Date(),
  monthCount: number = 4
): OrcaPodPeriodOption[] {
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const shifted = new Date(referenceDate.getTime() + wibOffsetMs);
  const baseYear = shifted.getUTCFullYear();
  const baseMonthIndex = shifted.getUTCMonth(); // 0..11

  const options: OrcaPodPeriodOption[] = [];
  for (let i = 0; i < monthCount; i += 1) {
    const targetDate = new Date(Date.UTC(baseYear, baseMonthIndex - i, 1));
    const year = targetDate.getUTCFullYear();
    const monthIndex = targetDate.getUTCMonth();
    const monthNumber = String(monthIndex + 1).padStart(2, '0');
    const key = `${year}-${monthNumber}`;
    const label = `${ID_MONTH_FULL[monthIndex]} ${year}`;

    // Awal bulan 00:00:00 WIB -> UTC
    const startUtcMs = Date.UTC(year, monthIndex, 1, 0, 0, 0, 0) - wibOffsetMs;
    // Akhir bulan 23:59:59.999 WIB -> UTC
    const endUtcMs = Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999) - wibOffsetMs;

    options.push({
      key,
      label,
      periodStartIso: new Date(startUtcMs).toISOString(),
      periodEndIso: new Date(endUtcMs).toISOString(),
    });
  }

  return options;
}

/**
 * Mengembalikan daftar kunci bulan (YYYY-MM) dalam jendela N bulan yang berakhir pada `periodKey`.
 */
export function getTrailingYearMonthKeys(periodKey: string, count: number): string[] {
  const match = /^(\d{4})-(\d{2})$/.exec(periodKey);
  if (!match) return [];
  const year = Number.parseInt(match[1], 10);
  const monthIndex = Number.parseInt(match[2], 10) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(monthIndex) || monthIndex < 0 || monthIndex > 11) {
    return [];
  }

  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(year, monthIndex - i, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    keys.push(`${y}-${m}`);
  }
  return keys;
}

/**
 * Format timestamp deterministik WIB sesuai wf23 & mo23, contoh: "27 Nov 2026, 08.00 WIB".
 */
export function formatOrcaPodWibTimestamp(isoOrDate: string | Date | null): string {
  if (!isoOrDate) return 'Belum tersedia';
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return 'Belum tersedia';

  const wibDate = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const day = wibDate.getUTCDate();
  const month = ID_MONTH_SHORT[wibDate.getUTCMonth()];
  const year = wibDate.getUTCFullYear();
  const hh = String(wibDate.getUTCHours()).padStart(2, '0');
  const mm = String(wibDate.getUTCMinutes()).padStart(2, '0');

  return `${day} ${month} ${year}, ${hh}.${mm} WIB`;
}
