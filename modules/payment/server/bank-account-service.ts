import 'server-only';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { formatKycWibDateTime } from '@/modules/auth/constants/kyc';
import type { AuthenticatedSession } from '@/modules/auth/types/login';
import { ensurePaymentChannelsSeeded } from '@/modules/investment/server/payment-channel-seed';
import { createNotification } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { formatRupiah } from '@/shared/lib/format';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import {
  ORDER_PROCESSING_PATH,
  PAYMENT_ACCOUNT_PATH,
  PB30_AUDIT_ACTIONS,
  PB30_COPY as C,
} from '../constants/bank-account';
import type {
  BankAccountIdInput,
  CheckPaymentStatusInput,
  CreatePaymentInstructionInput,
  RegisterPrimaryBankAccountInput,
  SimulateBankVerificationInput,
  UpdateBankAccountInput,
} from '../schemas/bank-account-schema';
import type {
  BankAccountHandoffOrder,
  BankAccountKycContext,
  BankAccountNameMatchStatus,
  BankAccountStatus,
  BankAccountVerificationStatus,
  BankAccountWorkspaceInitialState,
  LoadPrimaryBankAccountActionResult,
  MutateBankAccountActionResult,
  PaymentChannelCategory,
  PaymentChannelSummary,
  PaymentInstructionActionResult,
  PaymentTransactionStatus,
  PaymentTransactionSummary,
  RegisterBankAccountActionResult,
  UserBankAccountSummary,
} from '../types/bank-account';

export interface BankAccountRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export const BANK_ACCOUNT_AUDIT_ACTIONS = {
  submitted: PB30_AUDIT_ACTIONS.bankSubmitted,
  verified: PB30_AUDIT_ACTIONS.bankVerified,
  updated: PB30_AUDIT_ACTIONS.bankUpdated,
  replaced: PB30_AUDIT_ACTIONS.bankReplaced,
  primarySet: PB30_AUDIT_ACTIONS.bankPrimarySet,
  deleted: PB30_AUDIT_ACTIONS.bankDeleted,
} as const;

const ACTIVE_REDEMPTION_STATUSES = ['SUBMITTED', 'PROCESSING', 'PENDING_INQUIRY', 'NEEDS_REVIEW'];

function isBankEligibleRole(role: string): role is 'employee' | 'individual' {
  return role === 'employee' || role === 'individual';
}

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

function getEncryptionKey(): Buffer {
  const secret =
    process.env.BANK_ENCRYPTION_KEY?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    'orca-bank-account-dev-encryption-key';
  return createHash('sha256').update(`orca:bank:aes256:${secret}`).digest();
}

