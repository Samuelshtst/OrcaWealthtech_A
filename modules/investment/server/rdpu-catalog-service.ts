import 'server-only';
import { Prisma } from '@prisma/client';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { ACCOUNT_TYPES, type AccountType } from '@/modules/auth/types/register';
import { prisma } from '@/shared/lib/prisma';
import { RDPU_COPY as C } from '../constants/rdpu-catalog';
import {
  normalizeRdpuCatalogFilter,
  rdpuProductSlugSchema,
} from '../schemas/rdpu-catalog-schema';
import type {
  AppliedRdpuCatalogFilter,
  LoadRdpuCatalogResult,
  LoadRdpuProductDetailResult,
  RdpuCatalogFilter,
  RdpuPartnerSummary,
  RdpuProductSummary,
  RdpuRiskLevel,
  RdpuSourceSyncStatus,
} from '../types/rdpu-catalog';
import { ensureRdpuCatalogSeeded } from './rdpu-seed';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

function isUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return UNAVAILABLE_CODES.has(error.code);
  }
  return false;
}

function normalizeRiskLevel(value: string | null | undefined): RdpuRiskLevel | null {
  if (value === 'low' || value === 'moderate' || value === 'high') {
    return value;
  }
  return null;
}

function normalizeSyncStatus(value: string | null | undefined): RdpuSourceSyncStatus {
  if (value === 'stale' || value === 'sync_failed' || value === 'up_to_date') {
    return value;
  }
  return 'up_to_date';
}

type AccessResolution =
  | {
      ok: true;
      user: AuthSessionUser;
      audience: 'employee' | 'individual';
      accountAccessNote: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'NO_ACCESS';
      message: string;
      actionHref?: string;
      actionLabel?: string;
    };

/**
 * Memeriksa hak akses layanan informasi produk RDPU (PB-15) di sisi server.
 * - Hanya `employee` dan `individual` aktif dengan status akses yang diizinkan.
 * - `company_admin` ditolak (AF-02): admin perusahaan tidak otomatis memperoleh akses layanan investasi personal.
 * - Karyawan dengan status `rejected` / `inactive` atau customer individu `restricted` ditolak (AF-02).
 */
async function resolveInvestmentCatalogAccess(
  sessionUser: AuthSessionUser
): Promise<AccessResolution> {
  const userRecord = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      fullName: true,
      email: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      employeeProfile: {
        select: {
          membershipStatus: true,
          company: {
            select: { name: true },
          },
        },
      },
      employeeDetail: {
        select: {
          membershipStatus: true,
        },
      },
      customerProfile: {
        select: {
          serviceStatus: true,
          serviceAccessTier: true,
        },
      },
      individualDetail: {
        select: {
          serviceStatus: true,
        },
      },
    },
  });

  if (
    !userRecord ||
    userRecord.accountStatus !== 'active' ||
    !userRecord.emailVerified ||
    !isAccountType(userRecord.accountType)
  ) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  const verifiedUser: AuthSessionUser = {
    id: userRecord.id,
    email: userRecord.email,
    fullName: userRecord.fullName,
    accountType: userRecord.accountType,
    accountStatus: 'active',
  };

  if (userRecord.accountType === 'company_admin') {
    return {
      ok: false,
      code: 'NO_ACCESS',
      message: C.af02Message,
      actionHref: PROFILE_PATH,
      actionLabel: C.af02Button,
    };
  }

  if (userRecord.accountType === 'employee') {
    const membershipStatus =
      userRecord.employeeProfile?.membershipStatus ??
      userRecord.employeeDetail?.membershipStatus ??
      'pending_verification';

    if (membershipStatus === 'rejected' || membershipStatus === 'inactive') {
      return {
        ok: false,
        code: 'NO_ACCESS',
        message: C.af02Message,
        actionHref: PROFILE_PATH,
        actionLabel: C.af02Button,
      };
    }

    const companyName = userRecord.employeeProfile?.company?.name;
    const accountAccessNote =
      membershipStatus === 'active' && companyName
        ? `Akses Karyawan (${companyName})`
        : 'Akses Karyawan — Katalog Informasi Produk RDPU';

    return {
      ok: true,
      user: verifiedUser,
      audience: 'employee',
      accountAccessNote,
    };
  }

  // Customer Individu
  const serviceStatus =
    userRecord.customerProfile?.serviceStatus ??
    userRecord.individualDetail?.serviceStatus ??
    'pending_completion';

  if (serviceStatus === 'restricted') {
    return {
      ok: false,
      code: 'NO_ACCESS',
      message: C.af02Message,
      actionHref: PROFILE_PATH,
      actionLabel: C.af02Button,
    };
  }

  return {
    ok: true,
    user: verifiedUser,
    audience: 'individual',
    accountAccessNote: 'Akses Customer Individu — Katalog Mandiri RDPU',
  };
}

