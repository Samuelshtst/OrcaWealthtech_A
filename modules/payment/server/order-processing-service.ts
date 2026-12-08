import 'server-only';
import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { formatKycWibDateTime } from '@/modules/auth/constants/kyc';
import type { AuthenticatedSession } from '@/modules/auth/types/login';
import { maskInvestorAccountRef } from '@/modules/investment/constants/investor-account';
import { ensurePaymentChannelsSeeded } from '@/modules/investment/server/payment-channel-seed';
import { createNotification } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import { buildOrderProcessingDetailPath } from '../constants/bank-account';
import { PB31_AUDIT_ACTIONS, PB31_COPY as C } from '../constants/order-processing';
import type { ProcessOrderSettlementInput } from '../schemas/order-processing-schema';
import type {
  OrderProcessingBadgeKey,
  OrderProcessingInitialState,
  OrderProcessingItem,
  OrderProcessingWorkspaceData,
  ProcessOrderSettlementActionResult,
} from '../types/order-processing';
import { DEFAULT_RDPU_NAV_IDR, roundDecimal, syncUserPortfolioSnapshotTx } from './portfolio-sync';

export interface OrderProcessingRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

function isInvestorRole(role: string): role is 'employee' | 'individual' {
  return role === 'employee' || role === 'individual';
}

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