/** Mengenkripsi nomor rekening menggunakan AES-256-GCM agar tidak tersimpan dalam plaintext bebas. */
function encryptBankAccountNumber(rawNumber: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(rawNumber, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/** Hash SHA-256 deterministik (bankCode:accountNumber) untuk deduplikasi dan snapshot pencairan. */
export function hashBankAccountNumber(bankCode: string, rawNumber: string): string {
  return createHash('sha256')
    .update(`orca:bank:v1:${bankCode.trim().toUpperCase()}:${rawNumber.trim()}`)
    .digest('hex');
}

export function maskBankAccountNumber(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  const tail = digits.slice(-4) || '0000';
  return `••••••${tail}`;
}

/**
 * Normalisasi nama legal untuk pencocokan nama pemilik rekening terhadap nama terverifikasi KYC (PB-27).
 * Menyeragamkan huruf kecil, spasi ganda, dan tanda baca ringan tanpa mengubah substansi nama.
 */
export function normalizeLegalNameForComparison(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,'`-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function isHolderNameMatchingKyc(
  holderName: string,
  kycVerifiedLegalName: string
): boolean {
  const a = normalizeLegalNameForComparison(holderName);
  const b = normalizeLegalNameForComparison(kycVerifiedLegalName);
  if (!a || !b) return false;
  return a === b;
}

function normalizeBankStatus(value: string): BankAccountStatus {
  switch (value) {
    case 'ACTIVE':
    case 'REPLACED':
    case 'REJECTED':
    case 'FAILED':
    case 'INACTIVE':
      return value;
    default:
      return 'PENDING_VERIFICATION';
  }
}

function normalizeVerificationStatus(value: string): BankAccountVerificationStatus {
  switch (value) {
    case 'VERIFIED':
    case 'NAME_MISMATCH':
    case 'FAILED':
    case 'UNCONFIRMED_TIMEOUT':
      return value;
    default:
      return 'PENDING';
  }
}

function normalizeNameMatchStatus(value: string): BankAccountNameMatchStatus {
  if (value === 'MATCHED' || value === 'MISMATCH') return value;
  return 'PENDING';
}

function normalizeChannelCategory(value: string): PaymentChannelCategory {
  switch (value) {
    case 'BANK_TRANSFER':
    case 'QRIS':
    case 'EWALLET':
      return value;
    default:
      return 'VIRTUAL_ACCOUNT';
  }
}

function normalizePaymentStatus(value: string): PaymentTransactionStatus {
  switch (value) {
    case 'INITIATED':
    case 'PENDING':
    case 'CONFIRMED':
    case 'EXPIRED':
    case 'FAILED':
    case 'CANCELED':
    case 'UNCONFIRMED_TIMEOUT':
      return value;
    default:
      return 'PENDING';
  }
}

function generatePaymentRef(prefix: 'PAY' | 'SIM-PAY' | 'BNK'): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}

function buildSimulatedPaymentDestination(
  channelCode: string,
  channelCategory: PaymentChannelCategory,
  orderRef: string
): {
  masked: string;
  displayCode: string;
  instructions: string[];
} {
  const numericTail = randomBytes(4).readUInt32BE(0).toString().padStart(10, '0').slice(-10);
  if (channelCategory === 'QRIS') {
    const qrRef = `QRIS-ORCA-${orderRef.slice(-6)}-${numericTail.slice(-4)}`;
    return {
      masked: `QRIS ••••${numericTail.slice(-4)} (Simulasi)`,
      displayCode: qrRef,
      instructions: [
        'Buka aplikasi perbankan atau e-wallet yang mendukung QRIS.',
        'Pindai kode QR simulasi atau gunakan kode referensi transaksi di atas.',
        'Pastikan nominal sesuai total tagihan sebelum menyelesaikan pembayaran.',
      ],
    };
  }
  if (channelCategory === 'EWALLET') {
    const linkRef = `EWALLET-${channelCode.replace(/_SIM$/, '')}-${numericTail.slice(-6)}`;
    return {
      masked: `E-Wallet ••••${numericTail.slice(-4)} (Simulasi)`,
      displayCode: linkRef,
      instructions: [
        'Konfirmasi pembayaran pada aplikasi e-wallet simulasi yang dipilih.',
        'Pastikan saldo mencukupi sesuai nominal pesanan RDPU Anda.',
        'Setelah selesai, klik "Periksa Status Pembayaran" untuk menerima konfirmasi penyedia.',
      ],
    };
  }
  const vaPrefix = channelCode.includes('MANDIRI') ? '8902' : '8801';
  const rawVa = `${vaPrefix}${numericTail}`;
  const formattedVa = rawVa.replace(/(\d{4})(?=\d)/g, '$1 ');
  return {
    masked: `VA ••••${rawVa.slice(-4)} (Simulasi)`,
    displayCode: formattedVa,
    instructions: [
      'Masuk ke mobile banking, internet banking, atau ATM bank terkait.',
      'Pilih menu Transfer Virtual Account dan masukkan nomor VA simulasi di atas.',
      'Periksa nama penerima (Mitra Pembayaran Berwenang) dan nominal tagihan, lalu konfirmasi.',
    ],
  };
}

function parseInstructionSummary(raw: string | null | undefined): {
  paymentCodeDisplay: string | null;
  instructions: string[];
} {
  if (!raw) return { paymentCodeDisplay: null, instructions: [] };
  try {
    const parsed = JSON.parse(raw) as {
      paymentCodeDisplay?: unknown;
      instructions?: unknown;
    };
    return {
      paymentCodeDisplay:
        typeof parsed.paymentCodeDisplay === 'string' ? parsed.paymentCodeDisplay : null,
      instructions: Array.isArray(parsed.instructions)
        ? parsed.instructions.filter((item): item is string => typeof item === 'string')
        : [],
    };
  } catch {
    return { paymentCodeDisplay: null, instructions: [] };
  }
}

function mapPaymentTransaction(row: {
  id: string;
  referenceCode: string;
  orderId: string;
  channelCodeSnapshot: string;
  channelNameSnapshot: string;
  channelCategorySnapshot: string;
  providerName: string;
  externalPaymentRef: string | null;
  amount: Prisma.Decimal;
  adminFee: Prisma.Decimal | null;
  totalPayableAmount: Prisma.Decimal;
  paymentDestinationMasked: string | null;
  instructionSummaryJson: string | null;
  status: string;
  rawProviderStatus: string | null;
  isSimulated: boolean;
  expiresAt: Date | null;
  paidAt: Date | null;
  confirmedAt: Date | null;
  safeErrorSummary: string | null;
  createdAt: Date;
}): PaymentTransactionSummary {
  const parsed = parseInstructionSummary(row.instructionSummaryJson);
  const now = new Date();
  let status = normalizePaymentStatus(row.status);
  if (
    (status === 'INITIATED' || status === 'PENDING') &&
    row.expiresAt &&
    row.expiresAt.getTime() < now.getTime()
  ) {
    status = 'EXPIRED';
  }

  return {
    id: row.id,
    referenceCode: row.referenceCode,
    orderId: row.orderId,
    channelCode: row.channelCodeSnapshot,
    channelName: row.channelNameSnapshot,
    channelCategory: normalizeChannelCategory(row.channelCategorySnapshot),
    providerName: row.providerName,
    externalPaymentRef: row.externalPaymentRef,
    amountIdr: Math.round(decimalToNumber(row.amount) ?? 0),
    adminFeeIdr: Math.round(decimalToNumber(row.adminFee) ?? 0),
    totalPayableAmountIdr: Math.round(decimalToNumber(row.totalPayableAmount) ?? 0),
    paymentDestinationMasked: row.paymentDestinationMasked,
    paymentCodeDisplay: parsed.paymentCodeDisplay ?? row.paymentDestinationMasked,
    instructions: parsed.instructions,
    status,
    rawProviderStatus: row.rawProviderStatus,
    isSimulated: row.isSimulated,
    expiresAtIso: row.expiresAt ? row.expiresAt.toISOString() : null,
    expiresAtLabel: row.expiresAt ? formatKycWibDateTime(row.expiresAt) : null,
    paidAtIso: row.paidAt ? row.paidAt.toISOString() : null,
    confirmedAtIso: row.confirmedAt ? row.confirmedAt.toISOString() : null,
    confirmedAtLabel: row.confirmedAt ? formatKycWibDateTime(row.confirmedAt) : null,
    safeErrorSummary: row.safeErrorSummary,
    createdAtIso: row.createdAt.toISOString(),
  };
}

function mapHandoffOrder(row: {
  id: string;
  referenceCode: string;
  productCodeSnapshot: string;
  productNameSnapshot: string;
  orderAmount: Prisma.Decimal;
  orderStatus: string;
  fundingStatus: string;
  partnerProcessingStatus: string;
  allocationStatus: string;
  productRulesSnapshotJson: string | null;
  createdAt: Date;
  partner: { name: string };
  paymentTransactions: Array<{
    id: string;
    referenceCode: string;
    orderId: string;
    channelCodeSnapshot: string;
    channelNameSnapshot: string;
    channelCategorySnapshot: string;
    providerName: string;
    externalPaymentRef: string | null;
    amount: Prisma.Decimal;
    adminFee: Prisma.Decimal | null;
    totalPayableAmount: Prisma.Decimal;
    paymentDestinationMasked: string | null;
    instructionSummaryJson: string | null;
    status: string;
    rawProviderStatus: string | null;
    isSimulated: boolean;
    expiresAt: Date | null;
    paidAt: Date | null;
    confirmedAt: Date | null;
    safeErrorSummary: string | null;
    createdAt: Date;
  }>;
}): BankAccountHandoffOrder {
  let preferredCode: string | null = null;
  let preferredName: string | null = null;
  if (row.productRulesSnapshotJson) {
    try {
      const parsed = JSON.parse(row.productRulesSnapshotJson) as {
        preferredPaymentChannelCode?: unknown;
        preferredPaymentChannelName?: unknown;
      };
      if (typeof parsed.preferredPaymentChannelCode === 'string') {
        preferredCode = parsed.preferredPaymentChannelCode;
      }
      if (typeof parsed.preferredPaymentChannelName === 'string') {
        preferredName = parsed.preferredPaymentChannelName;
      }
    } catch {
      // Abaikan JSON tidak valid
    }
  }

  return {
    id: row.id,
    referenceCode: row.referenceCode,
    productCode: row.productCodeSnapshot,
    productName: row.productNameSnapshot,
    partnerName: row.partner.name,
    orderAmountIdr: Math.round(decimalToNumber(row.orderAmount) ?? 0),
    orderStatus: row.orderStatus,
    fundingStatus: row.fundingStatus,
    partnerProcessingStatus: row.partnerProcessingStatus,
    allocationStatus: row.allocationStatus,
    preferredPaymentChannelCode: preferredCode,
    preferredPaymentChannelName: preferredName,
    createdAtLabel: formatKycWibDateTime(row.createdAt),
    latestPayment: row.paymentTransactions[0]
      ? mapPaymentTransaction(row.paymentTransactions[0])
      : null,
  };
}

async function fetchUserBankAccountsWithMeta(userId: string): Promise<{
  accounts: UserBankAccountSummary[];
  primaryAccount: UserBankAccountSummary | null;
  activeRedemptionCount: number;
}> {
  const [rows, redemptionCounts] = await Promise.all([
    prisma.userBankAccount.findMany({
      where: { userId, status: { not: 'INACTIVE' } },
      orderBy: [{ isPrimary: 'desc' }, { updatedAt: 'desc' }, { createdAt: 'desc' }],
      take: 20,
    }),
    prisma.redemptionOrder.findMany({
      where: { userId },
      select: { bankAccountId: true, redemptionStatus: true },
    }),
  ]);

  const activeByBank = new Set<string>();
  const historicalByBank = new Set<string>();
  let activeRedemptionCount = 0;

  for (const r of redemptionCounts) {
    historicalByBank.add(r.bankAccountId);
    if (ACTIVE_REDEMPTION_STATUSES.includes(r.redemptionStatus)) {
      activeByBank.add(r.bankAccountId);
      activeRedemptionCount += 1;
    }
  }

  const accounts: UserBankAccountSummary[] = rows.map((row) => ({
    id: row.id,
    bankCode: row.bankCode,
    bankName: row.bankName,
    accountNumberMasked: row.accountNumberMasked,
    accountHolderName: row.accountHolderName,
    verifiedHolderName: row.verifiedHolderName,
    isPrimary: row.isPrimary,
    status: normalizeBankStatus(row.status),
    verificationStatus: normalizeVerificationStatus(row.verificationStatus),
    nameMatchStatus: normalizeNameMatchStatus(row.nameMatchStatus),
    rejectionReasonSafe: row.rejectionReasonSafe,
    isSimulated: row.isSimulated,
    hasActiveRedemption: activeByBank.has(row.id),
    hasHistoricalRedemption: historicalByBank.has(row.id),
    verifiedAtIso: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    activatedAtIso: row.activatedAt ? row.activatedAt.toISOString() : null,
    createdAtIso: row.createdAt.toISOString(),
  }));

  const primaryAccount =
    accounts.find(
      (acc) =>
        acc.isPrimary &&
        acc.status === 'ACTIVE' &&
        acc.verificationStatus === 'VERIFIED' &&
        acc.nameMatchStatus === 'MATCHED'
    ) ?? null;

  return { accounts, primaryAccount, activeRedemptionCount };
}

async function resolveUserKycContext(
  userId: string,
  fallbackFullName: string
): Promise<{
  context: BankAccountKycContext;
  latestKycId: string | null;
  referenceLegalName: string | null;
}> {
  const latestKyc = await prisma.kycVerification.findFirst({
    where: { userId, isLatest: true },
    orderBy: { createdAt: 'desc' },
    select: { id: true, status: true, verifiedLegalName: true },
  });

  const isKycApproved = latestKyc?.status === 'APPROVED';
  const verifiedLegalName = isKycApproved
    ? (latestKyc?.verifiedLegalName?.trim() || fallbackFullName.trim())
    : null;

  return {
    context: {
      isKycApproved,
      verifiedLegalName,
      kycStatus: latestKyc?.status ?? 'NOT_STARTED',
    },
    latestKycId: isKycApproved ? (latestKyc?.id ?? null) : null,
    referenceLegalName: verifiedLegalName,
  };
}

/**
 * Memuat rekening bank utama aktif & riwayat rekening bank pengguna (PB-30).
 */
export async function getPrimaryBankAccountBySession(
  session: AuthenticatedSession
): Promise<LoadPrimaryBankAccountActionResult> {
  if (!isBankEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message:
        'Pengaturan rekening bank utama hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  try {
    const [bankMeta, kycInfo] = await Promise.all([
      fetchUserBankAccountsWithMeta(session.user.id),
      resolveUserKycContext(session.user.id, session.user.fullName),
    ]);

    return {
      ok: true,
      primaryAccount: bankMeta.primaryAccount,
      accounts: bankMeta.accounts,
      kycContext: kycInfo.context,
      activeRedemptionCount: bankMeta.activeRedemptionCount,
    };
  } catch (error) {
    console.error(
      `[payment/bank-account] load_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: 'Informasi rekening bank belum dapat dimuat saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * Memuat workspace halaman /pembayaran-rekening (PB-30):
 * - Tab Pembayaran: order menunggu pembayaran + kanal pembayaran aktif + instruksi pembayaran terakhir
 * - Tab Rekening Utama: rekening utama aktif, daftar rekening tersimpan (CRUD), konteks KYC & redemption berjalan.
 */
export async function getBankAccountWorkspaceBySession(
  session: AuthenticatedSession,
  options?: {
    orderId?: string | null;
    orderRef?: string | null;
    tab?: string | null;
  }
): Promise<BankAccountWorkspaceInitialState> {
  const sessionSummary = {
    id: session.user.id,
    fullName: session.user.fullName,
    email: session.user.email,
    accountType: session.user.accountType,
  };

  if (!isBankEligibleRole(session.user.accountType)) {
    return {
      kind: 'role_not_allowed',
      sessionUser: sessionSummary,
      message:
        'Pengelolaan metode pembayaran dan rekening bank utama hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  try {
    await ensurePaymentChannelsSeeded(prisma);

    const [bankMeta, kycInfo, rawChannels, rawOrders] = await Promise.all([
      fetchUserBankAccountsWithMeta(session.user.id),
      resolveUserKycContext(session.user.id, session.user.fullName),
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
        take: 15,
        include: {
          partner: { select: { name: true } },
          paymentTransactions: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      }),
    ]);

    const paymentChannels: PaymentChannelSummary[] = rawChannels.map((ch) => ({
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

    const mappedOrders = rawOrders.map(mapHandoffOrder);
    let handoffOrder: BankAccountHandoffOrder | null = null;

    if (options?.orderId?.trim()) {
      handoffOrder = mappedOrders.find((o) => o.id === options.orderId?.trim()) ?? null;
      if (!handoffOrder) {
        const directOrder = await prisma.investmentOrder.findFirst({
          where: { id: options.orderId.trim(), userId: session.user.id },
          include: {
            partner: { select: { name: true } },
            paymentTransactions: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        });
        if (directOrder) {
          handoffOrder = mapHandoffOrder(directOrder);
        }
      }
    } else if (options?.orderRef?.trim()) {
      handoffOrder =
        mappedOrders.find((o) => o.referenceCode === options.orderRef?.trim()) ?? null;
    }

    if (!handoffOrder) {
      handoffOrder =
        mappedOrders.find(
          (o) => o.orderStatus === 'PENDING_PAYMENT' || o.orderStatus === 'FUNDING_CONFIRMED'
        ) ??
        mappedOrders[0] ??
        null;
    }

    const payableOrders = mappedOrders.filter(
      (o) =>
        o.orderStatus === 'PENDING_PAYMENT' ||
        o.orderStatus === 'FUNDING_CONFIRMED' ||
        o.orderStatus === 'PROCESSING' ||
        (handoffOrder && o.id === handoffOrder.id)
    );

    const requestedTab = options?.tab?.toLowerCase();
    const initialTab: 'payment' | 'bank' =
      requestedTab === 'bank' || requestedTab === 'rekening'
        ? 'bank'
        : requestedTab === 'payment' || requestedTab === 'pembayaran' || options?.orderId || options?.orderRef
          ? 'payment'
          : payableOrders.length > 0
            ? 'payment'
            : 'bank';

    return {
      kind: 'ready',
      data: {
        sessionUser: sessionSummary,
        kycContext: kycInfo.context,
        primaryAccount: bankMeta.primaryAccount,
        accounts: bankMeta.accounts,
        activeRedemptionCount: bankMeta.activeRedemptionCount,
        paymentChannels,
        payableOrders,
        handoffOrder,
        initialTab,
      },
    };
  } catch (error) {
    console.error(
      `[payment/bank-account] workspace_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      kind: 'load_failed',
      sessionUser: sessionSummary,
      message: 'Halaman pembayaran dan rekening bank utama belum dapat dimuat saat ini.',
    };
  }
}

/**
 * CREATE (PB-30): Mendaftarkan rekening bank baru milik pengguna dengan validasi nama pemilik sesuai KYC.
 * - Wajib memiliki KYC APPROVED (PB-27) dan nama pemilik rekening harus cocok dengan nama terverifikasi KYC (A9).
 * - Jika cocok & mode prototipe aktif: langsung VERIFIED; bila setAsPrimary=true, menjadi satu-satunya rekening utama aktif secara atomik.
 * - Jika cocok & mode prototipe nonaktif: disimpan dengan status PENDING_VERIFICATION (A10).
 */
export async function registerPrimaryBankAccountBySession(
  session: AuthenticatedSession,
  input: RegisterPrimaryBankAccountInput,
  meta: BankAccountRequestMeta = {}
): Promise<RegisterBankAccountActionResult> {
  if (!isBankEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message:
        'Pendaftaran rekening bank utama hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  const now = new Date();
  const isPrototype = isPrototypeModeEnabled();
  const accountNumberHash = hashBankAccountNumber(input.bankCode, input.accountNumber);
  const accountNumberMasked = maskBankAccountNumber(input.accountNumber);
  const accountNumberEncrypted = encryptBankAccountNumber(input.accountNumber);
  const holderNameClean = input.accountHolderName.trim();
  const shouldActivateAsPrimary = input.setAsPrimary !== false;

  try {
    const [kycInfo, existingSameAccount, currentPrimary, activeRedemptions] = await Promise.all([
      resolveUserKycContext(session.user.id, session.user.fullName),
      prisma.userBankAccount.findFirst({
        where: {
          userId: session.user.id,
          accountNumberHash,
          status: { in: ['ACTIVE', 'PENDING_VERIFICATION', 'REPLACED'] },
        },
        select: { id: true, isPrimary: true, status: true },
      }),
      prisma.userBankAccount.findFirst({
        where: {
          userId: session.user.id,
          isPrimary: true,
          status: 'ACTIVE',
        },
        select: { id: true, accountNumberHash: true },
      }),
      prisma.redemptionOrder.count({
        where: {
          userId: session.user.id,
          redemptionStatus: { in: ACTIVE_REDEMPTION_STATUSES },
        },
      }),
    ]);

    // Validasi prasyarat KYC terverifikasi (PB-27)
    if (!kycInfo.context.isKycApproved || !kycInfo.referenceLegalName) {
      return {
        ok: false,
        code: 'KYC_NOT_VERIFIED',
        message: C.kycRequiredMessage,
      };
    }

    // Validasi kecocokan nama pemilik rekening dengan nama terverifikasi KYC (PB-30 AC-7 & UF30 A9)
    const isNameMatched = isHolderNameMatchingKyc(holderNameClean, kycInfo.referenceLegalName);
    if (!isNameMatched) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: session.user.id,
        actorRole: session.user.accountType,
        action: PB30_AUDIT_ACTIONS.bankNameMismatch,
        entityType: 'user_bank_account',
        entityId: session.user.id,
        eventCategory: 'SECURITY',
        outcome: 'DENIED',
        severity: 'WARNING',
        denialReason: 'BANK_HOLDER_NAME_KYC_MISMATCH',
        metadata: {
          bankCode: input.bankCode,
          accountNumberMasked,
        },
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
      }).catch(() => {});

      return {
        ok: false,
        code: 'NAME_MISMATCH',
        message: `${C.nameMismatchMessage} Nama terverifikasi KYC: "${kycInfo.referenceLegalName}".`,
        fieldErrors: {
          accountHolderName: `Nama harus sesuai identitas KYC Anda (${kycInfo.referenceLegalName}).`,
        },
      };
    }

    if (existingSameAccount && existingSameAccount.status === 'ACTIVE' && existingSameAccount.isPrimary) {
      return {
        ok: false,
        code: 'DUPLICATE_ACTIVE_ACCOUNT',
        message: 'Rekening bank tersebut sudah terdaftar sebagai rekening bank utama aktif Anda.',
        fieldErrors: {
          accountNumber: 'Nomor rekening ini sudah aktif sebagai rekening utama Anda.',
        },
      };
    }

    const verificationRef = generatePaymentRef('BNK');
    const activateNow = isPrototype && (shouldActivateAsPrimary || !currentPrimary);

    const result = await prisma.$transaction(async (tx) => {
      let replacedPreviousAccountId: string | null = null;

      if (activateNow && currentPrimary) {
        await tx.userBankAccount.update({
          where: { id: currentPrimary.id },
          data: {
            activePrimaryUserId: null,
            isPrimary: false,
            status: 'REPLACED',
            deactivatedAt: now,
          },
        });
        replacedPreviousAccountId = currentPrimary.id;
      }

      const created = await tx.userBankAccount.create({
        data: {
          userId: session.user.id,
          activePrimaryUserId: activateNow ? session.user.id : null,
          kycVerificationId: kycInfo.latestKycId,
          bankCode: input.bankCode,
          bankName: input.bankName,
          accountNumberEncrypted,
          accountNumberHash,
          accountNumberMasked,
          accountHolderName: holderNameClean,
          verifiedHolderName: isPrototype ? kycInfo.referenceLegalName : null,
          isPrimary: activateNow,
          status: activateNow
            ? 'ACTIVE'
            : isPrototype
              ? 'REPLACED'
              : 'PENDING_VERIFICATION',
          verificationStatus: isPrototype ? 'VERIFIED' : 'PENDING',
          nameMatchStatus: isPrototype ? 'MATCHED' : 'PENDING',
          verificationProvider: isPrototype
            ? 'ORCA_BANK_PROTOTYPE_VERIFIER'
            : 'ORCA_BANK_VERIFICATION_PROVIDER',
          verificationRef,
          isSimulated: true,
          verifiedAt: isPrototype ? now : null,
          activatedAt: activateNow ? now : null,
        },
      });

      if (replacedPreviousAccountId) {
        await tx.userBankAccount.update({
          where: { id: replacedPreviousAccountId },
          data: { replacedByAccountId: created.id },
        });
      }

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: activateNow
            ? replacedPreviousAccountId
              ? PB30_AUDIT_ACTIONS.bankReplaced
              : PB30_AUDIT_ACTIONS.bankVerified
            : PB30_AUDIT_ACTIONS.bankSubmitted,
          entityType: 'user_bank_account',
          entityId: created.id,
          eventCategory: 'SECURITY',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            bankCode: created.bankCode,
            bankName: created.bankName,
            accountNumberMasked: created.accountNumberMasked,
            status: created.status,
            verificationStatus: created.verificationStatus,
            nameMatchStatus: created.nameMatchStatus,
            isPrimary: created.isPrimary,
            replacedPreviousAccountId,
            activeRedemptionsSnapshotPreserved: activeRedemptions > 0,
            ...(isPrototype
              ? {
                  note: PROTOTYPE_AUTO_VERIFIED_NOTE,
                  prototypeAutoVerified: true,
                }
              : {}),
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return { created, replacedPreviousAccountId };
    });

    await createNotification({
      userId: session.user.id,
      targetRole: session.user.accountType,
      sourceFeature: 'AUTH_SECURITY',
      eventType: activateNow ? 'payment.bank_account.verified' : 'payment.bank_account.submitted',
      sourceEntityType: 'user_bank_account',
      sourceEntityId: result.created.id,
      classification: 'ESSENTIAL',
      title: activateNow
        ? result.replacedPreviousAccountId
          ? 'Rekening bank utama berhasil diganti'
          : 'Rekening bank utama berhasil diverifikasi'
        : 'Rekening bank tersimpan dan menunggu verifikasi',
      body: activateNow
        ? `Rekening ${result.created.bankName} (${result.created.accountNumberMasked}) telah aktif sebagai rekening bank utama pencairan Anda.`
        : `Pengajuan rekening ${result.created.bankName} (${result.created.accountNumberMasked}) telah diterima.`,
      externalSafeBody: activateNow
        ? 'Rekening bank utama akun Orca Anda telah diperbarui dan aktif.'
        : 'Pengajuan rekening bank akun Orca Anda telah dicatat.',
      actionPath: `${PAYMENT_ACCOUNT_PATH}?tab=bank`,
      idempotencyKey: `bank-account:${result.created.id}:${session.user.id}`,
    }).catch(() => {});

    const bankMeta = await fetchUserBankAccountsWithMeta(session.user.id);
    const mapped =
      bankMeta.accounts.find((a) => a.id === result.created.id) ?? bankMeta.accounts[0];
    const activeRedemptionNotice =
      result.replacedPreviousAccountId && activeRedemptions > 0
        ? C.activeRedemptionSnapshotInfo
        : null;

    return {
      ok: true,
      bankAccount: mapped,
      accounts: bankMeta.accounts,
      primaryAccount: bankMeta.primaryAccount,
      replacedPreviousAccountId: result.replacedPreviousAccountId,
      activeRedemptionNotice,
      message: activateNow
        ? result.replacedPreviousAccountId
          ? `Rekening utama berhasil diganti ke ${result.created.bankName} (${result.created.accountNumberMasked}). ${C.auditRecordedToast}`
          : `Rekening ${result.created.bankName} (${result.created.accountNumberMasked}) berhasil diverifikasi dan aktif sebagai rekening utama Anda.`
        : isPrototype
          ? `Rekening ${result.created.bankName} (${result.created.accountNumberMasked}) berhasil diverifikasi dan disimpan dalam daftar rekening Anda.`
          : `Pengajuan rekening ${result.created.bankName} (${result.created.accountNumberMasked}) menunggu verifikasi sebelum dapat dijadikan rekening utama.`,
    };
  } catch (error) {
    console.error(
      `[payment/bank-account] register_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Pengajuan rekening bank belum dapat disimpan saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * UPDATE (PB-30): Memperbarui data rekening bank milik pengguna dengan validasi kepemilikan & nama KYC.
 */
export async function updateBankAccountBySession(
  session: AuthenticatedSession,
  input: UpdateBankAccountInput,
  meta: BankAccountRequestMeta = {}
): Promise<MutateBankAccountActionResult> {
  if (!isBankEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: 'Pengelolaan rekening bank hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  try {
    const [target, kycInfo, activeRedemptions] = await Promise.all([
      prisma.userBankAccount.findUnique({
        where: { id: input.accountId },
      }),
      resolveUserKycContext(session.user.id, session.user.fullName),
      prisma.redemptionOrder.count({
        where: {
          userId: session.user.id,
          bankAccountId: input.accountId,
          redemptionStatus: { in: ACTIVE_REDEMPTION_STATUSES },
        },
      }),
    ]);

    if (!target || target.status === 'INACTIVE') {
      return { ok: false, code: 'NOT_FOUND', message: 'Data rekening bank tidak ditemukan.' };
    }

    if (target.userId !== session.user.id) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: target.userId,
        actorRole: session.user.accountType,
        action: PB30_AUDIT_ACTIONS.accessDenied,
        entityType: 'user_bank_account',
        entityId: target.id,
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
        message: 'Anda tidak memiliki akses ke data rekening ini.',
      };
    }

    if (!kycInfo.context.isKycApproved || !kycInfo.referenceLegalName) {
      return { ok: false, code: 'KYC_NOT_VERIFIED', message: C.kycRequiredMessage };
    }

    if (activeRedemptions > 0 && target.isPrimary) {
      return {
        ok: false,
        code: 'INVALID_STATE',
        message:
          'Rekening ini sedang terikat pada permintaan pencairan yang berjalan. Daftarkan rekening baru lalu gunakan fitur Ganti Rekening Utama agar snapshot pencairan tetap terjaga.',
      };
    }

    const holderNameClean = input.accountHolderName.trim();
    if (!isHolderNameMatchingKyc(holderNameClean, kycInfo.referenceLegalName)) {
      return {
        ok: false,
        code: 'NAME_MISMATCH',
        message: `${C.nameMismatchMessage} Nama terverifikasi KYC: "${kycInfo.referenceLegalName}".`,
        fieldErrors: {
          accountHolderName: `Nama harus sesuai identitas KYC Anda (${kycInfo.referenceLegalName}).`,
        },
      };
    }

    const now = new Date();
    const isPrototype = isPrototypeModeEnabled();
    const accountNumberHash = hashBankAccountNumber(input.bankCode, input.accountNumber);
    const accountNumberMasked = maskBankAccountNumber(input.accountNumber);
    const accountNumberEncrypted = encryptBankAccountNumber(input.accountNumber);

    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.userBankAccount.update({
        where: { id: target.id },
        data: {
          bankCode: input.bankCode,
          bankName: input.bankName,
          accountNumberEncrypted,
          accountNumberHash,
          accountNumberMasked,
          accountHolderName: holderNameClean,
          verifiedHolderName: isPrototype ? kycInfo.referenceLegalName : null,
          kycVerificationId: kycInfo.latestKycId,
          verificationStatus: isPrototype ? 'VERIFIED' : 'PENDING',
          nameMatchStatus: isPrototype ? 'MATCHED' : 'PENDING',
          status: target.isPrimary
            ? isPrototype
              ? 'ACTIVE'
              : 'PENDING_VERIFICATION'
            : isPrototype
              ? 'REPLACED'
              : 'PENDING_VERIFICATION',
          activePrimaryUserId: target.isPrimary && isPrototype ? session.user.id : null,
          isPrimary: target.isPrimary && isPrototype,
          rejectionReasonSafe: null,
          verifiedAt: isPrototype ? now : null,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: PB30_AUDIT_ACTIONS.bankUpdated,
          entityType: 'user_bank_account',
          entityId: row.id,
          eventCategory: 'SECURITY',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            bankCode: row.bankCode,
            bankName: row.bankName,
            accountNumberMasked: row.accountNumberMasked,
            verificationStatus: row.verificationStatus,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return row;
    });

    const bankMeta = await fetchUserBankAccountsWithMeta(session.user.id);
    return {
      ok: true,
      bankAccount: bankMeta.accounts.find((a) => a.id === updated.id) ?? null,
      accounts: bankMeta.accounts,
      primaryAccount: bankMeta.primaryAccount,
      activeRedemptionNotice: null,
      message: `Data rekening ${updated.bankName} (${updated.accountNumberMasked}) berhasil diperbarui.`,
    };
  } catch (error) {
    console.error(
      `[payment/bank-account] update_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Perubahan data rekening belum dapat disimpan saat ini.',
    };
  }
}

