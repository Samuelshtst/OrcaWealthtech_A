import type {
  RdpuRiskLevel,
  RdpuSortOption,
  RdpuSourceSyncStatus,
} from '../types/rdpu-catalog';

export const INVESTMENT_CATALOG_PATH = '/produk';

export const RDPU_SORT_OPTIONS: readonly { value: RdpuSortOption; label: string }[] = [
  { value: 'default', label: 'Urutan Standar' },
  { value: 'return_desc', label: 'Imbal Hasil Historis Tertinggi' },
  { value: 'min_invest_asc', label: 'Minimum Investasi Terendah' },
  { value: 'fee_asc', label: 'Biaya Pengelolaan Terendah' },
] as const;

export const RDPU_MIN_INVESTMENT_FILTERS: readonly {
  value: string;
  amount: number | null;
  label: string;
}[] = [
  { value: 'all', amount: null, label: 'Semua Minimum' },
  { value: '10000', amount: 10000, label: 'Maks. Rp 10.000' },
  { value: '50000', amount: 50000, label: 'Maks. Rp 50.000' },
  { value: '100000', amount: 100000, label: 'Maks. Rp 100.000' },
] as const;

export const RDPU_RISK_LEVEL_META: Record<
  RdpuRiskLevel,
  { label: string; description: string; tone: 'success' | 'warning' | 'error' }
> = {
  low: {
    label: 'Rendah',
    description: 'Fluktuasi nilai umumnya lebih terjaga karena ditempatkan pada instrumen pasar uang berjangka pendek, namun tetap memiliki risiko.',
    tone: 'success',
  },
  moderate: {
    label: 'Moderat',
    description: 'Memiliki tingkat fluktuasi menengah sesuai pergerakan pasar instrumen pendapatan tetap atau campuran.',
    tone: 'warning',
  },
  high: {
    label: 'Tinggi',
    description: 'Memiliki fluktuasi nilai yang signifikan mengikuti pergerakan pasar modal.',
    tone: 'error',
  },
};

export const RDPU_SYNC_STATUS_META: Record<
  RdpuSourceSyncStatus,
  { label: string; tone: 'success' | 'warning' }
> = {
  up_to_date: {
    label: 'Terkini',
    tone: 'success',
  },
  stale: {
    label: 'Belum Diperbarui',
    tone: 'warning',
  },
  sync_failed: {
    label: 'Belum Diperbarui',
    tone: 'warning',
  },
};

/** Microcopy baku Bahasa Indonesia selaras wf15-informasi-produk-rdpu.md & mo15-informasi-produk-rdpu.html. */
export const RDPU_COPY = {
  pageTitle: 'Produk Investasi',
  pageSubtitle: 'Informasi produk Reksa Dana Pasar Uang (RDPU) dari partner berizin.',
  mvpScopeNote: 'Katalog hanya menampilkan produk Reksa Dana Pasar Uang (RDPU).',
  listHeading: 'Daftar Produk RDPU',
  loadingText: 'Memuat produk...',
  backToCatalog: 'Kembali ke Katalog',
  viewDetail: 'Lihat Detail',
  quickPreview: 'Pratinjau Cepat',
  openFullDetail: 'Buka Halaman Detail',
  notAvailable: 'Tidak tersedia',
  retryButton: 'Coba Lagi',
  resetFilterButton: 'Reset Filter',

  // Disclaimer & Netralitas (AC-4)
  neutralDisclaimer:
    'Informasi ini bersifat informatif, bukan jaminan imbal hasil atau rekomendasi beli/jual.',
  historicalReturnNotice:
    'Imbal hasil historis merupakan data kinerja masa lalu dari sumber partner berizin dan bukan jaminan kinerja di masa mendatang.',
  boundaryNotice:
    'Melihat informasi produk tidak membuat persetujuan program investasi maupun instruksi transaksi.',

  // State Katalog & Error (AF-01..AF-08, EF-01..EF-02)
  emptyTitle: 'Belum ada produk',
  emptyMessage: 'Produk RDPU belum tersedia. Silakan kembali lagi nanti.',
  filteredEmptyTitle: 'Tidak ada produk yang cocok',
  filteredEmptyMessage:
    'Tidak ditemukan produk RDPU yang sesuai dengan filter Anda. Ubah kata kunci atau atur ulang filter.',
  catalogFailTitle: 'Katalog tidak tersedia',
  catalogFailBody: 'Produk tidak ditampilkan karena datanya belum dapat diverifikasi.',

  af01Title: 'Sesi Berakhir',
  af01Message: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
  af01Button: 'Masuk',

  af02Title: 'Layanan Tidak Tersedia',
  af02Message:
    'Layanan informasi produk belum tersedia untuk tipe akun atau status akses Anda.',
  af02Button: 'Lihat Profil Saya',

  af04Title: 'Produk Tidak Tersedia',
  af04Message: 'Produk ini tidak tersedia. Kembali ke katalog untuk melihat produk lainnya.',

  af05BannerPrefix:
    'Pembaruan data gagal. Menampilkan data terakhir yang berhasil diperbarui pada',

  af08Banner:
    'Sebagian produk belum ditampilkan karena sumber informasinya belum terverifikasi.',

  ef01Banner: 'Katalog produk sementara tidak dapat dimuat. Silakan coba lagi.',
  ef02Banner: 'Detail produk gagal dimuat. Anda masih dapat kembali ke katalog.',
} as const;

