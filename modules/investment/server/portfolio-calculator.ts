import {
  getAllocationColorClass,
  PORTFOLIO_COPY,
} from '../constants/portfolio';
import type {
  PortfolioAllocationItem,
  PortfolioHoldingRow,
  PortfolioTotalsSummary,
} from '../types/portfolio';

export interface ConfirmedTransactionForPortfolio {
  id: string;
  productId: string | null;
  productSlug: string | null;
  productCode: string | null;
  productName: string | null;
  productCategory: string | null;
  partnerName: string | null;
  partnerTransactionStatus: string;
  isPartnerConfirmed: boolean;
  currency: string;
  confirmedAmountIdr: number | null;
  unitCount: number | null;
  navPerUnit: number | null;
  historicalReturn1YrBps: number | null;
  historicalReturnAsOf: Date | null;
  settledAt: Date | null;
  transactionDate: Date | null;
  sourceUpdatedAt: Date | null;
  lastReceivedAt: Date | null;
  createdAt: Date;
  isSandboxSimulated: boolean;
  /** True untuk transaksi penjualan kembali / redemption (PB-34) yang mengurangi unit & modal secara proporsional. */
  isRedemption?: boolean;
}

export interface SnapshotHoldingValuationOverride {
  productId: string | null;
  externalProductCode: string | null;
  productNameFromSource: string;
  navPerUnit: number | null;
  navDate: Date | null;
}

