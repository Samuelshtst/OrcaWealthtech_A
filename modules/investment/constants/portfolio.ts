export const PORTFOLIO_PATH = '/orca-stream/portofolio';

export const PORTFOLIO_AUDIT_ACTIONS = {
  accessDenied: 'investment.portfolio.access_denied',
  refreshed: 'investment.portfolio.refreshed',
} as const;

/** Batas kesegaran snapshot fallback (72 jam) sesuai kebijakan AF-05. */
export const PORTFOLIO_SNAPSHOT_MAX_AGE_MS = 72 * 60 * 60 * 1000;

/**
 * Palet warna bar komposisi portofolio selaras dengan mo20-ringkasan-portofolio.html
 * menggunakan token Tailwind brand Orca Wealthtech.
 */
export const PORTFOLIO_ALLOCATION_COLORS = [
  'bg-orca-primary',
  'bg-orca-secondary',
  'bg-orca-accent',
  'bg-orca-status-info',
  'bg-orca-ink-muted',
] as const;

export const PORTFOLIO_COPY = {
  pageTitle: 'Portofolio',
  breadcrumbParent: 'Orca Stream',
  breadcrumbCurrent: 'Portofolio',
  disclaimerText:
    'Informasi ini bukan rekomendasi investasi dan bukan jaminan imbal hasil.',
  refreshButton: 'Muat Ulang',
  refreshingButton: 'Memperbarui...',
  retryButton: 'Coba Lagi',
  loadingText: 'Memuat portofolio Anda...',
  notAvailable: 'Tidak tersedia',
  viewHistoryCta: 'Lihat Riwayat Transaksi',
  viewProductsCta: 'Lihat Produk',
  setupStreamCta: 'Atur Orca Stream',
  backToDashboardCta: 'Kembali ke Dashboard',
  backToCompanyDashboardCta: 'Kembali ke Dashboard Perusahaan',
  viewProfileCta: 'Lihat Profil Saya',
  // Kartu Total Nilai Portofolio
  totalCardTitle: 'Total Nilai Portofolio',
  staleBadgeLabel: 'Data Lama',
  investedCostLabel: 'Total Modal Disetor',
  gainLossLabel: 'Estimasi Imbal Hasil',
  dataPerLabel: 'Data per',
  receivedAtLabel: 'Diterima Orca',
  sourceLabel: 'Sumber',
  confirmedTxCountLabel: 'Transaksi Terkonfirmasi',
  // Kartu Komposisi / Alokasi
  allocationCardTitle: 'Komposisi Alokasi RDPU',
  allocationCaptionPrefix: 'Alokasi per produk RDPU berdasarkan estimasi nilai pasar terkini dari',
  // Kartu Produk Dimiliki
  holdingsCardTitle: 'Produk Dimiliki',
  holdingsColProduct: 'Produk',
  holdingsColUnits: 'Unit',
  holdingsColNav: 'NAB',
  holdingsColCost: 'Modal Disetor',
  holdingsColValue: 'Nilai & Imbal Hasil',
  holdingsColUpdated: 'Diperbarui',
  // Empty state (AF-03) sesuai wf20 & mo20
  emptyTitle: 'Belum ada data portofolio',
  emptyDescription:
    'Portofolio akan tampil setelah Anda bertransaksi melalui partner berizin.',
  emptyPendingHintPrefix:
    'Anda memiliki transaksi pada Riwayat yang masih menunggu pemrosesan atau konfirmasi partner. Nilai portofolio hanya menghitung transaksi yang telah terkonfirmasi partner.',
  // State AF / EF sesuai wf20 & mo20
  af01Message:
    'Sesi Anda telah berakhir. Silakan masuk kembali untuk melihat portofolio.',
  af02Title: 'Portofolio tidak tersedia untuk akun ini',
  af02Message:
    'Portofolio hanya tersedia untuk karyawan dan customer individu.',
  noAccessTitle: 'Akses belum tervalidasi',
  noAccessMessage:
    'Portofolio belum dapat ditampilkan karena hak akses Anda belum tervalidasi.',
  ef06Title: 'Akses ditolak',
  ef06Message: 'Anda tidak memiliki akses ke portofolio ini.',
  ef06AdminReason:
    'Admin perusahaan tidak berhak melihat nilai, komposisi, maupun rincian kepemilikan portofolio individual karyawan.',
  ef03Title: 'Data tidak dapat ditampilkan',
  ef03Message:
    'Data portofolio tidak dapat ditampilkan karena identitas akun tidak sesuai.',
  af04Title: 'Data portofolio tidak tersedia',
  af04Message:
    'Kami belum dapat menerima data dari partner. Nilai tidak ditampilkan agar tidak keliru.',
  af05ExpiredMessage:
    'Data terakhir sudah terlalu lama untuk ditampilkan. Nilai tidak ditampilkan agar tidak keliru.',
  ef02InvalidResponseBanner:
    'Data terbaru tidak dapat digunakan. Ringkasan belum diperbarui.',
  ef05DirectDisplayCaption: 'Data ditampilkan langsung dari partner.',
  inactiveAccountTitle: 'Akun belum aktif',
  inactiveAccountMessage:
    'Status akun Anda saat ini belum aktif untuk melihat ringkasan portofolio.',
} as const;