export interface RdpuEducationPoint {
  id: string;
  title: string;
  summary: string;
}

/** Edukasi netral profil risiko RDPU & pemisahan peran ekosistem (us15, wf15, PRD BR-04/BR-05). */
export const RDPU_RISK_EDUCATION = {
  heading: 'Edukasi Profil Risiko RDPU & Batas Peran Platform',
  intro:
    'Reksa Dana Pasar Uang (RDPU) menempatkan 100% portofolio pada instrumen pasar uang dalam negeri dan/atau efek bersifat utang dengan jatuh tempo kurang dari 1 tahun. Meskipun tergolong berisiko rendah, RDPU tidak bebas risiko.',
  riskPoints: [
    {
      id: 'market-risk',
      title: 'Risiko Perubahan Nilai Aktiva Bersih (Pasar)',
      summary:
        'Nilai unit penyertaan dapat berfluktuasi mengikuti kondisi ekonomi, nilai pasar instrumen jangka pendek, dan kebijakan moneter.',
    },
    {
      id: 'interest-rate-risk',
      title: 'Risiko Perubahan Suku Bunga',
      summary:
        'Perubahan suku bunga acuan dapat memengaruhi tingkat imbal hasil deposito maupun instrumen pasar uang di dalam portofolio.',
    },
    {
      id: 'liquidity-risk',
      title: 'Risiko Likuiditas',
      summary:
        'Pencairan unit penyertaan bergantung pada ketersediaan likuiditas instrumen dan ketentuan waktu penyelesaian (settlement) dari Manajer Investasi serta Bank Kustodian.',
    },
    {
      id: 'default-risk',
      title: 'Risiko Wanprestasi Penerbit Instrumen',
      summary:
        'Terdapat potensi pihak penerbit efek utang jangka pendek atau bank penempatan deposito tidak dapat memenuhi kewajibannya tepat waktu.',
    },
  ] satisfies readonly RdpuEducationPoint[],
  roleSeparationTitle: 'Pemisahan Peran & Alur Data',
  roleSeparationBody:
    'Orca Wealthtech berperan sebagai infrastruktur teknologi penyedia informasi dan penghubung instruksi, bukan sebagai APERD, Manajer Investasi, Bank Kustodian, maupun penasihat investasi. Pengelolaan dana, verifikasi e-KYC, dan pemrosesan transaksi dilakukan langsung oleh mitra keuangan berizin OJK.',
} as const;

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

/** Format timestamp ISO ke format baku WIB: "23 Nov 2026, 09.00 WIB". */
export function formatWibDateTime(isoString: string | null | undefined): string {
  if (!isoString) return RDPU_COPY.notAvailable;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return RDPU_COPY.notAvailable;

  const wibTime = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
  const day = wibTime.getUTCDate();
  const month = WIB_MONTHS_SHORT[wibTime.getUTCMonth()];
  const year = wibTime.getUTCFullYear();
  const hours = String(wibTime.getUTCHours()).padStart(2, '0');
  const minutes = String(wibTime.getUTCMinutes()).padStart(2, '0');

  return `${day} ${month} ${year}, ${hours}.${minutes} WIB`;
}

/** Format tanggal singkat WIB: "23 Nov 2026". */
export function formatShortWibDate(isoString: string | null | undefined): string {
  if (!isoString) return RDPU_COPY.notAvailable;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return RDPU_COPY.notAvailable;

  const wibTime = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
  const day = wibTime.getUTCDate();
  const month = WIB_MONTHS_SHORT[wibTime.getUTCMonth()];
  const year = wibTime.getUTCFullYear();

  return `${day} ${month} ${year}`;
}

/** Format basis points ke persen format Indonesia, mis. 485 -> "4,85%". */
export function formatBpsToPercent(bps: number | null | undefined): string {
  if (bps === null || bps === undefined || Number.isNaN(bps)) {
    return RDPU_COPY.notAvailable;
  }
  const value = bps / 100;
  return `${value.toFixed(2).replace('.', ',')}%`;
}
