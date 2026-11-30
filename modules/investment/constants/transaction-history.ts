import type { InstructionLifecycleStatus } from '../types/orca-stream';
import type {
  DisplayTransactionStatus,
  HistoryDateRangeFilter,
  HistoryRecordTypeFilter,
  HistoryStatusFilter,
  PartnerTransactionStatus,
  PayrollProcessingStatus,
  StatusTone,
  TransactionStatusSource,
} from '../types/transaction-history';

export const TRANSACTION_HISTORY_PATH = '/orca-stream/riwayat';

export const TRANSACTION_HISTORY_DEFAULT_PAGE_SIZE = 10;

export const TRANSACTION_HISTORY_AUDIT_ACTIONS = {
  accessDenied: 'investment.transaction_history.access_denied',
  sandboxSimulated: 'investment.transaction_history.sandbox_simulated',
} as const;

export const DISPLAY_STATUS_META: Record<
  DisplayTransactionStatus,
  { label: string; tone: StatusTone; shortDescription: string }
> = {
  PENDING_PAYROLL: {
    label: 'Menunggu Payroll',
    tone: 'warning',
    shortDescription: 'Instruksi menunggu jadwal pemrosesan payroll perusahaan.',
  },
  PROCESSING: {
    label: 'Diproses',
    tone: 'info',
    shortDescription: 'Instruksi sedang diproses oleh sistem payroll atau partner.',
  },
  UNCONFIRMED: {
    label: 'Belum Terkonfirmasi',
    tone: 'warning',
    shortDescription: 'Belum ada konfirmasi final dari partner investasi berizin.',
  },
  DELAYED: {
    label: 'Tertunda',
    tone: 'warning',
    shortDescription: 'Pemrosesan tertunda pada sistem payroll atau partner.',
  },
  CONFIRMED: {
    label: 'Terkonfirmasi',
    tone: 'success',
    shortDescription: 'Transaksi telah dikonfirmasi oleh partner investasi berizin.',
  },
  FAILED: {
    label: 'Gagal',
    tone: 'error',
    shortDescription: 'Proses belum berhasil dan memerlukan perhatian atau tindak lanjut.',
  },
};

export const INSTRUCTION_STATUS_META: Record<
  InstructionLifecycleStatus | 'NOT_AVAILABLE',
  { label: string; tone: StatusTone }
> = {
  ACTIVE: { label: 'Aktif', tone: 'success' },
  PAUSED: { label: 'Nonaktif Sementara', tone: 'warning' },
  CANCELED: { label: 'Dibatalkan', tone: 'muted' },
  NOT_AVAILABLE: { label: 'Belum Tersedia', tone: 'muted' },
};

export const PAYROLL_STATUS_META: Record<
  PayrollProcessingStatus,
  { label: string; tone: StatusTone }
> = {
  NOT_APPLICABLE: { label: 'Tidak Berlaku', tone: 'muted' },
  PENDING_PAYROLL: { label: 'Menunggu Payroll', tone: 'warning' },
  SUBMITTED_SANDBOX: { label: 'Diproses (Sandbox)', tone: 'info' },
  PAYROLL_CONFIRMED: { label: 'Terkonfirmasi Payroll', tone: 'success' },
  PAYROLL_DELAYED: { label: 'Tertunda', tone: 'warning' },
  PAYROLL_FAILED: { label: 'Gagal', tone: 'error' },
};

export const PARTNER_TRANSACTION_STATUS_META: Record<
  PartnerTransactionStatus,
  { label: string; tone: StatusTone }
> = {
  UNCONFIRMED: { label: 'Belum Terkonfirmasi', tone: 'warning' },
  PENDING_PARTNER: { label: 'Menunggu Partner', tone: 'warning' },
  PROCESSING: { label: 'Diproses Partner', tone: 'info' },
  DELAYED: { label: 'Tertunda', tone: 'warning' },
  CONFIRMED: { label: 'Terkonfirmasi', tone: 'success' },
  FAILED: { label: 'Gagal', tone: 'error' },
};

export const STATUS_SOURCE_LABELS: Record<TransactionStatusSource, string> = {
  INTERNAL_ORCA: 'Orca Wealthtech (Internal)',
  HRIS_SANDBOX: 'HRIS / Payroll Sandbox',
  PARTNER_API: 'Partner Investasi (API)',
  PARTNER_WEBHOOK: 'Partner Investasi (Webhook)',
};

export const RECORD_TYPE_FILTER_OPTIONS: readonly {
  value: HistoryRecordTypeFilter;
  label: string;
}[] = [
  { value: 'ALL', label: 'Semua' },
  { value: 'INSTRUCTION', label: 'Instruksi' },
  { value: 'TRANSACTION', label: 'Transaksi' },
] as const;

export const STATUS_FILTER_OPTIONS: readonly {
  value: HistoryStatusFilter;
  label: string;
}[] = [
  { value: 'ALL', label: 'Semua Status' },
  { value: 'PENDING_PAYROLL', label: 'Menunggu Payroll' },
  { value: 'PROCESSING', label: 'Diproses' },
  { value: 'UNCONFIRMED', label: 'Belum Terkonfirmasi' },
  { value: 'DELAYED', label: 'Tertunda' },
  { value: 'CONFIRMED', label: 'Berhasil / Terkonfirmasi' },
  { value: 'FAILED', label: 'Gagal' },
] as const;

