import type { AuthSessionUser } from '@/modules/auth/types/login';

export type PortfolioAvailabilityStatus =
  | 'AVAILABLE'
  | 'EMPTY'
  | 'STALE_SNAPSHOT'
  | 'UNAVAILABLE';

export type PortfolioValuationSource =
  | 'PB19_CONFIRMED_TRANSACTIONS'
  | 'PARTNER_SNAPSHOT'
  | 'HYBRID_SNAPSHOT_AND_PB19';

export interface PortfolioAllocationItem {
  key: string;
  productId: string | null;
  productSlug: string | null;
  label: string;
  marketValueIdr: number;
  investedCostIdr: number;
  /** Bobot komposisi dalam basis points (total tepat 10000 = 100,00%). */
  allocationBps: number;
  /** Persentase tampilan 0..100 dengan 1-2 desimal. */
  allocationPercent: number;
  /** Token kelas Tailwind untuk bar warna komposisi sesuai palet mo20. */
  colorClass: string;
}

export interface PortfolioHoldingRow {
  key: string;
  productId: string | null;
  productSlug: string | null;
  productCode: string | null;
  productName: string;
  assetCategory: string;
  partnerName: string | null;
  /** Jumlah transaksi berhasil PB-19 yang membentuk posisi ini. */
  confirmedTransactionCount: number;
  /** Nullable sesuai AF-06 ("Tidak tersedia", jangan dikarang). */
  units: number | null;
  averagePurchaseNav: number | null;
  currentNavPerUnit: number | null;
  navDate: string | null;
  investedCostIdr: number | null;
  marketValueIdr: number | null;
  gainLossIdr: number | null;
  gainLossPercent: number | null;
  gainLossBps: number | null;
  allocationBps: number | null;
  allocationPercent: number | null;
  /** Penanda apakah NAB terkini dihitung dengan referensi imbal hasil historis mode sandbox. */
  isEstimatedSandboxValuation: boolean;
  historicalReturn1YrBps: number | null;
  updatedAt: string | null;
}

export interface PortfolioTotalsSummary {
  currency: string;
  totalInvestedCostIdr: number;
  totalMarketValueIdr: number;
  totalGainLossIdr: number;
  totalGainLossPercent: number;
  totalGainLossBps: number;
  /** Null jika tidak satu pun holding memiliki data unit. */
  totalUnits: number | null;
  confirmedTransactionCount: number;
  productCount: number;
}

export interface PortfolioWorkspaceData {
  sessionUser: AuthSessionUser;
  companyName: string | null;
  availabilityStatus: PortfolioAvailabilityStatus;
  valuationSource: PortfolioValuationSource;
  /** Nama sumber data utama (mis. nama partner berizin atau "Partner Sandbox"). */
  sourceLabel: string;
  /** Apakah data berasal dari simulasi sandbox PB-19/estimasi referensi. */
  isSandboxMode: boolean;
  /** Waktu valuasi dari sumber eksternal/transaksi (nullable sesuai EF-04). */
  sourceAsOf: string | null;
  /** Waktu data diterima / diproses oleh Orca. */
  receivedAt: string;
  /** Catatan opsional terkait status data (mis. data lama / cache gagal disimpan). */
  statusBanner: {
    tone: 'warning' | 'info';
    message: string;
    allowRetry?: boolean;
  } | null;
  /** Caption ringkas di bawah nilai total kartu Total Nilai Portofolio. */
  summaryCaption: string;
  /** Apakah pengguna memiliki transaksi yang masih diproses/belum terkonfirmasi pada PB-19. */
  pendingTransactionCount: number;
  /** Apakah peserta karyawan punya instruksi Orca Stream aktif. */
  hasActiveInstruction: boolean;
  totals: PortfolioTotalsSummary | null;
  allocations: PortfolioAllocationItem[];
  holdings: PortfolioHoldingRow[];
}

export type PortfolioErrorCode =
  | 'UNAUTHENTICATED'
  | 'INACTIVE_ACCOUNT'
  | 'ROLE_NOT_ALLOWED'
  | 'ACCESS_NOT_VALIDATED'
  | 'OWNER_MISMATCH'
  | 'STALE_EXPIRED'
  | 'UNAVAILABLE';

export type LoadPortfolioResult =
  | { ok: true; data: PortfolioWorkspaceData }
  | {
      ok: false;
      code: PortfolioErrorCode;
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    };
