import 'server-only';
import { ACCOUNT_TYPES, type AccountType } from '@/modules/auth/types/register';
import { prisma } from '@/shared/lib/prisma';
import type { CompanyVerificationStatus } from '../types/company-dashboard';
import type { CompanyProgramStatus } from '../types/employee-dashboard';
import type { CompanyAdminRole } from '../types/organization-management';

function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

export function normalizeCompanyAdminRole(value: string | null | undefined): CompanyAdminRole {
  return value === 'primary_admin' ? 'primary_admin' : 'admin';
}

export function normalizeVerificationStatus(
  registrationStatus: string,
  hasApprovedRequest: boolean
): CompanyVerificationStatus {
  if (registrationStatus === 'verified' || hasApprovedRequest) {
    return 'verified';
  }
  if (registrationStatus === 'rejected') {
    return 'rejected';
  }
  return 'pending_verification';
}

export function normalizeCompanyProgramStatus(company: {
  programStatus: string;
  isProgramActive: boolean;
}): CompanyProgramStatus {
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

export interface AuthorizedCompanyScope {
  companyId: string;
  companyName: string;
  companyCode: string | null;
  registrationStatus: CompanyVerificationStatus;
  programStatus: CompanyProgramStatus;
  companyUpdatedAt: Date;
  adminRole: CompanyAdminRole;
  /** Null apabila organisasi masih mengandalkan relasi pendaftar awal PB-07 sebelum backfill. */
  companyAdminId: string | null;
}

export interface CompanyAdminAuthContext {
  user: {
    id: string;
    fullName: string;
    email: string;
    accountType: AccountType;
    accountStatus: string;
    emailVerified: boolean;
  };
  /** Daftar organisasi terverifikasi yang berada dalam kewenangan aktif admin ini (PB-11 & PB-12). */
  verifiedCompanies: AuthorizedCompanyScope[];
}

/**
 * Sumber otorisasi admin-organisasi terpusat untuk PB-11 dan PB-12 (uf12 bagian 10.2).
 *
 * Aturan resolusi:
 * 1. Relasi eksplisit pada tabel `company_admins` adalah sumber otoritas tertinggi:
 *    - `status === 'active'` memberikan akses dengan peran `adminRole`.
 *    - `status === 'revoked'` secara tegas memblokir akses meskipun user adalah pendaftar awal PB-07.
 * 2. Untuk kompatibilitas mundur dengan data PB-07 yang belum memiliki record di `company_admins`,
 *    pendaftar awal (`registeredCompanies` / `companyProfiles` / `companyRegistrationRequests`)
 *    tetap diakui sebagai `primary_admin` selama belum ada record `revoked`.
 */
export async function queryCompanyAdminAuthorization(
  userId: string
): Promise<CompanyAdminAuthContext | null> {
  const userRecord = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      companyAdmins: {
        orderBy: { assignedAt: 'asc' },
        select: {
          id: true,
          companyId: true,
          adminRole: true,
          status: true,
          company: {
            select: {
              id: true,
              name: true,
              companyCode: true,
              registrationStatus: true,
              programStatus: true,
              isProgramActive: true,
              updatedAt: true,
              profile: {
                select: {
                  legalName: true,
                },
              },
              registrationRequests: {
                where: { requestStatus: 'approved' },
                select: { id: true },
                take: 1,
              },
            },
          },
        },
      },
      registeredCompanies: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          companyCode: true,
          registrationStatus: true,
          programStatus: true,
          isProgramActive: true,
          updatedAt: true,
          profile: {
            select: {
              legalName: true,
            },
          },
        },
      },
      companyProfiles: {
        orderBy: { createdAt: 'desc' },
        select: {
          legalName: true,
          company: {
            select: {
              id: true,
              name: true,
              companyCode: true,
              registrationStatus: true,
              programStatus: true,
              isProgramActive: true,
              updatedAt: true,
            },
          },
        },
      },
      companyRegistrationRequests: {
        orderBy: { createdAt: 'desc' },
        select: {
          requestStatus: true,
          company: {
            select: {
              id: true,
              name: true,
              companyCode: true,
              registrationStatus: true,
              programStatus: true,
              isProgramActive: true,
              updatedAt: true,
              profile: {
                select: {
                  legalName: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!userRecord || !isAccountType(userRecord.accountType)) {
    return null;
  }

  const approvedCompanyIds = new Set(
    userRecord.companyRegistrationRequests
      .filter((req) => req.requestStatus === 'approved')
      .map((req) => req.company.id)
  );

  // Perusahaan yang secara eksplisit dicabut di `company_admins` tidak boleh mendapat akses lewat fallback PB-07.
  const revokedCompanyIds = new Set(
    userRecord.companyAdmins
      .filter((item) => item.status === 'revoked')
      .map((item) => item.companyId)
  );

  const scopeMap = new Map<string, AuthorizedCompanyScope>();

  const registerCandidate = (
    company: {
      id: string;
      name: string;
      companyCode: string | null;
      registrationStatus: string;
      programStatus: string;
      isProgramActive: boolean;
      updatedAt: Date;
      legalName?: string | null;
      hasApprovedRequest?: boolean;
    },
    adminRole: CompanyAdminRole,
    companyAdminId: string | null
  ) => {
    if (revokedCompanyIds.has(company.id)) return;
    if (scopeMap.has(company.id)) return;

    const verificationStatus = normalizeVerificationStatus(
      company.registrationStatus,
      Boolean(company.hasApprovedRequest) || approvedCompanyIds.has(company.id)
    );

    scopeMap.set(company.id, {
      companyId: company.id,
      companyName: company.legalName?.trim() || company.name,
      companyCode: company.companyCode,
      registrationStatus: verificationStatus,
      programStatus: normalizeCompanyProgramStatus(company),
      companyUpdatedAt: company.updatedAt,
      adminRole,
      companyAdminId,
    });
  };

  // 1. Evaluasi record eksplisit pada `company_admins` berstatus `active`.
  for (const adminRecord of userRecord.companyAdmins) {
    if (adminRecord.status !== 'active') continue;
    registerCandidate(
      {
        ...adminRecord.company,
        legalName: adminRecord.company.profile?.legalName ?? null,
        hasApprovedRequest: adminRecord.company.registrationRequests.length > 0,
      },
      normalizeCompanyAdminRole(adminRecord.adminRole),
      adminRecord.id
    );
  }

  // 2. Fallback kompatibilitas mundur bagi pendaftar awal PB-07 yang belum memiliki baris `company_admins`.
  for (const company of userRecord.registeredCompanies) {
    registerCandidate(
      {
        ...company,
        legalName: company.profile?.legalName ?? null,
      },
      'primary_admin',
      null
    );
  }

  for (const profile of userRecord.companyProfiles) {
    registerCandidate(
      {
        ...profile.company,
        legalName: profile.legalName,
      },
      'primary_admin',
      null
    );
  }

  for (const req of userRecord.companyRegistrationRequests) {
    registerCandidate(
      {
        ...req.company,
        legalName: req.company.profile?.legalName ?? null,
      },
      'primary_admin',
      null
    );
  }

  const verifiedCompanies = Array.from(scopeMap.values()).filter(
    (item) => item.registrationStatus === 'verified'
  );

  return {
    user: {
      id: userRecord.id,
      fullName: userRecord.fullName,
      email: userRecord.email,
      accountType: userRecord.accountType,
      accountStatus: userRecord.accountStatus,
      emailVerified: userRecord.emailVerified,
    },
    verifiedCompanies,
  };
}

/**
 * Memastikan admin awal hasil PB-07 memiliki record resmi di `company_admins` secara idempotent
 * tanpa menimpa record yang sudah ada (termasuk jika sudah dicabut).
 */
export async function ensureExplicitCompanyAdminRecord(
  companyId: string,
  userId: string
): Promise<{ id: string; adminRole: CompanyAdminRole; status: string }> {
  const existing = await prisma.companyAdmin.findUnique({
    where: {
      companyId_userId: {
        companyId,
        userId,
      },
    },
    select: {
      id: true,
      adminRole: true,
      status: true,
    },
  });

  if (existing) {
    return {
      id: existing.id,
      adminRole: normalizeCompanyAdminRole(existing.adminRole),
      status: existing.status,
    };
  }

  const created = await prisma.companyAdmin.create({
    data: {
      companyId,
      userId,
      adminRole: 'primary_admin',
      status: 'active',
    },
    select: {
      id: true,
      adminRole: true,
      status: true,
    },
  });

  return {
    id: created.id,
    adminRole: normalizeCompanyAdminRole(created.adminRole),
    status: created.status,
  };
}
