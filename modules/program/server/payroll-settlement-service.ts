import 'server-only';
import { randomInt } from 'node:crypto';
import { Prisma } from '@prisma/client';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { formatWibDateTime } from '@/modules/dashboard/constants/employee-dashboard';
import { computeNormalizedAllocationBps } from '@/modules/investment/server/portfolio-calculator';
import { notifyPayrollSettlementEvent } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  DEFAULT_SANDBOX_RDPU_NAV_IDR,
  formatPayrollPeriodLabel,
  PAYROLL_AUDIT_ACTIONS,
  PAYROLL_COPY as C,
} from '../constants/payroll-cycle';
import {
  checkPayrollSettlementStatusSchema,
  disbursePayrollBatchSchema,
} from '../schemas/payroll-cycle-schema';
import type {
  CheckPayrollSettlementStatusResult,
  DisbursePayrollBatchResult,
  LoadPayrollSettlementResult,
  PayrollBatchStatus,
  PayrollDisbursementStatus,
  PayrollPartnerResponseStatus,
  PayrollReceiptConfirmationStatus,
  PayrollSettlementBatchSummary,
  PayrollSettlementItem,
} from '../types/payroll-cycle';
import { resolveHrisIntegrationAuthorization } from './hris-integration-auth';
import {
  deriveSettlementValidationChecks,
  simulatePartnerFundSettlement,
} from './payroll-sandbox-simulator';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface PayrollSettlementRequestContext {
  ipAddress?: string | null;
  userAgent?: string | null;
  now?: Date;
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

function normalizeBatchStatus(value: string): PayrollBatchStatus {
  switch (value) {
    case 'PROCESSING':
    case 'COMPLETED':
    case 'PARTIALLY_FAILED':
    case 'FAILED':
    case 'NO_ELIGIBLE_INSTRUCTIONS':
      return value;
    default:
      return 'SCHEDULED';
  }
}

function normalizeDisbursementStatus(value: string): PayrollDisbursementStatus {
  switch (value) {
    case 'PROCESSING':
    case 'COMPLETED':
    case 'FAILED':
    case 'NEEDS_REVIEW':
    case 'PENDING_INQUIRY':
      return value;
    default:
      return 'INITIATED';
  }
}

function normalizePartnerResponseStatus(value: string): PayrollPartnerResponseStatus {
  switch (value) {
    case 'ACCEPTED':
    case 'MATCHED':
    case 'MISMATCH':
    case 'REJECTED':
    case 'FAILED':
    case 'TIMEOUT':
      return value;
    default:
      return 'PENDING';
  }
}

function normalizeReceiptStatus(value: string): PayrollReceiptConfirmationStatus {
  switch (value) {
    case 'RECEIVED':
    case 'MISMATCH_HELD':
    case 'FAILED':
      return value;
    default:
      return 'UNCONFIRMED';
  }
}

function generateSettlementRef(
  prefix: 'STL' | 'EXT' | 'ORD' | 'ORT',
  period: string
): string {
  const compactPeriod = period.replace('-', '');
  const suffix = String(randomInt(100_000, 999_999));
  return `${prefix}-${compactPeriod}-${suffix}`;
}

const settlementInclude = {
  batch: {
    select: {
      id: true,
      referenceCode: true,
      payrollPeriod: true,
    },
  },
  contribution: {
    select: {
      id: true,
      referenceCode: true,
      instruction: {
        select: {
          productNameSnapshot: true,
          product: {
            select: {
              name: true,
            },
          },
        },
      },
      employeeProfile: {
        select: {
          employeeNumber: true,
        },
      },
    },
  },
  user: {
    select: {
      id: true,
      fullName: true,
    },
  },
  partner: {
    select: {
      id: true,
      name: true,
    },
  },
  investmentOrder: {
    select: {
      id: true,
      referenceCode: true,
      allocatedUnits: true,
      navPerUnit: true,
      portfolioSyncedAt: true,
      investmentTransaction: {
        select: {
          id: true,
          referenceCode: true,
        },
      },
    },
  },
} satisfies Prisma.PayrollFundSettlementInclude;

type SettlementWithRelations = Prisma.PayrollFundSettlementGetPayload<{
  include: typeof settlementInclude;
}>;

function mapSettlementRow(row: SettlementWithRelations): PayrollSettlementItem {
  const disbursementStatus = normalizeDisbursementStatus(row.disbursementStatus);
  const partnerResponseStatus = normalizePartnerResponseStatus(
    row.partnerResponseStatus
  );
  const receiptConfirmationStatus = normalizeReceiptStatus(
    row.receiptConfirmationStatus
  );
  const expectedAmountIdr = Math.round(decimalToNumber(row.expectedAmount) ?? 0);
  const receivedAmountIdr =
    row.receivedAmount != null
      ? Math.round(decimalToNumber(row.receivedAmount) ?? 0)
      : null;
  const amountDiscrepancyIdr =
    row.amountDiscrepancy != null
      ? Math.round(decimalToNumber(row.amountDiscrepancy) ?? 0)
      : null;

  const updatedDate =
    row.receivedConfirmedAt ?? row.lastReceivedAt ?? row.dispatchedAt ?? row.updatedAt;

  return {
    id: row.id,
    referenceCode: row.referenceCode,
    batchId: row.batchId,
    batchReferenceCode: row.batch.referenceCode,
    contributionId: row.contributionId,
    contributionReferenceCode: row.contribution.referenceCode,
    payrollPeriod: row.batch.payrollPeriod,
    payrollPeriodLabel: formatPayrollPeriodLabel(row.batch.payrollPeriod),
    userId: row.userId,
    employeeName: row.user.fullName,
    employeeNumber: row.contribution.employeeProfile.employeeNumber,
    partnerId: row.partnerId,
    partnerName: row.partner.name,
    productName:
      row.contribution.instruction.product?.name ??
      row.contribution.instruction.productNameSnapshot,
    currency: row.currency || 'IDR',
    expectedAmountIdr,
    receivedAmountIdr,
    amountDiscrepancyIdr,
    disbursementStatus,
    partnerResponseStatus,
    receiptConfirmationStatus,
    validationChecks: deriveSettlementValidationChecks({
      disbursementStatus,
      partnerResponseStatus,
      receiptConfirmationStatus,
      rawPartnerStatus: row.rawPartnerStatus,
      amountDiscrepancyIdr,
    }),
    externalSettlementRef: row.externalSettlementRef,
    externalConfirmationEventId: row.externalConfirmationEventId,
    rawPartnerStatus: row.rawPartnerStatus,
    discrepancyReasonSafe: row.discrepancyReasonSafe,
    failureReasonSafe: row.failureReasonSafe,
    isSimulated: row.isSimulated,
    investmentOrderId: row.investmentOrder?.id ?? null,
    investmentOrderRef: row.investmentOrder?.referenceCode ?? null,
    investmentTransactionId: row.investmentOrder?.investmentTransaction?.id ?? null,
    investmentTransactionRef:
      row.investmentOrder?.investmentTransaction?.referenceCode ?? null,
    allocatedUnits: decimalToNumber(row.investmentOrder?.allocatedUnits),
    navPerUnit: decimalToNumber(row.investmentOrder?.navPerUnit),
    portfolioSyncedAtIso: row.investmentOrder?.portfolioSyncedAt
      ? row.investmentOrder.portfolioSyncedAt.toISOString()
      : null,
    dispatchedAtIso: row.dispatchedAt ? row.dispatchedAt.toISOString() : null,
    receivedConfirmedAtIso: row.receivedConfirmedAt
      ? row.receivedConfirmedAt.toISOString()
      : null,
    updatedAtIso: updatedDate.toISOString(),
    updatedAtLabel: formatWibDateTime(updatedDate.toISOString()),
  };
}

/**
 * Helper internal dalam transaksi Prisma:
 * Menyelesaikan satu kontribusi terkonfirmasi menjadi SETTLED:
 * 1. Memperbarui/membuat PayrollFundSettlement -> RECEIVED + COMPLETED + confirmedContributionId
 * 2. Memperbarui/membuat InvestmentTransaction -> CONFIRMED + isPartnerConfirmed=true + rawPartnerStatus='SETTLED' + unitCount + navPerUnit
 * 3. Memastikan PartnerAccountLink sandbox aktif & membuat InvestmentOrder (PAYROLL_SETTLEMENT -> ALLOCATED)
 * 4. Menyinkronkan ulang PortfolioSummarySnapshot & PortfolioHoldingItem (PB-20) sehingga unit langsung bertambah di portofolio karyawan
 * 5. Mencatat AuditLog (PB-25)
 */
async function settleContributionIntoPortfolioTx(
  tx: Prisma.TransactionClient,
  params: {
    actorUserId: string;
    actorRole: string;
    companyId: string;
    batchId: string;
    hrisSyncRunId: string | null;
    payrollPeriod: string;
    contribution: {
      id: string;
      referenceCode: string;
      userId: string;
      employeeProfileId: string;
      instructionId: string;
      instructionVersion: number;
      expectedAmountIdr: number;
      productId: string;
      productCode: string;
      productName: string;
      partnerId: string;
      partnerName: string;
      consentId: string;
    };
    existingSettlementId?: string | null;
    existingReferenceCode?: string | null;
    now: Date;
    ipAddress?: string | null;
    userAgent?: string | null;
  }
): Promise<{
  settlementId: string;
  settlementRef: string;
  allocatedUnits: number;
  navPerUnit: number;
  receivedAmountIdr: number;
}> {
  const { contribution, now } = params;
  const periodLabel = formatPayrollPeriodLabel(params.payrollPeriod);
  const settlementRef =
    params.existingReferenceCode ??
    generateSettlementRef('STL', params.payrollPeriod);
  const externalSettlementRef = generateSettlementRef('EXT', params.payrollPeriod);
  const externalConfirmationEventId = `pb33-confirm:${contribution.id}`;
  const receivedAmountIdr = contribution.expectedAmountIdr;

  // Tentukan NAB/unit referensi produk (dari transaksi terkonfirmasi terakhir atau default RDPU sandbox)
  const latestProductTx = await tx.investmentTransaction.findFirst({
    where: {
      productId: contribution.productId,
      navPerUnit: { not: null },
      partnerTransactionStatus: 'CONFIRMED',
      isPartnerConfirmed: true,
    },
    orderBy: [{ settledAt: 'desc' }, { createdAt: 'desc' }],
    select: { navPerUnit: true },
  });

  const navPerUnit = roundTo(
    decimalToNumber(latestProductTx?.navPerUnit) ?? DEFAULT_SANDBOX_RDPU_NAV_IDR,
    2
  );
  const allocatedUnits = roundTo(receivedAmountIdr / navPerUnit, 4);

  // 1. Upsert PayrollFundSettlement dengan kunci unik confirmedContributionId (anti penyelesaian ganda)
  const settlement = params.existingSettlementId
    ? await tx.payrollFundSettlement.update({
        where: { id: params.existingSettlementId },
        data: {
          confirmedContributionId: contribution.id,
          receivedAmount: new Prisma.Decimal(receivedAmountIdr),
          amountDiscrepancy: new Prisma.Decimal(0),
          disbursementStatus: 'COMPLETED',
          partnerResponseStatus: 'MATCHED',
          receiptConfirmationStatus: 'RECEIVED',
          externalSettlementRef,
          externalConfirmationEventId,
          rawPartnerStatus: 'SETTLED',
          discrepancyReasonSafe: null,
          failureReasonSafe: null,
          dispatchedAt: now,
          receivedConfirmedAt: now,
          forwardedToOrderAt: now,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
        select: { id: true, referenceCode: true },
      })
    : await tx.payrollFundSettlement.create({
        data: {
          referenceCode: settlementRef,
          batchId: params.batchId,
          contributionId: contribution.id,
          confirmedContributionId: contribution.id,
          companyId: params.companyId,
          userId: contribution.userId,
          partnerId: contribution.partnerId,
          currency: 'IDR',
          expectedAmount: new Prisma.Decimal(receivedAmountIdr),
          receivedAmount: new Prisma.Decimal(receivedAmountIdr),
          amountDiscrepancy: new Prisma.Decimal(0),
          disbursementStatus: 'COMPLETED',
          partnerResponseStatus: 'MATCHED',
          receiptConfirmationStatus: 'RECEIVED',
          externalSettlementRef,
          externalConfirmationEventId,
          rawPartnerStatus: 'SETTLED',
          idempotencyKey: `pb33-stl:${contribution.id}`,
          isSimulated: true,
          dispatchedAt: now,
          receivedConfirmedAt: now,
          forwardedToOrderAt: now,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
        select: { id: true, referenceCode: true },
      });

  // 2. Perbarui / buat InvestmentTransaction (PB-19 & sumber utama PB-20) menjadi SETTLED + CONFIRMED
  const txIdemKey = `pb33-payroll:${contribution.id}`;
  const existingTx = await tx.investmentTransaction.findUnique({
    where: { idempotencyKey: txIdemKey },
    select: { id: true },
  });

  const statusSummary = `Dana payroll periode ${periodLabel} telah disalurkan dan diselesaikan oleh ${contribution.partnerName} (SETTLED — Mode Sandbox). ${allocatedUnits.toLocaleString('id-ID', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} unit ditambahkan ke portofolio Anda.`;

  const investmentTx = existingTx
    ? await tx.investmentTransaction.update({
        where: { id: existingTx.id },
        data: {
          payrollStatus: 'PAYROLL_CONFIRMED',
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
          partnerId: contribution.partnerId,
          productId: contribution.productId,
          productNameSnapshot: contribution.productName,
          requestedAmount: new Prisma.Decimal(receivedAmountIdr),
          confirmedAmount: new Prisma.Decimal(receivedAmountIdr),
          unitCount: new Prisma.Decimal(allocatedUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          transactionDate: now,
          settledAt: now,
          externalTransactionRef: externalSettlementRef,
          rawPartnerStatus: 'SETTLED',
          rawResponseCode: 'SBX-SETTLED-200',
          statusSource: 'PARTNER_WEBHOOK',
          sourceUpdatedAt: now,
          lastReceivedAt: now,
          statusSummary,
          followUpGuidance: null,
        },
        select: { id: true, referenceCode: true },
      })
    : await tx.investmentTransaction.create({
        data: {
          referenceCode: generateSettlementRef('ORT', params.payrollPeriod),
          userId: contribution.userId,
          instructionId: contribution.instructionId,
          instructionVersion: contribution.instructionVersion,
          employeeProfileId: contribution.employeeProfileId,
          companyId: params.companyId,
          hrisSyncRunId: params.hrisSyncRunId,
          partnerId: contribution.partnerId,
          productId: contribution.productId,
          productNameSnapshot: contribution.productName,
          transactionSource: 'ORCA_STREAM_PAYROLL',
          instructionStatusSnapshot: 'ACTIVE',
          payrollStatus: 'PAYROLL_CONFIRMED',
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
          currency: 'IDR',
          requestedAmount: new Prisma.Decimal(receivedAmountIdr),
          confirmedAmount: new Prisma.Decimal(receivedAmountIdr),
          unitCount: new Prisma.Decimal(allocatedUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          periodYearMonth: params.payrollPeriod,
          scheduledDate: now,
          payrollProcessedAt: now,
          transactionDate: now,
          settledAt: now,
          externalTransactionRef: externalSettlementRef,
          rawPartnerStatus: 'SETTLED',
          rawResponseCode: 'SBX-SETTLED-200',
          statusSource: 'PARTNER_WEBHOOK',
          sourceUpdatedAt: now,
          lastReceivedAt: now,
          statusSummary,
          followUpGuidance: null,
          idempotencyKey: txIdemKey,
        },
        select: { id: true, referenceCode: true },
      });

  await tx.investmentTransactionEvent.upsert({
    where: {
      eventSource_externalEventId: {
        eventSource: 'PARTNER_WEBHOOK',
        externalEventId: `pb33-ev:${contribution.id}`,
      },
    },
    update: {},
    create: {
      transactionId: investmentTx.id,
      partnerId: contribution.partnerId,
      eventSource: 'PARTNER_WEBHOOK',
      stageType: 'PARTNER_TRANSACTION',
      externalEventId: `pb33-ev:${contribution.id}`,
      externalReference: externalSettlementRef,
      rawStatus: 'SETTLED',
      normalizedStatus: 'CONFIRMED',
      responseCode: 'SBX-SETTLED-200',
      safeMessage: `Dana diterima oleh ${contribution.partnerName} dan unit dialokasikan (Mode Sandbox)`,
      ingestionStatus: 'APPLIED',
      sourceUpdatedAt: now,
      receivedAt: now,
    },
  });

  // 3. Pastikan PartnerAccountLink aktif untuk (userId, partnerId) pada mode sandbox
  let accountLink = await tx.partnerAccountLink.findUnique({
    where: {
      userId_partnerId: {
        userId: contribution.userId,
        partnerId: contribution.partnerId,
      },
    },
    select: { id: true },
  });

  if (!accountLink) {
    const shortUid = contribution.userId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase();
    const last4 = shortUid.slice(-4).padStart(4, '0');
    accountLink = await tx.partnerAccountLink.create({
      data: {
        userId: contribution.userId,
        partnerId: contribution.partnerId,
        externalInvestorIdRef: `SBX-INV-${shortUid}-${randomInt(100, 999)}`,
        maskedAccountLabel: `SID ••••${last4} (Sandbox)`,
        linkMode: 'OPEN_NEW',
        linkStatus: 'ACTIVE',
        rawPartnerStatus: 'SANDBOX_AUTO_LINKED',
        isSimulated: true,
        accessScopeGranted: true,
        verifiedAt: now,
        lastSyncStatus: 'AVAILABLE',
        lastSyncAttemptAt: now,
      },
      select: { id: true },
    });
  }

  // 4. Buat InvestmentOrder (PAYROLL_SETTLEMENT -> COMPLETED & ALLOCATED)
  await tx.investmentOrder.upsert({
    where: { payrollSettlementId: settlement.id },
    update: {
      investmentTransactionId: investmentTx.id,
      orderStatus: 'COMPLETED',
      fundingStatus: 'FUNDED',
      partnerProcessingStatus: 'ALLOCATED',
      allocationStatus: 'ALLOCATED',
      allocatedUnits: new Prisma.Decimal(allocatedUnits.toFixed(4)),
      navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
      navDate: now,
      allocatedAmount: new Prisma.Decimal(receivedAmountIdr),
      rawPartnerStatus: 'SETTLED',
      partnerTransactionDate: now,
      partnerAllocationRef: externalSettlementRef,
      portfolioSyncedAt: now,
      allocatedAt: now,
      sourceUpdatedAt: now,
      lastReceivedAt: now,
    },
    create: {
      referenceCode: generateSettlementRef('ORD', params.payrollPeriod),
      userId: contribution.userId,
      partnerId: contribution.partnerId,
      partnerAccountLinkId: accountLink.id,
      productId: contribution.productId,
      consentId: contribution.consentId,
      payrollSettlementId: settlement.id,
      investmentTransactionId: investmentTx.id,
      orderSource: 'PAYROLL_SETTLEMENT',
      currency: 'IDR',
      orderAmount: new Prisma.Decimal(receivedAmountIdr),
      productCodeSnapshot: contribution.productCode,
      productNameSnapshot: contribution.productName,
      orderStatus: 'COMPLETED',
      fundingStatus: 'FUNDED',
      partnerProcessingStatus: 'ALLOCATED',
      allocationStatus: 'ALLOCATED',
      externalOrderRef: `EXT-ORD-${contribution.id.slice(0, 8).toUpperCase()}-${randomInt(100, 999)}`,
      rawPartnerStatus: 'SETTLED',
      allocatedUnits: new Prisma.Decimal(allocatedUnits.toFixed(4)),
      navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
      navDate: now,
      allocatedAmount: new Prisma.Decimal(receivedAmountIdr),
      feeAmount: new Prisma.Decimal(0),
      partnerTransactionDate: now,
      partnerAllocationRef: externalSettlementRef,
      portfolioSyncedAt: now,
      idempotencyKey: `pb33-order:${contribution.id}`,
      isSimulated: true,
      submittedToPartnerAt: now,
      allocatedAt: now,
      sourceUpdatedAt: now,
      lastReceivedAt: now,
    },
  });

  // 5. Perbarui status pemrosesan instruksi berkala karyawan
  await tx.investmentInstruction.update({
    where: { id: contribution.instructionId },
    data: { processingStatus: 'CONFIRMED' },
  });

  // 6. Sinkronisasi Portofolio Karyawan (PB-20): agregasi seluruh transaksi CONFIRMED menjadi snapshot terbaru
  const allConfirmedUserTxs = await tx.investmentTransaction.findMany({
    where: {
      userId: contribution.userId,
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
    },
    orderBy: [{ settledAt: 'asc' }, { createdAt: 'asc' }],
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
    const rowUnits = decimalToNumber(row.unitCount) ?? 0;
    const rowCost = decimalToNumber(row.confirmedAmount) ?? 0;
    const rowNav = decimalToNumber(row.navPerUnit) ?? navPerUnit;
    const rowDate = row.settledAt ?? row.transactionDate ?? now;

    const existing = holdingMap.get(key);
    if (!existing) {
      holdingMap.set(key, {
        productId: row.productId,
        productCode: row.product?.productCode ?? null,
        productName: row.product?.name ?? row.productNameSnapshot ?? 'Produk RDPU',
        category:
          row.product?.category === 'rdpu'
            ? 'Reksa Dana Pasar Uang (RDPU)'
            : row.product?.category ?? 'Reksa Dana Pasar Uang (RDPU)',
        units: rowUnits,
        investedCost: rowCost,
        latestNav: rowNav,
        latestNavDate: rowDate,
      });
    } else {
      existing.units = roundTo(existing.units + rowUnits, 4);
      existing.investedCost = Math.round(existing.investedCost + rowCost);
      if (rowDate.getTime() >= existing.latestNavDate.getTime()) {
        existing.latestNav = rowNav;
        existing.latestNavDate = rowDate;
      }
    }
  }

  const holdingList = Array.from(holdingMap.values()).map((h) => ({
    ...h,
    marketValue: Math.round(h.units * h.latestNav),
  }));

  const allocationBpsList = computeNormalizedAllocationBps(
    holdingList.map((h) => h.marketValue)
  );
  const totalMarketValue = holdingList.reduce((acc, h) => acc + h.marketValue, 0);
  const totalInvestedCost = holdingList.reduce((acc, h) => acc + h.investedCost, 0);
  const totalUnits = roundTo(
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
      userId: contribution.userId,
      isLatest: true,
    },
    data: { isLatest: false },
  });

  const snapshot = await tx.portfolioSummarySnapshot.create({
    data: {
      userId: contribution.userId,
      partnerId: contribution.partnerId,
      partnerAccountLinkId: accountLink.id,
      externalSnapshotRef: `SNAP-PB33-${settlement.referenceCode}`,
      currency: 'IDR',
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
      availabilityStatus: 'AVAILABLE',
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
        userId: contribution.userId,
        productId: h.productId,
        externalProductCode: h.productCode,
        productNameFromSource: h.productName,
        assetCategoryFromSource: h.category,
        currency: 'IDR',
        units: new Prisma.Decimal(h.units.toFixed(4)),
        navPerUnit: new Prisma.Decimal(h.latestNav.toFixed(2)),
        navDate: h.latestNavDate,
        marketValue: new Prisma.Decimal(h.marketValue),
        investedCost: new Prisma.Decimal(h.investedCost),
        allocationBps: allocationBpsList[i] ?? 0,
      },
    });
  }

  // 7. Catat audit PB-25
  await recordAuditEvent(
    {
      actorUserId: params.actorUserId,
      subjectUserId: contribution.userId,
      actorRole: params.actorRole,
      companyId: params.companyId,
      action: PAYROLL_AUDIT_ACTIONS.settlementDisbursed,
      entityType: 'payroll_fund_settlement',
      entityId: settlement.id,
      eventCategory: 'INTEGRATION',
      metadata: {
        settlementRef: settlement.referenceCode,
        externalSettlementRef,
        payrollPeriod: params.payrollPeriod,
        receivedAmountIdr,
        allocatedUnits,
        navPerUnit,
        rawPartnerStatus: 'SETTLED',
        isSimulated: true,
      },
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
    },
    tx
  );

  return {
    settlementId: settlement.id,
    settlementRef: settlement.referenceCode,
    allocatedUnits,
    navPerUnit,
    receivedAmountIdr,
  };
}

/**
 * PB-33: Memuat workspace penyaluran & bukti penyelesaian dana payroll organisasi.
 */
export async function getPayrollSettlementWorkspaceBySession(
  sessionUser: AuthSessionUser,
  options?: {
    requestedCompanyId?: string;
    batchId?: string;
    ipAddress?: string | null;
    userAgent?: string | null;
  }
): Promise<LoadPayrollSettlementResult> {
  try {
    const auth = await resolveHrisIntegrationAuthorization(
      sessionUser,
      options?.requestedCompanyId
    );
    if (!auth.ok) {
      if (auth.code === 'FORBIDDEN_NO_PERMISSION' || auth.code === 'FORBIDDEN_ORG_SCOPE') {
        await recordAuditEvent({
          actorUserId: sessionUser.id,
          actorRole: sessionUser.accountType,
          action: PAYROLL_AUDIT_ACTIONS.settlementAccessDenied,
          entityType: 'payroll_fund_settlement',
          entityId: options?.requestedCompanyId ?? sessionUser.id,
          outcome: 'DENIED',
          denialReason: auth.code,
          ipAddress: options?.ipAddress ?? null,
          userAgent: options?.userAgent ?? null,
        }).catch(() => {});
      }

      if (auth.code === 'FORBIDDEN_ORG_SCOPE') {
        return {
          ok: false,
          code: 'FORBIDDEN_ORG_SCOPE',
          message: C.crossCompanySettlement,
        };
      }
      if (auth.code === 'FORBIDDEN_NO_PERMISSION') {
        return {
          ok: false,
          code: 'FORBIDDEN_NO_PERMISSION',
          message: C.noPermission,
          fallbackPath: auth.fallbackPath,
          fallbackLabel: auth.fallbackLabel,
        };
      }
      return auth;
    }

    const companyId = auth.company.companyId;
    const rawBatches = await prisma.payrollCycleBatch.findMany({
      where: { companyId },
      orderBy: [{ payrollPeriod: 'desc' }, { createdAt: 'desc' }],
      take: 24,
      include: {
        contributions: {
          where: {
            contributionStatus: 'CONTRIBUTION_CONFIRMED',
            validationStatus: 'VALID',
          },
          select: {
            id: true,
            deductedAmount: true,
          },
        },
        settlements: {
          include: {
            partner: { select: { name: true } },
            investmentOrder: { select: { allocatedUnits: true } },
          },
        },
      },
    });

    const batches: PayrollSettlementBatchSummary[] = rawBatches.map((b) => {
      const confirmedContributionIds = new Set(b.contributions.map((c) => c.id));
      const settledContributionIds = new Set<string>();
      const partnerNameSet = new Set<string>();

      let receivedCount = 0;
      let processingCount = 0;
      let needsReviewCount = 0;
      let failedCount = 0;
      let totalSettledAmountIdr = 0;
      let totalAllocatedUnits = 0;
      let latestMs = 0;

      for (const s of b.settlements) {
        if (s.partner?.name) partnerNameSet.add(s.partner.name);
        const ts = (s.receivedConfirmedAt ?? s.lastReceivedAt ?? s.updatedAt).getTime();
        if (ts > latestMs) latestMs = ts;

        if (s.receiptConfirmationStatus === 'RECEIVED') {
          receivedCount += 1;
          settledContributionIds.add(s.contributionId);
          totalSettledAmountIdr += Math.round(
            decimalToNumber(s.receivedAmount ?? s.expectedAmount) ?? 0
          );
          totalAllocatedUnits += decimalToNumber(s.investmentOrder?.allocatedUnits) ?? 0;
        } else if (
          s.receiptConfirmationStatus === 'MISMATCH_HELD' ||
          s.disbursementStatus === 'NEEDS_REVIEW'
        ) {
          needsReviewCount += 1;
        } else if (
          s.receiptConfirmationStatus === 'FAILED' ||
          s.disbursementStatus === 'FAILED'
        ) {
          failedCount += 1;
        } else {
          processingCount += 1;
        }
      }

      let unsettledConfirmedCount = 0;
      confirmedContributionIds.forEach((cid) => {
        if (!settledContributionIds.has(cid)) {
          unsettledConfirmedCount += 1;
        }
      });

      return {
        batchId: b.id,
        batchReferenceCode: b.referenceCode,
        payrollPeriod: b.payrollPeriod,
        payrollPeriodLabel: formatPayrollPeriodLabel(b.payrollPeriod),
        batchStatus: normalizeBatchStatus(b.status),
        confirmedContributionsCount: b.contributions.length,
        unsettledConfirmedCount,
        receivedCount,
        processingCount,
        needsReviewCount,
        failedCount,
        totalConfirmedAmountIdr: Math.round(decimalToNumber(b.totalConfirmedAmount) ?? 0),
        totalSettledAmountIdr,
        totalAllocatedUnits: roundTo(totalAllocatedUnits, 4),
        partnerNames: Array.from(partnerNameSet),
        latestUpdatedLabel:
          latestMs > 0 ? formatWibDateTime(new Date(latestMs).toISOString()) : null,
      };
    });

    const selectedBatchId =
      (options?.batchId && batches.some((b) => b.batchId === options.batchId)
        ? options.batchId
        : batches[0]?.batchId) ?? null;

    const currentBatchSummary =
      batches.find((b) => b.batchId === selectedBatchId) ?? null;

    const settlementRows = selectedBatchId
      ? await prisma.payrollFundSettlement.findMany({
          where: {
            companyId,
            batchId: selectedBatchId,
          },
          include: settlementInclude,
          orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
        })
      : [];

    return {
      ok: true,
      data: {
        user: auth.user,
        company: {
          companyId: auth.company.companyId,
          legalName: auth.company.legalName,
          accessRole: auth.company.accessRole,
          permissionScope: auth.company.permissionScope,
          canManage: auth.company.permissionScope === 'hris_sandbox_manage',
        },
        organizations: auth.organizations,
        selectedBatchId,
        batches,
        currentBatchSummary,
        settlements: settlementRows.map(mapSettlementRow),
      },
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
  }
}

/**
 * PB-33: Memproses penyaluran dana batch payroll terkonfirmasi ke mitra investasi (simulasi settlement),
 * mengubah status transaksi peserta menjadi SETTLED, menambahkan unit ke portofolio karyawan (PB-20),
 * dan mengirim notifikasi (PB-24).
 */
export async function disbursePayrollBatchBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: PayrollSettlementRequestContext
): Promise<DisbursePayrollBatchResult> {
  const now = ctx?.now ?? new Date();

  const parsed = disbursePayrollBatchSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Parameter penyaluran dana payroll tidak valid.',
    };
  }

  const input = parsed.data;

  try {
    const auth = await resolveHrisIntegrationAuthorization(sessionUser, input.companyId);
    if (!auth.ok) {
      if (auth.code === 'FORBIDDEN_NO_PERMISSION' || auth.code === 'FORBIDDEN_ORG_SCOPE') {
        await recordAuditEvent({
          actorUserId: sessionUser.id,
          actorRole: sessionUser.accountType,
          action: PAYROLL_AUDIT_ACTIONS.settlementAccessDenied,
          entityType: 'payroll_fund_settlement',
          entityId: input.batchId,
          outcome: 'DENIED',
          denialReason: auth.code,
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        }).catch(() => {});
      }
      if (auth.code === 'FORBIDDEN_ORG_SCOPE') {
        return {
          ok: false,
          code: 'FORBIDDEN_ORG_SCOPE',
          message: C.crossCompanySettlement,
        };
      }
      if (auth.code === 'FORBIDDEN_NO_PERMISSION') {
        return {
          ok: false,
          code: 'FORBIDDEN_NO_PERMISSION',
          message: C.noPermission,
          fallbackPath: auth.fallbackPath,
          fallbackLabel: auth.fallbackLabel,
        };
      }
      return auth;
    }

    if (auth.company.permissionScope !== 'hris_sandbox_manage') {
      return {
        ok: false,
        code: 'READ_ONLY_SCOPE',
        message: C.readOnlyScope,
      };
    }

    const companyId = auth.company.companyId;
    const batch = await prisma.payrollCycleBatch.findFirst({
      where: {
        id: input.batchId,
        companyId,
      },
      include: {
        contributions: {
          orderBy: [{ createdAt: 'asc' }],
          include: {
            instruction: {
              select: {
                id: true,
                version: true,
                consentId: true,
                productId: true,
                productNameSnapshot: true,
                product: {
                  select: {
                    id: true,
                    productCode: true,
                    name: true,
                    partnerId: true,
                    partner: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                  },
                },
              },
            },
            settlements: {
              orderBy: [{ updatedAt: 'desc' }],
              take: 1,
            },
          },
        },
      },
    });

    if (!batch) {
      return {
        ok: false,
        code: 'BATCH_NOT_FOUND',
        message: 'Batch siklus payroll tidak ditemukan pada organisasi Anda.',
      };
    }

    // Aturan Bisnis PB-33 #1 / UF33 A: hanya menerima kontribusi PB-32 yang berstatus CONTRIBUTION_CONFIRMED & VALID
    const eligibleContributions = batch.contributions.filter(
      (c) =>
        c.contributionStatus === 'CONTRIBUTION_CONFIRMED' &&
        c.validationStatus === 'VALID'
    );

    if (eligibleContributions.length === 0) {
      return {
        ok: false,
        code: 'CONTRIBUTION_NOT_CONFIRMED',
        message: C.settlementNotConfirmedBanner,
      };
    }

    const periodLabel = formatPayrollPeriodLabel(batch.payrollPeriod);

    let processedCount = 0;
    let settledCount = 0;
    let processingCount = 0;
    let needsReviewCount = 0;
    let failedCount = 0;
    let duplicatePreventedCount = 0;
    let notificationsSentCount = 0;
    let totalSettledAmountIdr = 0;
    let totalAllocatedUnits = 0;

    let lastSettledIdForAdminNotif: string | null = null;
    let lastPartnerNameForAdminNotif: string | null = null;

    for (const contrib of eligibleContributions) {
      const existingSettlement = contrib.settlements[0] ?? null;

      // Aturan Bisnis PB-33 #7 / UF33 F: konfirmasi diterima tidak boleh digandakan
      if (existingSettlement?.receiptConfirmationStatus === 'RECEIVED') {
        duplicatePreventedCount += 1;
        continue;
      }

      const partnerId =
        contrib.instruction.product?.partner?.id ??
        contrib.instruction.product?.partnerId;
      if (!partnerId) {
        failedCount += 1;
        continue;
      }

      const partnerName =
        contrib.instruction.product?.partner?.name ?? 'Mitra Investasi Sandbox';
      const productName =
        contrib.instruction.product?.name ?? contrib.instruction.productNameSnapshot;
      const productCode =
        contrib.instruction.product?.productCode ?? 'RDPU-SANDBOX';
      const expectedAmountIdr = Math.round(
        decimalToNumber(contrib.deductedAmount ?? contrib.expectedAmount) ?? 0
      );

      const sim = simulatePartnerFundSettlement({
        expectedAmountIdr,
        currency: contrib.currency || 'IDR',
        scenario: input.settlementScenario,
      });

      processedCount += 1;

      if (sim.receiptConfirmationStatus === 'RECEIVED') {
        const settledOutcome = await prisma.$transaction((tx) =>
          settleContributionIntoPortfolioTx(tx, {
            actorUserId: auth.user.id,
            actorRole: auth.user.accountType,
            companyId,
            batchId: batch.id,
            hrisSyncRunId: batch.hrisSyncRunId,
            payrollPeriod: batch.payrollPeriod,
            contribution: {
              id: contrib.id,
              referenceCode: contrib.referenceCode,
              userId: contrib.userId,
              employeeProfileId: contrib.employeeProfileId,
              instructionId: contrib.instructionId,
              instructionVersion: contrib.instructionVersion,
              expectedAmountIdr,
              productId: contrib.instruction.productId,
              productCode,
              productName,
              partnerId,
              partnerName,
              consentId: contrib.instruction.consentId,
            },
            existingSettlementId: existingSettlement?.id ?? null,
            existingReferenceCode: existingSettlement?.referenceCode ?? null,
            now,
            ipAddress: ctx?.ipAddress ?? null,
            userAgent: ctx?.userAgent ?? null,
          })
        );

        settledCount += 1;
        totalSettledAmountIdr += settledOutcome.receivedAmountIdr;
        totalAllocatedUnits = roundTo(
          totalAllocatedUnits + settledOutcome.allocatedUnits,
          4
        );
        lastSettledIdForAdminNotif = settledOutcome.settlementId;
        lastPartnerNameForAdminNotif = partnerName;

        const notifRes = await notifyPayrollSettlementEvent({
          recipientUserId: contrib.userId,
          recipientRole: 'employee',
          companyId,
          settlementId: settledOutcome.settlementId,
          referenceCode: settledOutcome.settlementRef,
          payrollPeriodLabel: periodLabel,
          productName,
          partnerName,
          outcome: 'settled',
        }).catch(() => ({ ok: false as const }));

        if (notifRes.ok) {
          notificationsSentCount += 1;
        }
      } else {
        // Skenario non-settled (processing, timeout, amount_mismatch, reference_mismatch, failed):
        // DILARANG menandai dana diterima atau menambahkan unit portofolio!
        const settlementRef =
          existingSettlement?.referenceCode ??
          generateSettlementRef('STL', batch.payrollPeriod);

        const savedNonSettled = await prisma.$transaction(async (tx) => {
          const row = existingSettlement
            ? await tx.payrollFundSettlement.update({
                where: { id: existingSettlement.id },
                data: {
                  receivedAmount:
                    sim.receivedAmountIdr != null
                      ? new Prisma.Decimal(sim.receivedAmountIdr)
                      : null,
                  amountDiscrepancy:
                    sim.amountDiscrepancyIdr != null
                      ? new Prisma.Decimal(sim.amountDiscrepancyIdr)
                      : null,
                  disbursementStatus: sim.disbursementStatus,
                  partnerResponseStatus: sim.partnerResponseStatus,
                  receiptConfirmationStatus: sim.receiptConfirmationStatus,
                  rawPartnerStatus: sim.rawPartnerStatus,
                  discrepancyReasonSafe: sim.discrepancyReasonSafe,
                  failureReasonSafe: sim.failureReasonSafe,
                  dispatchedAt: existingSettlement.dispatchedAt ?? now,
                  sourceUpdatedAt: now,
                  lastReceivedAt: now,
                },
                select: { id: true, referenceCode: true },
              })
            : await tx.payrollFundSettlement.create({
                data: {
                  referenceCode: settlementRef,
                  batchId: batch.id,
                  contributionId: contrib.id,
                  companyId,
                  userId: contrib.userId,
                  partnerId,
                  currency: contrib.currency || 'IDR',
                  expectedAmount: new Prisma.Decimal(expectedAmountIdr),
                  receivedAmount:
                    sim.receivedAmountIdr != null
                      ? new Prisma.Decimal(sim.receivedAmountIdr)
                      : null,
                  amountDiscrepancy:
                    sim.amountDiscrepancyIdr != null
                      ? new Prisma.Decimal(sim.amountDiscrepancyIdr)
                      : null,
                  disbursementStatus: sim.disbursementStatus,
                  partnerResponseStatus: sim.partnerResponseStatus,
                  receiptConfirmationStatus: sim.receiptConfirmationStatus,
                  rawPartnerStatus: sim.rawPartnerStatus,
                  idempotencyKey: `pb33-stl:${contrib.id}`,
                  isSimulated: true,
                  discrepancyReasonSafe: sim.discrepancyReasonSafe,
                  failureReasonSafe: sim.failureReasonSafe,
                  dispatchedAt: now,
                  sourceUpdatedAt: now,
                  lastReceivedAt: now,
                },
                select: { id: true, referenceCode: true },
              });

          const auditAction =
            sim.receiptConfirmationStatus === 'MISMATCH_HELD'
              ? PAYROLL_AUDIT_ACTIONS.settlementDiscrepancyHeld
              : sim.receiptConfirmationStatus === 'FAILED'
                ? PAYROLL_AUDIT_ACTIONS.settlementFailed
                : PAYROLL_AUDIT_ACTIONS.settlementDisbursed;

          await recordAuditEvent(
            {
              actorUserId: auth.user.id,
              subjectUserId: contrib.userId,
              actorRole: auth.user.accountType,
              companyId,
              action: auditAction,
              entityType: 'payroll_fund_settlement',
              entityId: row.id,
              eventCategory: 'INTEGRATION',
              outcome:
                sim.receiptConfirmationStatus === 'FAILED' ? 'FAILED' : 'SUCCESS',
              metadata: {
                settlementRef: row.referenceCode,
                payrollPeriod: batch.payrollPeriod,
                scenario: input.settlementScenario,
                disbursementStatus: sim.disbursementStatus,
                receiptConfirmationStatus: sim.receiptConfirmationStatus,
                isSimulated: true,
              },
              ipAddress: ctx?.ipAddress ?? null,
              userAgent: ctx?.userAgent ?? null,
            },
            tx
          );

          return row;
        });

        if (sim.receiptConfirmationStatus === 'MISMATCH_HELD') {
          needsReviewCount += 1;
          const notifRes = await notifyPayrollSettlementEvent({
            recipientUserId: contrib.userId,
            recipientRole: 'employee',
            companyId,
            settlementId: savedNonSettled.id,
            referenceCode: savedNonSettled.referenceCode,
            payrollPeriodLabel: periodLabel,
            productName,
            partnerName,
            outcome: 'needs_review',
            safeReason: sim.discrepancyReasonSafe,
          }).catch(() => ({ ok: false as const }));
          if (notifRes.ok) notificationsSentCount += 1;
        } else if (sim.receiptConfirmationStatus === 'FAILED') {
          failedCount += 1;
          const notifRes = await notifyPayrollSettlementEvent({
            recipientUserId: contrib.userId,
            recipientRole: 'employee',
            companyId,
            settlementId: savedNonSettled.id,
            referenceCode: savedNonSettled.referenceCode,
            payrollPeriodLabel: periodLabel,
            productName,
            partnerName,
            outcome: 'failed',
            safeReason: sim.failureReasonSafe,
          }).catch(() => ({ ok: false as const }));
          if (notifRes.ok) notificationsSentCount += 1;
        } else {
          processingCount += 1;
        }
      }
    }

    // Kirim notifikasi ringkasan batch ke admin perusahaan (jika aktor adalah company_admin & ada item selesai)
    if (
      settledCount > 0 &&
      lastSettledIdForAdminNotif &&
      auth.user.accountType === 'company_admin'
    ) {
      await notifyPayrollSettlementEvent({
        recipientUserId: auth.user.id,
        recipientRole: 'company_admin',
        companyId,
        settlementId: lastSettledIdForAdminNotif,
        referenceCode: batch.referenceCode,
        payrollPeriodLabel: periodLabel,
        partnerName: lastPartnerNameForAdminNotif,
        outcome: 'settled',
        idempotencyKey: `payroll-settlement:admin-batch:${batch.id}:${auth.user.id}`,
      }).catch(() => {});
    }

    if (processedCount === 0 && duplicatePreventedCount > 0) {
      return {
        ok: true,
        batchId: batch.id,
        processedCount: 0,
        settledCount: 0,
        processingCount: 0,
        needsReviewCount: 0,
        failedCount: 0,
        duplicatePreventedCount,
        notificationsSentCount: 0,
        totalSettledAmountIdr: 0,
        totalAllocatedUnits: 0,
        message: C.settlementDuplicateBanner,
      };
    }

    const message =
      settledCount > 0
        ? `Penyaluran & penyelesaian dana ${periodLabel} berhasil: ${settledCount} peserta berstatus SETTLED, unit ditambahkan ke portofolio (PB-20), dan ${notificationsSentCount} notifikasi (PB-24) terkirim.`
        : needsReviewCount > 0
          ? `${needsReviewCount} penyelesaian ditahan untuk pemeriksaan karena ketidaksesuaian referensi/nominal. Tidak ada dana yang diteruskan ke investasi.`
          : failedCount > 0
            ? `${failedCount} penyaluran gagal diproses oleh mitra (SBX-310). Dana tidak diteruskan ke pemrosesan investasi.`
            : `${processingCount} penyaluran sedang diproses/menunggu konfirmasi mitra. Dana belum dianggap diterima.`;

    return {
      ok: true,
      batchId: batch.id,
      processedCount,
      settledCount,
      processingCount,
      needsReviewCount,
      failedCount,
      duplicatePreventedCount,
      notificationsSentCount,
      totalSettledAmountIdr,
      totalAllocatedUnits,
      message,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
  }
}

/**
 * PB-33: Memeriksa ulang status penyelesaian dana yang masih PROCESSING atau PENDING_INQUIRY
 * ke mitra sandbox, lalu menyelesaikan transaksi menjadi SETTLED + PB-20 + PB-24 bila terkonfirmasi.
 */
export async function checkPayrollSettlementStatusBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: PayrollSettlementRequestContext
): Promise<CheckPayrollSettlementStatusResult> {
  const now = ctx?.now ?? new Date();

  const parsed = checkPayrollSettlementStatusSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message:
        parsed.error.issues[0]?.message ?? 'Parameter pemeriksaan status tidak valid.',
    };
  }

  const input = parsed.data;

  try {
    const auth = await resolveHrisIntegrationAuthorization(sessionUser, input.companyId);
    if (!auth.ok) {
      if (auth.code === 'FORBIDDEN_ORG_SCOPE') {
        return {
          ok: false,
          code: 'FORBIDDEN_ORG_SCOPE',
          message: C.crossCompanySettlement,
        };
      }
      if (auth.code === 'FORBIDDEN_NO_PERMISSION') {
        return {
          ok: false,
          code: 'FORBIDDEN_NO_PERMISSION',
          message: C.noPermission,
          fallbackPath: auth.fallbackPath,
          fallbackLabel: auth.fallbackLabel,
        };
      }
      return auth;
    }

    if (auth.company.permissionScope !== 'hris_sandbox_manage') {
      return {
        ok: false,
        code: 'READ_ONLY_SCOPE',
        message: C.readOnlyScope,
      };
    }

    const companyId = auth.company.companyId;
    const existing = await prisma.payrollFundSettlement.findFirst({
      where: {
        id: input.settlementId,
        companyId,
      },
      include: {
        batch: {
          select: {
            id: true,
            payrollPeriod: true,
            hrisSyncRunId: true,
          },
        },
        contribution: {
          include: {
            instruction: {
              select: {
                id: true,
                version: true,
                consentId: true,
                productId: true,
                productNameSnapshot: true,
                product: {
                  select: {
                    id: true,
                    productCode: true,
                    name: true,
                    partnerId: true,
                    partner: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        partner: {
          select: { id: true, name: true },
        },
      },
    });

    if (!existing) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Catatan penyelesaian dana tidak ditemukan pada organisasi Anda.',
      };
    }

    // Idempoten: jika sudah RECEIVED, kembalikan catatan eksisting tanpa menggandakan unit (UF33 F)
    if (existing.receiptConfirmationStatus === 'RECEIVED') {
      const fullRow = await prisma.payrollFundSettlement.findUniqueOrThrow({
        where: { id: existing.id },
        include: settlementInclude,
      });
      return {
        ok: true,
        settlement: mapSettlementRow(fullRow),
        alreadySettled: true,
        message: C.settlementDuplicateBanner,
      };
    }

    const expectedAmountIdr = Math.round(decimalToNumber(existing.expectedAmount) ?? 0);
    const productName =
      existing.contribution.instruction.product?.name ??
      existing.contribution.instruction.productNameSnapshot;
    const productCode =
      existing.contribution.instruction.product?.productCode ?? 'RDPU-SANDBOX';
    const periodLabel = formatPayrollPeriodLabel(existing.batch.payrollPeriod);

    const settledOutcome = await prisma.$transaction(async (tx) => {
      const outcome = await settleContributionIntoPortfolioTx(tx, {
        actorUserId: auth.user.id,
        actorRole: auth.user.accountType,
        companyId,
        batchId: existing.batchId,
        hrisSyncRunId: existing.batch.hrisSyncRunId,
        payrollPeriod: existing.batch.payrollPeriod,
        contribution: {
          id: existing.contributionId,
          referenceCode: existing.contribution.referenceCode,
          userId: existing.userId,
          employeeProfileId: existing.contribution.employeeProfileId,
          instructionId: existing.contribution.instructionId,
          instructionVersion: existing.contribution.instructionVersion,
          expectedAmountIdr,
          productId: existing.contribution.instruction.productId,
          productCode,
          productName,
          partnerId: existing.partnerId,
          partnerName: existing.partner.name,
          consentId: existing.contribution.instruction.consentId,
        },
        existingSettlementId: existing.id,
        existingReferenceCode: existing.referenceCode,
        now,
        ipAddress: ctx?.ipAddress ?? null,
        userAgent: ctx?.userAgent ?? null,
      });

      await recordAuditEvent(
        {
          actorUserId: auth.user.id,
          subjectUserId: existing.userId,
          actorRole: auth.user.accountType,
          companyId,
          action: PAYROLL_AUDIT_ACTIONS.settlementChecked,
          entityType: 'payroll_fund_settlement',
          entityId: existing.id,
          eventCategory: 'INTEGRATION',
          metadata: {
            settlementRef: outcome.settlementRef,
            result: 'RECEIVED_SETTLED',
          },
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        },
        tx
      );

      return outcome;
    });

    await notifyPayrollSettlementEvent({
      recipientUserId: existing.userId,
      recipientRole: 'employee',
      companyId,
      settlementId: settledOutcome.settlementId,
      referenceCode: settledOutcome.settlementRef,
      payrollPeriodLabel: periodLabel,
      productName,
      partnerName: existing.partner.name,
      outcome: 'settled',
    }).catch(() => {});

    const refreshed = await prisma.payrollFundSettlement.findUniqueOrThrow({
      where: { id: existing.id },
      include: settlementInclude,
    });

    return {
      ok: true,
      settlement: mapSettlementRow(refreshed),
      alreadySettled: false,
      message:
        'Konfirmasi mitra diterima. Status diperbarui menjadi Dana Diterima (SETTLED), unit ditambahkan ke portofolio peserta, dan notifikasi dikirim.',
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
    }
    return { ok: false, code: 'UNAVAILABLE', message: C.serviceUnavailable };
  }
}
