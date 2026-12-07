import 'server-only';
import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { formatKycWibDateTime, KYC_VERIFY_PATH } from '@/modules/auth/constants/kyc';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthenticatedSession } from '@/modules/auth/types/login';
import { createNotification, notifyInvestmentOrderEvent } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { formatRupiah } from '@/shared/lib/format';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import {
  buildPaymentHandoffUrl,
  DEFAULT_ORDER_SETTLEMENT_NAV_IDR,
  INVESTMENT_ORDER_AUDIT_ACTIONS,
  INVESTMENT_ORDER_COPY as C,
  INVESTMENT_ORDER_LIMITS,
  INVESTMENT_ORDER_PATH,
  PURCHASE_TERMS_VERSION,
  SONAR_PURCHASE_QUESTIONS,
  SONAR_REFLECTION_VERSION,
} from '../constants/investment-order';
import { INVESTOR_ACCOUNT_PATH, maskInvestorAccountRef } from '../constants/investor-account';
import { PROGRAM_CONSENT_PATH } from '../constants/program-consent';
import { formatWibDateTime } from '../constants/rdpu-catalog';
import {
  createProductOrderSchema,
  toInvestmentOrderFieldErrors,
  type CreateInvestmentOrderInput,
  type SimulateOrderSettlementInput,
} from '../schemas/investment-order-schema';
import type {
  CreateInvestmentOrderActionResult,
  InvestmentOrderFundingStatus,
  InvestmentOrderStatus,
  InvestmentOrderSummary,
  InvestmentOrderWorkspaceData,
  InvestmentOrderWorkspaceInitialState,
  OrderableRdpuProduct,
  OrderPrerequisiteItem,
  PaymentChannelCategory,
  PaymentChannelOption,
  ReloadInvestmentOrderActionResult,
  SimulateOrderSettlementActionResult,
} from '../types/investment-order';
import type { RdpuRiskLevel, RdpuSourceSyncStatus } from '../types/rdpu-catalog';
import { ensurePaymentChannelsSeeded } from './payment-channel-seed';
import { computeNormalizedAllocationBps } from './portfolio-calculator';
import { ensureRdpuCatalogSeeded } from './rdpu-seed';

export interface InvestmentOrderRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

function isOrderEligibleRole(role: string): role is 'employee' | 'individual' {
  return role === 'employee' || role === 'individual';
}

function generateOrderReferenceCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${year}-${suffix}`;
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

function generateSettlementRef(prefix: 'PAY' | 'ORT' | 'EXT'): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${suffix}`;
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

function normalizeOrderStatus(value: string): InvestmentOrderStatus {
  switch (value) {
    case 'PENDING_PAYMENT':
    case 'FUNDING_CONFIRMED':
    case 'READY_FOR_SUBMISSION':
    case 'PROCESSING':
    case 'COMPLETED':
    case 'EXPIRED':
    case 'CANCELED':
    case 'REJECTED':
    case 'FAILED':
      return value;
    default:
      return 'PENDING_PAYMENT';
  }
}

function normalizeFundingStatus(value: string): InvestmentOrderFundingStatus {
  switch (value) {
    case 'UNPAID':
    case 'PAYMENT_PENDING':
    case 'FUNDED':
    case 'PAYMENT_EXPIRED':
    case 'PAYMENT_FAILED':
    case 'REFUNDED':
      return value;
    default:
      return 'UNPAID';
  }
}

function normalizeChannelCategory(value: string): PaymentChannelCategory {
  switch (value) {
    case 'VIRTUAL_ACCOUNT':
    case 'BANK_TRANSFER':
    case 'QRIS':
    case 'EWALLET':
      return value;
    default:
      return 'VIRTUAL_ACCOUNT';
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

interface ParsedOrderRulesSnapshot {
  preferredPaymentChannelCode?: string | null;
  preferredPaymentChannelName?: string | null;
}

function parseOrderRulesSnapshot(raw: string | null | undefined): ParsedOrderRulesSnapshot {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      return {
        preferredPaymentChannelCode:
          typeof obj.preferredPaymentChannelCode === 'string'
            ? obj.preferredPaymentChannelCode
            : null,
        preferredPaymentChannelName:
          typeof obj.preferredPaymentChannelName === 'string'
            ? obj.preferredPaymentChannelName
            : null,
      };
    }
  } catch {
    // Abaikan snapshot lama yang tidak berformat JSON
  }
  return {};
}

interface EvaluatedPrerequisites {
  allFulfilled: boolean;
  items: OrderPrerequisiteItem[];
  blockingMessage: string | null;
  activeConsentId: string | null;
  activeLinksByPartnerId: Map<
    string,
    { id: string; partnerId: string; maskedLabel: string }
  >;
}

