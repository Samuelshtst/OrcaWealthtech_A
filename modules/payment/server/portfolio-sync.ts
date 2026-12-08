import 'server-only';
import { Prisma } from '@prisma/client';
import { computeNormalizedAllocationBps } from '@/modules/investment/server/portfolio-calculator';

export const DEFAULT_RDPU_NAV_IDR = 1011.95;

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

export function roundDecimal(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export interface SyncedHoldingPosition {
  productId: string | null;
  productCode: string | null;
  productName: string;
  category: string;
  units: number;
  investedCost: number;
  latestNav: number;
  latestNavDate: Date;
  marketValue: number;
}

/**
 * Menyinkronkan ulang snapshot portofolio PB-20 (PortfolioSummarySnapshot + PortfolioHoldingItem)
 * di dalam transaksi Prisma secara konsisten berdasarkan seluruh InvestmentTransaction CONFIRMED
 * milik pengguna, termasuk transaksi pembelian (+) dan transaksi penjualan kembali/redemption (-).
 */
export async function syncUserPortfolioSnapshotTx(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    partnerId: string;
    partnerAccountLinkId: string;
    externalSnapshotRef: string;
    currency?: string;
    fallbackNavPerUnit?: number;
    asOf?: Date;
  }
): Promise<{
  snapshotId: string;
  holdings: SyncedHoldingPosition[];
  totalMarketValue: number;
  totalInvestedCost: number;
  totalUnits: number;
}> {
  const now = params.asOf ?? new Date();
  const fallbackNav = params.fallbackNavPerUnit ?? DEFAULT_RDPU_NAV_IDR;
  const currency = params.currency || 'IDR';

  const allConfirmedUserTxs = await tx.investmentTransaction.findMany({
    where: {
      userId: params.userId,
      partnerTransactionStatus: 'CONFIRMED',
      isPartnerConfirmed: true,
    },
    include: {
      product: {
        select: {
          id: true,
          productCode: true,
          name: true,
          category: true,
        },
      },
      redemptionOrder: {
        select: {
          id: true,
          settledUnits: true,
        },
      },
    },
    orderBy: [{ settledAt: 'asc' }, { transactionDate: 'asc' }, { createdAt: 'asc' }],
  });

  type HoldingAgg = {
    productId: string | null;
    productCode: string | null;
    productName: string;
    category: string;
    units: number;
    investedCost: number;
    latestNav: number;
    latestNavDate: Date;
  };

  const holdingMap = new Map<string, HoldingAgg>();

  for (const row of allConfirmedUserTxs) {
    const key = row.productId ?? row.productNameSnapshot ?? row.id;
    const isRedemption =
      Boolean(row.redemptionOrder) ||
      Boolean(row.rawPartnerStatus && row.rawPartnerStatus.startsWith('REDEMPTION'));
    const rawUnits = Math.abs(decimalToNumber(row.unitCount) ?? 0);
    const rawAmount = Math.abs(decimalToNumber(row.confirmedAmount) ?? 0);
    const rowNav = decimalToNumber(row.navPerUnit) ?? fallbackNav;
    const rowDate = row.settledAt ?? row.transactionDate ?? now;

    const existing = holdingMap.get(key);
    if (!existing) {
      if (isRedemption) {
        continue;
      }
      holdingMap.set(key, {
        productId: row.productId,
        productCode: row.product?.productCode ?? null,
        productName: row.product?.name ?? row.productNameSnapshot ?? 'Produk RDPU',
        category:
          row.product?.category === 'rdpu'
            ? 'Reksa Dana Pasar Uang (RDPU)'
            : (row.product?.category ?? 'Reksa Dana Pasar Uang (RDPU)'),
        units: roundDecimal(rawUnits, 4),
        investedCost: Math.round(rawAmount),
        latestNav: rowNav,
        latestNavDate: rowDate,
      });
      continue;
    }

    if (isRedemption) {
      const unitsBefore = existing.units;
      const unitsSold = Math.min(unitsBefore, rawUnits);
      const remainingUnits = roundDecimal(Math.max(0, unitsBefore - unitsSold), 4);
      const remainingRatio = unitsBefore > 0 ? remainingUnits / unitsBefore : 0;
      existing.units = remainingUnits;
      existing.investedCost =
        remainingUnits <= 0.00005 ? 0 : Math.max(0, Math.round(existing.investedCost * remainingRatio));
    } else {
      existing.units = roundDecimal(existing.units + rawUnits, 4);
      existing.investedCost = Math.round(existing.investedCost + rawAmount);
    }

    if (rowNav > 0 && rowDate.getTime() >= existing.latestNavDate.getTime()) {
      existing.latestNav = rowNav;
      existing.latestNavDate = rowDate;
    }
  }

  // Hanya pertahankan posisi dengan unit positif (> 0.00005)
  const holdingList: SyncedHoldingPosition[] = Array.from(holdingMap.values())
    .filter((h) => h.units > 0.00005)
    .map((h) => ({
      ...h,
      marketValue: Math.round(h.units * h.latestNav),
    }));

  const allocationBpsList = computeNormalizedAllocationBps(
    holdingList.map((h) => h.marketValue)
  );
  const totalMarketValue = holdingList.reduce((acc, h) => acc + h.marketValue, 0);
  const totalInvestedCost = holdingList.reduce((acc, h) => acc + h.investedCost, 0);
  const totalUnits = roundDecimal(
    holdingList.reduce((acc, h) => acc + h.units, 0),
    4
  );
  const unrealizedGainLoss = totalMarketValue - totalInvestedCost;
  const unrealizedGainLossBps =
    totalInvestedCost > 0
      ? Math.round((unrealizedGainLoss / totalInvestedCost) * 10_000)
      : 0;

  await tx.portfolioSummarySnapshot.updateMany({
    where: {
      userId: params.userId,
      isLatest: true,
    },
    data: { isLatest: false },
  });

  const snapshot = await tx.portfolioSummarySnapshot.create({
    data: {
      userId: params.userId,
      partnerId: params.partnerId,
      partnerAccountLinkId: params.partnerAccountLinkId,
      externalSnapshotRef: params.externalSnapshotRef,
      currency,
      totalMarketValue: new Prisma.Decimal(totalMarketValue),
      totalInvestedCost: new Prisma.Decimal(totalInvestedCost),
      unrealizedGainLoss: new Prisma.Decimal(unrealizedGainLoss),
      unrealizedGainLossBps,
      totalUnits: new Prisma.Decimal(totalUnits.toFixed(4)),
      compositionJson: JSON.stringify(
        holdingList.map((h, idx) => ({
          productCode: h.productCode,
          productName: h.productName,
          allocationBps: allocationBpsList[idx] ?? 0,
        }))
      ),
      availabilityStatus: holdingList.length > 0 ? 'AVAILABLE' : 'EMPTY',
      sourceAsOf: now,
      receivedAt: now,
      freshUntil: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      isLatest: true,
    },
    select: { id: true },
  });

  for (let i = 0; i < holdingList.length; i += 1) {
    const h = holdingList[i];
    await tx.portfolioHoldingItem.create({
      data: {
        snapshotId: snapshot.id,
        userId: params.userId,
        productId: h.productId,
        externalProductCode: h.productCode,
        productNameFromSource: h.productName,
        assetCategoryFromSource: h.category,
        currency,
        units: new Prisma.Decimal(h.units.toFixed(4)),
        navPerUnit: new Prisma.Decimal(h.latestNav.toFixed(2)),
        navDate: h.latestNavDate,
        marketValue: new Prisma.Decimal(h.marketValue),
        investedCost: new Prisma.Decimal(h.investedCost),
        allocationBps: allocationBpsList[i] ?? 0,
      },
    });
  }

  return {
    snapshotId: snapshot.id,
    holdings: holdingList,
    totalMarketValue,
    totalInvestedCost,
    totalUnits,
  };
}