/**
 * SET PRIMARY (PB-30): Menetapkan salah satu rekening terverifikasi milik pengguna sebagai
 * satu-satunya rekening utama aktif secara atomik, sambil mempertahankan snapshot redemption berjalan.
 */
export async function setPrimaryBankAccountBySession(
  session: AuthenticatedSession,
  input: BankAccountIdInput,
  meta: BankAccountRequestMeta = {}
): Promise<MutateBankAccountActionResult> {
  if (!isBankEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: 'Pengelolaan rekening bank hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  try {
    const [target, currentPrimary, activeRedemptions] = await Promise.all([
      prisma.userBankAccount.findUnique({ where: { id: input.accountId } }),
      prisma.userBankAccount.findFirst({
        where: { userId: session.user.id, isPrimary: true, status: 'ACTIVE' },
      }),
      prisma.redemptionOrder.count({
        where: {
          userId: session.user.id,
          redemptionStatus: { in: ACTIVE_REDEMPTION_STATUSES },
        },
      }),
    ]);

    if (!target || target.status === 'INACTIVE') {
      return { ok: false, code: 'NOT_FOUND', message: 'Rekening bank tidak ditemukan.' };
    }

    if (target.userId !== session.user.id) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: target.userId,
        actorRole: session.user.accountType,
        action: PB30_AUDIT_ACTIONS.accessDenied,
        entityType: 'user_bank_account',
        entityId: target.id,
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
        message: 'Anda tidak memiliki akses ke data rekening ini.',
      };
    }

    if (target.verificationStatus !== 'VERIFIED' || target.nameMatchStatus !== 'MATCHED') {
      return {
        ok: false,
        code: 'INVALID_STATE',
        message:
          'Rekening belum terverifikasi atau nama belum cocok dengan KYC sehingga belum dapat dijadikan rekening utama.',
      };
    }

    if (target.isPrimary && target.status === 'ACTIVE') {
      const bankMeta = await fetchUserBankAccountsWithMeta(session.user.id);
      return {
        ok: true,
        bankAccount: bankMeta.accounts.find((a) => a.id === target.id) ?? null,
        accounts: bankMeta.accounts,
        primaryAccount: bankMeta.primaryAccount,
        activeRedemptionNotice: null,
        message: 'Rekening ini sudah aktif sebagai rekening bank utama Anda.',
      };
    }

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      if (currentPrimary && currentPrimary.id !== target.id) {
        await tx.userBankAccount.update({
          where: { id: currentPrimary.id },
          data: {
            activePrimaryUserId: null,
            isPrimary: false,
            status: 'REPLACED',
            replacedByAccountId: target.id,
            deactivatedAt: now,
          },
        });
      }

      await tx.userBankAccount.update({
        where: { id: target.id },
        data: {
          activePrimaryUserId: session.user.id,
          isPrimary: true,
          status: 'ACTIVE',
          activatedAt: now,
          deactivatedAt: null,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: PB30_AUDIT_ACTIONS.bankPrimarySet,
          entityType: 'user_bank_account',
          entityId: target.id,
          eventCategory: 'SECURITY',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            bankCode: target.bankCode,
            bankName: target.bankName,
            accountNumberMasked: target.accountNumberMasked,
            previousPrimaryAccountId: currentPrimary?.id ?? null,
            activeRedemptionsSnapshotPreserved: activeRedemptions > 0,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );
    });

    const bankMeta = await fetchUserBankAccountsWithMeta(session.user.id);
    return {
      ok: true,
      bankAccount: bankMeta.accounts.find((a) => a.id === target.id) ?? null,
      accounts: bankMeta.accounts,
      primaryAccount: bankMeta.primaryAccount,
      activeRedemptionNotice: activeRedemptions > 0 ? C.activeRedemptionSnapshotInfo : null,
      message: `Rekening ${target.bankName} (${target.accountNumberMasked}) kini aktif sebagai rekening bank utama Anda. ${C.auditRecordedToast}`,
    };
  } catch (error) {
    console.error(
      `[payment/bank-account] set_primary_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Penetapan rekening utama belum berhasil. Rekening utama lama Anda tetap aktif.',
    };
  }
}

/**
 * DELETE / DEACTIVATE (PB-30): Menghapus rekening non-aktif atau menonaktifkan rekening milik pengguna.
 * Melindungi rekening yang sedang terikat pada permintaan redemption aktif.
 */
export async function deleteBankAccountBySession(
  session: AuthenticatedSession,
  input: BankAccountIdInput,
  meta: BankAccountRequestMeta = {}
): Promise<MutateBankAccountActionResult> {
  if (!isBankEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: 'Pengelolaan rekening bank hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  try {
    const [target, redemptionTotal, activeRedemptions] = await Promise.all([
      prisma.userBankAccount.findUnique({ where: { id: input.accountId } }),
      prisma.redemptionOrder.count({ where: { bankAccountId: input.accountId } }),
      prisma.redemptionOrder.count({
        where: {
          bankAccountId: input.accountId,
          redemptionStatus: { in: ACTIVE_REDEMPTION_STATUSES },
        },
      }),
    ]);

    if (!target || target.status === 'INACTIVE') {
      return { ok: false, code: 'NOT_FOUND', message: 'Rekening bank tidak ditemukan.' };
    }

    if (target.userId !== session.user.id) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: target.userId,
        actorRole: session.user.accountType,
        action: PB30_AUDIT_ACTIONS.accessDenied,
        entityType: 'user_bank_account',
        entityId: target.id,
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
        message: 'Anda tidak memiliki akses ke data rekening ini.',
      };
    }

    if (activeRedemptions > 0) {
      return {
        ok: false,
        code: 'INVALID_STATE',
        message:
          'Rekening ini tidak dapat dihapus karena sedang digunakan sebagai tujuan pencairan pada permintaan penjualan kembali yang berjalan.',
      };
    }

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      if (redemptionTotal > 0) {
        await tx.userBankAccount.update({
          where: { id: target.id },
          data: {
            activePrimaryUserId: null,
            isPrimary: false,
            status: 'INACTIVE',
            deactivatedAt: now,
          },
        });
      } else {
        await tx.userBankAccount.delete({
          where: { id: target.id },
        });
      }

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: PB30_AUDIT_ACTIONS.bankDeleted,
          entityType: 'user_bank_account',
          entityId: target.id,
          eventCategory: 'SECURITY',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            bankCode: target.bankCode,
            bankName: target.bankName,
            accountNumberMasked: target.accountNumberMasked,
            wasPrimary: target.isPrimary,
            softDeactivated: redemptionTotal > 0,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );
    });

    const bankMeta = await fetchUserBankAccountsWithMeta(session.user.id);
    return {
      ok: true,
      bankAccount: null,
      accounts: bankMeta.accounts,
      primaryAccount: bankMeta.primaryAccount,
      activeRedemptionNotice: null,
      message: `Rekening ${target.bankName} (${target.accountNumberMasked}) berhasil dihapus dari daftar rekening Anda.`,
    };
  } catch (error) {
    console.error(
      `[payment/bank-account] delete_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Penghapusan rekening bank belum dapat diproses saat ini.',
    };
  }
}