function mapProductRecord(row: {
  id: string;
  productCode: string;
  slug: string;
  name: string;
  summary: string | null;
  riskLevel: string | null;
  riskDisclosure: string | null;
  investmentManager: string | null;
  custodianBank: string | null;
  historicalReturn1YrBps: number | null;
  historicalReturnPeriod: string | null;
  historicalReturnAsOf: Date | null;
  managementFeeText: string | null;
  managementFeeBps: number | null;
  otherFeeText: string | null;
  minimumInvestmentIdr: number | null;
  prospectusSummary: string | null;
  prospectusUrl: string | null;
  sourceSyncStatus: string;
  sourceUpdatedAt: Date | null;
  lastSyncAttemptAt: Date | null;
  lastSyncErrorCode: string | null;
  partner: {
    id: string;
    code: string;
    name: string;
    licenseAuthority: string | null;
    licenseNumber: string | null;
    verifiedAt: Date | null;
  };
}): RdpuProductSummary {
  return {
    id: row.id,
    productCode: row.productCode,
    slug: row.slug,
    name: row.name,
    category: 'rdpu',
    summary: row.summary,
    riskLevel: normalizeRiskLevel(row.riskLevel),
    riskDisclosure: row.riskDisclosure,
    investmentManager: row.investmentManager,
    custodianBank: row.custodianBank,
    historicalReturn1YrBps: row.historicalReturn1YrBps,
    historicalReturnPeriod: row.historicalReturnPeriod,
    historicalReturnAsOf: row.historicalReturnAsOf ? row.historicalReturnAsOf.toISOString() : null,
    managementFeeText: row.managementFeeText,
    managementFeeBps: row.managementFeeBps,
    otherFeeText: row.otherFeeText,
    minimumInvestmentIdr: row.minimumInvestmentIdr,
    prospectusSummary: row.prospectusSummary,
    prospectusUrl: row.prospectusUrl,
    sourceSyncStatus: normalizeSyncStatus(row.sourceSyncStatus),
    sourceUpdatedAt: row.sourceUpdatedAt ? row.sourceUpdatedAt.toISOString() : null,
    lastSyncAttemptAt: row.lastSyncAttemptAt ? row.lastSyncAttemptAt.toISOString() : null,
    lastSyncErrorCode: row.lastSyncErrorCode,
    partner: {
      id: row.partner.id,
      code: row.partner.code,
      name: row.partner.name,
      licenseAuthority: row.partner.licenseAuthority,
      licenseNumber: row.partner.licenseNumber,
      verifiedAt: row.partner.verifiedAt ? row.partner.verifiedAt.toISOString() : null,
    },
  };
}

