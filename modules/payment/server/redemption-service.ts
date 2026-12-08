import 'server-only';
import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { formatKycWibDateTime } from '@/modules/auth/constants/kyc';
import type { AuthenticatedSession } from '@/modules/auth/types/login';
import { maskInvestorAccountRef } from '@/modules/investment/constants/investor-account';
import { createNotification } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { formatRupiah } from '@/shared/lib/format';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import { buildRedemptionDetailPath } from '../constants/bank-account';
import {
  MIN_REDEMPTION_UNITS,
  PB34_AUDIT_ACTIONS,
  PB34_COPY as C,
  SONAR_REDEMPTION_QUESTIONS,
  SONAR_REDEMPTION_VERSION,
} from '../constants/redemption';
import type {
  CreateRedemptionOrderInput,
  ProcessRedemptionStatusInput,
} from '../schemas/redemption-schema';
import type {
  CreateRedemptionActionResult,
  ProcessRedemptionStatusActionResult,
  RedeemableHoldingPosition,
  RedemptionBadgeKey,
  RedemptionBankDestinationInfo,
  RedemptionMode,
  RedemptionOrderItem,
  RedemptionWorkspaceData,
  RedemptionWorkspaceInitialState,
} from '../types/redemption';
import { DEFAULT_RDPU_NAV_IDR, roundDecimal, syncUserPortfolioSnapshotTx } from './portfolio-sync';

export interface RedemptionRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

const ACTIVE_LOCK_REDEMPTION_STATUSES = [
  'SUBMITTED',
  'PROCESSING',
  'PENDING_INQUIRY',
  'NEEDS_REVIEW',
];

function isInvestorRole(role: string): role is 'employee' | 'individual' {
  return role === 'employee' || role === 'individual';
}

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