function generatePartnerRef(prefix: 'MTR' | 'PAY' | 'ORT'): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${y}${m}${d}-${suffix}`;
}

function formatDateOnlyId(date: Date | null): string | null {
  if (!date) return null;
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function deriveOrderPresentation(row: {
  orderSource: string;
  orderStatus: string;
  fundingStatus: string;
  partnerProcessingStatus: string;
  allocationStatus: string;
  statusReasonSafe: string | null;
}): {
  badgeKey: OrderProcessingBadgeKey;
  completedStageCount: number;
  stageWarningTone: 'warning' | 'error' | null;
  bannerTone: 'info' | 'warning' | 'error' | 'success';
  bannerMessage: string;
} {
  if (row.orderStatus === 'COMPLETED' && row.allocationStatus === 'ALLOCATED') {
    return {
      badgeKey: 'confirmed',
      completedStageCount: 4,
      stageWarningTone: null,
      bannerTone: 'success',
      bannerMessage: 'Investasi terkonfirmasi. Unit telah ditambahkan ke portofolio Anda.',
    };
  }

  if (row.allocationStatus === 'NEEDS_REVIEW') {
    return {
      badgeKey: 'invalid_allocation',
      completedStageCount: 3,
      stageWarningTone: 'warning',
      bannerTone: 'warning',
      bannerMessage:
        row.statusReasonSafe ||
        'Data alokasi dari mitra belum lengkap atau belum valid. Unit belum ditambahkan ke portofolio.',
    };
  }

  if (
    row.orderStatus === 'REJECTED' ||
    row.orderStatus === 'FAILED' ||
    row.partnerProcessingStatus === 'REJECTED' ||
    row.partnerProcessingStatus === 'FAILED'
  ) {
    return {
      badgeKey: 'rejected',
      completedStageCount: 2,
      stageWarningTone: 'error',
      bannerTone: 'error',
      bannerMessage: row.statusReasonSafe
        ? `Pesanan ditolak mitra. Alasan: ${row.statusReasonSafe}. Portofolio Anda tidak berubah.`
        : 'Pesanan ditolak atau gagal diproses mitra. Portofolio Anda tidak berubah.',
    };
  }

  if (row.partnerProcessingStatus === 'PENDING_INQUIRY') {
    return {
      badgeKey: 'unconfirmed',
      completedStageCount: 2,
      stageWarningTone: 'warning',
      bannerTone: 'warning',
      bannerMessage:
        row.statusReasonSafe ||
        'Belum terkonfirmasi. Mitra belum merespons; kami memeriksa ulang tanpa membuat pesanan baru.',
    };
  }

  if (row.orderStatus === 'PENDING_PAYMENT' || row.fundingStatus !== 'FUNDED') {
    const isPayroll = row.orderSource === 'PAYROLL_SETTLEMENT';
    return {
      badgeKey: isPayroll ? 'waiting_payroll_settlement' : 'waiting_payment',
      completedStageCount: 0,
      stageWarningTone: null,
      bannerTone: 'warning',
      bannerMessage: isPayroll
        ? 'Menunggu Penyelesaian Dana. Investasi payroll baru diproses setelah dana diterima.'
        : 'Menunggu Pembayaran. Pesanan baru diproses setelah pembayaran terkonfirmasi.',
    };
  }

  if (row.partnerProcessingStatus === 'ACCEPTED' || row.partnerProcessingStatus === 'SUBMITTED') {
    return {
      badgeKey: 'accepted',
      completedStageCount: 2,
      stageWarningTone: null,
      bannerTone: 'info',
      bannerMessage: 'Diterima Mitra. Menunggu pemrosesan dan konfirmasi alokasi unit. Portofolio belum diperbarui.',
    };
  }

  if (row.orderStatus === 'PROCESSING' || row.partnerProcessingStatus === 'PROCESSING') {
    return {
      badgeKey: 'processing',
      completedStageCount: 2,
      stageWarningTone: null,
      bannerTone: 'info',
      bannerMessage: 'Diproses Mitra. Kami menunggu konfirmasi alokasi unit.',
    };
  }

  // FUNDING_CONFIRMED / READY_FOR_SUBMISSION
  return {
    badgeKey: 'accepted',
    completedStageCount: 1,
    stageWarningTone: null,
    bannerTone: 'info',
    bannerMessage:
      'Pembayaran telah terkonfirmasi. Pesanan siap diteruskan dan diproses oleh mitra investasi.',
  };
}

const orderInclude = {
  partner: { select: { id: true, code: true, name: true } },
  partnerAccountLink: {
    select: { maskedAccountLabel: true, externalInvestorIdRef: true },
  },
} satisfies Prisma.InvestmentOrderInclude;

type OrderWithRelations = Prisma.InvestmentOrderGetPayload<{ include: typeof orderInclude }>;

function mapOrderProcessingItem(row: OrderWithRelations): OrderProcessingItem {
  const presentation = deriveOrderPresentation(row);
  const source: 'DIRECT_PURCHASE' | 'PAYROLL_SETTLEMENT' =
    row.orderSource === 'PAYROLL_SETTLEMENT' ? 'PAYROLL_SETTLEMENT' : 'DIRECT_PURCHASE';

  return {
    id: row.id,
    referenceCode: row.referenceCode,
    orderSource: source,
    sourceLabel: source === 'PAYROLL_SETTLEMENT' ? 'Investasi payroll' : 'Pembelian langsung',
    productId: row.productId,
    productCode: row.productCodeSnapshot,
    productName: row.productNameSnapshot,
    partnerId: row.partnerId,
    partnerName: row.partner.name,
    maskedInvestorAccountLabel:
      row.partnerAccountLink.maskedAccountLabel ||
      maskInvestorAccountRef(row.partnerAccountLink.externalInvestorIdRef, 'INV'),
    orderAmountIdr: Math.round(decimalToNumber(row.orderAmount) ?? 0),
    orderStatus: row.orderStatus,
    fundingStatus: row.fundingStatus,
    partnerProcessingStatus: row.partnerProcessingStatus,
    allocationStatus: row.allocationStatus,
    badgeKey: presentation.badgeKey,
    completedStageCount: presentation.completedStageCount,
    stageWarningTone: presentation.stageWarningTone,
    bannerTone: presentation.bannerTone,
    bannerMessage: presentation.bannerMessage,
    externalOrderRef: row.externalOrderRef,
    partnerAllocationRef: row.partnerAllocationRef,
    rawPartnerStatus: row.rawPartnerStatus,
    allocatedUnits: decimalToNumber(row.allocatedUnits),
    navPerUnit: decimalToNumber(row.navPerUnit),
    allocatedAmountIdr: decimalToNumber(row.allocatedAmount),
    navDateLabel: formatDateOnlyId(row.navDate),
    partnerTransactionDateLabel: formatDateOnlyId(row.partnerTransactionDate ?? row.allocatedAt),
    statusReasonSafe: row.statusReasonSafe,
    isSimulated: row.isSimulated,
    updatedAtLabel: formatKycWibDateTime(row.sourceUpdatedAt ?? row.updatedAt),
    createdAtLabel: formatKycWibDateTime(row.createdAt),
  };
}

async function buildOrderProcessingWorkspace(
  session: AuthenticatedSession,
  focusedOrderId?: string | null
): Promise<OrderProcessingWorkspaceData> {
  const [rawOrders, confirmedCount, latestSnapshot] = await Promise.all([
    prisma.investmentOrder.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: orderInclude,
    }),
    prisma.investmentOrder.count({
      where: {
        userId: session.user.id,
        orderStatus: 'COMPLETED',
        allocationStatus: 'ALLOCATED',
      },
    }),
    prisma.portfolioSummarySnapshot.findFirst({
      where: { userId: session.user.id, isLatest: true },
      orderBy: { receivedAt: 'desc' },
      select: { receivedAt: true, sourceAsOf: true },
    }),
  ]);

  const orders = rawOrders.map(mapOrderProcessingItem);
  let focusedOrder = focusedOrderId
    ? (orders.find((o) => o.id === focusedOrderId) ?? null)
    : (orders[0] ?? null);

  if (focusedOrderId && !focusedOrder) {
    const older = await prisma.investmentOrder.findFirst({
      where: { id: focusedOrderId, userId: session.user.id },
      include: orderInclude,
    });
    if (older) {
      focusedOrder = mapOrderProcessingItem(older);
    }
  }

  return {
    sessionUser: {
      id: session.user.id,
      fullName: session.user.fullName,
      email: session.user.email,
      accountType: session.user.accountType,
    },
    orders,
    focusedOrder,
    confirmedInvestmentCount: confirmedCount,
    lastPortfolioSyncLabel: latestSnapshot
      ? formatKycWibDateTime(latestSnapshot.sourceAsOf ?? latestSnapshot.receivedAt)
      : null,
  };
}

/**
 * Memuat workspace PB-31 (/pesanan/status & /pesanan/status/[orderId]).
 * Memproteksi peran admin perusahaan (hanya metrik agregat) dan kepemilikan lintas pengguna (A15).
 */
export async function getOrderProcessingWorkspaceBySession(
  session: AuthenticatedSession,
  options: {
    orderId?: string | null;
    meta?: OrderProcessingRequestMeta;
  } = {}
): Promise<OrderProcessingInitialState> {
  const sessionSummary = {
    id: session.user.id,
    fullName: session.user.fullName,
    email: session.user.email,
    accountType: session.user.accountType,
  };

  if (!isInvestorRole(session.user.accountType)) {
    return {
      kind: 'admin_aggregate_only',
      sessionUser: sessionSummary,
      message: C.adminAggregateDescription,
    };
  }

  const requestedOrderId = options.orderId?.trim();
  if (requestedOrderId) {
    const ownerCheck = await prisma.investmentOrder.findUnique({
      where: { id: requestedOrderId },
      select: { id: true, userId: true },
    });

    if (!ownerCheck || ownerCheck.userId !== session.user.id) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: ownerCheck?.userId ?? session.user.id,
        actorRole: session.user.accountType,
        action: PB31_AUDIT_ACTIONS.accessDenied,
        entityType: 'investment_order',
        entityId: requestedOrderId,
        eventCategory: 'SECURITY',
        outcome: 'DENIED',
        severity: 'WARNING',
        denialReason: ownerCheck ? 'NOT_RESOURCE_OWNER' : 'ORDER_NOT_FOUND',
        ipAddress: options.meta?.ipAddress ?? null,
        userAgent: options.meta?.userAgent ?? null,
      }).catch(() => {});

      return {
        kind: 'forbidden',
        sessionUser: sessionSummary,
        message: C.forbiddenDescription,
      };
    }
  }

  try {
    const data = await buildOrderProcessingWorkspace(session, requestedOrderId);
    return { kind: 'ready', data };
  } catch (error) {
    console.error(
      `[payment/order-processing] load_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      kind: 'load_failed',
      sessionUser: sessionSummary,
      message: 'Status pemrosesan pesanan belum dapat dimuat saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * PB-31: Memproses pembayaran & mensimulasikan konfirmasi settlement dari mitra investasi.
 * - Memvalidasi kepemilikan order, akun investor ACTIVE (PB-28), ketersediaan produk (PB-15),
 *   status sumber dana (A1/A2), urutan status (A13), dan idempotensi (A6/A12).
 * - Pada SETTLE_ALLOCATE: mengubah order PENDING_PAYMENT / FUNDING_CONFIRMED / PROCESSING -> COMPLETED (SETTLED/ALLOCATED),
 *   menghitung unit penyertaan berdasarkan NAB, memperbarui riwayat PB-19 dan portofolio PB-20 secara atomik,
 *   serta mencatat AuditLog PB-25 dan notifikasi PB-24.
 */