export function getAllocationColorClass(index: number): string {
  return PORTFOLIO_ALLOCATION_COLORS[index % PORTFOLIO_ALLOCATION_COLORS.length];
}

/**
 * Format jumlah unit reksa dana Indonesia (maksimal 4 angka desimal, misal "327,7829 unit").
 */
export function formatPortfolioUnits(units: number | null | undefined): string {
  if (units == null || !Number.isFinite(units)) {
    return PORTFOLIO_COPY.notAvailable;
  }
  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(units) ? 0 : 2,
    maximumFractionDigits: 4,
  }).format(units);
  return `${formatted} unit`;
}

/**
 * Format NAB/unit dalam Rupiah dengan 2 angka desimal (misal "Rp 1.525,40").
 */
export function formatNavPerUnit(nav: number | null | undefined): string {
  if (nav == null || !Number.isFinite(nav)) {
    return PORTFOLIO_COPY.notAvailable;
  }
  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(nav);
  return `Rp ${formatted}`;
}

/**
 * Format nilai Rupiah bertanda (+/-) untuk imbal hasil nominal (misal "+Rp 12.450" / "-Rp 5.000" / "Rp 0").
 */
export function formatSignedRupiah(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) {
    return PORTFOLIO_COPY.notAvailable;
  }
  const rounded = Math.round(amount);
  const absFormatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(rounded));

  if (rounded > 0) return `+Rp ${absFormatted}`;
  if (rounded < 0) return `-Rp ${absFormatted}`;
  return `Rp ${absFormatted}`;
}

/**
 * Format persentase Indonesia dengan koma desimal (misal "+1,17%" atau "55,0%").
 */
export function formatPortfolioPercent(
  value: number | null | undefined,
  options?: { includeSign?: boolean; decimals?: number }
): string {
  if (value == null || !Number.isFinite(value)) {
    return PORTFOLIO_COPY.notAvailable;
  }
  const decimals = options?.decimals ?? 2;
  const includeSign = options?.includeSign ?? false;
  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(value));

  if (value > 0) return `${includeSign ? '+' : ''}${formatted}%`;
  if (value < 0) return `-${formatted}%`;
  return `${formatted}%`;
}

/**
 * Format tanggal + jam WIB (contoh: "25 Nov 2026, 09.00 WIB").
 */
export function formatPortfolioDateTime(isoString: string | null | undefined): string {
  if (!isoString) return PORTFOLIO_COPY.notAvailable;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return PORTFOLIO_COPY.notAvailable;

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