/**
 * SIMULATE VERIFICATION (PB-30): Mensimulasikan hasil layanan verifikasi rekening
 * bagi rekening berstatus PENDING_VERIFICATION (mendukung VERIFIED, NAME_MISMATCH, FAILED, UNCONFIRMED_TIMEOUT).
 */
export async function simulateBankAccountVerificationBySession(
  session: AuthenticatedSession,
  input: SimulateBankVerificationInput,
  meta: BankAccountRequestMeta = {}
): Promise<MutateBankAccountActionResult> {
  if (!isBankEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: 'Pengelolaan rekening bank hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  try {
    const [target, kycInfo, currentPrimary] = await Promise.all([
      prisma.userBankAccount.findUnique({ where: { id: input.accountId } }),
      resolveUserKycContext(session.user.id, session.user.fullName),
      prisma.userBankAccount.findFirst({
        where: { userId: session.user.id, isPrimary: true, status: 'ACTIVE' },
      }),
    ]);

    if (!target || target.status === 'INACTIVE') {
      return { ok: false, code: 'NOT_FOUND', message: 'Rekening bank tidak ditemukan.' };
    }
    if (target.userId !== session.user.id) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: 'Anda tidak memiliki akses ke data rekening ini.',
      };
    }

    const now = new Date();
    const activateNow = input.outcome === 'VERIFIED' && (input.activateAsPrimary || !currentPrimary);

    await prisma.$transaction(async (tx) => {
      if (activateNow && currentPrimary && currentPrimary.id !== target.id) {
        await tx.userBankAccount.update({
          where: { id: currentPrimary.id },
          data: {
            activePrimaryUserId: null,
            isPrimary: false,
            status: 'REPLACED',
            replacedByAccountId: target.id,
            deactivatedAt: now,
          },
        });
      }

      if (input.outcome === 'VERIFIED') {
        await tx.userBankAccount.update({
          where: { id: target.id },
          data: {
            activePrimaryUserId: activateNow ? session.user.id : null,
            isPrimary: activateNow,
            status: activateNow ? 'ACTIVE' : 'REPLACED',
            verificationStatus: 'VERIFIED',
            nameMatchStatus: 'MATCHED',
            verifiedHolderName: kycInfo.referenceLegalName ?? target.accountHolderName,
            rejectionReasonSafe: null,
            verifiedAt: now,
            activatedAt: activateNow ? now : target.activatedAt,
          },
        });
      } else if (input.outcome === 'NAME_MISMATCH') {
        await tx.userBankAccount.update({
          where: { id: target.id },
          data: {
            activePrimaryUserId: null,
            isPrimary: false,
            status: 'REJECTED',
            verificationStatus: 'NAME_MISMATCH',
            nameMatchStatus: 'MISMATCH',
            rejectionReasonSafe: C.nameMismatchMessage,
          },
        });
      } else if (input.outcome === 'FAILED') {
        await tx.userBankAccount.update({
          where: { id: target.id },
          data: {
            activePrimaryUserId: null,
            isPrimary: false,
            status: 'FAILED',
            verificationStatus: 'FAILED',
            rejectionReasonSafe: 'Verifikasi rekening gagal pada layanan bank simulasi.',
          },
        });
      } else {
        await tx.userBankAccount.update({
          where: { id: target.id },
          data: {
            activePrimaryUserId: null,
            isPrimary: false,
            status: 'PENDING_VERIFICATION',
            verificationStatus: 'UNCONFIRMED_TIMEOUT',
            rejectionReasonSafe: 'Layanan verifikasi belum merespons. Silakan periksa kembali.',
          },
        });
      }

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action:
            input.outcome === 'VERIFIED'
              ? PB30_AUDIT_ACTIONS.bankVerified
              : PB30_AUDIT_ACTIONS.bankNameMismatch,
          entityType: 'user_bank_account',
          entityId: target.id,
          eventCategory: 'SECURITY',
          outcome: input.outcome === 'VERIFIED' ? 'SUCCESS' : 'FAILED',
          severity: 'INFO',
          metadata: {
            simulatedOutcome: input.outcome,
            activateNow,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );
    });

    const bankMeta = await fetchUserBankAccountsWithMeta(session.user.id);
    const updated = bankMeta.accounts.find((a) => a.id === target.id) ?? null;

    return {
      ok: true,
      bankAccount: updated,
      accounts: bankMeta.accounts,
      primaryAccount: bankMeta.primaryAccount,
      activeRedemptionNotice: null,
      message:
        input.outcome === 'VERIFIED'
          ? `Simulasi verifikasi berhasil. Rekening ${target.bankName} (${target.accountNumberMasked}) terverifikasi.`
          : input.outcome === 'NAME_MISMATCH'
            ? 'Simulasi verifikasi menolak rekening karena nama pemilik tidak sesuai KYC.'
            : input.outcome === 'FAILED'
              ? 'Verifikasi rekening belum berhasil dan rekening belum diaktifkan.'
              : 'Layanan verifikasi belum merespons. Status tetap menunggu verifikasi.',
    };
  } catch (error) {
    console.error(
      `[payment/bank-account] simulate_verify_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Simulasi verifikasi rekening belum dapat diproses saat ini.',
    };
  }
}

/**
 * PB-30 Bagian A: Membuat instruksi pembayaran untuk order pembelian langsung (PB-29)
 * yang berstatus PENDING_PAYMENT dengan kanal pembayaran aktif yang dipilih pengguna.
 */
export async function createPaymentInstructionBySession(
  session: AuthenticatedSession,
  input: CreatePaymentInstructionInput,
  meta: BankAccountRequestMeta = {}
): Promise<PaymentInstructionActionResult> {
  if (!isBankEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: 'Pembayaran pesanan investasi hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  try {
    await ensurePaymentChannelsSeeded(prisma);

    const idemKey = input.idempotencyKey?.trim() || null;
    if (idemKey) {
      const existing = await prisma.paymentTransaction.findUnique({
        where: { idempotencyKey: idemKey },
      });
      if (existing && existing.userId === session.user.id) {
        const orderRow = await prisma.investmentOrder.findUnique({
          where: { id: existing.orderId },
          include: {
            partner: { select: { name: true } },
            paymentTransactions: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        });
        if (orderRow) {
          return {
            ok: true,
            payment: mapPaymentTransaction(existing),
            order: mapHandoffOrder(orderRow),
            idempotentHit: true,
            message: 'Instruksi pembayaran sebelumnya ditemukan dan ditampilkan kembali tanpa duplikasi.',
          };
        }
      }
    }

    const [order, channel] = await Promise.all([
      prisma.investmentOrder.findUnique({
        where: { id: input.orderId },
        include: {
          partner: { select: { name: true } },
          paymentTransactions: { orderBy: { createdAt: 'desc' }, take: 3 },
        },
      }),
      prisma.paymentChannel.findFirst({
        where: { code: input.paymentChannelCode, isActive: true },
      }),
    ]);

    if (!order) {
      return { ok: false, code: 'NOT_FOUND', message: 'Pesanan investasi tidak ditemukan.' };
    }

    if (order.userId !== session.user.id) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: order.userId,
        actorRole: session.user.accountType,
        action: PB30_AUDIT_ACTIONS.accessDenied,
        entityType: 'payment_transaction',
        entityId: order.id,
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
        message: 'Anda tidak memiliki akses ke pesanan investasi ini.',
      };
    }

    // A3: Order tidak lagi menunggu pembayaran
    if (order.orderStatus !== 'PENDING_PAYMENT') {
      return {
        ok: false,
        code: 'INVALID_ORDER_STATE',
        message: 'Order ini tidak lagi menunggu pembayaran. Periksa status terbaru order Anda.',
      };
    }

    // A2: Kanal tidak aktif / tidak tersedia
    if (!channel) {
      return {
        ok: false,
        code: 'CHANNEL_UNAVAILABLE',
        message: 'Kanal ini sudah tidak tersedia. Silakan pilih kanal lain yang masih aktif.',
      };
    }

    const amountIdr = Math.round(decimalToNumber(order.orderAmount) ?? 0);
    const minAmt = decimalToNumber(channel.minAmountIdr);
    const maxAmt = decimalToNumber(channel.maxAmountIdr);
    if (minAmt !== null && amountIdr < minAmt) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: `Nominal pesanan di bawah minimum kanal ${channel.name} (${formatRupiah(minAmt)}).`,
      };
    }
    if (maxAmt !== null && amountIdr > maxAmt) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: `Nominal pesanan melebihi batas maksimum kanal ${channel.name} (${formatRupiah(maxAmt)}). Pilih kanal lain.`,
      };
    }

    // A4: Simulasi kegagalan pembuatan instruksi oleh penyedia
    if (input.simulateProviderError) {
      await recordAuditEvent({
        actorUserId: session.user.id,
        subjectUserId: session.user.id,
        actorRole: session.user.accountType,
        action: PB30_AUDIT_ACTIONS.paymentFailed,
        entityType: 'payment_transaction',
        entityId: order.id,
        eventCategory: 'INSTRUCTION',
        outcome: 'FAILED',
        severity: 'WARNING',
        metadata: {
          orderReference: order.referenceCode,
          channelCode: channel.code,
          reason: 'SIMULATED_PROVIDER_CREATION_FAILURE',
        },
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
      }).catch(() => {});

      return {
        ok: false,
        code: 'PROVIDER_FAILED',
        message:
          'Instruksi pembayaran gagal dibuat dan belum ada pembayaran tercatat. Silakan Coba Lagi.',
      };
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + Math.max(15, channel.expiryMinutes) * 60 * 1000);
    const category = normalizeChannelCategory(channel.channelCategory);
    const dest = buildSimulatedPaymentDestination(channel.code, category, order.referenceCode);
    const paymentRef = generatePaymentRef('PAY');
    const externalRef = generatePaymentRef('SIM-PAY');

    const createdPayment = await prisma.$transaction(async (tx) => {
      // Batalkan instruksi pending lama untuk order yang sama bila pengguna mengganti kanal/membuat ulang
      await tx.paymentTransaction.updateMany({
        where: {
          orderId: order.id,
          status: { in: ['INITIATED', 'PENDING'] },
        },
        data: { status: 'CANCELED' },
      });

      const payment = await tx.paymentTransaction.create({
        data: {
          referenceCode: paymentRef,
          orderId: order.id,
          userId: session.user.id,
          paymentChannelId: channel.id,
          channelCodeSnapshot: channel.code,
          channelNameSnapshot: channel.name,
          channelCategorySnapshot: channel.channelCategory,
          providerName: channel.providerName,
          externalPaymentRef: externalRef,
          idempotencyKey: idemKey ?? `pay-instr:${order.id}:${channel.code}:${now.getTime()}`,
          currency: order.currency || 'IDR',
          amount: new Prisma.Decimal(amountIdr),
          adminFee: new Prisma.Decimal(0),
          totalPayableAmount: new Prisma.Decimal(amountIdr),
          paymentDestinationMasked: dest.masked,
          instructionSummaryJson: JSON.stringify({
            paymentCodeDisplay: dest.displayCode,
            instructions: dest.instructions,
            channelCode: channel.code,
            isSimulated: true,
          }),
          status: 'PENDING',
          rawProviderStatus: 'WAITING_PAYMENT',
          isSimulated: true,
          expiresAt,
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
      });

      await tx.investmentOrder.update({
        where: { id: order.id },
        data: {
          fundingStatus: 'PAYMENT_PENDING',
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: session.user.id,
          subjectUserId: session.user.id,
          actorRole: session.user.accountType,
          action: PB30_AUDIT_ACTIONS.paymentInstructionCreated,
          entityType: 'payment_transaction',
          entityId: payment.id,
          eventCategory: 'INSTRUCTION',
          outcome: 'SUCCESS',
          severity: 'INFO',
          metadata: {
            paymentReference: payment.referenceCode,
            orderReference: order.referenceCode,
            channelCode: channel.code,
            amountIdr,
            status: 'PENDING',
            isSimulated: true,
          },
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
        tx
      );

      return payment;
    });

    const refreshedOrder = await prisma.investmentOrder.findUniqueOrThrow({
      where: { id: order.id },
      include: {
        partner: { select: { name: true } },
        paymentTransactions: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    return {
      ok: true,
      payment: mapPaymentTransaction(createdPayment),
      order: mapHandoffOrder(refreshedOrder),
      idempotentHit: false,
      message: C.paymentPendingNotice,
    };
  } catch (error) {
    console.error(
      `[payment/instruction] create_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message:
        'Instruksi pembayaran gagal dibuat dan belum ada pembayaran tercatat. Silakan Coba Lagi.',
    };
  }
}

