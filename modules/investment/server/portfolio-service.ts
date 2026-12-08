import 'server-only';
import { Prisma } from '@prisma/client';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { ACCOUNT_TYPES, type AccountType } from '@/modules/auth/types/register';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  formatPortfolioDateTime,
  getAllocationColorClass,
  PORTFOLIO_AUDIT_ACTIONS,
  PORTFOLIO_COPY as C,
  PORTFOLIO_SNAPSHOT_MAX_AGE_MS,
} from '../constants/portfolio';
import type {
  LoadPortfolioResult,
  PortfolioAllocationItem,
  PortfolioHoldingRow,
  PortfolioWorkspaceData,
} from '../types/portfolio';
import {
  aggregatePortfolioFromTransactions,
  computeNormalizedAllocationBps,
  type ConfirmedTransactionForPortfolio,
  type SnapshotHoldingValuationOverride,
} from './portfolio-calculator';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface PortfolioAuditMetadata {
  ipAddress?: string | null;
  userAgent?: string | null;
}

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

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

async function verifyPortfolioParticipantAccess(
  sessionUser: AuthSessionUser,
  auditMeta?: PortfolioAuditMetadata
): Promise<
  | {
      ok: true;
      user: AuthSessionUser;
      companyName: string | null;
      isEmployeeParticipant: boolean;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'INACTIVE_ACCOUNT' | 'ROLE_NOT_ALLOWED' | 'ACCESS_NOT_VALIDATED';
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    }
> {
  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      email: true,
      fullName: true,
      accountType: true,
      accountStatus: true,
      employeeProfile: {
        select: {
          id: true,
          companyId: true,
          membershipStatus: true,
          company: {
            select: {
              name: true,
            },
          },
        },
      },
      customerProfile: {
        select: {
          id: true,
          serviceStatus: true,
        },
      },
      companyAdmins: {
        where: { status: 'active' },
        select: { companyId: true },
        take: 1,
      },
    },
  });

  if (!dbUser) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  if (dbUser.accountStatus !== 'active') {
    return {
      ok: false,
      code: 'INACTIVE_ACCOUNT',
      message: C.inactiveAccountMessage,
      actionHref: PROFILE_PATH,
      actionLabel: C.viewProfileCta,
    };
  }

  // EF-06 / AC-4: Admin perusahaan dilarang mengakses portofolio individual
  if (dbUser.accountType === 'company_admin') {
    await recordAuditEvent({
      actorUserId: dbUser.id,
      companyId: dbUser.companyAdmins[0]?.companyId ?? null,
      action: PORTFOLIO_AUDIT_ACTIONS.accessDenied,
      entityType: 'portfolio_summary',
      entityId: dbUser.id,
      metadata: {
        reason: 'COMPANY_ADMIN_FORBIDDEN',
        actorRole: dbUser.accountType,
      },
      ipAddress: auditMeta?.ipAddress ?? null,
      userAgent: auditMeta?.userAgent ?? null,
    }).catch(() => undefined);

    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.ef06Message,
      reasonDetail: C.ef06AdminReason,
      actionHref: '/dashboard/perusahaan',
      actionLabel: C.backToCompanyDashboardCta,
    };
  }

  const normalizedType: AccountType = isAccountType(dbUser.accountType)
    ? dbUser.accountType
    : sessionUser.accountType;

  if (normalizedType === 'employee') {
    if (dbUser.employeeProfile?.membershipStatus !== 'active') {
      return {
        ok: false,
        code: 'ACCESS_NOT_VALIDATED',
        message: C.noAccessMessage,
        reasonDetail:
          'Keanggotaan karyawan pada perusahaan mitra Anda masih menunggu verifikasi atau belum aktif.',
        actionHref: PROFILE_PATH,
        actionLabel: C.viewProfileCta,
      };
    }

    return {
      ok: true,
      user: {
        id: dbUser.id,
        email: dbUser.email,
        fullName: dbUser.fullName,
        accountType: normalizedType,
        accountStatus: dbUser.accountStatus,
      },
      companyName: dbUser.employeeProfile?.company?.name ?? null,
      isEmployeeParticipant: true,
    };
  }

  if (dbUser.customerProfile?.serviceStatus === 'restricted') {
    return {
      ok: false,
      code: 'ACCESS_NOT_VALIDATED',
      message: C.noAccessMessage,
      reasonDetail: 'Status layanan akun individu Anda saat ini sedang dibatasi.',
      actionHref: PROFILE_PATH,
      actionLabel: C.viewProfileCta,
    };
  }

  return {
    ok: true,
    user: {
      id: dbUser.id,
      email: dbUser.email,
      fullName: dbUser.fullName,
      accountType: normalizedType,
      accountStatus: dbUser.accountStatus,
    },
    companyName: null,
    isEmployeeParticipant: false,
  };
}