export async function processOrderPaymentAndSettlementBySession(
  session: AuthenticatedSession,
  input: ProcessOrderSettlementInput,
  meta: OrderProcessingRequestMeta = {}
): Promise<ProcessOrderSettlementActionResult> {
  if (!isInvestorRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.adminAggregateDescription,
    };
  }

  await ensurePaymentChannelsSeeded(prisma);

  const order = await prisma.investmentOrder.findUnique({
    where: { id: input.orderId },
    include: {
      partner: { select: { id: true, code: true, name: true, isActive: true } },
      product: { select: { id: true, productCode: true, name: true, status: true } },
      partnerAccountLink: {
        select: {
          id: true,
          linkStatus: true,
          maskedAccountLabel: true,
          externalInvestorIdRef: true,
        },
      },
      paymentTransactions: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });

  if (!order) {
    return { ok: false, code: 'NOT_FOUND', message: 'Pesanan investasi tidak ditemukan.' };
  }

  if (order.userId !== session.user.id) {
    await recordAuditEvent({
      actorUserId: session.user.id,
      subjectUserId: order.userId,
      actorRole: session.user.accountType,
      action: PB31_AUDIT_ACTIONS.accessDenied,
      entityType: 'investment_order',
      entityId: order.id,
      eventCategory: 'SECURITY',
      outcome: 'DENIED',
      severity: 'WARNING',
      denialReason: 'NOT_RESOURCE_OWNER',
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    }).catch(() => {});

    return { ok: false, code: 'FORBIDDEN', message: C.forbiddenDescription };
  }

  // A12 / A13: Perlindungan idempotensi & larangan penurunan status final ALLOCATED
  if (order.orderStatus === 'COMPLETED' && order.allocationStatus === 'ALLOCATED') {
    if (
      input.action === 'SUBMIT_ACCEPTED' ||
      input.action === 'MARK_PROCESSING' ||
      input.action === 'REJECT_BY_PARTNER' ||
      input.action === 'PARTNER_TIMEOUT' ||
      input.action === 'INVALID_ALLOCATION'
    ) {
      return {
        ok: false,
        code: 'OUT_OF_ORDER_STATUS',
        message:
          'Pembaruan status tidak sesuai urutan dan diabaikan. Status sah terakhir (Investasi Terkonfirmasi) tetap ditampilkan.',
      };
    }

    const workspace = await buildOrderProcessingWorkspace(session, order.id);
    const currentItem = workspace.focusedOrder ?? mapOrderProcessingItem(order);
    return {
      ok: true,
      order: currentItem,
      workspace,
      idempotentHit: true,
      allocatedUnits: currentItem.allocatedUnits,
      navPerUnit: currentItem.navPerUnit,
      message: 'Konfirmasi dari mitra ini sudah diterima dan hanya dihitung satu kali.',
    };
  }

  if (order.orderStatus === 'CANCELED' || order.orderStatus === 'EXPIRED') {
    return {
      ok: false,
      code: 'INVALID_ORDER_STATE',
      message: 'Pesanan yang dibatalkan atau kedaluwarsa tidak dapat diproses lebih lanjut.',
    };
  }

  // A4: Validasi akun investor aktif (PB-28)
  if (order.partnerAccountLink.linkStatus !== 'ACTIVE') {
    return {
      ok: false,
      code: 'INVESTOR_ACCOUNT_INACTIVE',
      message:
        'Akun investor Anda belum aktif atau tidak cocok. Selesaikan pendaftaran akun investor untuk melanjutkan.',
    };
  }

  // A5: Validasi ketersediaan produk (PB-15)
  if (order.product.status !== 'active' || !order.partner.isActive) {
    return {
      ok: false,
      code: 'PRODUCT_UNAVAILABLE',
      message:
        'Produk belum tersedia untuk pesanan ini. Pesanan ditandai untuk tindak lanjut dan belum berhasil.',
    };
  }

  // CHECK_STATUS pada order yang masih berjalan tanpa mengubah status
  if (input.action === 'CHECK_STATUS') {
    const workspace = await buildOrderProcessingWorkspace(session, order.id);
    const currentItem = workspace.focusedOrder ?? mapOrderProcessingItem(order);
    return {
      ok: true,
      order: currentItem,
      workspace,
      idempotentHit: false,
      allocatedUnits: currentItem.allocatedUnits,
      navPerUnit: currentItem.navPerUnit,
      message: currentItem.bannerMessage,
    };
  }

  // A1 / A2: Sumber dana harus sudah terkonfirmasi (kecuali confirmPaymentIfPending=true pada mode simulasi pembelian langsung)
  const canAutoConfirmPayment =
    input.confirmPaymentIfPending &&
    order.orderSource === 'DIRECT_PURCHASE' &&
    (isPrototypeModeEnabled() || order.isSimulated);

  if (order.fundingStatus !== 'FUNDED' && !canAutoConfirmPayment) {
    return {
      ok: false,
      code: 'FUNDING_UNCONFIRMED',
      message:
        order.orderSource === 'PAYROLL_SETTLEMENT'
          ? 'Menunggu Penyelesaian Dana. Investasi payroll baru diproses setelah dana diterima.'
          : 'Menunggu Pembayaran. Selesaikan pembayaran terlebih dahulu sebelum pesanan diproses mitra.',
    };
  }

  const now = new Date();
  const orderAmountIdr = Math.round(decimalToNumber(order.orderAmount) ?? 0);
  const externalOrderRef = order.externalOrderRef ?? generatePartnerRef('MTR');
  const isPrototype = isPrototypeModeEnabled();

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      // Pastikan PaymentTransaction tercatat CONFIRMED jika pembelian langsung masih belum FUNDED
      if (order.orderSource === 'DIRECT_PURCHASE' && order.fundingStatus !== 'FUNDED') {
        const latestPay = order.paymentTransactions[0];
        if (latestPay) {
          await tx.paymentTransaction.update({
            where: { id: latestPay.id },
            data: {
              status: 'CONFIRMED',
              rawProviderStatus: 'PAID_CONFIRMED',
              paidAt: now,
              confirmedAt: now,
              sourceUpdatedAt: now,
              lastReceivedAt: now,
            },
          });
        } else {
          const defaultChannel = await tx.paymentChannel.findFirst({
            where: { isActive: true },
            orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
          });
          if (defaultChannel) {
            await tx.paymentTransaction.create({
              data: {
                referenceCode: generatePartnerRef('PAY'),
                orderId: order.id,
                userId: session.user.id,
                paymentChannelId: defaultChannel.id,
                channelCodeSnapshot: defaultChannel.code,
                channelNameSnapshot: defaultChannel.name,
                channelCategorySnapshot: defaultChannel.channelCategory,
                providerName: defaultChannel.providerName,
                externalPaymentRef: `SIM-PAY-${order.id.slice(0, 8).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`,
                idempotencyKey: `pb31-pay:${order.id}`,
                currency: order.currency || 'IDR',
                amount: new Prisma.Decimal(orderAmountIdr),
                adminFee: new Prisma.Decimal(0),
                totalPayableAmount: new Prisma.Decimal(orderAmountIdr),
                paymentDestinationMasked: 'VA ••••8801 (Simulasi)',
                instructionSummaryJson: JSON.stringify({
                  channelCode: defaultChannel.code,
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
        }
      }

      // 1. SUBMIT_ACCEPTED (A7: Diterima Mitra, portofolio belum diperbarui)
      if (input.action === 'SUBMIT_ACCEPTED') {
        const updated = await tx.investmentOrder.update({
          where: { id: order.id },
          data: {
            orderStatus: 'PROCESSING',
            fundingStatus: 'FUNDED',
            partnerProcessingStatus: 'ACCEPTED',
            allocationStatus: 'NOT_ALLOCATED',
            externalOrderRef,
            rawPartnerStatus: 'ACCEPTED',
            submittedToPartnerAt: order.submittedToPartnerAt ?? now,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
            safeErrorCode: null,
            statusReasonSafe: null,
          },
          include: orderInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB31_AUDIT_ACTIONS.submitted,
            entityType: 'investment_order',
            entityId: order.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'SUCCESS',
            severity: 'INFO',
            metadata: { referenceCode: order.referenceCode, externalOrderRef, status: 'ACCEPTED' },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return {
          updatedOrder: updated,
          allocatedUnits: null,
          navPerUnit: null,
          message: 'Pesanan diteruskan dan diterima mitra. Portofolio belum diperbarui.',
        };
      }

      // 2. MARK_PROCESSING (A8: Diproses Mitra)
      if (input.action === 'MARK_PROCESSING') {
        const updated = await tx.investmentOrder.update({
          where: { id: order.id },
          data: {
            orderStatus: 'PROCESSING',
            fundingStatus: 'FUNDED',
            partnerProcessingStatus: 'PROCESSING',
            allocationStatus: 'PENDING_VALIDATION',
            externalOrderRef,
            rawPartnerStatus: 'PROCESSING',
            submittedToPartnerAt: order.submittedToPartnerAt ?? now,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
            safeErrorCode: null,
            statusReasonSafe: null,
          },
          include: orderInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB31_AUDIT_ACTIONS.processing,
            entityType: 'investment_order',
            entityId: order.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'SUCCESS',
            severity: 'INFO',
            metadata: {
              referenceCode: order.referenceCode,
              externalOrderRef,
              status: 'PROCESSING',
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return {
          updatedOrder: updated,
          allocatedUnits: null,
          navPerUnit: null,
          message: 'Diproses Mitra. Kami menunggu konfirmasi alokasi unit.',
        };
      }

      // 3. REJECT_BY_PARTNER (A9: Ditolak mitra — portofolio tidak berubah)
      if (input.action === 'REJECT_BY_PARTNER') {
        const reason =
          input.rejectionReason?.trim() || 'Data pesanan tidak memenuhi ketentuan mitra investasi';
        const updated = await tx.investmentOrder.update({
          where: { id: order.id },
          data: {
            orderStatus: 'REJECTED',
            fundingStatus: 'FUNDED',
            partnerProcessingStatus: 'REJECTED',
            allocationStatus: 'FAILED',
            externalOrderRef,
            rawPartnerStatus: 'REJECTED',
            safeErrorCode: 'PARTNER_REJECTED',
            statusReasonSafe: reason,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
          include: orderInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB31_AUDIT_ACTIONS.rejected,
            entityType: 'investment_order',
            entityId: order.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'FAILED',
            severity: 'WARNING',
            metadata: { referenceCode: order.referenceCode, reason },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return {
          updatedOrder: updated,
          allocatedUnits: null,
          navPerUnit: null,
          message: `Pesanan ditolak mitra. Alasan: ${reason}. Portofolio Anda tidak berubah.`,
        };
      }

      // 4. PARTNER_TIMEOUT (A10: Timeout mitra — status belum terkonfirmasi, tidak buat order baru)
      if (input.action === 'PARTNER_TIMEOUT') {
        const updated = await tx.investmentOrder.update({
          where: { id: order.id },
          data: {
            orderStatus: 'PROCESSING',
            fundingStatus: 'FUNDED',
            partnerProcessingStatus: 'PENDING_INQUIRY',
            allocationStatus: 'PENDING_VALIDATION',
            externalOrderRef,
            rawPartnerStatus: 'TIMEOUT',
            safeErrorCode: 'PARTNER_TIMEOUT',
            statusReasonSafe:
              'Belum terkonfirmasi. Mitra belum merespons; kami memeriksa ulang tanpa membuat pesanan baru.',
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
          include: orderInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB31_AUDIT_ACTIONS.timeout,
            entityType: 'investment_order',
            entityId: order.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'FAILED',
            severity: 'WARNING',
            metadata: { referenceCode: order.referenceCode, externalOrderRef },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return {
          updatedOrder: updated,
          allocatedUnits: null,
          navPerUnit: null,
          message:
            'Belum terkonfirmasi. Mitra belum merespons; kami memeriksa ulang tanpa membuat pesanan baru.',
        };
      }

      // 5. INVALID_ALLOCATION (A11: Data alokasi tidak valid — unit tidak ditambahkan ke portofolio)
      if (input.action === 'INVALID_ALLOCATION') {
        const updated = await tx.investmentOrder.update({
          where: { id: order.id },
          data: {
            orderStatus: 'PROCESSING',
            fundingStatus: 'FUNDED',
            partnerProcessingStatus: 'PROCESSING',
            allocationStatus: 'NEEDS_REVIEW',
            externalOrderRef,
            rawPartnerStatus: 'ALLOCATION_INCOMPLETE',
            safeErrorCode: 'INVALID_ALLOCATION_PAYLOAD',
            statusReasonSafe:
              'Data alokasi dari mitra belum lengkap atau belum valid. Unit belum ditambahkan ke portofolio.',
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
          include: orderInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB31_AUDIT_ACTIONS.invalidAllocation,
            entityType: 'investment_order',
            entityId: order.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'FAILED',
            severity: 'WARNING',
            metadata: { referenceCode: order.referenceCode, externalOrderRef },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return {
          updatedOrder: updated,
          allocatedUnits: null,
          navPerUnit: null,
          message:
            'Data alokasi dari mitra belum lengkap atau belum valid. Unit belum ditambahkan ke portofolio.',
        };
      }

      // 6. SETTLE_ALLOCATE: Konfirmasi settlement & alokasi unit berdasarkan NAB -> perbarui PB-19 & PB-20 secara atomik
      const latestProductTx = await tx.investmentTransaction.findFirst({
        where: {
          productId: order.productId,
          navPerUnit: { not: null },
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
        },
        orderBy: [{ settledAt: 'desc' }, { createdAt: 'desc' }],
        select: { navPerUnit: true },
      });

      const navPerUnit = roundDecimal(
        input.navPerUnitOverride ??
          decimalToNumber(latestProductTx?.navPerUnit) ??
          DEFAULT_RDPU_NAV_IDR,
        2
      );
      const allocatedUnits = roundDecimal(orderAmountIdr / navPerUnit, 4);
      const partnerAllocationRef = order.partnerAllocationRef ?? generatePartnerRef('MTR');
      const txIdemKey = `pb31-ord-tx:${order.id}`;
      const eventId = input.externalEventId?.trim() || `pb31-ord-ev:${order.id}`;

      const statusSummary = `Pesanan ${order.referenceCode} telah diselesaikan oleh ${order.partner.name} (Mode Simulasi). ${allocatedUnits.toLocaleString('id-ID', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} unit pada NAB Rp ${navPerUnit.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} telah masuk ke portofolio Anda.`;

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
          externalTransactionRef: partnerAllocationRef,
          rawPartnerStatus: 'SETTLED',
          rawResponseCode: 'PB31-SETTLED-200',
          statusSource: 'PARTNER_WEBHOOK',
          sourceUpdatedAt: now,
          lastReceivedAt: now,
          statusSummary,
          followUpGuidance: null,
        },
        create: {
          referenceCode: generatePartnerRef('ORT'),
          userId: session.user.id,
          partnerId: order.partnerId,
          productId: order.productId,
          productNameSnapshot: order.productNameSnapshot,
          transactionSource:
            order.orderSource === 'PAYROLL_SETTLEMENT' ? 'ORCA_STREAM_PAYROLL' : 'PARTNER_DIRECT',
          payrollStatus:
            order.orderSource === 'PAYROLL_SETTLEMENT' ? 'PAYROLL_CONFIRMED' : 'NOT_APPLICABLE',
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
          currency: order.currency || 'IDR',
          requestedAmount: new Prisma.Decimal(orderAmountIdr),
          confirmedAmount: new Prisma.Decimal(orderAmountIdr),
          unitCount: new Prisma.Decimal(allocatedUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          transactionDate: now,
          settledAt: now,
          externalTransactionRef: partnerAllocationRef,
          rawPartnerStatus: 'SETTLED',
          rawResponseCode: 'PB31-SETTLED-200',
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
            externalEventId: eventId,
          },
        },
        update: {},
        create: {
          transactionId: investmentTx.id,
          partnerId: order.partnerId,
          eventSource: 'PARTNER_WEBHOOK',
          stageType: 'PARTNER_TRANSACTION',
          externalEventId: eventId,
          externalReference: partnerAllocationRef,
          rawStatus: 'SETTLED',
          normalizedStatus: 'CONFIRMED',
          responseCode: 'PB31-SETTLED-200',
          safeMessage: `Alokasi unit pesanan ${order.referenceCode} dikonfirmasi oleh ${order.partner.name} (Mode Simulasi).`,
          ingestionStatus: 'APPLIED',
          sourceUpdatedAt: now,
          receivedAt: now,
        },
      });

      const updatedOrder = await tx.investmentOrder.update({
        where: { id: order.id },
        data: {
          investmentTransactionId: investmentTx.id,
          orderStatus: 'COMPLETED',
          fundingStatus: 'FUNDED',
          partnerProcessingStatus: 'ALLOCATED',
          allocationStatus: 'ALLOCATED',
          externalOrderRef,
          partnerAllocationRef,
          rawPartnerStatus: 'SETTLED',
          allocatedUnits: new Prisma.Decimal(allocatedUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          navDate: now,
          allocatedAmount: new Prisma.Decimal(orderAmountIdr),
          feeAmount: new Prisma.Decimal(0),
          partnerTransactionDate: now,
          portfolioSyncedAt: now,
          submittedToPartnerAt: order.submittedToPartnerAt ?? now,
          allocatedAt: now,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
          safeErrorCode: null,
          statusReasonSafe: null,
        },
        include: orderInclude,
      });

      // Sinkronisasi portofolio PB-20 secara atomik
      await syncUserPortfolioSnapshotTx(tx, {
        userId: session.user.id,
        partnerId: order.partnerId,
        partnerAccountLinkId: order.partnerAccountLinkId,
        externalSnapshotRef: `SNAP-PB31-${order.referenceCode}`,
        currency: order.currency || 'IDR',
        fallbackNavPerUnit: navPerUnit,
        asOf: now,
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: PB31_AUDIT_ACTIONS.settled,
          entityType: 'investment_order',
          entityId: order.id,
          eventCategory: 'INSTRUCTION',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            referenceCode: order.referenceCode,
            productCode: order.productCodeSnapshot,
            partnerCode: order.partner.code,
            orderAmountIdr,
            allocatedUnits,
            navPerUnit,
            partnerAllocationRef,
            investmentTransactionRef: investmentTx.referenceCode,
            isSimulated: true,
            ...(isPrototype ? { note: PROTOTYPE_AUTO_VERIFIED_NOTE } : {}),
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return {
        updatedOrder,
        allocatedUnits,
        navPerUnit,
        message: `Investasi terkonfirmasi! ${allocatedUnits.toLocaleString('id-ID', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} unit ${order.productNameSnapshot} telah ditambahkan ke portofolio Anda.`,
      };
    });

    // Kirim notifikasi PB-24 (non-blocking)
    if (input.action === 'SETTLE_ALLOCATE') {
      await createNotification({
        userId: session.user.id,
        targetRole: session.user.accountType,
        sourceFeature: 'TRANSACTION_STATUS',
        eventType: 'payment.order.settled',
        sourceEntityType: 'investment_order',
        sourceEntityId: order.id,
        classification: 'ESSENTIAL',
        title: `Investasi ${order.productNameSnapshot} terkonfirmasi`,
        body: `Pesanan ${order.referenceCode} telah selesai diproses dan unit telah ditambahkan ke portofolio Anda.`,
        externalSafeBody: 'Pesanan investasi Anda telah terkonfirmasi dan diperbarui pada portofolio.',
        actionPath: buildOrderProcessingDetailPath(order.id),
        idempotencyKey: `pb31-settled:${order.id}:${session.user.id}`,
      }).catch(() => {});
    } else if (input.action === 'REJECT_BY_PARTNER') {
      await createNotification({
        userId: session.user.id,
        targetRole: session.user.accountType,
        sourceFeature: 'TRANSACTION_STATUS',
        eventType: 'payment.order.rejected',
        sourceEntityType: 'investment_order',
        sourceEntityId: order.id,
        classification: 'ESSENTIAL',
        title: `Pesanan ${order.referenceCode} ditolak mitra`,
        body: `Pesanan ${order.productNameSnapshot} ditolak oleh mitra. Portofolio Anda tidak berubah.`,
        externalSafeBody: 'Terdapat pembaruan status pada pesanan investasi Anda.',
        actionPath: buildOrderProcessingDetailPath(order.id),
        idempotencyKey: `pb31-rejected:${order.id}:${session.user.id}`,
      }).catch(() => {});
    }

    const workspace = await buildOrderProcessingWorkspace(session, order.id);
    return {
      ok: true,
      order: mapOrderProcessingItem(txResult.updatedOrder),
      workspace,
      idempotentHit: false,
      allocatedUnits: txResult.allocatedUnits,
      navPerUnit: txResult.navPerUnit,
      message: txResult.message,
    };
  } catch (error) {
    console.error(
      `[payment/order-processing] process_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Pemrosesan status pesanan belum dapat diselesaikan saat ini. Silakan coba lagi.',
    };
  }
}
