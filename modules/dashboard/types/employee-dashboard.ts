import type { AuthSessionUser } from '@/modules/auth/types/login';
import type { OrcaSonarDashboardSummary } from './orca-sonar';

export type EmployeeMembershipStatus =
  | 'active'
  | 'pending_verification'
  | 'rejected'
  | 'inactive'
  | 'unlinked';

export type CompanyProgramStatus =
  | 'active'
  | 'pending_activation'
  | 'suspended'
  | 'unavailable';

export type ContributionSummaryStatus = 'ready' | 'stale' | 'empty' | 'unavailable';

export type DashboardShortcutKey = 'profil' | 'riwayat' | 'portofolio';

export interface EmployeeMembershipSummary {
  companyName: string | null;
  companyCode: string | null;
  membershipStatus: EmployeeMembershipStatus;
  programStatus: CompanyProgramStatus;
  /** Bernilai true hanya jika karyawan terhubung ke perusahaan dengan status keanggotaan aktif. */
  isLinkedActive: boolean;
  employeeNumber: string | null;
  department: string | null;
  jobPosition: string | null;
  verifiedAt: string | null;
}

export interface EmployeeContributionSummary {
  status: ContributionSummaryStatus;
  totalContribution: number | null;
  lastContribution: number | null;
  currency: 'IDR';
  /** Timestamp ISO dari sumber data resmi (ditampilkan dalam WIB di UI). */
  updatedAt: string | null;
  isStale: boolean;
  sourceLabel: string | null;
  errorMessage?: string;
}

export interface DashboardShortcutItem {
  key: DashboardShortcutKey;
  label: string;
  href: string;
  description: string;
  /** Menunjukkan apakah fitur tujuan sudah tersedia dan diizinkan untuk akun saat ini. */
  available: boolean;
}

export interface EmployeeDashboardData {
  user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType' | 'accountStatus'>;
  firstName: string;
  membership: EmployeeMembershipSummary;
  contribution: EmployeeContributionSummary;
  sonarSummary: OrcaSonarDashboardSummary;
  shortcuts: DashboardShortcutItem[];
  fetchedAt: string;
}

export type LoadEmployeeDashboardResult =
  | {
      ok: true;
      data: EmployeeDashboardData;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED';
      message: string;
    }
  | {
      ok: false;
      code: 'ROLE_MISMATCH';
      message: string;
      redirectPath: string;
      targetLabel: string;
    }
  | {
      ok: false;
      code: 'FORBIDDEN';
      message: string;
    }
  | {
      ok: false;
      code: 'SERVICE_UNAVAILABLE' | 'LOAD_FAILED';
      message: string;
    };

export type EmployeeDashboardInitialState =
  | {
      kind: 'ready';
      data: EmployeeDashboardData;
    }
  | {
      kind: 'role_mismatch';
      sessionUser: AuthSessionUser;
      redirectPath: string;
      targetLabel: string;
      message: string;
    }
  | {
      kind: 'forbidden';
      sessionUser: AuthSessionUser;
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

export type ReloadContributionResult =
  | {
      ok: true;
      contribution: EmployeeContributionSummary;
      fetchedAt: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'ROLE_MISMATCH' | 'UNAVAILABLE';
      message: string;
    };

export type ShortcutAccessResult =
  | {
      ok: true;
      allowed: true;
      key: DashboardShortcutKey;
      href: string;
      label: string;
    }
  | {
      ok: true;
      allowed: false;
      key: DashboardShortcutKey;
      label: string;
      message: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'ROLE_MISMATCH' | 'INVALID_SHORTCUT';
      message: string;
    };
