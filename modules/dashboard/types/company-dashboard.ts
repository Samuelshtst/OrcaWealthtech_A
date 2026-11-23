import type { AuthSessionUser } from '@/modules/auth/types/login';
import type { CompanyProgramStatus } from './employee-dashboard';

export type CompanyVerificationStatus = 'verified' | 'pending_verification' | 'rejected';

export type CompanyDivisionStatus = 'ready' | 'empty' | 'suppressed_all' | 'unavailable';

export interface CompanyOrganizationSummary {
  companyId: string;
  companyName: string;
  companyCode: string | null;
  registrationStatus: CompanyVerificationStatus;
  programStatus: CompanyProgramStatus;
  /** Timestamp ISO pembaruan data terbaru (null bila belum ada data program). */
  lastUpdatedAt: string | null;
}

export interface CompanyParticipationMetrics {
  /** Bernilai true jika belum ada data partisipasi karyawan sama sekali (AF-04). */
  isEmpty: boolean;
  activeParticipants: number;
  pendingVerificationParticipants: number;
}

export interface CompanyDivisionParticipationItem {
  /** Nama divisi atau "Lainnya*" untuk kelompok kecil yang digabung (AC-3 / AF-03). */
  label: string;
  /** Jumlah agregat peserta aktif pada kelompok ini (tidak pernah memuat data individu). */
  count: number;
  /** Persentase lebar bar terhadap nilai maksimum (0..100). */
  barPercentage: number;
  /** True apabila baris ini merupakan gabungan kelompok kecil demi privasi karyawan. */
  isSuppressedGroup: boolean;
}

export interface CompanyDivisionSummary {
  status: CompanyDivisionStatus;
  items: CompanyDivisionParticipationItem[];
  /** True jika ada satu atau lebih kelompok kecil yang digabung atau disembunyikan (AF-03). */
  hasPrivacySuppression: boolean;
  /** True jika terdapat divisi kecil tersisa yang angkanya disembunyikan agar tidak dapat diidentifikasi. */
  hasHiddenSmallGroup: boolean;
  /** Ambang minimum kelompok yang dipakai server untuk perlindungan privasi. */
  privacyThreshold: number;
  errorMessage?: string;
}

export interface CompanyDashboardData {
  user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType' | 'accountStatus'>;
  organization: CompanyOrganizationSummary;
  metrics: CompanyParticipationMetrics;
  divisions: CompanyDivisionSummary;
  fetchedAt: string;
  /** Pesan banner error EF-02 apabila admin mencoba mengakses saldo/portofolio individu. */
  blockedIndividualAccessMessage?: string;
}

export type LoadCompanyDashboardResult =
  | {
      ok: true;
      data: CompanyDashboardData;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED';
      message: string;
    }
  | {
      ok: false;
      code: 'UNAUTHORIZED_ORG';
      message: string;
      /** Opsional untuk mengarahkan pengguna non-company_admin kembali ke dashboard perannya. */
      fallbackPath?: string;
      fallbackLabel?: string;
    }
  | {
      ok: false;
      code: 'FORBIDDEN_CROSS_ORG';
      message: string;
    }
  | {
      ok: false;
      code: 'SERVICE_UNAVAILABLE' | 'LOAD_FAILED';
      message: string;
    };

export type CompanyDashboardInitialState =
  | {
      kind: 'ready';
      data: CompanyDashboardData;
    }
  | {
      kind: 'unauthorized_org';
      sessionUser: AuthSessionUser;
      message: string;
      fallbackPath?: string;
      fallbackLabel?: string;
    }
  | {
      kind: 'cross_org_forbidden';
      sessionUser: AuthSessionUser;
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

export type ReloadCompanyDivisionsResult =
  | {
      ok: true;
      divisions: CompanyDivisionSummary;
      fetchedAt: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'UNAUTHORIZED_ORG' | 'UNAVAILABLE';
      message: string;
    };