const snapshotInclude = {
  partner: {
    select: {
      id: true,
      name: true,
    },
  },
  holdings: {
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          productCode: true,
          name: true,
          category: true,
          historicalReturn1YrBps: true,
        },
      },
    },
    orderBy: [{ marketValue: 'desc' }, { createdAt: 'asc' }],
  },
} satisfies Prisma.PortfolioSummarySnapshotInclude;

type SnapshotWithRelations = Prisma.PortfolioSummarySnapshotGetPayload<{
  include: typeof snapshotInclude;
}>;

function isSnapshotFresh(snapshot: SnapshotWithRelations, now: Date): boolean {
  if (snapshot.freshUntil) {
    return snapshot.freshUntil.getTime() >= now.getTime();
  }
  const referenceMs = (snapshot.sourceAsOf ?? snapshot.receivedAt).getTime();
  return now.getTime() - referenceMs <= PORTFOLIO_SNAPSHOT_MAX_AGE_MS;
}

function buildWorkspaceFromSnapshot(params: {
  snapshot: SnapshotWithRelations;
  sessionUser: AuthSessionUser;
  companyName: string | null;
  pendingTransactionCount: number;
  hasActiveInstruction: boolean;
  isStale: boolean;
}): PortfolioWorkspaceData {
  const {
    snapshot,
    sessionUser,
    companyName,
    pendingTransactionCount,
    hasActiveInstruction,
    isStale,
  } = params;

  const sourceLabel = snapshot.partner?.name || 'Partner Investasi Berizin';
  const sourceAsOfIso = snapshot.sourceAsOf ? snapshot.sourceAsOf.toISOString() : null;
  const receivedAtIso = snapshot.receivedAt.toISOString();

  const rawHoldings: PortfolioHoldingRow[] = snapshot.holdings.map((h) => {
    const units = decimalToNumber(h.units);
    const nav = decimalToNumber(h.navPerUnit);
    const investedCostIdr =
      h.investedCost != null ? Math.round(decimalToNumber(h.investedCost) ?? 0) : null;
    const marketValueIdr =
      h.marketValue != null ? Math.round(decimalToNumber(h.marketValue) ?? 0) : null;
    const gainLossIdr =
      marketValueIdr != null && investedCostIdr != null
        ? marketValueIdr - investedCostIdr
        : null;
    const gainLossPercent =
      gainLossIdr != null && investedCostIdr != null && investedCostIdr > 0
        ? roundTo((gainLossIdr / investedCostIdr) * 100, 2)
        : null;
    const gainLossBps =
      gainLossIdr != null && investedCostIdr != null && investedCostIdr > 0
        ? Math.round((gainLossIdr / investedCostIdr) * 10000)
        : null;

    return {
      key: h.productId ?? h.externalProductCode ?? h.id,
      productId: h.productId,
      productSlug: h.product?.slug ?? null,
      productCode: h.externalProductCode ?? h.product?.productCode ?? null,
      productName: h.productNameFromSource || h.product?.name || C.notAvailable,
      assetCategory: h.assetCategoryFromSource || 'Reksa Dana Pasar Uang (RDPU)',
      partnerName: sourceLabel,
      confirmedTransactionCount: 0,
      units,
      averagePurchaseNav:
        investedCostIdr != null && units != null && units > 0
          ? roundTo(investedCostIdr / units, 2)
          : null,
      currentNavPerUnit: nav != null ? roundTo(nav, 2) : null,
      navDate: h.navDate ? h.navDate.toISOString() : sourceAsOfIso,
      investedCostIdr,
      marketValueIdr,
      gainLossIdr,
      gainLossPercent,
      gainLossBps,
      allocationBps: h.allocationBps ?? null,
      allocationPercent: h.allocationBps != null ? roundTo(h.allocationBps / 100, 2) : null,
      isEstimatedSandboxValuation: false,
      historicalReturn1YrBps: h.product?.historicalReturn1YrBps ?? null,
      updatedAt: h.navDate ? h.navDate.toISOString() : sourceAsOfIso,
    };
  });

  // Lengkapi allocationBps bila snapshot belum menyediakan secara eksplisit
  const needsAllocationCalc = rawHoldings.some((h) => h.allocationBps == null);
  const computedBps = needsAllocationCalc
    ? computeNormalizedAllocationBps(rawHoldings.map((h) => h.marketValueIdr ?? 0))
    : [];

  const allocations: PortfolioAllocationItem[] = [];
  const holdings = rawHoldings.map((row, idx) => {
    const bps = row.allocationBps ?? computedBps[idx] ?? null;
    const pct = bps != null ? roundTo(bps / 100, 2) : null;
    if (bps != null && bps > 0 && row.marketValueIdr != null) {
      allocations.push({
        key: row.key,
        productId: row.productId,
        productSlug: row.productSlug,
        label: row.productName,
        marketValueIdr: row.marketValueIdr,
        investedCostIdr: row.investedCostIdr ?? 0,
        allocationBps: bps,
        allocationPercent: pct ?? 0,
        colorClass: getAllocationColorClass(allocations.length),
      });
    }
    return {
      ...row,
      allocationBps: bps,
      allocationPercent: pct,
    };
  });

  const totalMarketValueIdr = Math.round(
    decimalToNumber(snapshot.totalMarketValue) ??
      holdings.reduce((acc, h) => acc + (h.marketValueIdr ?? 0), 0)
  );
  const totalInvestedCostIdr = Math.round(
    decimalToNumber(snapshot.totalInvestedCost) ??
      holdings.reduce((acc, h) => acc + (h.investedCostIdr ?? 0), 0)
  );
  const totalGainLossIdr = Math.round(
    decimalToNumber(snapshot.unrealizedGainLoss) ??
      totalMarketValueIdr - totalInvestedCostIdr
  );
  const totalGainLossPercent =
    snapshot.unrealizedGainLossBps != null
      ? roundTo(snapshot.unrealizedGainLossBps / 100, 2)
      : totalInvestedCostIdr > 0
        ? roundTo((totalGainLossIdr / totalInvestedCostIdr) * 100, 2)
        : 0;
  const totalGainLossBps =
    snapshot.unrealizedGainLossBps ??
    (totalInvestedCostIdr > 0
      ? Math.round((totalGainLossIdr / totalInvestedCostIdr) * 10000)
      : 0);
  const totalUnits = decimalToNumber(snapshot.totalUnits);

  const formattedAsOf = formatPortfolioDateTime(sourceAsOfIso ?? receivedAtIso);

  return {
    sessionUser,
    companyName,
    availabilityStatus: isStale ? 'STALE_SNAPSHOT' : 'AVAILABLE',
    valuationSource: 'PARTNER_SNAPSHOT',
    sourceLabel,
    isSandboxMode: false,
    sourceAsOf: sourceAsOfIso,
    receivedAt: receivedAtIso,
    statusBanner: isStale
      ? {
          tone: 'warning',
          message: `Menampilkan data terakhir per ${formattedAsOf}. Data terbaru belum tersedia.`,
          allowRetry: true,
        }
      : null,
    summaryCaption: isStale
      ? 'Data lama. Bukan nilai terkini.'
      : sourceAsOfIso
        ? `Sesuai data dari ${sourceLabel}.`
        : `Waktu valuasi dari partner tidak tersedia. Diterima Orca ${formatPortfolioDateTime(receivedAtIso)}.`,
    pendingTransactionCount,
    hasActiveInstruction,
    totals: {
      currency: snapshot.currency || 'IDR',
      totalInvestedCostIdr,
      totalMarketValueIdr,
      totalGainLossIdr,
      totalGainLossPercent,
      totalGainLossBps,
      totalUnits,
      confirmedTransactionCount: holdings.reduce(
        (acc, h) => acc + h.confirmedTransactionCount,
        0
      ),
      productCount: holdings.length,
    },
    allocations,
    holdings,
  };
}