async function evaluateOrderPrerequisites(
  userId: string,
  accountType: 'employee' | 'individual'
): Promise<EvaluatedPrerequisites> {
  const now = new Date();

  const [latestKyc, activeLinks, activeProgramConsent, customerProfile] = await Promise.all([
    prisma.kycVerification.findFirst({
      where: { userId, isLatest: true },
      orderBy: { createdAt: 'desc' },
      select: { id: true, status: true },
    }),
    prisma.partnerAccountLink.findMany({
      where: { userId, linkStatus: 'ACTIVE' },
      orderBy: [{ verifiedAt: 'desc' }, { updatedAt: 'desc' }],
      select: {
        id: true,
        partnerId: true,
        maskedAccountLabel: true,
        externalInvestorIdRef: true,
      },
    }),
    accountType === 'employee'
      ? prisma.investmentProgramConsent.findFirst({
          where: {
            userId,
            status: 'active',
            explicitAffirmation: true,
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          },
          orderBy: { consentedAt: 'desc' },
          select: { id: true },
        })
      : Promise.resolve(null),
    accountType === 'individual'
      ? prisma.customerProfile.findUnique({
          where: { userId },
          select: { id: true, limitationAcknowledged: true, serviceStatus: true },
        })
      : Promise.resolve(null),
  ]);

  let resolvedCustomerProfile = customerProfile;
  if (accountType === 'individual' && !resolvedCustomerProfile?.limitationAcknowledged) {
    const hasRegistrationConsent =
      isPrototypeModeEnabled() ||
      (await prisma.registrationConsent.count({
        where: { userId },
      })) > 0;

    if (hasRegistrationConsent) {
      resolvedCustomerProfile = await prisma.customerProfile.upsert({
        where: { userId },
        create: {
          userId,
          affiliationType: 'independent',
          serviceAccessTier: 'individual_standard',
          serviceStatus: 'active',
          limitationAcknowledged: true,
        },
        update: {
          limitationAcknowledged: true,
          ...(resolvedCustomerProfile?.serviceStatus === 'restricted'
            ? {}
            : { serviceStatus: 'active' }),
        },
        select: { id: true, limitationAcknowledged: true, serviceStatus: true },
      });
    }
  }

  const kycOk = latestKyc?.status === 'APPROVED';
  const investorOk = activeLinks.length > 0;
  const consentOk =
    accountType === 'employee'
      ? Boolean(activeProgramConsent)
      : Boolean(resolvedCustomerProfile?.limitationAcknowledged);

  const activeLinksByPartnerId = new Map<
    string,
    { id: string; partnerId: string; maskedLabel: string }
  >();
  for (const link of activeLinks) {
    activeLinksByPartnerId.set(link.partnerId, {
      id: link.id,
      partnerId: link.partnerId,
      maskedLabel:
        link.maskedAccountLabel || maskInvestorAccountRef(link.externalInvestorIdRef, 'INV'),
    });
  }

  const items: OrderPrerequisiteItem[] = [
    {
      key: 'kyc',
      label: 'Verifikasi KYC',
      isFulfilled: kycOk,
      statusLabel: kycOk ? 'Terpenuhi' : 'Belum Memenuhi',
      description: kycOk
        ? 'Identitas Anda telah diverifikasi oleh mitra KYC.'
        : C.prereqKycMessage,
      actionHref: KYC_VERIFY_PATH,
      actionLabel: 'Selesaikan KYC',
    },
    {
      key: 'investor_account',
      label: 'Akun Investor (SID)',
      isFulfilled: investorOk,
      statusLabel: investorOk ? 'Aktif' : 'Belum Aktif',
      description: investorOk
        ? 'Akun investor Anda sudah aktif dan terhubung dengan mitra.'
        : C.prereqInvestorMessage,
      actionHref: INVESTOR_ACCOUNT_PATH,
      actionLabel: 'Selesaikan Akun Investor',
    },
    {
      key: 'investment_consent',
      label: 'Persetujuan Investasi',
      isFulfilled: consentOk,
      statusLabel: consentOk ? 'Terpenuhi' : 'Belum Diberikan',
      description: consentOk
        ? accountType === 'employee'
          ? 'Persetujuan eksplisit program investasi Anda aktif.'
          : 'Persetujuan layanan customer individu Anda telah tercatat.'
        : C.prereqConsentMessage,
      actionHref: accountType === 'employee' ? PROGRAM_CONSENT_PATH : PROFILE_PATH,
      actionLabel:
        accountType === 'employee' ? 'Perbarui Persetujuan' : 'Lengkapi Profil Layanan',
    },
  ];

  let blockingMessage: string | null = null;
  if (!kycOk) {
    blockingMessage = C.prereqKycMessage;
  } else if (!investorOk) {
    blockingMessage = C.prereqInvestorMessage;
  } else if (!consentOk) {
    blockingMessage = C.prereqConsentMessage;
  }

  return {
    allFulfilled: kycOk && investorOk && consentOk,
    items,
    blockingMessage,
    activeConsentId: activeProgramConsent?.id ?? null,
    activeLinksByPartnerId,
  };
}

function mapOrderRecordToSummary(record: {
  id: string;
  referenceCode: string;
  productId: string;
  productCodeSnapshot: string;
  productNameSnapshot: string;
  partnerId: string;
  orderAmount: Prisma.Decimal;
  orderStatus: string;
  fundingStatus: string;
  partnerProcessingStatus: string;
  allocationStatus: string;
  allocatedUnits: Prisma.Decimal | null;
  navPerUnit: Prisma.Decimal | null;
  allocatedAmount: Prisma.Decimal | null;
  allocatedAt: Date | null;
  productRulesSnapshotJson: string | null;
  isSimulated: boolean;
  createdAt: Date;
  partner: { name: string };
  partnerAccountLink: { maskedAccountLabel: string | null; externalInvestorIdRef: string };
  sonarReflection: { hasNoAnswer: boolean; reminderAcknowledged: boolean } | null;
}): InvestmentOrderSummary {
  const rulesMeta = parseOrderRulesSnapshot(record.productRulesSnapshotJson);
  const amountNum = decimalToNumber(record.orderAmount) ?? 0;

  return {
    id: record.id,
    referenceCode: record.referenceCode,
    productId: record.productId,
    productCode: record.productCodeSnapshot,
    productName: record.productNameSnapshot,
    partnerId: record.partnerId,
    partnerName: record.partner.name,
    maskedInvestorAccountLabel:
      record.partnerAccountLink.maskedAccountLabel ||
      maskInvestorAccountRef(record.partnerAccountLink.externalInvestorIdRef, 'INV'),
    orderAmountIdr: amountNum,
    orderStatus: normalizeOrderStatus(record.orderStatus),
    fundingStatus: normalizeFundingStatus(record.fundingStatus),
    partnerProcessingStatus: record.partnerProcessingStatus,
    allocationStatus: record.allocationStatus,
    allocatedUnits: decimalToNumber(record.allocatedUnits),
    navPerUnit: decimalToNumber(record.navPerUnit),
    allocatedAmountIdr: decimalToNumber(record.allocatedAmount),
    allocatedAtLabel: record.allocatedAt ? formatKycWibDateTime(record.allocatedAt) : null,
    preferredPaymentChannelCode: rulesMeta.preferredPaymentChannelCode ?? null,
    preferredPaymentChannelName: rulesMeta.preferredPaymentChannelName ?? null,
    paymentHandoffUrl: buildPaymentHandoffUrl({
      orderId: record.id,
      referenceCode: record.referenceCode,
      paymentChannelCode: rulesMeta.preferredPaymentChannelCode ?? null,
    }),
    isSimulated: record.isSimulated,
    sonarHasNoAnswer: record.sonarReflection?.hasNoAnswer ?? false,
    sonarReminderAcknowledged: record.sonarReflection?.reminderAcknowledged ?? false,
    createdAtIso: record.createdAt.toISOString(),
    createdAtLabel: formatKycWibDateTime(record.createdAt),
  };
}

