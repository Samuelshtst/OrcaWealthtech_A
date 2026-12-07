import 'server-only';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import type { AuthenticatedSession } from '@/modules/auth/types/login';
import { createNotification } from '@/modules/notifications/server';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import type { RegisterPrimaryBankAccountInput } from '../schemas/bank-account-schema';
import type {
  BankAccountHandoffOrder,
  BankAccountNameMatchStatus,
  BankAccountStatus,
  BankAccountVerificationStatus,
  BankAccountWorkspaceInitialState,
  LoadPrimaryBankAccountActionResult,
  RegisterBankAccountActionResult,
  UserBankAccountSummary,
} from '../types/bank-account';

export interface BankAccountRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export const BANK_ACCOUNT_AUDIT_ACTIONS = {
  submitted: 'payment.bank_account.submitted',
  verified: 'payment.bank_account.verified',
  replaced: 'payment.bank_account.replaced',
} as const;

function isBankEligibleRole(role: string): role is 'employee' | 'individual' {
  return role === 'employee' || role === 'individual';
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

function mapBankAccountSummary(row: {
  id: string;
  bankCode: string;
  bankName: string;
  accountNumberMasked: string;
  accountHolderName: string;
  verifiedHolderName: string | null;
  isPrimary: boolean;
  status: string;
  verificationStatus: string;
  nameMatchStatus: string;
  isSimulated: boolean;
  verifiedAt: Date | null;
  activatedAt: Date | null;
  createdAt: Date;
}): UserBankAccountSummary {
  return {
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
    isSimulated: row.isSimulated,
    verifiedAtIso: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    activatedAtIso: row.activatedAt ? row.activatedAt.toISOString() : null,
    createdAtIso: row.createdAt.toISOString(),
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
      message: 'Pengaturan rekening bank utama hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  try {
    const rows = await prisma.userBankAccount.findMany({
      where: { userId: session.user.id },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
      take: 10,
    });

    const accounts = rows.map(mapBankAccountSummary);
    const primaryAccount =
      accounts.find((acc) => acc.isPrimary && acc.status === 'ACTIVE') ?? null;

    return {
      ok: true,
      primaryAccount,
      accounts,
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
 * Memuat workspace halaman /pembayaran-rekening (PB-30) beserta konteks pesanan handoff PB-29 (opsional).
 */
export async function getBankAccountWorkspaceBySession(
  session: AuthenticatedSession,
  orderId?: string | null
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
    const [rows, orderRow] = await Promise.all([
      prisma.userBankAccount.findMany({
        where: { userId: session.user.id },
        orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
        take: 10,
      }),
      orderId?.trim()
        ? prisma.investmentOrder.findFirst({
            where: { id: orderId.trim(), userId: session.user.id },
            select: {
              id: true,
              referenceCode: true,
              productNameSnapshot: true,
              orderAmount: true,
              orderStatus: true,
              productRulesSnapshotJson: true,
            },
          })
        : Promise.resolve(null),
    ]);

    const accounts = rows.map(mapBankAccountSummary);
    const primaryAccount =
      accounts.find((acc) => acc.isPrimary && acc.status === 'ACTIVE') ?? null;

    let handoffOrder: BankAccountHandoffOrder | null = null;
    if (orderRow) {
      let preferredChannelName: string | null = null;
      if (orderRow.productRulesSnapshotJson) {
        try {
          const parsed = JSON.parse(orderRow.productRulesSnapshotJson) as {
            preferredPaymentChannelName?: unknown;
          };
          if (typeof parsed.preferredPaymentChannelName === 'string') {
            preferredChannelName = parsed.preferredPaymentChannelName;
          }
        } catch {
          // Abaikan JSON tidak valid
        }
      }

      handoffOrder = {
        id: orderRow.id,
        referenceCode: orderRow.referenceCode,
        productName: orderRow.productNameSnapshot,
        orderAmountIdr: Number(orderRow.orderAmount.toString()) || 0,
        orderStatus: orderRow.orderStatus,
        preferredPaymentChannelName: preferredChannelName,
      };
    }

    return {
      kind: 'ready',
      data: {
        sessionUser: sessionSummary,
        primaryAccount,
        accounts,
        handoffOrder,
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
 * Mendaftarkan atau mengganti rekening bank utama atas nama investor (PB-30).
 * - Ketika NEXT_PUBLIC_PROTOTYPE_MODE="true":
 *   format input valid langsung ditetapkan menjadi ACTIVE & VERIFIED (nameMatchStatus: MATCHED),
 *   menonaktifkan rekening utama lama secara atomik (jika ada), dan mencatat AuditLog [PROTOTYPE AUTO-VERIFIED].
 * - Ketika mode prototipe nonaktif:
 *   status awal ditetapkan menjadi PENDING_VERIFICATION / PENDING (tidak otomatis aktif).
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
      message: 'Pendaftaran rekening bank utama hanya tersedia untuk akun karyawan dan customer individu.',
    };
  }

  const now = new Date();
  const isPrototype = isPrototypeModeEnabled();
  const accountNumberHash = hashBankAccountNumber(input.bankCode, input.accountNumber);
  const accountNumberMasked = maskBankAccountNumber(input.accountNumber);
  const accountNumberEncrypted = encryptBankAccountNumber(input.accountNumber);
  const holderNameClean = input.accountHolderName.trim();

  try {
    const [latestKyc, currentPrimary] = await Promise.all([
      prisma.kycVerification.findFirst({
        where: { userId: session.user.id, isLatest: true },
        orderBy: { createdAt: 'desc' },
        select: { id: true, status: true, verifiedLegalName: true },
      }),
      prisma.userBankAccount.findFirst({
        where: {
          userId: session.user.id,
          isPrimary: true,
          status: 'ACTIVE',
        },
        select: { id: true, accountNumberHash: true },
      }),
    ]);

    if (currentPrimary && currentPrimary.accountNumberHash === accountNumberHash) {
      return {
        ok: false,
        code: 'DUPLICATE_ACTIVE_ACCOUNT',
        message: 'Rekening bank tersebut sudah terdaftar sebagai rekening bank utama aktif Anda.',
        fieldErrors: {
          accountNumber: 'Nomor rekening ini sudah aktif sebagai rekening utama Anda.',
        },
      };
    }

    const verificationRef = `BNK-${now.getUTCFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;

    const result = await prisma.$transaction(async (tx) => {
      let replacedPreviousAccountId: string | null = null;

      if (isPrototype && currentPrimary) {
        // Lepaskan unique constraint activePrimaryUserId pada rekening lama sebelum membuat yang baru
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
          activePrimaryUserId: isPrototype ? session.user.id : null,
          kycVerificationId: latestKyc?.status === 'APPROVED' ? latestKyc.id : null,
          bankCode: input.bankCode,
          bankName: input.bankName,
          accountNumberEncrypted,
          accountNumberHash,
          accountNumberMasked,
          accountHolderName: holderNameClean,
          verifiedHolderName: isPrototype ? holderNameClean : null,
          isPrimary: isPrototype,
          status: isPrototype ? 'ACTIVE' : 'PENDING_VERIFICATION',
          verificationStatus: isPrototype ? 'VERIFIED' : 'PENDING',
          nameMatchStatus: isPrototype ? 'MATCHED' : 'PENDING',
          verificationProvider: isPrototype
            ? 'ORCA_BANK_PROTOTYPE_VERIFIER'
            : 'ORCA_BANK_VERIFICATION_PROVIDER',
          verificationRef,
          isSimulated: isPrototype,
          verifiedAt: isPrototype ? now : null,
          activatedAt: isPrototype ? now : null,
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
          action: isPrototype
            ? replacedPreviousAccountId
              ? BANK_ACCOUNT_AUDIT_ACTIONS.replaced
              : BANK_ACCOUNT_AUDIT_ACTIONS.verified
            : BANK_ACCOUNT_AUDIT_ACTIONS.submitted,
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
            replacedPreviousAccountId,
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
      eventType: isPrototype ? 'payment.bank_account.verified' : 'payment.bank_account.submitted',
      sourceEntityType: 'user_bank_account',
      sourceEntityId: result.created.id,
      classification: 'ESSENTIAL',
      title: isPrototype
        ? 'Rekening bank utama berhasil diverifikasi'
        : 'Pengajuan rekening bank sedang diverifikasi',
      body: isPrototype
        ? `Rekening ${result.created.bankName} (${result.created.accountNumberMasked}) telah aktif sebagai rekening bank utama Anda.`
        : `Pengajuan rekening ${result.created.bankName} (${result.created.accountNumberMasked}) telah diterima dan menunggu hasil verifikasi.`,
      externalSafeBody: isPrototype
        ? 'Rekening bank utama akun Orca Anda telah terverifikasi dan aktif.'
        : 'Pengajuan rekening bank akun Orca Anda sedang diverifikasi.',
      actionPath: '/profil',
      idempotencyKey: `bank-account:${result.created.id}:${session.user.id}`,
    }).catch(() => {});

    return {
      ok: true,
      bankAccount: mapBankAccountSummary(result.created),
      replacedPreviousAccountId: result.replacedPreviousAccountId,
      message: isPrototype
        ? `Rekening ${result.created.bankName} (${result.created.accountNumberMasked}) berhasil diverifikasi dan aktif sebagai rekening utama Anda.`
        : `Pengajuan rekening ${result.created.bankName} (${result.created.accountNumberMasked}) telah dikirim dan sedang menunggu verifikasi.`,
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