function generateRedemptionRef(prefix: 'RDM' | 'EXT' | 'ORT'): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${y}${m}${d}-${suffix}`;
}

function normalizeRedemptionMode(value: string): RedemptionMode {
  if (value === 'BY_AMOUNT' || value === 'ALL_UNITS') return value;
  return 'BY_UNITS';
}

function deriveRedemptionPresentation(row: {
  redemptionStatus: string;
  payoutStatus: string;
  netPayoutAmount: Prisma.Decimal | null;
  statusReasonSafe: string | null;
  updatedAt: Date;
}): {
  badgeKey: RedemptionBadgeKey;
  completedStageCount: number;
  stageWarningTone: 'warning' | 'error' | null;
  bannerTone: 'info' | 'warning' | 'error' | 'success';
  bannerMessage: string;
} {
  if (row.redemptionStatus === 'SETTLED' && row.payoutStatus === 'DISBURSED') {
    const net = Math.round(decimalToNumber(row.netPayoutAmount) ?? 0);
    return {
      badgeKey: 'settled_disbursed',
      completedStageCount: 4,
      stageWarningTone: null,
      bannerTone: 'success',
      bannerMessage: `Pencairan terkonfirmasi mitra. Nilai pencairan ${formatRupiah(net)} ke rekening tujuan Anda.`,
    };
  }

  if (row.redemptionStatus === 'REJECTED' || row.redemptionStatus === 'FAILED') {
    return {
      badgeKey: 'rejected',
      completedStageCount: 2,
      stageWarningTone: 'error',
      bannerTone: 'error',
      bannerMessage: row.statusReasonSafe
        ? `Permintaan ditolak mitra. Alasan: ${row.statusReasonSafe}. Pencairan belum terjadi dan unit Anda tidak berubah.`
        : 'Permintaan penjualan kembali ditolak atau gagal diproses mitra. Unit Anda tidak berubah.',
    };
  }

  if (row.redemptionStatus === 'NEEDS_REVIEW' || row.payoutStatus === 'NEEDS_REVIEW') {
    return {
      badgeKey: 'needs_review',
      completedStageCount: 3,
      stageWarningTone: 'error',
      bannerTone: 'error',
      bannerMessage:
        row.statusReasonSafe ||
        'Konfirmasi mitra tidak cocok dengan permintaan Anda. Transaksi ditahan untuk pemeriksaan dan belum dianggap selesai.',
    };
  }

  if (row.redemptionStatus === 'PENDING_INQUIRY') {
    return {
      badgeKey: 'pending_inquiry',
      completedStageCount: 2,
      stageWarningTone: 'warning',
      bannerTone: 'warning',
      bannerMessage:
        row.statusReasonSafe ||
        'Belum terkonfirmasi. Mitra belum merespons; permintaan tidak dikirim ulang dan tidak diproses ganda.',
    };
  }

  if (row.redemptionStatus === 'PROCESSING') {
    return {
      badgeKey: 'processing',
      completedStageCount: 2,
      stageWarningTone: null,
      bannerTone: 'info',
      bannerMessage: `Diproses Mitra. Dana belum dianggap diterima. Pembaruan terakhir ${formatKycWibDateTime(row.updatedAt)}.`,
    };
  }

  return {
    badgeKey: 'submitted',
    completedStageCount: 1,
    stageWarningTone: null,
    bannerTone: 'info',
    bannerMessage:
      'Permintaan penjualan kembali diajukan dan diteruskan ke mitra. Status diperbarui sesuai respons mitra.',
  };
}

/**
 * Menghitung posisi unit RDPU aktif & tersedia untuk dijual kembali milik pengguna
 * dengan memperhitungkan seluruh pembelian CONFIRMED, pengurangan redemption SETTLED,
 * serta reservasi/lock unit pada redemption yang sedang diproses (SUBMITTED/PROCESSING).
 */
async function computeRedeemableHoldingsForUser(
  userId: string
): Promise<RedeemableHoldingPosition[]> {
  const [confirmedTxs, activeRedemptions, activeLinks] = await Promise.all([
    prisma.investmentTransaction.findMany({
      where: {
        userId,
        partnerTransactionStatus: 'CONFIRMED',
        isPartnerConfirmed: true,
        productId: { not: null },
      },
      include: {
        product: {
          select: {
            id: true,
            productCode: true,
            name: true,
            partnerId: true,
            otherFeeText: true,
            partner: { select: { id: true, name: true } },
          },
        },
        redemptionOrder: {
          select: { id: true },
        },
      },
      orderBy: [{ settledAt: 'asc' }, { transactionDate: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.redemptionOrder.findMany({
      where: {
        userId,
        redemptionStatus: { in: ACTIVE_LOCK_REDEMPTION_STATUSES },
      },
      select: {
        productId: true,
        requestedUnits: true,
        requestedAmount: true,
        navPerUnit: true,
      },
    }),
    prisma.partnerAccountLink.findMany({
      where: { userId, linkStatus: 'ACTIVE' },
      select: {
        id: true,
        partnerId: true,
        maskedAccountLabel: true,
        externalInvestorIdRef: true,
      },
    }),
  ]);

  const linkByPartnerId = new Map(activeLinks.map((l) => [l.partnerId, l]));

  type PosBucket = {
    productId: string;
    productCode: string;
    productName: string;
    partnerId: string;
    partnerName: string;
    feeText: string;
    ownedUnits: number;
    latestNav: number;
    latestUpdatedAt: Date;
  };

  const buckets = new Map<string, PosBucket>();

  for (const tx of confirmedTxs) {
    if (!tx.productId || !tx.product) continue;
    const isRedemption =
      Boolean(tx.redemptionOrder) ||
      Boolean(tx.rawPartnerStatus && tx.rawPartnerStatus.startsWith('REDEMPTION'));
    const txUnits = Math.abs(decimalToNumber(tx.unitCount) ?? 0);
    const txNav = decimalToNumber(tx.navPerUnit) ?? DEFAULT_RDPU_NAV_IDR;
    const txDate = tx.settledAt ?? tx.transactionDate ?? tx.updatedAt;

    let bucket = buckets.get(tx.productId);
    if (!bucket) {
      if (isRedemption) continue;
      bucket = {
        productId: tx.product.id,
        productCode: tx.product.productCode,
        productName: tx.product.name,
        partnerId: tx.product.partnerId,
        partnerName: tx.product.partner.name,
        feeText: tx.product.otherFeeText || 'Sesuai ketentuan mitra',
        ownedUnits: 0,
        latestNav: txNav,
        latestUpdatedAt: txDate,
      };
      buckets.set(tx.productId, bucket);
    }

    if (isRedemption) {
      bucket.ownedUnits = roundDecimal(Math.max(0, bucket.ownedUnits - txUnits), 4);
    } else {
      bucket.ownedUnits = roundDecimal(bucket.ownedUnits + txUnits, 4);
    }

    if (txNav > 0 && txDate.getTime() >= bucket.latestUpdatedAt.getTime()) {
      bucket.latestNav = txNav;
      bucket.latestUpdatedAt = txDate;
    }
  }

  const lockedByProduct = new Map<string, number>();
  for (const r of activeRedemptions) {
    const prev = lockedByProduct.get(r.productId) ?? 0;
    const reqUnits = decimalToNumber(r.requestedUnits);
    if (reqUnits != null && reqUnits > 0) {
      lockedByProduct.set(r.productId, roundDecimal(prev + reqUnits, 4));
    } else {
      const reqAmt = decimalToNumber(r.requestedAmount) ?? 0;
      const bucket = buckets.get(r.productId);
      const nav = decimalToNumber(r.navPerUnit) ?? bucket?.latestNav ?? DEFAULT_RDPU_NAV_IDR;
      lockedByProduct.set(r.productId, roundDecimal(prev + reqAmt / nav, 4));
    }
  }

  const result: RedeemableHoldingPosition[] = [];
  for (const bucket of Array.from(buckets.values())) {
    if (bucket.ownedUnits <= 0.00005) continue;
    const link = linkByPartnerId.get(bucket.partnerId);
    if (!link) continue;

    const lockedUnits = Math.min(bucket.ownedUnits, lockedByProduct.get(bucket.productId) ?? 0);
    const availableUnits = roundDecimal(Math.max(0, bucket.ownedUnits - lockedUnits), 4);
    const indicativeValueIdr = Math.round(availableUnits * bucket.latestNav);

    result.push({
      productId: bucket.productId,
      productCode: bucket.productCode,
      productName: bucket.productName,
      partnerId: bucket.partnerId,
      partnerName: bucket.partnerName,
      partnerAccountLinkId: link.id,
      maskedInvestorAccountLabel:
        link.maskedAccountLabel || maskInvestorAccountRef(link.externalInvestorIdRef, 'INV'),
      totalOwnedUnits: bucket.ownedUnits,
      lockedUnits,
      availableUnits,
      navPerUnit: roundDecimal(bucket.latestNav, 2),
      indicativeValueIdr,
      minRedemptionUnits: Math.min(MIN_REDEMPTION_UNITS, availableUnits || MIN_REDEMPTION_UNITS),
      cutoffLabel: 'Cut-off 13.00 WIB',
      feeText: bucket.feeText,
      sourceUpdatedAtIso: bucket.latestUpdatedAt.toISOString(),
      sourceUpdatedAtLabel: formatKycWibDateTime(bucket.latestUpdatedAt),
    });
  }

  result.sort((a, b) => b.indicativeValueIdr - a.indicativeValueIdr);
  return result;
}

async function resolveRedemptionBankDestination(
  userId: string
): Promise<{
  info: RedemptionBankDestinationInfo;
  activeBankRow: {
    id: string;
    bankCode: string;
    bankName: string;
    accountNumberMasked: string;
    accountNumberHash: string;
    accountHolderName: string;
    verifiedHolderName: string | null;
  } | null;
}> {
  const accounts = await prisma.userBankAccount.findMany({
    where: { userId, status: { not: 'INACTIVE' } },
    orderBy: [{ isPrimary: 'desc' }, { updatedAt: 'desc' }],
    take: 5,
  });

  const validPrimary = accounts.find(
    (a) =>
      a.isPrimary &&
      a.status === 'ACTIVE' &&
      a.verificationStatus === 'VERIFIED' &&
      a.nameMatchStatus === 'MATCHED'
  );

  if (validPrimary) {
    return {
      info: {
        eligibility: 'READY',
        bankAccountId: validPrimary.id,
        bankCode: validPrimary.bankCode,
        bankName: validPrimary.bankName,
        accountNumberMasked: validPrimary.accountNumberMasked,
        holderName: validPrimary.verifiedHolderName ?? validPrimary.accountHolderName,
        statusMessage: null,
      },
      activeBankRow: validPrimary,
    };
  }

  const mismatchOrPending = accounts.find(
    (a) =>
      a.nameMatchStatus === 'MISMATCH' ||
      a.verificationStatus === 'NAME_MISMATCH' ||
      a.status === 'PENDING_VERIFICATION' ||
      a.status === 'REJECTED'
  );

  if (mismatchOrPending) {
    const isMismatch =
      mismatchOrPending.nameMatchStatus === 'MISMATCH' ||
      mismatchOrPending.verificationStatus === 'NAME_MISMATCH';
    return {
      info: {
        eligibility: 'MISMATCH_OR_UNVERIFIED',
        bankAccountId: null,
        bankCode: mismatchOrPending.bankCode,
        bankName: mismatchOrPending.bankName,
        accountNumberMasked: mismatchOrPending.accountNumberMasked,
        holderName: mismatchOrPending.accountHolderName,
        statusMessage: isMismatch
          ? C.bankMismatchBanner
          : 'Rekening bank utama Anda masih menunggu verifikasi. Selesaikan verifikasi rekening sebelum mengajukan pencairan.',
      },
      activeBankRow: null,
    };
  }

  return {
    info: {
      eligibility: 'MISSING',
      bankAccountId: null,
      bankCode: null,
      bankName: null,
      accountNumberMasked: null,
      holderName: null,
      statusMessage: C.bankMissingBanner,
    },
    activeBankRow: null,
  };
}

const redemptionInclude = {
  partner: { select: { name: true } },
  sonarReflection: { select: { hasNoAnswer: true } },
} satisfies Prisma.RedemptionOrderInclude;

type RedemptionWithRelations = Prisma.RedemptionOrderGetPayload<{
  include: typeof redemptionInclude;
}>;

function mapRedemptionOrderItem(
  row: RedemptionWithRelations,
  currentPrimaryBankId: string | null
): RedemptionOrderItem {
  const presentation = deriveRedemptionPresentation(row);
  const primaryChanged = Boolean(
    currentPrimaryBankId && currentPrimaryBankId !== row.bankAccountId
  );

  return {
    id: row.id,
    referenceCode: row.referenceCode,
    productId: row.productId,
    productCode: row.productCodeSnapshot,
    productName: row.productNameSnapshot,
    partnerName: row.partner.name,
    redemptionMode: normalizeRedemptionMode(row.redemptionMode),
    requestedUnits: decimalToNumber(row.requestedUnits),
    requestedAmountIdr: decimalToNumber(row.requestedAmount),
    indicativeAmountIdr: decimalToNumber(row.indicativeAmountSnapshot),
    settledUnits: decimalToNumber(row.settledUnits),
    navPerUnit: decimalToNumber(row.navPerUnit),
    grossPayoutAmountIdr: decimalToNumber(row.grossPayoutAmount),
    redemptionFeeAmountIdr: decimalToNumber(row.redemptionFeeAmount),
    netPayoutAmountIdr: decimalToNumber(row.netPayoutAmount),
    redemptionStatus: row.redemptionStatus,
    payoutStatus: row.payoutStatus,
    badgeKey: presentation.badgeKey,
    completedStageCount: presentation.completedStageCount,
    stageWarningTone: presentation.stageWarningTone,
    bannerTone: presentation.bannerTone,
    bannerMessage: presentation.bannerMessage,
    externalRedemptionRef: row.externalRedemptionRef,
    partnerPayoutRef: row.partnerPayoutRef,
    statusReasonSafe: row.statusReasonSafe,
    destinationBankName: row.destinationBankNameSnapshot,
    destinationAccountMasked: row.destinationAccountMaskedSnapshot,
    destinationHolderName: row.destinationHolderNameSnapshot,
    primaryBankChangedSinceSubmission: primaryChanged,
    sonarHasNoAnswer: row.sonarReflection.hasNoAnswer,
    isSimulated: row.isSimulated,
    updatedAtLabel: formatKycWibDateTime(row.sourceUpdatedAt ?? row.updatedAt),
    createdAtLabel: formatKycWibDateTime(row.createdAt),
    disbursedAtLabel: row.disbursedAt ? formatKycWibDateTime(row.disbursedAt) : null,
  };
}

async function buildRedemptionWorkspace(
  session: AuthenticatedSession,
  options: {
    focusedRedemptionId?: string | null;
    preselectedProductId?: string | null;
  } = {}
): Promise<RedemptionWorkspaceData> {
  const [holdings, bankDest, rawRedemptions] = await Promise.all([
    computeRedeemableHoldingsForUser(session.user.id),
    resolveRedemptionBankDestination(session.user.id),
    prisma.redemptionOrder.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: redemptionInclude,
    }),
  ]);

  const currentPrimaryId = bankDest.activeBankRow?.id ?? null;
  const redemptions = rawRedemptions.map((r) => mapRedemptionOrderItem(r, currentPrimaryId));

  let focusedRedemption = options.focusedRedemptionId
    ? (redemptions.find((r) => r.id === options.focusedRedemptionId) ?? null)
    : null;

  if (options.focusedRedemptionId && !focusedRedemption) {
    const direct = await prisma.redemptionOrder.findFirst({
      where: { id: options.focusedRedemptionId, userId: session.user.id },
      include: redemptionInclude,
    });
    if (direct) {
      focusedRedemption = mapRedemptionOrderItem(direct, currentPrimaryId);
    }
  }

  const preselectedProductId =
    options.preselectedProductId && holdings.some((h) => h.productId === options.preselectedProductId)
      ? options.preselectedProductId
      : (holdings.find((h) => h.availableUnits > 0)?.productId ?? holdings[0]?.productId ?? null);

  return {
    sessionUser: {
      id: session.user.id,
      fullName: session.user.fullName,
      email: session.user.email,
      accountType: session.user.accountType,
    },
    holdings,
    preselectedProductId,
    bankDestination: bankDest.info,
    redemptions,
    focusedRedemption,
  };
}

/**
 * Memuat workspace PB-34 (/portofolio/penjualan-kembali & /portofolio/penjualan-kembali/[redemptionId]).
 */
export async function getRedemptionWorkspaceBySession(
  session: AuthenticatedSession,
  options: {
    redemptionId?: string | null;
    productId?: string | null;
    meta?: RedemptionRequestMeta;
  } = {}
): Promise<RedemptionWorkspaceInitialState> {
  const sessionSummary = {
    id: session.user.id,
    fullName: session.user.fullName,
    email: session.user.email,
    accountType: session.user.accountType,
  };

  if (!isInvestorRole(session.user.accountType)) {
    return {
      kind: 'role_not_allowed',
      sessionUser: sessionSummary,
      message:
        'Penjualan kembali (redemption) hanya tersedia untuk akun karyawan dan customer individu pemilik unit.',
    };
  }

  const requestedId = options.redemptionId?.trim();
  if (requestedId) {
    const owner = await prisma.redemptionOrder.findUnique({
      where: { id: requestedId },
      select: { id: true, userId: true },
    });
    if (!owner || owner.userId !== session.user.id) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: owner?.userId ?? session.user.id,
        actorRole: session.user.accountType,
        action: PB34_AUDIT_ACTIONS.accessDenied,
        entityType: 'redemption_order',
        entityId: requestedId,
        eventCategory: 'SECURITY',
        outcome: 'DENIED',
        severity: 'WARNING',
        denialReason: owner ? 'NOT_RESOURCE_OWNER' : 'REDEMPTION_NOT_FOUND',
        ipAddress: options.meta?.ipAddress ?? null,
        userAgent: options.meta?.userAgent ?? null,
      }).catch(() => {});

      return {
        kind: 'forbidden',
        sessionUser: sessionSummary,
        message: 'Anda tidak memiliki akses ke permintaan penjualan kembali ini.',
      };
    }
  }

  try {
    const data = await buildRedemptionWorkspace(session, {
      focusedRedemptionId: requestedId,
      preselectedProductId: options.productId,
    });
    return { kind: 'ready', data };
  } catch (error) {
    console.error(
      `[payment/redemption] load_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      kind: 'load_failed',
      sessionUser: sessionSummary,
      message: 'Halaman penjualan kembali belum dapat dimuat saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * PB-34: Membuat instruksi penjualan kembali (redemption) sebagian atau seluruhnya
 * menuju snapshot immutabel rekening bank utama terverifikasi milik pengguna.
 */