async function buildInvestmentOrderWorkspaceData(
  session: AuthenticatedSession,
  options: {
    preselectedProductSlug?: string | null;
    focusedOrderId?: string | null;
  } = {}
): Promise<InvestmentOrderWorkspaceData> {
  await Promise.all([
    ensureRdpuCatalogSeeded(prisma),
    ensurePaymentChannelsSeeded(prisma),
  ]);

  const role = session.user.accountType as 'employee' | 'individual';
  const roleAvailabilityWhere =
    role === 'employee'
      ? { availableForEmployee: true }
      : { availableForIndividual: true };

  const [prereq, rawProducts, rawChannels, rawOrders] = await Promise.all([
    evaluateOrderPrerequisites(session.user.id, role),
    prisma.investmentProduct.findMany({
      where: {
        category: 'rdpu',
        isMvpEligible: true,
        status: 'active',
        partner: {
          verificationStatus: 'verified',
          isActive: true,
        },
        ...roleAvailabilityWhere,
      },
      orderBy: [{ productCode: 'asc' }],
      include: {
        partner: {
          select: { id: true, code: true, name: true },
        },
      },
    }),
    prisma.paymentChannel.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.investmentOrder.findMany({
      where: {
        userId: session.user.id,
        orderSource: 'DIRECT_PURCHASE',
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        partner: { select: { name: true } },
        partnerAccountLink: {
          select: { maskedAccountLabel: true, externalInvestorIdRef: true },
        },
        sonarReflection: {
          select: { hasNoAnswer: true, reminderAcknowledged: true },
        },
      },
    }),
  ]);

  const products: OrderableRdpuProduct[] = rawProducts.map((p) => {
    const activeLink = prereq.activeLinksByPartnerId.get(p.partnerId) ?? null;
    const hasValidMin = typeof p.minimumInvestmentIdr === 'number' && p.minimumInvestmentIdr > 0;
    const isSyncBlocked = p.sourceSyncStatus === 'sync_failed';

    let unavailableReason: string | null = null;
    if (!hasValidMin) {
      unavailableReason = 'Ketentuan minimum pembelian belum tersedia dari mitra.';
    } else if (isSyncBlocked) {
      unavailableReason = 'Data produk dari mitra sedang menunggu pembaruan.';
    } else if (!activeLink && prereq.activeLinksByPartnerId.size > 0) {
      unavailableReason = `Memerlukan akun investor aktif pada ${p.partner.name}.`;
    }

    const isOrderable = hasValidMin && !isSyncBlocked && Boolean(activeLink);

    return {
      id: p.id,
      partnerId: p.partnerId,
      partnerCode: p.partner.code,
      partnerName: p.partner.name,
      productCode: p.productCode,
      slug: p.slug,
      name: p.name,
      summary: p.summary,
      riskLevel: normalizeRiskLevel(p.riskLevel),
      riskDisclosure: p.riskDisclosure,
      investmentManager: p.investmentManager,
      custodianBank: p.custodianBank,
      managementFeeText: p.managementFeeText,
      otherFeeText: p.otherFeeText,
      prospectusSummary: p.prospectusSummary,
      sourceSyncStatus: normalizeSyncStatus(p.sourceSyncStatus),
      sourceUpdatedAtLabel: formatWibDateTime(
        p.sourceUpdatedAt ? p.sourceUpdatedAt.toISOString() : null
      ),
      minAmountIdr: p.minimumInvestmentIdr,
      maxAmountIdr: INVESTMENT_ORDER_LIMITS.maxAmountIdr,
      stepAmountIdr: INVESTMENT_ORDER_LIMITS.stepAmountIdr,
      hasActiveInvestorAccount: Boolean(activeLink),
      activeInvestorAccountId: activeLink?.id ?? null,
      maskedInvestorAccountLabel: activeLink?.maskedLabel ?? null,
      isOrderable,
      unavailableReason,
    };
  });

  const paymentChannels: PaymentChannelOption[] = rawChannels.map((ch) => ({
    id: ch.id,
    code: ch.code,
    name: ch.name,
    channelCategory: normalizeChannelCategory(ch.channelCategory),
    providerName: ch.providerName,
    minAmountIdr: decimalToNumber(ch.minAmountIdr),
    maxAmountIdr: decimalToNumber(ch.maxAmountIdr),
    expiryMinutes: ch.expiryMinutes,
    feeInfoText: ch.feeInfoText,
    isSimulated: ch.isSimulated,
  }));

  const recentOrders = rawOrders.map(mapOrderRecordToSummary);

  let focusedOrder = options.focusedOrderId
    ? (recentOrders.find((o) => o.id === options.focusedOrderId) ?? null)
    : null;

  if (options.focusedOrderId && !focusedOrder) {
    const olderOrder = await prisma.investmentOrder.findFirst({
      where: {
        id: options.focusedOrderId,
        userId: session.user.id,
      },
      include: {
        partner: { select: { name: true } },
        partnerAccountLink: {
          select: { maskedAccountLabel: true, externalInvestorIdRef: true },
        },
        sonarReflection: {
          select: { hasNoAnswer: true, reminderAcknowledged: true },
        },
      },
    });
    if (olderOrder) {
      focusedOrder = mapOrderRecordToSummary(olderOrder);
    }
  }

  const slugMatched = options.preselectedProductSlug
    ? products.find((p) => p.slug === options.preselectedProductSlug && p.isOrderable)
    : null;

  const preselectedProductId =
    slugMatched?.id ??
    products.find((p) => p.isOrderable)?.id ??
    products[0]?.id ??
    null;

  return {
    sessionUser: {
      id: session.user.id,
      fullName: session.user.fullName,
      email: session.user.email,
      accountType: session.user.accountType,
    },
    prerequisites: {
      allFulfilled: prereq.allFulfilled,
      items: prereq.items,
      blockingMessage: prereq.blockingMessage,
    },
    products,
    preselectedProductId,
    paymentChannels,
    recentOrders,
    focusedOrder,
    purchaseTermsVersion: PURCHASE_TERMS_VERSION,
  };
}

/**
 * Memuat ruang kerja pemesanan produk investasi (PB-29: /pesan-investasi & /pesan-investasi/[orderId]).
 * Memproteksi peran serta kepemilikan pesanan lintas pengguna.
 */