export interface PortfolioAggregationResult {
  hasHoldings: boolean;
  totals: PortfolioTotalsSummary | null;
  allocations: PortfolioAllocationItem[];
  holdings: PortfolioHoldingRow[];
  sourceLabel: string;
  sourceAsOf: string | null;
  receivedAt: string;
  isSandboxMode: boolean;
  usedSnapshotValuation: boolean;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function formatCategoryLabel(category: string | null | undefined): string {
  if (!category) return 'Reksa Dana Pasar Uang (RDPU)';
  const normalized = category.trim().toLowerCase();
  if (normalized === 'rdpu') return 'Reksa Dana Pasar Uang (RDPU)';
  if (normalized === 'fixed_income') return 'Reksa Dana Pendapatan Tetap';
  if (normalized === 'balanced') return 'Reksa Dana Campuran';
  if (normalized === 'equity') return 'Reksa Dana Saham';
  return category;
}

function isConfirmedTransaction(tx: ConfirmedTransactionForPortfolio): boolean {
  return tx.partnerTransactionStatus === 'CONFIRMED' && tx.isPartnerConfirmed === true;
}

function getTxValuationTime(tx: ConfirmedTransactionForPortfolio): Date | null {
  return tx.settledAt ?? tx.transactionDate ?? tx.sourceUpdatedAt ?? null;
}

/**
 * Menghitung estimasi NAB/unit terkini secara deterministik untuk mode sandbox
 * apabila tidak tersedia feed valuasi harian langsung dari partner:
 *   NAB_terkini = NAB_terakhir * (1 + (historicalReturn1YrBps / 10000) * (elapsedDays / 365))
 * Jika historicalReturn1YrBps tidak tersedia (AF-06), NAB tidak dikarang dan
 * memakai NAB transaksi terkonfirmasi terakhir apa adanya.
 */
export function computeReferenceCurrentNav(params: {
  lastConfirmedNav: number | null;
  lastSettledAt: Date | null;
  historicalReturn1YrBps: number | null;
  valuationDate: Date;
}): { navPerUnit: number | null; navDate: Date | null; isEstimated: boolean } {
  const { lastConfirmedNav, lastSettledAt, historicalReturn1YrBps, valuationDate } = params;

  if (lastConfirmedNav == null || !Number.isFinite(lastConfirmedNav) || lastConfirmedNav <= 0) {
    return { navPerUnit: null, navDate: lastSettledAt, isEstimated: false };
  }

  if (
    historicalReturn1YrBps == null ||
    !Number.isFinite(historicalReturn1YrBps) ||
    !lastSettledAt
  ) {
    return {
      navPerUnit: roundTo(lastConfirmedNav, 2),
      navDate: lastSettledAt,
      isEstimated: false,
    };
  }

  const elapsedMs = valuationDate.getTime() - lastSettledAt.getTime();
  const elapsedDays = Math.max(0, Math.floor(elapsedMs / (24 * 60 * 60 * 1000)));
  if (elapsedDays === 0) {
    return {
      navPerUnit: roundTo(lastConfirmedNav, 2),
      navDate: lastSettledAt,
      isEstimated: false,
    };
  }

  const annualRate = historicalReturn1YrBps / 10000;
  const estimatedNav = lastConfirmedNav * (1 + (annualRate * elapsedDays) / 365);

  return {
    navPerUnit: roundTo(estimatedNav, 2),
    navDate: valuationDate,
    isEstimated: true,
  };
}

/**
 * Membagi bobot alokasi dalam basis points (total tepat 10000 = 100,00%)
 * sehingga tidak terjadi ketidaksesuaian pembulatan antar produk RDPU.
 */
export function computeNormalizedAllocationBps(values: number[]): number[] {
  const total = values.reduce((acc, v) => acc + (v > 0 ? v : 0), 0);
  if (total <= 0) {
    return values.map(() => 0);
  }

  const raw = values.map((v) => (v > 0 ? (v / total) * 10000 : 0));
  const floored = raw.map((r) => Math.floor(r));
  let remainder = 10000 - floored.reduce((acc, v) => acc + v, 0);

  const rankedIndices = raw
    .map((r, idx) => ({ idx, frac: r - floored[idx], val: values[idx] }))
    .filter((item) => item.val > 0)
    .sort((a, b) => b.frac - a.frac || b.val - a.val);

  for (let i = 0; i < rankedIndices.length && remainder > 0; i += 1) {
    floored[rankedIndices[i].idx] += 1;
    remainder -= 1;
  }

  return floored;
}

/**
 * Fungsi murni (pure function) untuk mengagregasi portofolio PB-20 berdasarkan
 * transaksi berstatus berhasil (CONFIRMED + isPartnerConfirmed === true) dari PB-19.
 */
export function aggregatePortfolioFromTransactions(params: {
  transactions: ConfirmedTransactionForPortfolio[];
  snapshotOverrides?: SnapshotHoldingValuationOverride[];
  valuationDate?: Date;
}): PortfolioAggregationResult {
  const now = params.valuationDate ?? new Date();
  const confirmed = params.transactions.filter(isConfirmedTransaction);

  if (confirmed.length === 0) {
    return {
      hasHoldings: false,
      totals: null,
      allocations: [],
      holdings: [],
      sourceLabel: 'Partner Investasi Berizin',
      sourceAsOf: null,
      receivedAt: now.toISOString(),
      isSandboxMode: false,
      usedSnapshotValuation: false,
    };
  }

  const overrideByProductId = new Map<string, SnapshotHoldingValuationOverride>();
  const overrideByCode = new Map<string, SnapshotHoldingValuationOverride>();
  for (const ov of params.snapshotOverrides ?? []) {
    if (ov.productId) overrideByProductId.set(ov.productId, ov);
    if (ov.externalProductCode) overrideByCode.set(ov.externalProductCode, ov);
  }

  type ProductBucket = {
    key: string;
    productId: string | null;
    productSlug: string | null;
    productCode: string | null;
    productName: string;
    assetCategory: string;
    partnerName: string | null;
    historicalReturn1YrBps: number | null;
    historicalReturnAsOf: Date | null;
    confirmedTransactionCount: number;
    hasAnyCost: boolean;
    investedCostSum: number;
    hasAnyUnit: boolean;
    unitSum: number;
    latestNav: number | null;
    latestNavDate: Date | null;
    latestSourceAsOf: Date | null;
    latestReceivedAt: Date | null;
    isSandboxSimulated: boolean;
  };

  const buckets = new Map<string, ProductBucket>();
  const partnerNames = new Set<string>();
  let anySandboxTx = false;
  let usedSnapshotValuation = false;
  let globalLatestSourceMs = 0;
  let globalLatestReceivedMs = 0;

  // Proses kronologis (lama -> baru) agar pengurangan modal proporsional pada redemption (PB-34) akurat
  const chronological = [...confirmed].sort((a, b) => {
    const tA = (getTxValuationTime(a) ?? a.createdAt).getTime();
    const tB = (getTxValuationTime(b) ?? b.createdAt).getTime();
    if (tA !== tB) return tA - tB;
    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  for (const tx of chronological) {
    const key = tx.productId ?? (tx.productName ? `name:${tx.productName.toLowerCase()}` : `tx:${tx.id}`);
    const txTime = getTxValuationTime(tx);
    const txSourceTime = tx.sourceUpdatedAt ?? txTime;
    const txReceivedTime = tx.lastReceivedAt ?? tx.createdAt;

    if (tx.partnerName) partnerNames.add(tx.partnerName);
    if (tx.isSandboxSimulated) anySandboxTx = true;

    if (txSourceTime && txSourceTime.getTime() > globalLatestSourceMs) {
      globalLatestSourceMs = txSourceTime.getTime();
    }
    if (txReceivedTime && txReceivedTime.getTime() > globalLatestReceivedMs) {
      globalLatestReceivedMs = txReceivedTime.getTime();
    }

    let bucket = buckets.get(key);
    if (!bucket) {
      if (tx.isRedemption) {
        continue;
      }
      bucket = {
        key,
        productId: tx.productId,
        productSlug: tx.productSlug,
        productCode: tx.productCode,
        productName: tx.productName?.trim() || PORTFOLIO_COPY.notAvailable,
        assetCategory: formatCategoryLabel(tx.productCategory),
        partnerName: tx.partnerName,
        historicalReturn1YrBps: tx.historicalReturn1YrBps,
        historicalReturnAsOf: tx.historicalReturnAsOf,
        confirmedTransactionCount: 0,
        hasAnyCost: false,
        investedCostSum: 0,
        hasAnyUnit: false,
        unitSum: 0,
        latestNav: null,
        latestNavDate: null,
        latestSourceAsOf: null,
        latestReceivedAt: null,
        isSandboxSimulated: false,
      };
      buckets.set(key, bucket);
    }

    bucket.confirmedTransactionCount += 1;
    if (tx.isSandboxSimulated) bucket.isSandboxSimulated = true;
    if (!bucket.partnerName && tx.partnerName) bucket.partnerName = tx.partnerName;
    if (!bucket.productSlug && tx.productSlug) bucket.productSlug = tx.productSlug;
    if (!bucket.productCode && tx.productCode) bucket.productCode = tx.productCode;
    if (bucket.historicalReturn1YrBps == null && tx.historicalReturn1YrBps != null) {
      bucket.historicalReturn1YrBps = tx.historicalReturn1YrBps;
    }

    if (tx.isRedemption) {
      const unitsToDeduct =
        tx.unitCount != null && Number.isFinite(tx.unitCount) ? Math.abs(tx.unitCount) : 0;
      if (unitsToDeduct > 0 && bucket.unitSum > 0) {
        const unitsBefore = bucket.unitSum;
        const remainingUnits = roundTo(Math.max(0, unitsBefore - unitsToDeduct), 4);
        const remainingRatio = unitsBefore > 0 ? remainingUnits / unitsBefore : 0;
        bucket.unitSum = remainingUnits;
        if (bucket.hasAnyCost) {
          bucket.investedCostSum =
            remainingUnits <= 0.00005 ? 0 : Math.max(0, bucket.investedCostSum * remainingRatio);
        }
      }
    } else {
      // Modal disetor transaksi: confirmedAmount (atau fallback unitCount * navPerUnit jika keduanya tersedia)
      const txCost =
        tx.confirmedAmountIdr != null && Number.isFinite(tx.confirmedAmountIdr)
          ? tx.confirmedAmountIdr
          : tx.unitCount != null &&
              tx.navPerUnit != null &&
              Number.isFinite(tx.unitCount) &&
              Number.isFinite(tx.navPerUnit)
            ? tx.unitCount * tx.navPerUnit
            : null;

      if (txCost != null && txCost > 0) {
        bucket.hasAnyCost = true;
        bucket.investedCostSum += txCost;
      }

      if (tx.unitCount != null && Number.isFinite(tx.unitCount) && tx.unitCount > 0) {
        bucket.hasAnyUnit = true;
        bucket.unitSum += tx.unitCount;
      }
    }

    if (tx.navPerUnit != null && Number.isFinite(tx.navPerUnit) && tx.navPerUnit > 0) {
      const candidateMs = txTime?.getTime() ?? tx.createdAt.getTime();
      const existingMs = bucket.latestNavDate?.getTime() ?? -1;
      if (bucket.latestNav == null || candidateMs >= existingMs) {
        bucket.latestNav = tx.navPerUnit;
        bucket.latestNavDate = txTime ?? tx.createdAt;
      }
    }

    if (
      txSourceTime &&
      (!bucket.latestSourceAsOf || txSourceTime.getTime() > bucket.latestSourceAsOf.getTime())
    ) {
      bucket.latestSourceAsOf = txSourceTime;
    }

    if (
      txReceivedTime &&
      (!bucket.latestReceivedAt || txReceivedTime.getTime() > bucket.latestReceivedAt.getTime())
    ) {
      bucket.latestReceivedAt = txReceivedTime;
    }
  }

  const rawHoldings: PortfolioHoldingRow[] = [];

  for (const bucket of Array.from(buckets.values())) {
    const investedCostIdr = bucket.hasAnyCost ? Math.round(bucket.investedCostSum) : null;
    const units = bucket.hasAnyUnit ? roundTo(bucket.unitSum, 4) : null;
    // Lewati produk yang seluruh unitnya sudah dicairkan melalui redemption (PB-34)
    if (bucket.hasAnyUnit && (units == null || units <= 0.00005)) {
      continue;
    }
    const averagePurchaseNav =
      investedCostIdr != null && units != null && units > 0
        ? roundTo(investedCostIdr / units, 2)
        : null;

    // Prioritas 1: Snapshot partner yang masih segar jika tersedia dan lebih baru
    const override =
      (bucket.productId ? overrideByProductId.get(bucket.productId) : undefined) ??
      (bucket.productCode ? overrideByCode.get(bucket.productCode) : undefined);

    let currentNavPerUnit: number | null = null;
    let navDate: Date | null = bucket.latestNavDate;
    let isEstimatedSandboxValuation = false;

    if (override?.navPerUnit != null && override.navPerUnit > 0) {
      currentNavPerUnit = roundTo(override.navPerUnit, 2);
      navDate = override.navDate ?? bucket.latestNavDate;
      usedSnapshotValuation = true;
      if (navDate && navDate.getTime() > globalLatestSourceMs) {
        globalLatestSourceMs = navDate.getTime();
      }
    } else {
      const refNav = computeReferenceCurrentNav({
        lastConfirmedNav: bucket.latestNav,
        lastSettledAt: bucket.latestNavDate,
        historicalReturn1YrBps: bucket.historicalReturn1YrBps,
        valuationDate: now,
      });
      currentNavPerUnit = refNav.navPerUnit;
      navDate = refNav.navDate;
      isEstimatedSandboxValuation = refNav.isEstimated;
      if (refNav.isEstimated && now.getTime() > globalLatestSourceMs) {
        globalLatestSourceMs = now.getTime();
      }
    }

    let marketValueIdr: number | null = null;
    if (units != null && units > 0 && currentNavPerUnit != null && currentNavPerUnit > 0) {
      marketValueIdr = Math.round(units * currentNavPerUnit);
    } else if (investedCostIdr != null) {
      marketValueIdr = investedCostIdr;
    }

    const gainLossIdr =
      marketValueIdr != null && investedCostIdr != null
        ? marketValueIdr - investedCostIdr
        : null;

    const gainLossPercent =
      gainLossIdr != null && investedCostIdr != null && investedCostIdr > 0
        ? roundTo((gainLossIdr / investedCostIdr) * 100, 2)
        : gainLossIdr === 0
          ? 0
          : null;

    const gainLossBps =
      gainLossIdr != null && investedCostIdr != null && investedCostIdr > 0
        ? Math.round((gainLossIdr / investedCostIdr) * 10000)
        : gainLossIdr === 0
          ? 0
          : null;

    const updatedAt = navDate ?? bucket.latestSourceAsOf ?? bucket.latestReceivedAt;

    rawHoldings.push({
      key: bucket.key,
      productId: bucket.productId,
      productSlug: bucket.productSlug,
      productCode: bucket.productCode,
      productName: bucket.productName,
      assetCategory: bucket.assetCategory,
      partnerName: bucket.partnerName,
      confirmedTransactionCount: bucket.confirmedTransactionCount,
      units,
      averagePurchaseNav,
      currentNavPerUnit,
      navDate: navDate ? navDate.toISOString() : null,
      investedCostIdr,
      marketValueIdr,
      gainLossIdr,
      gainLossPercent,
      gainLossBps,
      allocationBps: null,
      allocationPercent: null,
      isEstimatedSandboxValuation,
      historicalReturn1YrBps: bucket.historicalReturn1YrBps,
      updatedAt: updatedAt ? updatedAt.toISOString() : null,
    });
  }

  // Urutkan dari nilai pasar terbesar ke terkecil, lalu nama produk A-Z
  rawHoldings.sort((a, b) => {
    const valDiff = (b.marketValueIdr ?? -1) - (a.marketValueIdr ?? -1);
    if (valDiff !== 0) return valDiff;
    return a.productName.localeCompare(b.productName, 'id');
  });

  // Periksa apakah seluruh holding memiliki 0 unit & 0 nilai (empty state)
  const hasAnyPositiveValueOrUnits = rawHoldings.some(
    (h) => (h.marketValueIdr != null && h.marketValueIdr > 0) || (h.units != null && h.units > 0)
  );

  if (!hasAnyPositiveValueOrUnits) {
    return {
      hasHoldings: false,
      totals: null,
      allocations: [],
      holdings: [],
      sourceLabel:
        partnerNames.size === 1
          ? Array.from(partnerNames)[0]
          : partnerNames.size > 1
            ? 'Partner Investasi Berizin'
            : 'Partner Sandbox',
      sourceAsOf: globalLatestSourceMs > 0 ? new Date(globalLatestSourceMs).toISOString() : null,
      receivedAt:
        globalLatestReceivedMs > 0
          ? new Date(globalLatestReceivedMs).toISOString()
          : now.toISOString(),
      isSandboxMode: anySandboxTx,
      usedSnapshotValuation,
    };
  }

  // Hitung alokasi per produk RDPU berbasis nilai pasar
  const marketValuesForAlloc = rawHoldings.map((h) => h.marketValueIdr ?? 0);
  const allocationBpsList = computeNormalizedAllocationBps(marketValuesForAlloc);

  const allocations: PortfolioAllocationItem[] = [];
  const holdings: PortfolioHoldingRow[] = rawHoldings.map((row, idx) => {
    const allocBps = row.marketValueIdr != null && row.marketValueIdr > 0 ? allocationBpsList[idx] : null;
    const allocPercent = allocBps != null ? roundTo(allocBps / 100, 2) : null;

    if (allocBps != null && allocBps > 0 && row.marketValueIdr != null) {
      allocations.push({
        key: row.key,
        productId: row.productId,
        productSlug: row.productSlug,
        label: row.productName,
        marketValueIdr: row.marketValueIdr,
        investedCostIdr: row.investedCostIdr ?? 0,
        allocationBps: allocBps,
        allocationPercent: allocPercent ?? 0,
        colorClass: getAllocationColorClass(allocations.length),
      });
    }

    return {
      ...row,
      allocationBps: allocBps,
      allocationPercent: allocPercent,
    };
  });

  const totalInvestedCostIdr = holdings.reduce((acc, h) => acc + (h.investedCostIdr ?? 0), 0);
  const totalMarketValueIdr = holdings.reduce((acc, h) => acc + (h.marketValueIdr ?? 0), 0);
  const totalGainLossIdr = totalMarketValueIdr - totalInvestedCostIdr;
  const totalGainLossPercent =
    totalInvestedCostIdr > 0 ? roundTo((totalGainLossIdr / totalInvestedCostIdr) * 100, 2) : 0;
  const totalGainLossBps =
    totalInvestedCostIdr > 0 ? Math.round((totalGainLossIdr / totalInvestedCostIdr) * 10000) : 0;

  const hasAnyUnitsAcrossPortfolio = holdings.some((h) => h.units != null);
  const totalUnits = hasAnyUnitsAcrossPortfolio
    ? roundTo(
        holdings.reduce((acc, h) => acc + (h.units ?? 0), 0),
        4
      )
    : null;

  const partnerList = Array.from(partnerNames);
  const sourceLabel =
    partnerList.length === 1
      ? partnerList[0]
      : partnerList.length > 1
        ? `${partnerList[0]} & ${partnerList.length - 1} partner lainnya`
        : 'Partner Sandbox';

  return {
    hasHoldings: true,
    totals: {
      currency: confirmed[0]?.currency || 'IDR',
      totalInvestedCostIdr,
      totalMarketValueIdr,
      totalGainLossIdr,
      totalGainLossPercent,
      totalGainLossBps,
      totalUnits,
      confirmedTransactionCount: confirmed.length,
      productCount: holdings.length,
    },
    allocations,
    holdings,
    sourceLabel,
    sourceAsOf: globalLatestSourceMs > 0 ? new Date(globalLatestSourceMs).toISOString() : null,
    receivedAt:
      globalLatestReceivedMs > 0
        ? new Date(globalLatestReceivedMs).toISOString()
        : now.toISOString(),
    isSandboxMode: anySandboxTx,
    usedSnapshotValuation,
  };
}