export const DATE_RANGE_FILTER_OPTIONS: readonly {
  value: HistoryDateRangeFilter;
  label: string;
}[] = [
  { value: 'ALL', label: 'Semua Waktu' },
  { value: '30D', label: '30 Hari Terakhir' },
  { value: '90D', label: '90 Hari Terakhir' },
  { value: '180D', label: '6 Bulan Terakhir' },
  { value: 'CUSTOM', label: 'Rentang Tanggal' },
] as const;

export const TRANSACTION_HISTORY_COPY = {
  pageTitle: 'Status dan Riwayat',
  pageSubtitle:
    'Pantau perkembangan instruksi investasi berkala, status pemrosesan payroll, dan konfirmasi transaksi dari partner berizin.',
  readOnlyNotice: 'Halaman ini hanya menampilkan data Anda dan tidak dapat diubah.',
  refreshButton: 'Muat Ulang',
  refreshingButton: 'Memperbarui...',
  loadingText: 'Memuat riwayat Anda...',
  notAvailable: 'Tidak tersedia',
  searchPlaceholder: 'Cari produk, tanggal, atau nomor referensi',
  emptyTitle: 'Belum ada riwayat instruksi',
  emptyDescription:
    'Riwayat akan muncul setelah Anda membuat instruksi investasi berkala.',
  emptyCtaLabel: 'Ke Orca Stream',
  filteredEmptyMessage:
    'Tidak ada riwayat yang cocok dengan filter atau pencarian Anda.',
  resetFilterLabel: 'Atur Ulang Filter',
  // Sandbox simulation
  sandboxBannerTitle: 'Mode Sandbox Pengujian Riwayat',
  sandboxBannerDescription:
    'Anda memiliki instruksi investasi berkala aktif. Jalankan simulasi sandbox untuk membuat contoh riwayat transaksi berbagai status (Menunggu Payroll, Diproses, Tertunda, Terkonfirmasi, dan Gagal).',
  sandboxTriggerLabel: 'Simulasikan Riwayat Sandbox',
  sandboxRunningLabel: 'Menyiapkan Simulasi...',
  // State AF / EF sesuai wf19
  af01Title: 'Sesi Berakhir',
  af01Message:
    'Sesi Anda telah berakhir. Silakan masuk kembali untuk melihat riwayat.',
  af01Cta: 'Masuk',
  af07Title: 'Akses Ditolak',
  af07Message: 'Anda tidak memiliki akses ke data ini.',
  af07AdminReason:
    'Admin perusahaan tidak memiliki akses ke nominal maupun riwayat transaksi individual karyawan. Pantau statistik agregat program melalui dashboard perusahaan.',
  af07InactiveReason:
    'Status akun atau keanggotaan program Anda saat ini belum aktif untuk mengakses riwayat investasi.',
  ef01BannerPrefix: 'Pembaruan terbaru belum dapat dimuat. Menampilkan data terakhir',
  ef03QuarantineNotice:
    'Pembaruan sedang kami periksa. Status Anda belum diubah.',
  ef04ChronologyCaption: 'Diurutkan menurut waktu dari sumber.',
  ef05UnmatchedNotice:
    'Transaksi ini sedang kami cocokkan dan belum ditautkan ke instruksi Anda.',
  ef06Title: 'Riwayat belum dapat dimuat',
  ef06Message: 'Riwayat belum dapat dimuat. Silakan coba lagi beberapa saat lagi.',
  retryButton: 'Coba Lagi',
  backToHistory: 'Kembali ke Riwayat',
  closeDetail: 'Tutup Detail',
  // Detail section headings
  summaryHeading: 'Ringkasan',
  statusBreakdownHeading: 'Rincian Status',
  chronologyHeading: 'Kronologi Status',
  instructionHistoryHeading: 'Riwayat Perubahan Instruksi (PB-18)',
} as const;

/**
 * Format tanggal pendek Indonesia (contoh: "25 Nov 2026").
 */
export function formatHistoryDate(isoString: string | null | undefined): string {
  if (!isoString) return TRANSACTION_HISTORY_COPY.notAvailable;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return TRANSACTION_HISTORY_COPY.notAvailable;

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

/**
 * Format tanggal + jam WIB ringkas sesuai mo19 (contoh: "25 Nov 2026, 09.15 WIB").
 */
export function formatHistoryDateTime(isoString: string | null | undefined): string {
  if (!isoString) return TRANSACTION_HISTORY_COPY.notAvailable;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return TRANSACTION_HISTORY_COPY.notAvailable;

  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(date);

  return `${formatted} WIB`;
}

export function formatRecordCountText(count: number): string {
  return `Menampilkan ${count} riwayat terbaru.`;
}

export function formatSourceStatusCaption(
  sourceLabel: string,
  updatedAtIso: string | null
): string {
  const formattedTime = formatHistoryDateTime(updatedAtIso);
  return `Status mengikuti respons terakhir dari ${sourceLabel}, diperbarui ${formattedTime}.`;
}