export async function createRedemptionOrderBySession(
  session: AuthenticatedSession,
  input: CreateRedemptionOrderInput,
  meta: RedemptionRequestMeta = {}
): Promise<CreateRedemptionActionResult> {
  if (!isInvestorRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message:
        'Penjualan kembali hanya tersedia untuk akun karyawan dan customer individu pemilik unit.',
    };
  }

  try {
    const idemKey = input.idempotencyKey?.trim() || null;
    if (idemKey) {
      const existing = await prisma.redemptionOrder.findUnique({
        where: { idempotencyKey: idemKey },
        include: redemptionInclude,
      });
      if (existing && existing.userId === session.user.id) {
        const workspace = await buildRedemptionWorkspace(session, {
          focusedRedemptionId: existing.id,
        });
        const item =
          workspace.focusedRedemption ??
          mapRedemptionOrderItem(existing, workspace.bankDestination.bankAccountId);
        return {
          ok: true,
          redemption: item,
          workspace,
          idempotentHit: true,
          message: 'Permintaan penjualan kembali yang sama telah tercatat sebelumnya.',
        };
      }
    }

    // 1. Validasi rekening bank utama aktif & terverifikasi cocok KYC (PB-30 / UF34 C & D)
    const bankDest = await resolveRedemptionBankDestination(session.user.id);
    if (bankDest.info.eligibility === 'MISSING' || !bankDest.activeBankRow) {
      return {
        ok: false,
        code:
          bankDest.info.eligibility === 'MISMATCH_OR_UNVERIFIED'
            ? 'BANK_ACCOUNT_INVALID'
            : 'BANK_ACCOUNT_MISSING',
        message: bankDest.info.statusMessage ?? C.bankMissingBanner,
      };
    }

    // 2. Validasi kepemilikan unit aktif & unit tersedia (tidak sedang di-lock redemption lain)
    const holdings = await computeRedeemableHoldingsForUser(session.user.id);
    const holding = holdings.find((h) => h.productId === input.productId);
    if (!holding || holding.availableUnits <= 0.00005) {
      return {
        ok: false,
        code: 'NO_AVAILABLE_UNITS',
        message: 'Belum ada unit yang dapat dijual kembali pada produk ini.',
        fieldErrors: { productId: 'Unit tersedia untuk produk ini adalah 0.' },
      };
    }

    // 3. Hitung & validasi jumlah unit/nominal yang diajukan
    let requestedUnits: number;
    let requestedAmountIdr: number;

    if (input.redemptionMode === 'ALL_UNITS') {
      requestedUnits = holding.availableUnits;
      requestedAmountIdr = Math.round(requestedUnits * holding.navPerUnit);
    } else if (input.redemptionMode === 'BY_UNITS') {
      requestedUnits = roundDecimal(input.requestedUnits ?? 0, 4);
      const isSellingAll = Math.abs(requestedUnits - holding.availableUnits) < 0.0001;
      if (requestedUnits > holding.availableUnits + 0.00005) {
        return {
          ok: false,
          code: 'INSUFFICIENT_UNITS',
          message: `Unit tidak mencukupi. Unit tersedia saat ini: ${holding.availableUnits.toLocaleString('id-ID', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} unit.`,
          fieldErrors: {
            requestedUnits: 'Jumlah melebihi unit tersedia. Perbaiki jumlah Anda.',
          },
        };
      }
      if (!isSellingAll && requestedUnits < holding.minRedemptionUnits) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: `Jumlah di bawah batas minimum ${holding.minRedemptionUnits} unit. Gunakan opsi Jual Semua Unit jika ingin mencairkan seluruh saldo.`,
          fieldErrors: {
            requestedUnits: `Minimum penjualan adalah ${holding.minRedemptionUnits} unit.`,
          },
        };
      }
      requestedAmountIdr = Math.round(requestedUnits * holding.navPerUnit);
    } else {
      requestedAmountIdr = Math.round(input.requestedAmount ?? 0);
      requestedUnits = roundDecimal(requestedAmountIdr / holding.navPerUnit, 4);
      const minAmountIdr = Math.round(holding.minRedemptionUnits * holding.navPerUnit);
      if (requestedAmountIdr > holding.indicativeValueIdr + 1 || requestedUnits > holding.availableUnits + 0.0001) {
        return {
          ok: false,
          code: 'INSUFFICIENT_UNITS',
          message: `Nominal melebihi nilai indikatif unit tersedia (${formatRupiah(holding.indicativeValueIdr)}).`,
          fieldErrors: {
            requestedAmount: 'Nominal melebihi nilai indikatif unit tersedia.',
          },
        };
      }
      if (requestedAmountIdr < minAmountIdr && requestedUnits < holding.availableUnits - 0.0001) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: `Nominal di bawah batas minimum pencairan (${formatRupiah(minAmountIdr)} / ${holding.minRedemptionUnits} unit).`,
          fieldErrors: {
            requestedAmount: `Minimum nominal pencairan sekitar ${formatRupiah(minAmountIdr)}.`,
          },
        };
      }
    }

    const now = new Date();
    const referenceCode = generateRedemptionRef('RDM');
    const hasNoAnswer =
      !input.sonarReflection.q1Answer ||
      !input.sonarReflection.q2Answer ||
      !input.sonarReflection.q3Answer;
    const reminderAcknowledged = hasNoAnswer
      ? Boolean(input.sonarReflection.reminderAcknowledged)
      : false;
    const bankRow = bankDest.activeBankRow;

    const created = await prisma.$transaction(async (tx) => {
      const reflection = await tx.sonarTransactionReflection.create({
        data: {
          userId: session.user.id,
          transactionContext: 'REDEMPTION_ORDER',
          questionnaireVersion: SONAR_REDEMPTION_VERSION,
          q1Key: SONAR_REDEMPTION_QUESTIONS[0].key,
          q1Answer: input.sonarReflection.q1Answer,
          q2Key: SONAR_REDEMPTION_QUESTIONS[1].key,
          q2Answer: input.sonarReflection.q2Answer,
          q3Key: SONAR_REDEMPTION_QUESTIONS[2].key,
          q3Answer: input.sonarReflection.q3Answer,
          hasNoAnswer,
          reminderShown: hasNoAnswer,
          reminderAcknowledged,
          reminderAcknowledgedAt: reminderAcknowledged ? now : null,
          questionsSnapshotJson: JSON.stringify(SONAR_REDEMPTION_QUESTIONS),
          answeredAt: now,
        },
        select: { id: true },
      });

      const order = await tx.redemptionOrder.create({
        data: {
          referenceCode,
          userId: session.user.id,
          partnerId: holding.partnerId,
          partnerAccountLinkId: holding.partnerAccountLinkId,
          productId: holding.productId,
          bankAccountId: bankRow.id,
          sonarReflectionId: reflection.id,
          redemptionMode: input.redemptionMode,
          currency: 'IDR',
          requestedUnits: new Prisma.Decimal(requestedUnits.toFixed(4)),
          requestedAmount: new Prisma.Decimal(requestedAmountIdr),
          availableUnitsSnapshot: new Prisma.Decimal(holding.availableUnits.toFixed(4)),
          indicativeAmountSnapshot: new Prisma.Decimal(requestedAmountIdr),
          sourcePositionAsOf: new Date(holding.sourceUpdatedAtIso),
          // Snapshot immutabel rekening bank tujuan pencairan (PB-30 & PB-34 AC-7/AC-11)
          destinationBankCodeSnapshot: bankRow.bankCode,
          destinationBankNameSnapshot: bankRow.bankName,
          destinationAccountMaskedSnapshot: bankRow.accountNumberMasked,
          destinationHolderNameSnapshot: bankRow.verifiedHolderName ?? bankRow.accountHolderName,
          destinationAccountHashSnapshot: bankRow.accountNumberHash,
          productCodeSnapshot: holding.productCode,
          productNameSnapshot: holding.productName,
          redemptionRulesSnapshotJson: JSON.stringify({
            minRedemptionUnits: holding.minRedemptionUnits,
            cutoffLabel: holding.cutoffLabel,
            feeText: holding.feeText,
            indicativeNavPerUnit: holding.navPerUnit,
          }),
          redemptionStatus: 'SUBMITTED',
          payoutStatus: 'NOT_INITIATED',
          navPerUnit: new Prisma.Decimal(holding.navPerUnit.toFixed(2)),
          rawPartnerStatus: 'SUBMITTED_SANDBOX',
          idempotencyKey: idemKey,
          isSimulated: true,
          submittedAt: now,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
        include: redemptionInclude,
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: PB34_AUDIT_ACTIONS.created,
          entityType: 'redemption_order',
          entityId: order.id,
          eventCategory: 'INSTRUCTION',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            referenceCode: order.referenceCode,
            productCode: holding.productCode,
            redemptionMode: input.redemptionMode,
            requestedUnits,
            indicativeAmountIdr: requestedAmountIdr,
            destinationBankCode: bankRow.bankCode,
            destinationAccountMasked: bankRow.accountNumberMasked,
            sonarHasNoAnswer: hasNoAnswer,
            isSimulated: true,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return order;
    });

    await createNotification({
      userId: session.user.id,
      targetRole: session.user.accountType,
      sourceFeature: 'TRANSACTION_STATUS',
      eventType: 'payment.redemption.created',
      sourceEntityType: 'redemption_order',
      sourceEntityId: created.id,
      classification: 'ESSENTIAL',
      title: `Penjualan kembali ${created.referenceCode} diajukan`,
      body: `Permintaan penjualan kembali ${created.productNameSnapshot} menuju rekening ${created.destinationBankNameSnapshot} (${created.destinationAccountMaskedSnapshot}) telah diteruskan ke mitra.`,
      externalSafeBody: 'Permintaan penjualan kembali investasi Anda telah diteruskan ke mitra.',
      actionPath: buildRedemptionDetailPath(created.id),
      idempotencyKey: `redemption-created:${created.id}:${session.user.id}`,
    }).catch(() => {});

    const workspace = await buildRedemptionWorkspace(session, {
      focusedRedemptionId: created.id,
    });
    const mapped =
      workspace.focusedRedemption ?? mapRedemptionOrderItem(created, bankRow.id);

    return {
      ok: true,
      redemption: mapped,
      workspace,
      idempotentHit: false,
      message:
        'Permintaan penjualan kembali diajukan dan diteruskan ke mitra. Status diperbarui sesuai respons mitra.',
    };
  } catch (error) {
    console.error(
      `[payment/redemption] create_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Permintaan penjualan kembali belum dapat disimpan saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * PB-34: Simulasi pembaruan status & penyelesaian pencairan dana redemption dari mitra.
 * - SETTLE_AND_DISBURSE: menghitung nilai pencairan, menandai SETTLED & DISBURSED, mencatat
 *   transaksi PB-19, mengurangi unit pada portofolio PB-20 secara atomik, mencatat AuditLog PB-25,
 *   dan mengirim notifikasi PB-24.
 * - Mendukung skenario MARK_PROCESSING (H), REJECT_BY_PARTNER (G), MISMATCH_REVIEW (I), PARTNER_TIMEOUT (K).
 */
export async function processRedemptionStatusBySession(
  session: AuthenticatedSession,
  input: ProcessRedemptionStatusInput,
  meta: RedemptionRequestMeta = {}
): Promise<ProcessRedemptionStatusActionResult> {
  if (!isInvestorRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: 'Pemrosesan penjualan kembali hanya tersedia untuk pemilik unit.',
    };
  }

  const redemption = await prisma.redemptionOrder.findUnique({
    where: { id: input.redemptionId },
    include: redemptionInclude,
  });

  if (!redemption) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      message: 'Permintaan penjualan kembali tidak ditemukan.',
    };
  }

  if (redemption.userId !== session.user.id) {
    await recordAuditEvent({
      actorUserId: session.user.id,
      subjectUserId: redemption.userId,
      actorRole: session.user.accountType,
      action: PB34_AUDIT_ACTIONS.accessDenied,
      entityType: 'redemption_order',
      entityId: redemption.id,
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
      message: 'Anda tidak memiliki akses ke permintaan penjualan kembali ini.',
    };
  }

  // Idempotensi: redemption yang sudah SETTLED & DISBURSED tidak boleh mengurangi unit dua kali
  if (redemption.redemptionStatus === 'SETTLED' && redemption.payoutStatus === 'DISBURSED') {
    const workspace = await buildRedemptionWorkspace(session, {
      focusedRedemptionId: redemption.id,
    });
    const item =
      workspace.focusedRedemption ??
      mapRedemptionOrderItem(redemption, workspace.bankDestination.bankAccountId);
    return {
      ok: true,
      redemption: item,
      workspace,
      idempotentHit: true,
      message: 'Pencairan untuk permintaan ini sudah selesai dikonfirmasi dan hanya diproses satu kali.',
    };
  }

  if (input.action === 'CHECK_STATUS') {
    const workspace = await buildRedemptionWorkspace(session, {
      focusedRedemptionId: redemption.id,
    });
    const item =
      workspace.focusedRedemption ??
      mapRedemptionOrderItem(redemption, workspace.bankDestination.bankAccountId);
    return {
      ok: true,
      redemption: item,
      workspace,
      idempotentHit: false,
      message: item.bannerMessage,
    };
  }

  if (redemption.redemptionStatus === 'REJECTED' || redemption.redemptionStatus === 'FAILED') {
    return {
      ok: false,
      code: 'INVALID_STATE',
      message: 'Permintaan penjualan kembali yang sudah ditolak atau gagal tidak dapat diselesaikan.',
    };
  }

  const now = new Date();
  const externalRedemptionRef = redemption.externalRedemptionRef ?? generateRedemptionRef('EXT');
  const isPrototype = isPrototypeModeEnabled();

  try {
    const txOutcome = await prisma.$transaction(async (tx) => {
      if (input.action === 'MARK_PROCESSING') {
        const updated = await tx.redemptionOrder.update({
          where: { id: redemption.id },
          data: {
            redemptionStatus: 'PROCESSING',
            payoutStatus: 'PENDING_PAYOUT',
            externalRedemptionRef,
            rawPartnerStatus: 'PROCESSING_PAYOUT',
            safeErrorCode: null,
            statusReasonSafe: null,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
          include: redemptionInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB34_AUDIT_ACTIONS.processing,
            entityType: 'redemption_order',
            entityId: redemption.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'SUCCESS',
            severity: 'INFO',
            metadata: { referenceCode: redemption.referenceCode, externalRedemptionRef },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return {
          updated,
          message:
            'Permintaan sedang diproses mitra. Dana belum dianggap diterima hingga konfirmasi pencairan selesai.',
        };
      }

      if (input.action === 'REJECT_BY_PARTNER') {
        const reason =
          input.rejectionReason?.trim() || 'Data permintaan tidak memenuhi ketentuan mitra';
        const updated = await tx.redemptionOrder.update({
          where: { id: redemption.id },
          data: {
            redemptionStatus: 'REJECTED',
            payoutStatus: 'FAILED',
            externalRedemptionRef,
            rawPartnerStatus: 'REJECTED',
            safeErrorCode: 'PARTNER_REDEMPTION_REJECTED',
            statusReasonSafe: reason,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
          include: redemptionInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB34_AUDIT_ACTIONS.rejected,
            entityType: 'redemption_order',
            entityId: redemption.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'FAILED',
            severity: 'WARNING',
            metadata: { referenceCode: redemption.referenceCode, reason },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return {
          updated,
          message: `Permintaan ditolak mitra. Alasan: ${reason}. Unit portofolio Anda tidak berubah.`,
        };
      }

      if (input.action === 'MISMATCH_REVIEW') {
        const updated = await tx.redemptionOrder.update({
          where: { id: redemption.id },
          data: {
            redemptionStatus: 'NEEDS_REVIEW',
            payoutStatus: 'NEEDS_REVIEW',
            externalRedemptionRef,
            rawPartnerStatus: 'PAYOUT_MISMATCH',
            safeErrorCode: 'REDEMPTION_CONFIRMATION_MISMATCH',
            statusReasonSafe:
              'Konfirmasi mitra tidak cocok dengan permintaan Anda. Transaksi ditahan untuk pemeriksaan PB-35 dan belum dianggap selesai.',
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
          include: redemptionInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB34_AUDIT_ACTIONS.mismatchReview,
            entityType: 'redemption_order',
            entityId: redemption.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'FAILED',
            severity: 'WARNING',
            metadata: { referenceCode: redemption.referenceCode, externalRedemptionRef },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return {
          updated,
          message:
            'Konfirmasi mitra tidak cocok dengan permintaan Anda. Transaksi ditahan untuk pemeriksaan dan unit tidak berubah.',
        };
      }

      if (input.action === 'PARTNER_TIMEOUT') {
        const updated = await tx.redemptionOrder.update({
          where: { id: redemption.id },
          data: {
            redemptionStatus: 'PENDING_INQUIRY',
            payoutStatus: 'PENDING_PAYOUT',
            externalRedemptionRef,
            rawPartnerStatus: 'TIMEOUT',
            safeErrorCode: 'PARTNER_TIMEOUT',
            statusReasonSafe:
              'Belum terkonfirmasi. Mitra belum merespons; permintaan tidak dikirim ulang dan tidak diproses ganda.',
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
          include: redemptionInclude,
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB34_AUDIT_ACTIONS.timeout,
            entityType: 'redemption_order',
            entityId: redemption.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'FAILED',
            severity: 'WARNING',
            metadata: { referenceCode: redemption.referenceCode, externalRedemptionRef },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return {
          updated,
          message:
            'Belum terkonfirmasi. Mitra belum merespons; permintaan tidak dikirim ulang dan tidak diproses ganda.',
        };
      }

      // SETTLE_AND_DISBURSE: Penyelesaian penjualan kembali & konfirmasi pencairan dana ke rekening utama snapshot
      const navPerUnit = roundDecimal(
        input.navPerUnitOverride ?? decimalToNumber(redemption.navPerUnit) ?? DEFAULT_RDPU_NAV_IDR,
        2
      );
      const settledUnits = roundDecimal(
        decimalToNumber(redemption.requestedUnits) ??
          (decimalToNumber(redemption.requestedAmount) ?? 0) / navPerUnit,
        4
      );
      const grossPayoutAmount = Math.round(settledUnits * navPerUnit);
      const redemptionFeeAmount = 0;
      const netPayoutAmount = Math.max(0, grossPayoutAmount - redemptionFeeAmount);
      const partnerPayoutRef = generateRedemptionRef('EXT');
      const txIdemKey = `pb34-rdm-tx:${redemption.id}`;

      const statusSummary = `Penjualan kembali ${redemption.referenceCode} (${settledUnits.toLocaleString('id-ID', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} unit) selesai dicairkan sebesar ${formatRupiah(netPayoutAmount)} ke rekening ${redemption.destinationBankNameSnapshot} (${redemption.destinationAccountMaskedSnapshot}) (Mode Simulasi).`;

      const investmentTx = await tx.investmentTransaction.upsert({
        where: { idempotencyKey: txIdemKey },
        update: {
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
          confirmedAmount: new Prisma.Decimal(netPayoutAmount),
          unitCount: new Prisma.Decimal(settledUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          transactionDate: now,
          settledAt: now,
          externalTransactionRef: partnerPayoutRef,
          rawPartnerStatus: 'REDEMPTION_DISBURSED',
          rawResponseCode: 'PB34-DISBURSED-200',
          statusSource: 'PARTNER_WEBHOOK',
          sourceUpdatedAt: now,
          lastReceivedAt: now,
          statusSummary,
          followUpGuidance: null,
        },
        create: {
          referenceCode: generateRedemptionRef('ORT'),
          userId: session.user.id,
          partnerId: redemption.partnerId,
          productId: redemption.productId,
          productNameSnapshot: `${redemption.productNameSnapshot} (Penjualan Kembali)`,
          transactionSource: 'PARTNER_DIRECT',
          payrollStatus: 'NOT_APPLICABLE',
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
          currency: redemption.currency || 'IDR',
          requestedAmount: new Prisma.Decimal(netPayoutAmount),
          confirmedAmount: new Prisma.Decimal(netPayoutAmount),
          unitCount: new Prisma.Decimal(settledUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          transactionDate: now,
          settledAt: now,
          externalTransactionRef: partnerPayoutRef,
          rawPartnerStatus: 'REDEMPTION_DISBURSED',
          rawResponseCode: 'PB34-DISBURSED-200',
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
            externalEventId: `pb34-rdm-ev:${redemption.id}`,
          },
        },
        update: {},
        create: {
          transactionId: investmentTx.id,
          partnerId: redemption.partnerId,
          eventSource: 'PARTNER_WEBHOOK',
          stageType: 'PARTNER_TRANSACTION',
          externalEventId: `pb34-rdm-ev:${redemption.id}`,
          externalReference: partnerPayoutRef,
          rawStatus: 'REDEMPTION_DISBURSED',
          normalizedStatus: 'CONFIRMED',
          responseCode: 'PB34-DISBURSED-200',
          safeMessage: `Pencairan penjualan kembali ${redemption.referenceCode} dikonfirmasi mitra (Mode Simulasi).`,
          ingestionStatus: 'APPLIED',
          sourceUpdatedAt: now,
          receivedAt: now,
        },
      });

      const updated = await tx.redemptionOrder.update({
        where: { id: redemption.id },
        data: {
          investmentTransactionId: investmentTx.id,
          redemptionStatus: 'SETTLED',
          payoutStatus: 'DISBURSED',
          externalRedemptionRef,
          partnerPayoutRef,
          rawPartnerStatus: 'REDEMPTION_DISBURSED',
          settledUnits: new Prisma.Decimal(settledUnits.toFixed(4)),
          navPerUnit: new Prisma.Decimal(navPerUnit.toFixed(2)),
          navDate: now,
          grossPayoutAmount: new Prisma.Decimal(grossPayoutAmount),
          redemptionFeeAmount: new Prisma.Decimal(redemptionFeeAmount),
          netPayoutAmount: new Prisma.Decimal(netPayoutAmount),
          settledAt: now,
          disbursedAt: now,
          portfolioSyncedAt: now,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
          safeErrorCode: null,
          statusReasonSafe: null,
        },
        include: redemptionInclude,
      });

      // Sinkronkan portofolio PB-20 sehingga unit berkurang akurat setelah pencairan
      await syncUserPortfolioSnapshotTx(tx, {
        userId: session.user.id,
        partnerId: redemption.partnerId,
        partnerAccountLinkId: redemption.partnerAccountLinkId,
        externalSnapshotRef: `SNAP-PB34-${redemption.referenceCode}`,
        currency: redemption.currency || 'IDR',
        fallbackNavPerUnit: navPerUnit,
        asOf: now,
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: PB34_AUDIT_ACTIONS.settledDisbursed,
          entityType: 'redemption_order',
          entityId: redemption.id,
          eventCategory: 'INSTRUCTION',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            referenceCode: redemption.referenceCode,
            productCode: redemption.productCodeSnapshot,
            settledUnits,
            navPerUnit,
            netPayoutAmount,
            partnerPayoutRef,
            destinationBankCode: redemption.destinationBankCodeSnapshot,
            destinationAccountMasked: redemption.destinationAccountMaskedSnapshot,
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
        updated,
        message: `Pencairan terkonfirmasi mitra! Nilai pencairan ${formatRupiah(netPayoutAmount)} ke rekening ${redemption.destinationBankNameSnapshot} (${redemption.destinationAccountMaskedSnapshot}) telah diproses dan portofolio Anda diperbarui.`,
      };
    });

    if (input.action === 'SETTLE_AND_DISBURSE') {
      await createNotification({
        userId: session.user.id,
        targetRole: session.user.accountType,
        sourceFeature: 'TRANSACTION_STATUS',
        eventType: 'payment.redemption.disbursed',
        sourceEntityType: 'redemption_order',
        sourceEntityId: redemption.id,
        classification: 'ESSENTIAL',
        title: `Pencairan ${redemption.referenceCode} selesai`,
        body: `Penjualan kembali ${redemption.productNameSnapshot} telah selesai dicairkan ke rekening tujuan Anda dan portofolio telah diperbarui.`,
        externalSafeBody: 'Pencairan penjualan kembali investasi Anda telah terkonfirmasi.',
        actionPath: buildRedemptionDetailPath(redemption.id),
        idempotencyKey: `redemption-disbursed:${redemption.id}:${session.user.id}`,
      }).catch(() => {});
    }

    const workspace = await buildRedemptionWorkspace(session, {
      focusedRedemptionId: redemption.id,
    });
    const item =
      workspace.focusedRedemption ??
      mapRedemptionOrderItem(txOutcome.updated, workspace.bankDestination.bankAccountId);

    return {
      ok: true,
      redemption: item,
      workspace,
      idempotentHit: false,
      message: txOutcome.message,
    };
  } catch (error) {
    console.error(
      `[payment/redemption] process_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Pemrosesan status penjualan kembali belum dapat diselesaikan saat ini.',
    };
  }
}