export async function getInvestmentOrderWorkspaceBySession(
  session: AuthenticatedSession,
  options: {
    orderId?: string | null;
    preselectedProductSlug?: string | null;
    meta?: InvestmentOrderRequestMeta;
  } = {}
): Promise<InvestmentOrderWorkspaceInitialState> {
  const sessionSummary = {
    id: session.user.id,
    fullName: session.user.fullName,
    email: session.user.email,
    accountType: session.user.accountType,
  };

  if (!isOrderEligibleRole(session.user.accountType)) {
    await recordAuditEvent({
      actorUserId: session.user.id,
      subjectUserId: session.user.id,
      actorRole: session.user.accountType,
      action: INVESTMENT_ORDER_AUDIT_ACTIONS.accessDenied,
      entityType: 'investment_order',
      entityId: session.user.id,
      eventCategory: 'DATA_ACCESS',
      outcome: 'DENIED',
      severity: 'WARNING',
      denialReason: 'ROLE_NOT_ELIGIBLE_FOR_DIRECT_PURCHASE',
      ipAddress: options.meta?.ipAddress ?? null,
      userAgent: options.meta?.userAgent ?? null,
    }).catch(() => {});

    return {
      kind: 'role_not_allowed',
      sessionUser: sessionSummary,
      message: C.roleNotAllowedMessage,
    };
  }

  // Perlindungan kepemilikan pesanan lintas pengguna
  const requestedOrderId = options.orderId?.trim();
  if (requestedOrderId) {
    const orderOwner = await prisma.investmentOrder.findUnique({
      where: { id: requestedOrderId },
      select: { id: true, userId: true },
    });

    if (!orderOwner || orderOwner.userId !== session.user.id) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: orderOwner?.userId ?? session.user.id,
        actorRole: session.user.accountType,
        action: INVESTMENT_ORDER_AUDIT_ACTIONS.accessDenied,
        entityType: 'investment_order',
        entityId: requestedOrderId,
        eventCategory: 'SECURITY',
        outcome: 'DENIED',
        severity: 'WARNING',
        denialReason: orderOwner ? 'NOT_RESOURCE_OWNER' : 'ORDER_NOT_FOUND_OR_FORBIDDEN',
        ipAddress: options.meta?.ipAddress ?? null,
        userAgent: options.meta?.userAgent ?? null,
      }).catch(() => {});

      return {
        kind: 'forbidden',
        sessionUser: sessionSummary,
        message: C.forbiddenMessage,
      };
    }
  }

  try {
    const data = await buildInvestmentOrderWorkspaceData(session, {
      preselectedProductSlug: options.preselectedProductSlug,
      focusedOrderId: requestedOrderId,
    });
    return { kind: 'ready', data };
  } catch (error) {
    console.error(
      `[investment/order] load_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      kind: 'load_failed',
      sessionUser: sessionSummary,
      message: C.productLoadFailedBanner,
    };
  }
}

/**
 * Membuat pesanan pembelian produk RDPU langsung (PB-29) secara atomik:
 * - Memvalidasi ulang seluruh prasyarat (KYC APPROVED, Akun Investor ACTIVE pada mitra produk, Persetujuan).
 * - Memvalidasi ketentuan minimum, maksimum, dan kelipatan produk RDPU menggunakan Zod.
 * - Memvalidasi kanal pembayaran PB-30 (bila dipilih) dan menyiapkan handoff `/pembayaran-rekening`.
 * - Menyimpan 3 refleksi Orca Sonar (`SonarTransactionReflection`) tanpa memblokir jawaban Tidak.
 * - Mencegah pesanan ganda lewat `idempotencyKey` (A9).
 * - Status awal selalu `PENDING_PAYMENT` dan `UNPAID` (AC-3 & AC-9).
 */
export async function createInvestmentOrderBySession(
  session: AuthenticatedSession,
  input: CreateInvestmentOrderInput,
  meta: InvestmentOrderRequestMeta = {}
): Promise<CreateInvestmentOrderActionResult> {
  if (!isOrderEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
    };
  }

  await Promise.all([
    ensureRdpuCatalogSeeded(prisma),
    ensurePaymentChannelsSeeded(prisma),
  ]);

  const idempotencyKey = input.idempotencyKey?.trim() || null;

  // 1. Cek idempotensi pesanan ganda (A9)
  if (idempotencyKey) {
    const existingByKey = await prisma.investmentOrder.findUnique({
      where: { idempotencyKey },
      include: {
        partner: { select: { name: true } },
        partnerAccountLink: {
          select: { maskedAccountLabel: true, externalInvestorIdRef: true },
        },
        sonarReflection: {
          select: { hasNoAnswer: true, reminderAcknowledged: true },
        },
      },
    });

    if (existingByKey && existingByKey.userId === session.user.id) {
      const orderSummary = mapOrderRecordToSummary(existingByKey);
      const workspace = await buildInvestmentOrderWorkspaceData(session, {
        focusedOrderId: existingByKey.id,
      });
      return {
        ok: true,
        order: orderSummary,
        workspace,
        idempotentHit: true,
        message: C.duplicateOrderToast,
      };
    }
  }

  // 2. Validasi ulang prasyarat di server (A1–A3)
  const prereq = await evaluateOrderPrerequisites(session.user.id, session.user.accountType);
  if (!prereq.allFulfilled) {
    await recordAuditEvent({
      actorUserId: session.user.id,
      subjectUserId: session.user.id,
      actorRole: session.user.accountType,
      action: INVESTMENT_ORDER_AUDIT_ACTIONS.rejectedPrerequisite,
      entityType: 'investment_order',
      entityId: session.user.id,
      eventCategory: 'SECURITY',
      outcome: 'DENIED',
      severity: 'INFO',
      denialReason: 'ORDER_PREREQUISITE_NOT_MET',
      metadata: {
        unmet: prereq.items.filter((i) => !i.isFulfilled).map((i) => i.key),
      },
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    }).catch(() => {});

    return {
      ok: false,
      code: 'PREREQUISITE_NOT_MET',
      message: prereq.blockingMessage ?? C.prereqIntro,
    };
  }

  // 3. Validasi ketersediaan produk RDPU di server (A4)
  const product = await prisma.investmentProduct.findFirst({
    where: {
      id: input.productId,
      category: 'rdpu',
      isMvpEligible: true,
      status: 'active',
      partner: {
        verificationStatus: 'verified',
        isActive: true,
      },
      ...(session.user.accountType === 'employee'
        ? { availableForEmployee: true }
        : { availableForIndividual: true }),
    },
    include: {
      partner: { select: { id: true, code: true, name: true } },
    },
  });

  if (!product || product.sourceSyncStatus === 'sync_failed' || !product.minimumInvestmentIdr) {
    return {
      ok: false,
      code: 'PRODUCT_UNAVAILABLE',
      message: C.productUnavailableBanner,
      fieldErrors: {
        productId: 'Produk RDPU yang dipilih sedang tidak dapat dipesan.',
      },
    };
  }

  // 4. Validasi akun investor AKTIF untuk mitra produk yang dipilih (PB-28)
  const activePartnerLink = prereq.activeLinksByPartnerId.get(product.partnerId);
  if (!activePartnerLink) {
    return {
      ok: false,
      code: 'PREREQUISITE_NOT_MET',
      message: `Akun investor Anda belum aktif pada ${product.partner.name}. Selesaikan pembukaan atau pengaitan akun investor pada mitra tersebut.`,
      fieldErrors: {
        investorAccountStatus: C.investorAccountRequired,
      },
    };
  }

  // 5. Validasi Zod spesifik produk (cek minimum pembelian produk, maksimum, kelipatan)
  const productSchema = createProductOrderSchema({
    minAmountIdr: product.minimumInvestmentIdr,
    maxAmountIdr: INVESTMENT_ORDER_LIMITS.maxAmountIdr,
    stepAmountIdr: INVESTMENT_ORDER_LIMITS.stepAmountIdr,
  });

  const productCheck = productSchema.safeParse(input);
  if (!productCheck.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message:
        productCheck.error.issues[0]?.message ??
        'Nominal atau data pesanan belum memenuhi ketentuan produk.',
      fieldErrors: toInvestmentOrderFieldErrors(productCheck.error),
    };
  }

  // 6. Validasi preferensi kanal pembayaran PB-30 (bila dipilih)
  let selectedChannel: {
    code: string;
    name: string;
    channelCategory: string;
    minAmountIdr: number | null;
    maxAmountIdr: number | null;
  } | null = null;

  if (input.paymentChannelCode) {
    const channelRow = await prisma.paymentChannel.findFirst({
      where: { code: input.paymentChannelCode, isActive: true },
      select: {
        code: true,
        name: true,
        channelCategory: true,
        minAmountIdr: true,
        maxAmountIdr: true,
      },
    });

    if (!channelRow) {
      return {
        ok: false,
        code: 'PAYMENT_CHANNEL_INVALID',
        message: 'Metode pembayaran yang dipilih tidak aktif atau tidak ditemukan.',
        fieldErrors: {
          paymentChannelCode: 'Pilih metode pembayaran yang tersedia.',
        },
      };
    }

    const chMin = decimalToNumber(channelRow.minAmountIdr);
    const chMax = decimalToNumber(channelRow.maxAmountIdr);

    if (chMin !== null && input.orderAmount < chMin) {
      return {
        ok: false,
        code: 'PAYMENT_CHANNEL_INVALID',
        message: `Nominal di bawah batas minimum metode ${channelRow.name} (${formatRupiah(chMin)}).`,
        fieldErrors: {
          paymentChannelCode: `Minimum untuk ${channelRow.name} adalah ${formatRupiah(chMin)}.`,
        },
      };
    }

    if (chMax !== null && input.orderAmount > chMax) {
      return {
        ok: false,
        code: 'PAYMENT_CHANNEL_INVALID',
        message: `Nominal melebihi batas maksimum metode ${channelRow.name} (${formatRupiah(chMax)}). Pilih metode lain seperti Virtual Account.`,
        fieldErrors: {
          paymentChannelCode: `Maksimum untuk ${channelRow.name} adalah ${formatRupiah(chMax)}.`,
        },
      };
    }

    selectedChannel = {
      code: channelRow.code,
      name: channelRow.name,
      channelCategory: channelRow.channelCategory,
      minAmountIdr: chMin,
      maxAmountIdr: chMax,
    };
  }

  const now = new Date();
  const referenceCode = generateOrderReferenceCode();
  const hasNoAnswer =
    !input.sonarReflection.q1Answer ||
    !input.sonarReflection.q2Answer ||
    !input.sonarReflection.q3Answer;
  const reminderAcknowledged = hasNoAnswer
    ? Boolean(input.sonarReflection.reminderAcknowledged)
    : false;

  const productRulesSnapshot = {
    minAmountIdr: product.minimumInvestmentIdr,
    maxAmountIdr: INVESTMENT_ORDER_LIMITS.maxAmountIdr,
    stepAmountIdr: INVESTMENT_ORDER_LIMITS.stepAmountIdr,
    managementFeeText: product.managementFeeText,
    riskLevel: product.riskLevel,
    purchaseTermsAccepted: true,
    purchaseTermsVersion: PURCHASE_TERMS_VERSION,
    preferredPaymentChannelCode: selectedChannel?.code ?? null,
    preferredPaymentChannelName: selectedChannel?.name ?? null,
    preferredPaymentChannelCategory: selectedChannel?.channelCategory ?? null,
  };

  try {
    const createdOrder = await prisma.$transaction(async (tx) => {
      const reflection = await tx.sonarTransactionReflection.create({
        data: {
          userId: session.user.id,
          transactionContext: 'PURCHASE_ORDER',
          questionnaireVersion: SONAR_REFLECTION_VERSION,
          q1Key: SONAR_PURCHASE_QUESTIONS[0].key,
          q1Answer: input.sonarReflection.q1Answer,
          q2Key: SONAR_PURCHASE_QUESTIONS[1].key,
          q2Answer: input.sonarReflection.q2Answer,
          q3Key: SONAR_PURCHASE_QUESTIONS[2].key,
          q3Answer: input.sonarReflection.q3Answer,
          hasNoAnswer,
          reminderShown: hasNoAnswer,
          reminderAcknowledged,
          reminderAcknowledgedAt: reminderAcknowledged ? now : null,
          questionsSnapshotJson: JSON.stringify(SONAR_PURCHASE_QUESTIONS),
          answeredAt: now,
        },
        select: { id: true },
      });

      const order = await tx.investmentOrder.create({
        data: {
          referenceCode,
          userId: session.user.id,
          partnerId: product.partnerId,
          partnerAccountLinkId: activePartnerLink.id,
          productId: product.id,
          consentId: prereq.activeConsentId,
          sonarReflectionId: reflection.id,
          orderSource: 'DIRECT_PURCHASE',
          currency: 'IDR',
          orderAmount: new Prisma.Decimal(input.orderAmount),
          productCodeSnapshot: product.productCode,
          productNameSnapshot: product.name,
          productRulesSnapshotJson: JSON.stringify(productRulesSnapshot),
          orderStatus: 'PENDING_PAYMENT',
          fundingStatus: 'UNPAID',
          partnerProcessingStatus: 'NOT_SUBMITTED',
          allocationStatus: 'NOT_ALLOCATED',
          idempotencyKey,
          isSimulated: true,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
        include: {
          partner: { select: { name: true } },
          partnerAccountLink: {
            select: { maskedAccountLabel: true, externalInvestorIdRef: true },
          },
          sonarReflection: {
            select: { hasNoAnswer: true, reminderAcknowledged: true },
          },
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: INVESTMENT_ORDER_AUDIT_ACTIONS.created,
          entityType: 'investment_order',
          entityId: order.id,
          eventCategory: 'INSTRUCTION',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            referenceCode: order.referenceCode,
            productCode: product.productCode,
            partnerCode: product.partner.code,
            orderStatus: 'PENDING_PAYMENT',
            fundingStatus: 'UNPAID',
            sonarHasNoAnswer: hasNoAnswer,
            preferredPaymentChannelCode: selectedChannel?.code ?? null,
            isSimulated: true,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return order;
    });

    await notifyInvestmentOrderEvent({
      recipientUserId: session.user.id,
      recipientRole: session.user.accountType,
      orderId: createdOrder.id,
      referenceCode: createdOrder.referenceCode,
      productName: createdOrder.productNameSnapshot,
      idempotencyKey: `investment-order:created:${createdOrder.id}:${session.user.id}`,
    }).catch(() => {});

    const orderSummary = mapOrderRecordToSummary(createdOrder);
    const workspace = await buildInvestmentOrderWorkspaceData(session, {
      focusedOrderId: createdOrder.id,
    });

    return {
      ok: true,
      order: orderSummary,
      workspace,
      idempotentHit: false,
      message: C.orderCreatedToast(createdOrder.referenceCode),
    };
  } catch (error) {
    if (isUniqueConstraintError(error) && idempotencyKey) {
      const existing = await prisma.investmentOrder.findUnique({
        where: { idempotencyKey },
        include: {
          partner: { select: { name: true } },
          partnerAccountLink: {
            select: { maskedAccountLabel: true, externalInvestorIdRef: true },
          },
          sonarReflection: {
            select: { hasNoAnswer: true, reminderAcknowledged: true },
          },
        },
      });
      if (existing && existing.userId === session.user.id) {
        const orderSummary = mapOrderRecordToSummary(existing);
        const workspace = await buildInvestmentOrderWorkspaceData(session, {
          focusedOrderId: existing.id,
        });
        return {
          ok: true,
          order: orderSummary,
          workspace,
          idempotentHit: true,
          message: C.duplicateOrderToast,
        };
      }
    }

    console.error(
      `[investment/order] create_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: C.saveFailedBanner,
    };
  }
}

