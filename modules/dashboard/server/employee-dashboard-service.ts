import 'server-only';
import { Prisma } from '@prisma/client';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { ACCOUNT_TYPES, type AccountType } from '@/modules/auth/types/register';
import { prisma } from '@/shared/lib/prisma';
import {
  EMPLOYEE_DASHBOARD_COPY as C,
  EMPLOYEE_SHORTCUT_DEFINITIONS,
  extractFirstName,
} from '../constants/employee-dashboard';
import type {
  CompanyProgramStatus,
  DashboardShortcutItem,
  DashboardShortcutKey,
  EmployeeContributionSummary,
  EmployeeMembershipStatus,
  EmployeeMembershipSummary,
  LoadEmployeeDashboardResult,
  ReloadContributionResult,
  ShortcutAccessResult,
} from '../types/employee-dashboard';
import {
  createEmptyContributionSummary,
  createUnavailableContributionSummary,
  fetchOfficialContributionSummary,
  type ContributionSourceFetcher,
} from './contribution-source';
import { getEmployeeSonarDashboardSummary } from './orca-sonar-service';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

function isUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return UNAVAILABLE_CODES.has(error.code);
  }
  return false;
}

function normalizeMembershipStatus(
  status: string | null | undefined,
  hasCompany: boolean
): EmployeeMembershipStatus {
  if (!hasCompany) {
    if (status === 'rejected' || status === 'inactive') {
      return status;
    }
    return status === 'pending_verification' ? 'pending_verification' : 'unlinked';
  }

  switch (status) {
    case 'active':
      return 'active';
    case 'pending_verification':
      return 'pending_verification';
    case 'rejected':
      return 'rejected';
    case 'inactive':
      return 'inactive';
    default:
      return 'pending_verification';
  }
}

function normalizeCompanyProgramStatus(
  company: {
    programStatus: string;
    isProgramActive: boolean;
  } | null
): CompanyProgramStatus {
  if (!company) {
    return 'unavailable';
  }

  if (company.programStatus === 'suspended') {
    return 'suspended';
  }

  if (company.programStatus === 'active' || company.isProgramActive) {
    return 'active';
  }

  if (company.programStatus === 'pending_activation') {
    return 'pending_activation';
  }

  return 'unavailable';
}

function buildRoleMismatchResult(accountType: AccountType) {
  const target = DASHBOARD_ROUTES[accountType];
  return {
    ok: false as const,
    code: 'ROLE_MISMATCH' as const,
    message: C.ef02Message,
    redirectPath: target.path,
    targetLabel: target.label,
  };
}

function buildShortcuts(isLinkedActive: boolean): DashboardShortcutItem[] {
  return EMPLOYEE_SHORTCUT_DEFINITIONS.map((item) => ({
    key: item.key,
    label: item.label,
    href: item.href,
    description: item.description,
    available: item.implemented && (!item.requiresActiveMembership || isLinkedActive),
  }));
}

async function queryEmployeeRecord(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      employeeProfile: {
        select: {
          companyId: true,
          employeeNumber: true,
          department: true,
          jobPosition: true,
          membershipStatus: true,
          verifiedAt: true,
          company: {
            select: {
              id: true,
              name: true,
              companyCode: true,
              programStatus: true,
              isProgramActive: true,
            },
          },
        },
      },
      employeeDetail: {
        select: {
          companyId: true,
          membershipStatus: true,
          company: {
            select: {
              id: true,
              name: true,
              companyCode: true,
              programStatus: true,
              isProgramActive: true,
            },
          },
        },
      },
    },
  });
}

type EmployeeRecord = NonNullable<Awaited<ReturnType<typeof queryEmployeeRecord>>>;

function mapMembership(record: EmployeeRecord): {
  companyId: string | null;
  membership: EmployeeMembershipSummary;
} {
  const company = record.employeeProfile?.company ?? record.employeeDetail?.company ?? null;
  const rawStatus =
    record.employeeProfile?.membershipStatus ?? record.employeeDetail?.membershipStatus ?? null;
  const membershipStatus = normalizeMembershipStatus(rawStatus, Boolean(company));
  const programStatus = normalizeCompanyProgramStatus(company);
  const isLinkedActive = Boolean(company) && membershipStatus === 'active';

  return {
    companyId: company?.id ?? null,
    membership: {
      companyName: company?.name ?? null,
      companyCode: company?.companyCode ?? null,
      membershipStatus,
      programStatus,
      isLinkedActive,
      employeeNumber: record.employeeProfile?.employeeNumber ?? null,
      department: record.employeeProfile?.department ?? null,
      jobPosition: record.employeeProfile?.jobPosition ?? null,
      verifiedAt: record.employeeProfile?.verifiedAt
        ? record.employeeProfile.verifiedAt.toISOString()
        : null,
    },
  };
}

export interface LoadEmployeeDashboardOptions {
  /** Jika rute/query menyertakan identitas pengguna lain, sistem menolak sebelum query target (EF-03). */
  requestedUserId?: string | null;
  /** Dapat disuntikkan pada pengujian terisolasi untuk mensimulasikan AF-02/AF-03/AF-04. */
  contributionFetcher?: ContributionSourceFetcher;
}

/**
 * Data fetcher utama Dashboard Karyawan (PB-10).
 * - Identitas selalu diambil dari sesi terautentikasi (`sessionUser.id`).
 * - Memastikan peran adalah `employee` (EF-02) sebelum membaca data karyawan.
 * - Menolak permintaan data pengguna lain (EF-03).
 * - Mengisolasi kegagalan sumber kontribusi agar bagian lain tetap tampil (AF-04).
 */
