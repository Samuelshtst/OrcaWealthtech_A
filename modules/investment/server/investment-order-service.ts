import 'server-only';
import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { formatKycWibDateTime, KYC_VERIFY_PATH } from '@/modules/auth/constants/kyc';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthenticatedSession } from '@/modules/auth/types/login';
import { notifyInvestmentOrderEvent } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { formatRupiah } from '@/shared/lib/format';
import { prisma } from '@/shared/lib/prisma';
import {
  buildPaymentHandoffUrl,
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
} from '../types/investment-order';
import type { RdpuRiskLevel, RdpuSourceSyncStatus } from '../types/rdpu-catalog';
import { ensurePaymentChannelsSeeded } from './payment-channel-seed';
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

  const kycOk = latestKyc?.status === 'APPROVED';
  const investorOk = activeLinks.length > 0;
  const consentOk =
    accountType === 'employee'
      ? Boolean(activeProgramConsent)
      : Boolean(customerProfile?.limitationAcknowledged);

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