function applyClientSideFiltersAndSort(
  products: RdpuProductSummary[],
  filter: AppliedRdpuCatalogFilter
): RdpuProductSummary[] {
  const query = filter.search.trim().toLowerCase();

  const filtered = products.filter((item) => {
    if (filter.partnerCode && item.partner.code !== filter.partnerCode) {
      return false;
    }

    if (filter.maxMinInvestment !== null) {
      if (
        item.minimumInvestmentIdr === null ||
        item.minimumInvestmentIdr > filter.maxMinInvestment
      ) {
        return false;
      }
    }

    if (query) {
      const haystack = [
        item.name,
        item.productCode,
        item.partner.name,
        item.investmentManager ?? '',
        item.custodianBank ?? '',
        item.summary ?? '',
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];

  switch (filter.sortBy) {
    case 'return_desc':
      sorted.sort((a, b) => {
        const aVal = a.historicalReturn1YrBps ?? -1;
        const bVal = b.historicalReturn1YrBps ?? -1;
        if (bVal !== aVal) return bVal - aVal;
        return a.name.localeCompare(b.name, 'id');
      });
      break;
    case 'min_invest_asc':
      sorted.sort((a, b) => {
        const aVal = a.minimumInvestmentIdr ?? Number.MAX_SAFE_INTEGER;
        const bVal = b.minimumInvestmentIdr ?? Number.MAX_SAFE_INTEGER;
        if (aVal !== bVal) return aVal - bVal;
        return a.name.localeCompare(b.name, 'id');
      });
      break;
    case 'fee_asc':
      sorted.sort((a, b) => {
        const aVal = a.managementFeeBps ?? Number.MAX_SAFE_INTEGER;
        const bVal = b.managementFeeBps ?? Number.MAX_SAFE_INTEGER;
        if (aVal !== bVal) return aVal - bVal;
        return a.name.localeCompare(b.name, 'id');
      });
      break;
    case 'default':
    default:
      // Urutkan produk terkini dulu, lalu berdasarkan nama secara stabil
      sorted.sort((a, b) => {
        const aRank = a.sourceSyncStatus === 'up_to_date' ? 0 : 1;
        const bRank = b.sourceSyncStatus === 'up_to_date' ? 0 : 1;
        if (aRank !== bRank) return aRank - bRank;
        return a.name.localeCompare(b.name, 'id');
      });
      break;
  }

  return sorted;
}

export interface GetRdpuCatalogOptions {
  skipAutoSeed?: boolean;
}

/**
 * Data fetcher utama Katalog Produk RDPU (PB-15).
 * Menegakkan:
 * - Otorisasi tipe akun `employee` & `individual` (AF-02).
 * - Filter ketat cakupan MVP (`category = 'rdpu'`, `isMvpEligible = true`, `status = 'active'`) (AC-3 / AF-07).
 * - Filter partner terverifikasi (`verificationStatus = 'verified'`, `isActive = true`) (AF-08).
 * - Pelaporan status sinkronisasi stale/gagal beserta timestamp terakhir tanpa mengarang data (AC-2 / AF-05).
 */
export async function getRdpuCatalogBySession(
  sessionUser: AuthSessionUser,
  rawFilter?: RdpuCatalogFilter,
  options: GetRdpuCatalogOptions = {}
): Promise<LoadRdpuCatalogResult> {
  const appliedFilter = normalizeRdpuCatalogFilter(rawFilter);

  try {
    const access = await resolveInvestmentCatalogAccess(sessionUser);
    if (!access.ok) {
      return access;
    }

    if (!options.skipAutoSeed) {
      await ensureRdpuCatalogSeeded(prisma);
    }

    const audienceWhere: Prisma.InvestmentProductWhereInput =
      access.audience === 'employee'
        ? { availableForEmployee: true }
        : { availableForIndividual: true };

    const [rows, unverifiedPartnerProductCount] = await Promise.all([
      prisma.investmentProduct.findMany({
        where: {
          category: 'rdpu',
          isMvpEligible: true,
          status: 'active',
          ...audienceWhere,
          partner: {
            verificationStatus: 'verified',
            isActive: true,
          },
        },
        include: {
          partner: {
            select: {
              id: true,
              code: true,
              name: true,
              licenseAuthority: true,
              licenseNumber: true,
              verifiedAt: true,
            },
          },
        },
        orderBy: [{ name: 'asc' }],
      }),
      prisma.investmentProduct.count({
        where: {
          category: 'rdpu',
          isMvpEligible: true,
          status: 'active',
          ...audienceWhere,
          partner: {
            OR: [{ verificationStatus: { not: 'verified' } }, { isActive: false }],
          },
        },
      }),
    ]);

    const allEligible = rows.map(mapProductRecord);
    const filteredProducts = applyClientSideFiltersAndSort(allEligible, appliedFilter);

    // Kumpulkan daftar partner terverifikasi yang memiliki produk pada katalog pengguna
    const partnerMap = new Map<string, RdpuPartnerSummary>();
    for (const product of allEligible) {
      if (!partnerMap.has(product.partner.code)) {
        partnerMap.set(product.partner.code, product.partner);
      }
    }
    const partners = Array.from(partnerMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'id')
    );

    const staleProducts = allEligible.filter((item) => item.sourceSyncStatus !== 'up_to_date');
    const hasStaleProducts = staleProducts.length > 0;

    const latestUpdatedMs = allEligible.reduce<number | null>((acc, item) => {
      if (!item.sourceUpdatedAt) return acc;
      const ms = new Date(item.sourceUpdatedAt).getTime();
      if (Number.isNaN(ms)) return acc;
      return acc === null || ms > acc ? ms : acc;
    }, null);

    const oldestStaleMs = staleProducts.reduce<number | null>((acc, item) => {
      if (!item.sourceUpdatedAt) return acc;
      const ms = new Date(item.sourceUpdatedAt).getTime();
      if (Number.isNaN(ms)) return acc;
      return acc === null || ms < acc ? ms : acc;
    }, null);

    const catalogSyncStatus: RdpuSourceSyncStatus =
      staleProducts.some((p) => p.sourceSyncStatus === 'sync_failed')
        ? 'sync_failed'
        : hasStaleProducts
          ? 'stale'
          : 'up_to_date';

    return {
      ok: true,
      data: {
        user: access.user,
        accountAccessNote: access.accountAccessNote,
        products: filteredProducts,
        totalAvailableCount: allEligible.length,
        partners,
        catalogSyncStatus,
        latestUpdatedAt: latestUpdatedMs ? new Date(latestUpdatedMs).toISOString() : null,
        staleReferenceUpdatedAt: oldestStaleMs ? new Date(oldestStaleMs).toISOString() : null,
        hasUnverifiedPartnerProducts: unverifiedPartnerProductCount > 0,
        hasStaleProducts,
        appliedFilter,
        fetchedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01Banner,
      };
    }

    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.ef01Banner,
    };
  }
}

/**
 * Data fetcher Detail Produk RDPU (PB-15).
 * Menolak produk yang tidak aktif, di luar kategori RDPU MVP (AF-07),
 * berasal dari partner belum terverifikasi (AF-08), atau tidak tersedia untuk tipe akun pengguna (AF-04).
 */
export async function getRdpuProductDetailBySession(
  sessionUser: AuthSessionUser,
  rawSlug: string,
  options: GetRdpuCatalogOptions = {}
): Promise<LoadRdpuProductDetailResult> {
  try {
    const access = await resolveInvestmentCatalogAccess(sessionUser);
    if (!access.ok) {
      return access;
    }

    const parsedSlug = rdpuProductSlugSchema.safeParse(rawSlug);
    if (!parsedSlug.success) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.af04Message,
      };
    }

    if (!options.skipAutoSeed) {
      await ensureRdpuCatalogSeeded(prisma);
    }

    const audienceWhere: Prisma.InvestmentProductWhereInput =
      access.audience === 'employee'
        ? { availableForEmployee: true }
        : { availableForIndividual: true };

    const [row, unverifiedPartnerProductCount] = await Promise.all([
      prisma.investmentProduct.findFirst({
        where: {
          slug: parsedSlug.data,
          category: 'rdpu',
          isMvpEligible: true,
          status: 'active',
          ...audienceWhere,
          partner: {
            verificationStatus: 'verified',
            isActive: true,
          },
        },
        include: {
          partner: {
            select: {
              id: true,
              code: true,
              name: true,
              licenseAuthority: true,
              licenseNumber: true,
              verifiedAt: true,
            },
          },
        },
      }),
      prisma.investmentProduct.count({
        where: {
          category: 'rdpu',
          isMvpEligible: true,
          status: 'active',
          ...audienceWhere,
          partner: {
            OR: [{ verificationStatus: { not: 'verified' } }, { isActive: false }],
          },
        },
      }),
    ]);

    if (!row) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.af04Message,
      };
    }

    return {
      ok: true,
      user: access.user,
      product: mapProductRecord(row),
      hasUnverifiedPartnerProducts: unverifiedPartnerProductCount > 0,
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef02Banner,
      };
    }

    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.ef02Banner,
    };
  }
}