export async function getEmployeeDashboardBySession(
  sessionUser: AuthSessionUser,
  options: LoadEmployeeDashboardOptions = {}
): Promise<LoadEmployeeDashboardResult> {
  if (sessionUser.accountType !== 'employee') {
    return buildRoleMismatchResult(sessionUser.accountType);
  }

  const requestedId = options.requestedUserId?.trim();
  if (requestedId && requestedId !== sessionUser.id) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: C.ef03Message,
    };
  }

  const contributionFetcher = options.contributionFetcher ?? fetchOfficialContributionSummary;

  try {
    const record = await queryEmployeeRecord(sessionUser.id);
    if (!record || record.accountStatus !== 'active' || !record.emailVerified) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.ef01Message,
      };
    }

    if (!isAccountType(record.accountType)) {
      return {
        ok: false,
        code: 'LOAD_FAILED',
        message: C.ef04Message,
      };
    }

    if (record.accountType !== 'employee') {
      return buildRoleMismatchResult(record.accountType);
    }

    const { companyId, membership } = mapMembership(record);

    const [contribution, sonarSummary] = await Promise.all([
      (async (): Promise<EmployeeContributionSummary> => {
        if (!membership.isLinkedActive || !companyId) {
          return createEmptyContributionSummary();
        }
        try {
          return await contributionFetcher({
            userId: record.id,
            companyId,
          });
        } catch {
          // AF-04: Sebagian sumber data tidak tersedia — tetap tampilkan status keanggotaan & pintasan.
          return createUnavailableContributionSummary();
        }
      })(),
      getEmployeeSonarDashboardSummary({
        userId: record.id,
        companyId,
      }),
    ]);

    return {
      ok: true,
      data: {
        user: {
          id: record.id,
          fullName: record.fullName,
          email: record.email,
          accountType: 'employee',
          accountStatus: 'active',
        },
        firstName: extractFirstName(record.fullName),
        membership,
        contribution,
        sonarSummary,
        shortcuts: buildShortcuts(membership.isLinkedActive),
        fetchedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef04Message,
      };
    }
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.ef04Message,
    };
  }
}

/**
 * Memuat ulang khusus ringkasan kontribusi (AF-04 tombol "Muat Ulang").
 */
export async function reloadEmployeeContributionBySession(
  sessionUser: AuthSessionUser,
  contributionFetcher: ContributionSourceFetcher = fetchOfficialContributionSummary
): Promise<ReloadContributionResult> {
  if (sessionUser.accountType !== 'employee') {
    return {
      ok: false,
      code: 'ROLE_MISMATCH',
      message: C.ef02Message,
    };
  }

  try {
    const record = await queryEmployeeRecord(sessionUser.id);
    if (!record || record.accountStatus !== 'active' || !record.emailVerified) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.ef01Message,
      };
    }

    if (record.accountType !== 'employee') {
      return {
        ok: false,
        code: 'ROLE_MISMATCH',
        message: C.ef02Message,
      };
    }

    const { companyId, membership } = mapMembership(record);
    if (!membership.isLinkedActive || !companyId) {
      return {
        ok: true,
        contribution: createEmptyContributionSummary(),
        fetchedAt: new Date().toISOString(),
      };
    }

    try {
      const contribution = await contributionFetcher({
        userId: record.id,
        companyId,
      });
      return {
        ok: true,
        contribution,
        fetchedAt: new Date().toISOString(),
      };
    } catch {
      return {
        ok: true,
        contribution: createUnavailableContributionSummary(),
        fetchedAt: new Date().toISOString(),
      };
    }
  } catch {
    return {
      ok: false,
      code: 'UNAVAILABLE',
      message: C.partialErrorMessage,
    };
  }
}

/**
 * Pemeriksaan hak akses fitur tujuan pintasan di sisi server (uf10 langkah 11-12).
 */
export async function verifyEmployeeShortcutAccess(
  sessionUser: AuthSessionUser,
  shortcutKey: DashboardShortcutKey
): Promise<ShortcutAccessResult> {
  if (sessionUser.accountType !== 'employee') {
    return {
      ok: false,
      code: 'ROLE_MISMATCH',
      message: C.ef02Message,
    };
  }

  const definition = EMPLOYEE_SHORTCUT_DEFINITIONS.find((item) => item.key === shortcutKey);
  if (!definition) {
    return {
      ok: false,
      code: 'INVALID_SHORTCUT',
      message: C.shortcutDeniedMessage,
    };
  }

  try {
    const record = await queryEmployeeRecord(sessionUser.id);
    if (!record || record.accountStatus !== 'active' || !record.emailVerified) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.ef01Message,
      };
    }

    if (record.accountType !== 'employee') {
      return {
        ok: false,
        code: 'ROLE_MISMATCH',
        message: C.ef02Message,
      };
    }

    const { membership } = mapMembership(record);
    const isAllowed =
      definition.implemented && (!definition.requiresActiveMembership || membership.isLinkedActive);

    if (!isAllowed) {
      return {
        ok: true,
        allowed: false,
        key: definition.key,
        label: definition.label,
        message: C.shortcutDeniedMessage,
      };
    }

    return {
      ok: true,
      allowed: true,
      key: definition.key,
      href: definition.href,
      label: definition.label,
    };
  } catch {
    return {
      ok: true,
      allowed: false,
      key: definition.key,
      label: definition.label,
      message: C.shortcutDeniedMessage,
    };
  }
}
