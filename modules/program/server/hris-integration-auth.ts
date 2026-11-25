import 'server-only';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import {
  normalizeVerificationStatus,
  queryCompanyAdminAuthorization,
} from '@/modules/dashboard/server/company-admin-auth';
import { prisma } from '@/shared/lib/prisma';
import { HRIS_COPY as C } from '../constants/hris-integration';
import type {
  HrisAccessRole,
  HrisAuthFailure,
  HrisAuthorizedCompanyOption,
  HrisPermissionScope,
  HrisSandboxApprovalStatus,
} from '../types/hris-integration';

export interface AuthorizedHrisCompanyScope extends HrisAuthorizedCompanyOption {
  hrisSandboxApprovedAt: Date | null;
}

export interface HrisAuthorizationSuccess {
  ok: true;
  user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
  company: AuthorizedHrisCompanyScope;
  organizations: HrisAuthorizedCompanyOption[];
}

export type HrisAuthorizationResult = HrisAuthorizationSuccess | HrisAuthFailure;

export function normalizeSandboxApprovalStatus(
  value: string | null | undefined
): HrisSandboxApprovalStatus {
  if (value === 'approved') return 'approved';
  if (value === 'suspended') return 'suspended';
  return 'pending';
}

export function normalizePermissionScope(
  value: string | null | undefined
): HrisPermissionScope {
  return value === 'hris_sandbox_view' ? 'hris_sandbox_view' : 'hris_sandbox_manage';
}

/**
 * Memeriksa kewenangan akses PB-14 dari sesi JWT terautentikasi:
 * 1. Admin perusahaan aktif (sumber otoritas PB-12: `company_admins` + kompatibilitas PB-07)
 *    mendapat izin penuh `hris_sandbox_manage`.
 * 2. Petugas integrasi non-admin yang memiliki record eksplisit aktif pada
 *    `company_integration_accesses` untuk perusahaan terverifikasi juga diizinkan
 *    sesuai `permissionScope` (`hris_sandbox_manage` / `hris_sandbox_view`).
 * 3. Permintaan `requestedCompanyId` di luar daftar kewenangan ditolak tegas (EF-02)
 *    tanpa membaca maupun membocorkan data perusahaan target.
 */
export async function resolveHrisIntegrationAuthorization(
  sessionUser: AuthSessionUser,
  requestedCompanyId?: string
): Promise<HrisAuthorizationResult> {
  const adminAuth = await queryCompanyAdminAuthorization(sessionUser.id);
  if (
    !adminAuth ||
    adminAuth.user.accountStatus !== 'active' ||
    !adminAuth.user.emailVerified
  ) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const scopeMap = new Map<string, AuthorizedHrisCompanyScope>();

  // 1. Kumpulkan perusahaan dari kewenangan admin perusahaan aktif (PB-12).
  if (adminAuth.user.accountType === 'company_admin' && adminAuth.verifiedCompanies.length > 0) {
    const adminCompanyIds = adminAuth.verifiedCompanies.map((c) => c.companyId);
    const companyRows = await prisma.company.findMany({
      where: { id: { in: adminCompanyIds } },
      select: {
        id: true,
        name: true,
        hrisSandboxApprovalStatus: true,
        hrisSandboxApprovedAt: true,
        profile: { select: { legalName: true } },
      },
    });
    const companyById = new Map(companyRows.map((row) => [row.id, row]));

    for (const item of adminAuth.verifiedCompanies) {
      const row = companyById.get(item.companyId);
      if (!row) continue;
      scopeMap.set(item.companyId, {
        companyId: item.companyId,
        legalName: row.profile?.legalName?.trim() || row.name,
        hrisSandboxApprovalStatus: normalizeSandboxApprovalStatus(
          row.hrisSandboxApprovalStatus
        ),
        hrisSandboxApprovedAt: row.hrisSandboxApprovedAt,
        accessRole: 'company_admin',
        permissionScope: 'hris_sandbox_manage',
      });
    }
  }

  // 2. Kumpulkan perusahaan dari permission eksplisit petugas integrasi (`company_integration_accesses`).
  const explicitAccesses = await prisma.companyIntegrationAccess.findMany({
    where: {
      userId: sessionUser.id,
      status: 'active',
    },
    orderBy: { grantedAt: 'asc' },
    select: {
      companyId: true,
      permissionScope: true,
      company: {
        select: {
          id: true,
          name: true,
          registrationStatus: true,
          hrisSandboxApprovalStatus: true,
          hrisSandboxApprovedAt: true,
          profile: { select: { legalName: true } },
          registrationRequests: {
            where: { requestStatus: 'approved' },
            select: { id: true },
            take: 1,
          },
        },
      },
    },
  });

  for (const grant of explicitAccesses) {
    if (scopeMap.has(grant.companyId)) {
      continue;
    }

    const verification = normalizeVerificationStatus(
      grant.company.registrationStatus,
      grant.company.registrationRequests.length > 0
    );
    if (verification !== 'verified') {
      continue;
    }

    const accessRole: HrisAccessRole = 'integration_officer';
    scopeMap.set(grant.companyId, {
      companyId: grant.companyId,
      legalName: grant.company.profile?.legalName?.trim() || grant.company.name,
      hrisSandboxApprovalStatus: normalizeSandboxApprovalStatus(
        grant.company.hrisSandboxApprovalStatus
      ),
      hrisSandboxApprovedAt: grant.company.hrisSandboxApprovedAt,
      accessRole,
      permissionScope: normalizePermissionScope(grant.permissionScope),
    });
  }

  const authorizedScopes = Array.from(scopeMap.values());
  if (authorizedScopes.length === 0) {
    const fallback = DASHBOARD_ROUTES[adminAuth.user.accountType];
    return {
      ok: false,
      code: 'FORBIDDEN_NO_PERMISSION',
      message: C.af02NoPermission,
      fallbackPath: fallback.path,
      fallbackLabel: fallback.label,
    };
  }

  const trimmedRequestedId = requestedCompanyId?.trim();
  const targetCompany = trimmedRequestedId
    ? scopeMap.get(trimmedRequestedId) ?? null
    : authorizedScopes[0];

  if (!targetCompany) {
    return {
      ok: false,
      code: 'FORBIDDEN_ORG_SCOPE',
      message: C.ef02CrossCompany,
    };
  }

  const organizations: HrisAuthorizedCompanyOption[] = authorizedScopes.map((item) => ({
    companyId: item.companyId,
    legalName: item.legalName,
    hrisSandboxApprovalStatus: item.hrisSandboxApprovalStatus,
    accessRole: item.accessRole,
    permissionScope: item.permissionScope,
  }));

  return {
    ok: true,
    user: {
      id: adminAuth.user.id,
      fullName: adminAuth.user.fullName,
      email: adminAuth.user.email,
      accountType: adminAuth.user.accountType,
    },
    company: targetCompany,
    organizations,
  };
}