/**
 * Data fetcher utama PB-20: memuat ringkasan portofolio milik peserta terautentikasi
 * dengan mengagregasi transaksi berstatus berhasil (CONFIRMED + isPartnerConfirmed === true)
 * dari PB-19, dan mendukung snapshot partner bila tersedia.
 */
export async function getPortfolioSummaryBySession(
  sessionUser: AuthSessionUser,
  options?: {
    now?: Date;
    auditMeta?: PortfolioAuditMetadata;
  }
): Promise<LoadPortfolioResult> {
  const now = options?.now ?? new Date();

  try {
    const access = await verifyPortfolioParticipantAccess(
      sessionUser,
      options?.auditMeta
    );
    if (!access.ok) {
      return access;
    }

    const [
      confirmedTransactions,
      pendingTransactionCount,
      activeInstructionCount,
      latestSnapshot,
    ] = await Promise.all([
      prisma.investmentTransaction.findMany({
        where: {
          userId: access.user.id,
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
        },
        include: {
          partner: {
            select: {
              id: true,
              name: true,
            },
          },
          product: {
            select: {
              id: true,
              slug: true,
              productCode: true,
              name: true,
              category: true,
              historicalReturn1YrBps: true,
              historicalReturnAsOf: true,
            },
          },
          redemptionOrder: {
            select: {
              id: true,
            },
          },
        },
        orderBy: [{ settledAt: 'desc' }, { transactionDate: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.investmentTransaction.count({
        where: {
          userId: access.user.id,
          NOT: {
            AND: [
              { partnerTransactionStatus: 'CONFIRMED' },
              { isPartnerConfirmed: true },
            ],
          },
          partnerTransactionStatus: {
            not: 'FAILED',
          },
          payrollStatus: {
            not: 'PAYROLL_FAILED',
          },
        },
      }),
      prisma.investmentInstruction.count({
        where: {
          userId: access.user.id,
          status: 'ACTIVE',
        },
      }),
      prisma.portfolioSummarySnapshot.findFirst({
        where: {
          userId: access.user.id,
          isLatest: true,
        },
        include: snapshotInclude,
        orderBy: [{ receivedAt: 'desc' }],
      }),
    ]);

    // EF-03 guard: pastikan snapshot benar-benar milik pengguna sesi aktif
    if (latestSnapshot && latestSnapshot.userId !== access.user.id) {
      return {
        ok: false,
        code: 'OWNER_MISMATCH',
        message: C.ef03Message,
        actionHref:
          access.user.accountType === 'employee'
            ? '/dashboard/karyawan'
            : '/dashboard/individu',
        actionLabel: C.backToDashboardCta,
      };
    }

    const mappedTransactions: ConfirmedTransactionForPortfolio[] =
      confirmedTransactions.map((tx) => ({
        id: tx.id,
        productId: tx.productId,
        productSlug: tx.product?.slug ?? null,
        productCode: tx.product?.productCode ?? null,
        productName: tx.product?.name ?? tx.productNameSnapshot ?? null,
        productCategory: tx.product?.category ?? 'rdpu',
        partnerName: tx.partner?.name ?? null,
        partnerTransactionStatus: tx.partnerTransactionStatus,
        isPartnerConfirmed: tx.isPartnerConfirmed,
        currency: tx.currency || 'IDR',
        confirmedAmountIdr: decimalToNumber(tx.confirmedAmount),
        unitCount: decimalToNumber(tx.unitCount),
        navPerUnit: decimalToNumber(tx.navPerUnit),
        historicalReturn1YrBps: tx.product?.historicalReturn1YrBps ?? null,
        historicalReturnAsOf: tx.product?.historicalReturnAsOf ?? null,
        settledAt: tx.settledAt,
        transactionDate: tx.transactionDate,
        sourceUpdatedAt: tx.sourceUpdatedAt,
        lastReceivedAt: tx.lastReceivedAt,
        createdAt: tx.createdAt,
        isSandboxSimulated: Boolean(
          tx.idempotencyKey?.startsWith('pb19-sandbox:') ||
            tx.idempotencyKey?.startsWith('pb33-payroll:') ||
            tx.idempotencyKey?.startsWith('pb31-ord-tx:') ||
            tx.idempotencyKey?.startsWith('pb34-rdm-tx:') ||
            tx.idempotencyKey?.startsWith('proto-ord-tx:')
        ),
        isRedemption: Boolean(
          tx.redemptionOrder ||
            (tx.rawPartnerStatus && tx.rawPartnerStatus.startsWith('REDEMPTION'))
        ),
      }));

    // Bila ada snapshot partner yang masih segar, pakai NAB-nya sebagai acuan valuasi
    const snapshotFresh = latestSnapshot ? isSnapshotFresh(latestSnapshot, now) : false;
    const snapshotOverrides: SnapshotHoldingValuationOverride[] =
      latestSnapshot && snapshotFresh && latestSnapshot.availabilityStatus === 'AVAILABLE'
        ? latestSnapshot.holdings.map((h) => ({
            productId: h.productId,
            externalProductCode: h.externalProductCode,
            productNameFromSource: h.productNameFromSource,
            navPerUnit: decimalToNumber(h.navPerUnit),
            navDate: h.navDate,
          }))
        : [];

    const aggregated = aggregatePortfolioFromTransactions({
      transactions: mappedTransactions,
      snapshotOverrides,
      valuationDate: now,
    });

    if (aggregated.hasHoldings && aggregated.totals) {
      const hasEstimatedValuation = aggregated.holdings.some(
        (h) => h.isEstimatedSandboxValuation
      );

      let summaryCaption: string;
      if (!aggregated.sourceAsOf) {
        summaryCaption = `Waktu valuasi dari partner tidak tersedia. Diterima Orca ${formatPortfolioDateTime(aggregated.receivedAt)}.`;
      } else if (hasEstimatedValuation) {
        summaryCaption = `Agregasi transaksi terkonfirmasi dari ${aggregated.sourceLabel} dengan estimasi NAB referensi (Mode Sandbox).`;
      } else {
        summaryCaption = `Sesuai data transaksi terkonfirmasi dari ${aggregated.sourceLabel}.`;
      }

      return {
        ok: true,
        data: {
          sessionUser: access.user,
          companyName: access.companyName,
          availabilityStatus: 'AVAILABLE',
          valuationSource: aggregated.usedSnapshotValuation
            ? 'HYBRID_SNAPSHOT_AND_PB19'
            : 'PB19_CONFIRMED_TRANSACTIONS',
          sourceLabel: aggregated.sourceLabel,
          isSandboxMode: aggregated.isSandboxMode,
          sourceAsOf: aggregated.sourceAsOf,
          receivedAt: aggregated.receivedAt,
          statusBanner: null,
          summaryCaption,
          pendingTransactionCount,
          hasActiveInstruction: activeInstructionCount > 0,
          totals: aggregated.totals,
          allocations: aggregated.allocations,
          holdings: aggregated.holdings,
        },
      };
    }

    // Fallback bila belum ada transaksi PB-19 terkonfirmasi namun ada snapshot partner
    if (latestSnapshot) {
      if (latestSnapshot.availabilityStatus === 'UNAVAILABLE') {
        return {
          ok: false,
          code: 'UNAVAILABLE',
          message: C.af04Message,
        };
      }

      if (
        latestSnapshot.availabilityStatus !== 'EMPTY' &&
        latestSnapshot.holdings.length > 0
      ) {
        if (!snapshotFresh) {
          return {
            ok: false,
            code: 'STALE_EXPIRED',
            message: C.af05ExpiredMessage,
          };
        }

        const isStale = latestSnapshot.availabilityStatus === 'STALE_SNAPSHOT';
        return {
          ok: true,
          data: buildWorkspaceFromSnapshot({
            snapshot: latestSnapshot,
            sessionUser: access.user,
            companyName: access.companyName,
            pendingTransactionCount,
            hasActiveInstruction: activeInstructionCount > 0,
            isStale,
          }),
        };
      }
    }

    // AF-03: Belum memiliki portofolio / unit terkonfirmasi
    return {
      ok: true,
      data: {
        sessionUser: access.user,
        companyName: access.companyName,
        availabilityStatus: 'EMPTY',
        valuationSource: 'PB19_CONFIRMED_TRANSACTIONS',
        sourceLabel: 'Partner Investasi Berizin',
        isSandboxMode: false,
        sourceAsOf: null,
        receivedAt: now.toISOString(),
        statusBanner: null,
        summaryCaption: C.emptyDescription,
        pendingTransactionCount,
        hasActiveInstruction: activeInstructionCount > 0,
        totals: null,
        allocations: [],
        holdings: [],
      },
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'UNAVAILABLE',
        message: C.af04Message,
      };
    }

    return {
      ok: false,
      code: 'UNAVAILABLE',
      message: C.af04Message,
    };
  }
}
