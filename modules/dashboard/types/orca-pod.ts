import type { AuthSessionUser } from '@/modules/auth/types/login';
import type { CompanyProgramStatus } from './employee-dashboard';

export type OrcaPodAvailabilityStatus =
  | 'AVAILABLE'
  | 'EMPTY'
  | 'INSUFFICIENT_COHORT'
  | 'SOURCE_UNAVAILABLE';

export type OrcaPodFreshnessStatus = 'fresh' | 'stale';

export type OrcaPodTenureBand = 'all' | 'lt_1y' | '1_to_3y' | 'gt_3y';

export interface OrcaPodPeriodOption {
  /** Format YYYY-MM, contoh: "2026-11". */
  key: string;
  /** Label Bahasa Indonesia baku, contoh: "November 2026". */
  label: string;
  periodStartIso: string;
  periodEndIso: string;
}

export interface OrcaPodFilterSelection {
  periodKey: string;
  /** "all" atau nama kelompok/departemen yang lolos ambang privasi. */
  cohort: string;
  tenureBand: OrcaPodTenureBand;
}

/**
 * Ringkasan partisipasi karyawan secara agregat (terundang vs aktif).
 * Seluruh nilai numerik disetel `null` jika populasi berada di bawah ambang privasi k-anonymity.
 */
export interface OrcaPodParticipationAggregate {
  meetsPrivacyThreshold: boolean;
  /** Total karyawan terundang & terdaftar pada cakupan program perusahaan hingga akhir periode. */
  invitedEmployeeCount: number | null;
  /** Jumlah karyawan dengan status keanggotaan aktif pada program perusahaan. */
  activeEmployeeCount: number | null;
  /** Jumlah karyawan aktif yang telah memberikan persetujuan eksplisit PB-16. */
  consentedParticipantCount: number | null;
  /** Jumlah karyawan aktif yang memiliki instruksi berkala aktif PB-17. */
  activeInstructionParticipantCount: number | null;
  /** Tingkat partisipasi aktif terhadap terundang dalam persen (0-100), dibulatkan 1 desimal. */
  participationRatePct: number | null;
  /** Tingkat partisipasi dalam basis points (0-10000) untuk penyimpanan snapshot konsisten. */
  participationRateBps: number | null;
}

/**
 * Ringkasan konsistensi kontribusi berkala tingkat organisasi secara agregat.
 * Tidak pernah memuat nominal Rupiah, gaji, maupun detail transaksi per individu.
 */
export interface OrcaPodContributionConsistencyAggregate {
  status: 'ready' | 'empty' | 'insufficient_cohort' | 'unavailable';
  /** Total instruksi berkala berstatus ACTIVE pada organisasi (agregat). */
  activeInstructionCount: number | null;
  /** Rata-rata konsistensi eksekusi/keaktifan kontribusi berkala (%) dalam jendela 3 bulan periode laporan. */
  averageConsistencyPct: number | null;
  /** Rata-rata jumlah bulan berkontribusi aktif per peserta berkontribusi dalam jendela evaluasi (maks 3 bulan). */
  averageConsistentMonths: number | null;
  /** Persentase peserta instruksi aktif yang menjaga konsistensi penuh selama jendela evaluasi (%). */
  fullConsistencySharePct: number | null;
  /** Jumlah bulan evaluasi yang digunakan sebagai penyebut (misal: 3 bulan terakhir). */
  evaluationWindowMonths: number;
}

export type OrcaPodGoalBucketKey =
  | '0_25'
  | '26_50'
  | '51_75'
  | '76_99'
  | '100';

export interface OrcaPodGoalProgressBucket {
  key: OrcaPodGoalBucketKey;
  label: string;
  /** Persentase proporsi tujuan/peserta pada rentang ini (0-100). Null bila disembunyikan karena di bawah ambang privasi. */
  sharePct: number | null;
  /** Penanda bahwa rentang ini disembunyikan demi menjaga privasi kelompok kecil. */
  isHiddenForPrivacy: boolean;
}

export interface OrcaPodGoalCategoryDistributionItem {
  categoryKey: string;
  label: string;
  sharePct: number;
  isMergedGroup: boolean;
}

/**
 * Distribusi pencapaian Orca Goals secara agregat tingkat organisasi.
 * Tidak pernah mengekspos nama tujuan pribadi, target nominal Rupiah, saldo portofolio, atau identitas pemilik.
 */