/** Memuat ulang data katalog produk, prasyarat, kanal pembayaran, dan pesanan PB-29. */
export async function reloadInvestmentOrderWorkspaceBySession(
  session: AuthenticatedSession,
  preselectedProductSlug?: string | null
): Promise<ReloadInvestmentOrderActionResult> {
  if (!isOrderEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
    };
  }

  try {
    const workspace = await buildInvestmentOrderWorkspaceData(session, {
      preselectedProductSlug,
    });
    return { ok: true, workspace };
  } catch (error) {
    console.error(
      `[investment/order] reload_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.productLoadFailedBanner,
    };
  }
}

/**
 * Mode Bypass Prototipe (PB-31):
 * Mensimulasikan konfirmasi pembayaran + pemrosesan mitra + alokasi unit + sinkronisasi portofolio (PB-20)
 * secara atomik sehingga penguji dapat menyelesaikan pesanan pembelian langsung secara mandiri.
 */
export async function simulateOrderSettlementBySession(
  session: AuthenticatedSession,
  input: SimulateOrderSettlementInput,
  meta: InvestmentOrderRequestMeta = {}
): Promise<SimulateOrderSettlementActionResult> {
  if (!isPrototypeModeEnabled()) {
    return {
      ok: false,
      code: 'PROTOTYPE_DISABLED',
      message: 'Simulasi konfirmasi pembayaran & settlement hanya tersedia saat Mode Prototipe aktif.',
    };
  }

  if (!isOrderEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
    };
  }

  await ensurePaymentChannelsSeeded(prisma);

  const existingOrder = await prisma.investmentOrder.findUnique({
    where: { id: input.orderId },
    include: {
      partner: { select: { id: true, code: true, name: true } },
      product: { select: { id: true, productCode: true, name: true, category: true } },
      partnerAccountLink: {
        select: { id: true, maskedAccountLabel: true, externalInvestorIdRef: true },
      },
      sonarReflection: {
        select: { hasNoAnswer: true, reminderAcknowledged: true },
      },
    },
  });

  if (!existingOrder) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      message: 'Pesanan investasi tidak ditemukan.',
    };
  }

  if (existingOrder.userId !== session.user.id) {
    await recordAuditEvent({
      actorUserId: session.user.id,
      subjectUserId: existingOrder.userId,
      actorRole: session.user.accountType,
      action: INVESTMENT_ORDER_AUDIT_ACTIONS.accessDenied,
      entityType: 'investment_order',
      entityId: existingOrder.id,
      eventCategory: 'SECURITY',
      outcome: 'DENIED',
      severity: 'WARNING',
      denialReason: 'NOT_RESOURCE_OWNER',
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    }).catch(() => {});

    return {
      ok: false,
      code: 'FORBIDDEN',
      message: C.forbiddenMessage,
    };
  }

  // Idempotensi: pesanan yang sudah selesai & teralokasi tidak boleh menggandakan unit
  if (
    existingOrder.orderStatus === 'COMPLETED' &&
    existingOrder.allocationStatus === 'ALLOCATED'
  ) {
    const orderSummary = mapOrderRecordToSummary(existingOrder);
    const workspace = await buildInvestmentOrderWorkspaceData(session, {
      focusedOrderId: existingOrder.id,
    });
    return {
      ok: true,
      order: orderSummary,
      workspace,
      idempotentHit: true,
      allocatedUnits: orderSummary.allocatedUnits ?? 0,
      navPerUnit: orderSummary.navPerUnit ?? DEFAULT_ORDER_SETTLEMENT_NAV_IDR,
      message: `Pesanan ${existingOrder.referenceCode} sudah selesai diselesaikan dan unit telah masuk ke portofolio Anda.`,
    };
  }

  if (
    existingOrder.orderStatus === 'CANCELED' ||
    existingOrder.orderStatus === 'EXPIRED' ||
    existingOrder.orderStatus === 'REJECTED'
  ) {
    return {
      ok: false,
      code: 'INVALID_ORDER_STATE',
      message: 'Pesanan dengan status dibatalkan, kedaluwarsa, atau ditolak tidak dapat disimulasikan settlement.',
    };
  }

  const now = new Date();
  const orderAmountIdr = Math.round(decimalToNumber(existingOrder.orderAmount) ?? 0);
  const rulesMeta = parseOrderRulesSnapshot(existingOrder.productRulesSnapshotJson);

  try {
    const settled = await prisma.$transaction(async (tx) => {
      // 1. Pastikan kanal pembayaran untuk mencatat PaymentTransaction CONFIRMED
      const paymentChannel =
        (rulesMeta.preferredPaymentChannelCode
          ? await tx.paymentChannel.findFirst({
              where: { code: rulesMeta.preferredPaymentChannelCode, isActive: true },
            })
          : null) ??
        (await tx.paymentChannel.findFirst({
          where: { isActive: true },
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        }));

      if (paymentChannel) {
        const payIdemKey = `proto-pay:${existingOrder.id}`;
        await tx.paymentTransaction.upsert({
          where: { idempotencyKey: payIdemKey },
          update: {
            status: 'CONFIRMED',
            rawProviderStatus: 'PAID_CONFIRMED',
            paidAt: now,
            confirmedAt: now,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
          create: {
            referenceCode: generateSettlementRef('PAY'),
            orderId: existingOrder.id,
            userId: session.user.id,
            paymentChannelId: paymentChannel.id,
            channelCodeSnapshot: paymentChannel.code,
            channelNameSnapshot: paymentChannel.name,
            channelCategorySnapshot: paymentChannel.channelCategory,
            providerName: paymentChannel.providerName,
            externalPaymentRef: `SIM-PAY-${existingOrder.id.slice(0, 8).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`,
            idempotencyKey: payIdemKey,
            currency: existingOrder.currency || 'IDR',
            amount: new Prisma.Decimal(orderAmountIdr),
            adminFee: new Prisma.Decimal(0),
            totalPayableAmount: new Prisma.Decimal(orderAmountIdr),
            paymentDestinationMasked: 'VA ••••8899 (Simulasi)',
            instructionSummaryJson: JSON.stringify({
              note: PROTOTYPE_AUTO_VERIFIED_NOTE,
              channelCode: paymentChannel.code,
              isSimulated: true,
            }),
            status: 'CONFIRMED',
            rawProviderStatus: 'PAID_CONFIRMED',
            isSimulated: true,
            paidAt: now,
            confirmedAt: now,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
        });
      }

      // 2. Tentukan NAB/unit referensi produk dan hitung unit teralokasi
      const latestProductTx = await tx.investmentTransaction.findFirst({
        where: {
          productId: existingOrder.productId,
          navPerUnit: { not: null },
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
        },
        orderBy: [{ settledAt: 'desc' }, { createdAt: 'desc' }],
        select: { navPerUnit: true },
      });

      const navPerUnit = roundTo(
        decimalToNumber(latestProductTx?.navPerUnit) ?? DEFAULT_ORDER_SETTLEMENT_NAV_IDR,
        2
      );
      const allocatedUnits = roundTo(orderAmountIdr / navPerUnit, 4);
      const externalAllocationRef = generateSettlementRef('EXT');

      // 3. Buat / perbarui InvestmentTransaction (PB-19 & sumber PB-20) menjadi CONFIRMED + SETTLED
      const txIdemKey = `proto-ord-tx:${existingOrder.id}`;
      const statusSummary = `Pembayaran pesanan ${existingOrder.referenceCode} telah terkonfirmasi dan diselesaikan oleh ${existingOrder.partner.name} (Mode Prototipe). ${allocatedUnits.toLocaleString('id-ID', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} unit masuk ke portofolio Anda.`;

      const investmentTx = await tx.investmentTransaction.upsert({
        where: { idempotencyKey: txIdemKey },
        update: {
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
          confirmedAmount: new Prisma.Decimal(orderAmountIdr),
          unitCount: new Prisma.Decimal(allocatedUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          transactionDate: now,
          settledAt: now,
          externalTransactionRef: externalAllocationRef,
          rawPartnerStatus: 'SETTLED',
          rawResponseCode: 'PROTO-SETTLED-200',
          statusSource: 'PARTNER_WEBHOOK',
          sourceUpdatedAt: now,
          lastReceivedAt: now,
          statusSummary,
          followUpGuidance: null,
        },
        create: {
          referenceCode: generateSettlementRef('ORT'),
          userId: session.user.id,
          partnerId: existingOrder.partnerId,
          productId: existingOrder.productId,
          productNameSnapshot: existingOrder.productNameSnapshot,
          transactionSource: 'PARTNER_DIRECT',
          payrollStatus: 'NOT_APPLICABLE',
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
          currency: existingOrder.currency || 'IDR',
          requestedAmount: new Prisma.Decimal(orderAmountIdr),
          confirmedAmount: new Prisma.Decimal(orderAmountIdr),
          unitCount: new Prisma.Decimal(allocatedUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          transactionDate: now,
          settledAt: now,
          externalTransactionRef: externalAllocationRef,
          rawPartnerStatus: 'SETTLED',
          rawResponseCode: 'PROTO-SETTLED-200',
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
            externalEventId: `proto-ord-ev:${existingOrder.id}`,
          },
        },
        update: {},
        create: {
          transactionId: investmentTx.id,
          partnerId: existingOrder.partnerId,
          eventSource: 'PARTNER_WEBHOOK',
          stageType: 'PARTNER_TRANSACTION',
          externalEventId: `proto-ord-ev:${existingOrder.id}`,
          externalReference: externalAllocationRef,
          rawStatus: 'SETTLED',
          normalizedStatus: 'CONFIRMED',
          responseCode: 'PROTO-SETTLED-200',
          safeMessage: `Pembayaran dan alokasi unit pesanan ${existingOrder.referenceCode} diselesaikan ${PROTOTYPE_AUTO_VERIFIED_NOTE}.`,
          ingestionStatus: 'APPLIED',
          sourceUpdatedAt: now,
          receivedAt: now,
        },
      });

      // 4. Perbarui InvestmentOrder menjadi COMPLETED + FUNDED + ALLOCATED
      const updatedOrder = await tx.investmentOrder.update({
        where: { id: existingOrder.id },
        data: {
          investmentTransactionId: investmentTx.id,
          orderStatus: 'COMPLETED',
          fundingStatus: 'FUNDED',
          partnerProcessingStatus: 'ALLOCATED',
          allocationStatus: 'ALLOCATED',
          externalOrderRef:
            existingOrder.externalOrderRef ??
            `SIM-ORD-${existingOrder.id.slice(0, 8).toUpperCase()}`,
          rawPartnerStatus: 'SETTLED',
          allocatedUnits: new Prisma.Decimal(allocatedUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          navDate: now,
          allocatedAmount: new Prisma.Decimal(orderAmountIdr),
          feeAmount: new Prisma.Decimal(0),
          partnerTransactionDate: now,
          partnerAllocationRef: externalAllocationRef,
          portfolioSyncedAt: now,
          submittedToPartnerAt: existingOrder.submittedToPartnerAt ?? now,
          allocatedAt: now,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
          safeErrorCode: null,
          statusReasonSafe: null,
        },
        include: {
          partner: { select: { name: true } },
          partnerAccountLink: {
            select: { maskedAccountLabel: true, externalInvestorIdRef: true },
          },
          sonarReflection: {
            select: { hasNoAnswer: true, reminderAcknowledged: true },
          },
        },
      });

      // 5. Sinkronisasi Portofolio (PB-20): agregasi seluruh transaksi CONFIRMED menjadi snapshot terbaru
      const allConfirmedUserTxs = await tx.investmentTransaction.findMany({
        where: {
          userId: session.user.id,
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

        const existingAgg = holdingMap.get(key);
        if (!existingAgg) {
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
          existingAgg.units = roundTo(existingAgg.units + rowUnits, 4);
          existingAgg.investedCost = Math.round(existingAgg.investedCost + rowCost);
          if (rowDate.getTime() >= existingAgg.latestNavDate.getTime()) {
            existingAgg.latestNav = rowNav;
            existingAgg.latestNavDate = rowDate;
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
          userId: session.user.id,
          isLatest: true,
        },
        data: { isLatest: false },
      });

      const snapshot = await tx.portfolioSummarySnapshot.create({
        data: {
          userId: session.user.id,
          partnerId: existingOrder.partnerId,
          partnerAccountLinkId: existingOrder.partnerAccountLinkId,
          externalSnapshotRef: `SNAP-PB31-${existingOrder.referenceCode}`,
          currency: existingOrder.currency || 'IDR',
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
            userId: session.user.id,
            productId: h.productId,
            externalProductCode: h.productCode,
            productNameFromSource: h.productName,
            assetCategoryFromSource: h.category,
            currency: existingOrder.currency || 'IDR',
            units: new Prisma.Decimal(h.units.toFixed(4)),
            navPerUnit: new Prisma.Decimal(h.latestNav.toFixed(2)),
            navDate: h.latestNavDate,
            marketValue: new Prisma.Decimal(h.marketValue),
            investedCost: new Prisma.Decimal(h.investedCost),
            allocationBps: allocationBpsList[i] ?? 0,
          },
        });
      }

      // 6. Catat AuditLog PB-25
      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: INVESTMENT_ORDER_AUDIT_ACTIONS.settledSimulated,
          entityType: 'investment_order',
          entityId: existingOrder.id,
          eventCategory: 'INSTRUCTION',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            note: PROTOTYPE_AUTO_VERIFIED_NOTE,
            prototypeAutoVerified: true,
            referenceCode: existingOrder.referenceCode,
            productCode: existingOrder.productCodeSnapshot,
            partnerCode: existingOrder.partner.code,
            orderAmountIdr,
            allocatedUnits,
            navPerUnit,
            investmentTransactionRef: investmentTx.referenceCode,
            isSimulated: true,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return { updatedOrder, allocatedUnits, navPerUnit };
    });

    // Kirim notifikasi PB-24 (non-blocking)
    await createNotification({
      userId: session.user.id,
      targetRole: session.user.accountType,
      sourceFeature: 'TRANSACTION_STATUS',
      eventType: 'investment.order.settled',
      sourceEntityType: 'investment_order',
      sourceEntityId: existingOrder.id,
      classification: 'ESSENTIAL',
      title: `Pembelian ${existingOrder.productNameSnapshot} selesai`,
      body: `Pesanan ${existingOrder.referenceCode} telah diselesaikan dan ${settled.allocatedUnits.toLocaleString('id-ID', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} unit telah ditambahkan ke portofolio Anda.`,
      externalSafeBody: 'Pesanan pembelian investasi Anda telah selesai diproses.',
      actionPath: '/orca-stream/portofolio',
      idempotencyKey: `investment-order:settled:${existingOrder.id}:${session.user.id}`,
    }).catch(() => {});

    const orderSummary = mapOrderRecordToSummary(settled.updatedOrder);
    const workspace = await buildInvestmentOrderWorkspaceData(session, {
      focusedOrderId: existingOrder.id,
    });

    return {
      ok: true,
      order: orderSummary,
      workspace,
      idempotentHit: false,
      allocatedUnits: settled.allocatedUnits,
      navPerUnit: settled.navPerUnit,
      message: `Simulasi settlement berhasil! ${settled.allocatedUnits.toLocaleString('id-ID', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} unit ${existingOrder.productNameSnapshot} telah masuk ke portofolio Anda.`,
    };
  } catch (error) {
    console.error(
      `[investment/order] simulate_settlement_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Simulasi settlement pesanan belum dapat diproses saat ini. Silakan coba lagi.',
    };
  }
}