/**
 * PB-30 Bagian A: Memeriksa atau mensimulasikan pembaruan status pembayaran dari penyedia.
 * - CONFIRMED: memperbarui PaymentTransaction -> CONFIRMED dan InvestmentOrder -> FUNDING_CONFIRMED / FUNDED.
 *   (Status investasi tetap dikelola terpisah di PB-31 dan belum otomatis ALLOCATED).
 * - EXPIRED / FAILED / UNCONFIRMED_TIMEOUT / DUPLICATE_CALLBACK sesuai UF30 A5–A7.
 */
export async function checkPaymentStatusBySession(
  session: AuthenticatedSession,
  input: CheckPaymentStatusInput,
  meta: BankAccountRequestMeta = {}
): Promise<PaymentInstructionActionResult> {
  if (!isBankEligibleRole(session.user.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: 'Pemeriksaan pembayaran hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  try {
    const payment = await prisma.paymentTransaction.findUnique({
      where: { id: input.paymentTransactionId },
      include: {
        order: {
          include: {
            partner: { select: { name: true } },
            paymentTransactions: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        },
      },
    });

    if (!payment) {
      return { ok: false, code: 'NOT_FOUND', message: 'Instruksi pembayaran tidak ditemukan.' };
    }

    if (payment.userId !== session.user.id) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: 'Anda tidak memiliki akses ke instruksi pembayaran ini.',
      };
    }

    // A7: Konfirmasi pembayaran duplikat -> idempoten
    if (payment.status === 'CONFIRMED') {
      return {
        ok: true,
        payment: mapPaymentTransaction(payment),
        order: mapHandoffOrder(payment.order),
        idempotentHit: true,
        message: 'Konfirmasi pembayaran ini sudah diterima dan hanya dihitung satu kali.',
      };
    }

    const now = new Date();
    const isAlreadyExpired = Boolean(
      payment.expiresAt && payment.expiresAt.getTime() < now.getTime()
    );
    const outcome =
      input.simulatedOutcome ??
      (isAlreadyExpired ? 'EXPIRED' : isPrototypeModeEnabled() ? 'CONFIRMED' : 'UNCONFIRMED_TIMEOUT');

    if (outcome === 'DUPLICATE_CALLBACK') {
      return {
        ok: true,
        payment: mapPaymentTransaction(payment),
        order: mapHandoffOrder(payment.order),
        idempotentHit: true,
        message: 'Konfirmasi pembayaran ini sudah diterima dan hanya dihitung satu kali.',
      };
    }

    const updatedPayment = await prisma.$transaction(async (tx) => {
      if (outcome === 'CONFIRMED') {
        const payRow = await tx.paymentTransaction.update({
          where: { id: payment.id },
          data: {
            status: 'CONFIRMED',
            rawProviderStatus: 'PAID_CONFIRMED',
            paidAt: now,
            confirmedAt: now,
            safeErrorCode: null,
            safeErrorSummary: null,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
        });

        await tx.investmentOrder.update({
          where: { id: payment.orderId },
          data: {
            fundingStatus: 'FUNDED',
            orderStatus:
              payment.order.orderStatus === 'PENDING_PAYMENT'
                ? 'FUNDING_CONFIRMED'
                : payment.order.orderStatus,
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB30_AUDIT_ACTIONS.paymentConfirmed,
            entityType: 'payment_transaction',
            entityId: payRow.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'SUCCESS',
            severity: 'INFO',
            metadata: {
              paymentReference: payRow.referenceCode,
              orderReference: payment.order.referenceCode,
              channelCode: payRow.channelCodeSnapshot,
              isSimulated: true,
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return payRow;
      }

      if (outcome === 'EXPIRED') {
        const payRow = await tx.paymentTransaction.update({
          where: { id: payment.id },
          data: {
            status: 'EXPIRED',
            rawProviderStatus: 'PAYMENT_EXPIRED',
            safeErrorCode: 'PAY_EXPIRED',
            safeErrorSummary:
              'Instruksi pembayaran kedaluwarsa. Buat instruksi baru jika order Anda masih memenuhi syarat.',
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
        });

        await tx.investmentOrder.update({
          where: { id: payment.orderId },
          data: {
            fundingStatus: 'PAYMENT_EXPIRED',
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB30_AUDIT_ACTIONS.paymentExpired,
            entityType: 'payment_transaction',
            entityId: payRow.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'FAILED',
            severity: 'INFO',
            metadata: {
              paymentReference: payRow.referenceCode,
              orderReference: payment.order.referenceCode,
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return payRow;
      }

      if (outcome === 'FAILED') {
        const payRow = await tx.paymentTransaction.update({
          where: { id: payment.id },
          data: {
            status: 'FAILED',
            rawProviderStatus: 'PAYMENT_FAILED',
            failedAt: now,
            safeErrorCode: 'PAY_PROVIDER_FAILED',
            safeErrorSummary:
              'Pembayaran gagal diproses oleh penyedia. Tidak ada pembayaran berhasil tercatat.',
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
        });

        await tx.investmentOrder.update({
          where: { id: payment.orderId },
          data: {
            fundingStatus: 'PAYMENT_FAILED',
            sourceUpdatedAt: now,
            lastReceivedAt: now,
          },
        });

        await recordAuditEvent(
          {
            actorUserId: session.user.id,
            subjectUserId: session.user.id,
            actorRole: session.user.accountType,
            action: PB30_AUDIT_ACTIONS.paymentFailed,
            entityType: 'payment_transaction',
            entityId: payRow.id,
            eventCategory: 'INSTRUCTION',
            outcome: 'FAILED',
            severity: 'WARNING',
            metadata: {
              paymentReference: payRow.referenceCode,
              orderReference: payment.order.referenceCode,
            },
            ipAddress: meta.ipAddress ?? null,
            userAgent: meta.userAgent ?? null,
          },
          tx
        );

        return payRow;
      }

      // UNCONFIRMED_TIMEOUT (A5)
      return tx.paymentTransaction.update({
        where: { id: payment.id },
        data: {
          status: 'UNCONFIRMED_TIMEOUT',
          rawProviderStatus: 'TIMEOUT',
          safeErrorCode: 'PAY_TIMEOUT',
          safeErrorSummary:
            'Belum terkonfirmasi. Penyedia belum merespons, jadi pembayaran belum dianggap berhasil.',
          sourceUpdatedAt: now,
          lastReceivedAt: now,
        },
      });
    });

    if (outcome === 'CONFIRMED') {
      await createNotification({
        userId: session.user.id,
        targetRole: session.user.accountType,
        sourceFeature: 'TRANSACTION_STATUS',
        eventType: 'payment.transaction.confirmed',
        sourceEntityType: 'investment_order',
        sourceEntityId: payment.orderId,
        classification: 'ESSENTIAL',
        title: `Pembayaran ${payment.order.referenceCode} terkonfirmasi`,
        body: `Pembayaran pesanan ${payment.order.productNameSnapshot} telah dikonfirmasi penyedia dan siap diteruskan ke mitra investasi.`,
        externalSafeBody: 'Pembayaran pesanan investasi Anda telah terkonfirmasi.',
        actionPath: `${ORDER_PROCESSING_PATH}/${encodeURIComponent(payment.orderId)}`,
        idempotencyKey: `payment-confirmed:${payment.id}:${session.user.id}`,
      }).catch(() => {});
    }

    const refreshedOrder = await prisma.investmentOrder.findUniqueOrThrow({
      where: { id: payment.orderId },
      include: {
        partner: { select: { name: true } },
        paymentTransactions: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    return {
      ok: true,
      payment: mapPaymentTransaction(updatedPayment),
      order: mapHandoffOrder(refreshedOrder),
      idempotentHit: false,
      message:
        outcome === 'CONFIRMED'
          ? C.paymentConfirmedNotice
          : outcome === 'EXPIRED'
            ? 'Instruksi pembayaran kedaluwarsa. Anda dapat membuat instruksi baru selama order masih aktif.'
            : outcome === 'FAILED'
              ? 'Pembayaran ditandai gagal oleh penyedia dan tidak dicatat sebagai berhasil.'
              : 'Belum terkonfirmasi. Penyedia belum merespons, jadi pembayaran belum kami anggap berhasil.',
    };
  } catch (error) {
    console.error(
      `[payment/status] check_failed (${error instanceof Error ? error.name : 'unknown'})`
    );
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Status pembayaran belum dapat diperiksa saat ini. Silakan coba lagi.',
    };
  }
}