export interface OrcaPodGoalsDistributionAggregate {
  status: 'ready' | 'empty' | 'insufficient_cohort' | 'unavailable';
  /** Persentase karyawan aktif yang telah menetapkan minimal 1 Orca Goal (0-100). */
  goalAdoptionRatePct: number | null;
  /** Rata-rata persentase progres pencapaian Orca Goals secara agregat (0-100). */
  averageProgressPct: number | null;
  /** Persentase tujuan aktif/selesai yang sudah mencapai target 100% secara agregat. */
  completedGoalSharePct: number | null;
  /** Distribusi persentase pencapaian per rentang progres (0-25%, 26-50%, 51-75%, 76-99%, 100%). */
  buckets: OrcaPodGoalProgressBucket[];
  /** Distribusi kategori tujuan finansial yang telah melalui ambang privasi/penggabungan. */
  categories: OrcaPodGoalCategoryDistributionItem[];
  hasPrivacySuppression: boolean;
}

export interface OrcaPodCohortRow {
  id: string;
  label: string;
  /** Tingkat partisipasi kelompok dalam persen (0-100). Null jika disembunyikan (A3). */
  participationRatePct: number | null;
  /** Menandai baris hasil penggabungan beberapa kelompok kecil ("Kelompok Lainnya"). */
  isMergedGroup: boolean;
  /** Menandai baris kelompok kecil yang disembunyikan sepenuhnya (A3). */
  isHiddenForPrivacy: boolean;
}

export interface OrcaPodCohortBreakdown {
  status: 'ready' | 'empty' | 'masked_by_filter_risk' | 'suppressed_all' | 'unavailable';
  rows: OrcaPodCohortRow[];
  /** Daftar opsi kelompok aman untuk dropdown filter (hanya kelompok yang memenuhi ambang privasi). */
  availableFilterCohorts: string[];
  hasMergedSmallGroup: boolean;
  hasHiddenSmallGroup: boolean;
  suppressedCohortCount: number;
}

export interface OrcaPodOrganizationSummary {
  companyId: string;
  companyName: string;
  companyCode: string | null;
  programStatus: CompanyProgramStatus;
}

export interface OrcaPodAuthorizedOrgOption {
  companyId: string;
  companyName: string;
}

export interface OrcaPodWorkspaceData {
  user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType' | 'accountStatus'>;
  organization: OrcaPodOrganizationSummary;
  authorizedOrganizations: OrcaPodAuthorizedOrgOption[];
  availabilityStatus: OrcaPodAvailabilityStatus;
  privacyMinCohortThreshold: number;
  selectedFilter: OrcaPodFilterSelection;
  periodOptions: OrcaPodPeriodOption[];
  /** True apabila kombinasi filter berisiko mengisolasi/mengungkap individu (A4). */
  filterRiskBlocked: boolean;
  filterRiskMessage?: string;
  /** Pesan peringatan A3 apabila ada kelompok kecil yang disembunyikan atau digabung. */
  privacySuppressionMessage?: string;
  /** Pesan penolakan modal A7 apabila terdeteksi upaya drill-down individu. */
  blockedDrilldownMessage?: string;
  participation: OrcaPodParticipationAggregate;
  contributionConsistency: OrcaPodContributionConsistencyAggregate;
  goalsDistribution: OrcaPodGoalsDistributionAggregate;
  cohortBreakdown: OrcaPodCohortBreakdown;
  /** Waktu pembaruan data sumber (ISO string). */
  sourceDataAsOf: string | null;
  /** Waktu snapshot dihitung/dimuat oleh server (ISO string). */
  computedAt: string;
  freshnessStatus: OrcaPodFreshnessStatus;
  snapshotId: string | null;
}

export type LoadOrcaPodResult =
  | {
      ok: true;
      data: OrcaPodWorkspaceData;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'UNAUTHORIZED_ORG'
        | 'FORBIDDEN_CROSS_ORG'
        | 'SERVICE_UNAVAILABLE'
        | 'LOAD_FAILED';
      message: string;
      fallbackPath?: string;
      fallbackLabel?: string;
    };

export type RejectOrcaPodDrilldownResult = {
  ok: false;
  code: 'UNAUTHENTICATED' | 'FORBIDDEN_INDIVIDUAL_DRILLDOWN';
  message: string;
};

export type OrcaPodInitialState =
  | {
      kind: 'ready';
      data: OrcaPodWorkspaceData;
    }
  | {
      kind: 'session_expired';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
    }
  | {
      kind: 'unauthorized_org';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
      fallbackPath?: string;
      fallbackLabel?: string;
    }
  | {
      kind: 'cross_org_forbidden';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
      message: string;
    };
