import 'server-only';
import { Prisma } from '@prisma/client';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { ACCOUNT_TYPES, type AccountType } from '@/modules/auth/types/register';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import { ORCA_STREAM_PATH } from '../constants/orca-stream';
import {
  DISPLAY_STATUS_META,
  formatHistoryDate,
  STATUS_SOURCE_LABELS,
  TRANSACTION_HISTORY_AUDIT_ACTIONS,
  TRANSACTION_HISTORY_COPY as C,
} from '../constants/transaction-history';
import {
  normalizeHistoryFilters,
  transactionDetailRequestSchema,
} from '../schemas/transaction-history-schema';
import type {
  InstructionHistoryActionType,
  InstructionLifecycleStatus,
  InstructionRequestStatus,
} from '../types/orca-stream';
import type {
  DisplayTransactionStatus,
  HistoryRecordType,
  InstructionHistorySnapshotItem,
  LoadTransactionDetailResult,
  LoadTransactionHistoryResult,
  PartnerTransactionStatus,
  PayrollProcessingStatus,
  SimulateSandboxTransactionsResult,
  TransactionEventIngestionStatus,
  TransactionEventItem,
  TransactionEventStageType,
  TransactionHistoryFilterParams,
  TransactionHistoryRecord,
  TransactionHistorySummaryCounts,
  TransactionSourceType,
  TransactionStatusSource,
} from '../types/transaction-history';
import { seedSandboxTransactionsForUser } from './transaction-history-seed';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface TransactionHistoryAuditMetadata {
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

function normalizeInstructionStatus(
  value: string | null | undefined
): InstructionLifecycleStatus | null {
  if (value === 'ACTIVE' || value === 'PAUSED' || value === 'CANCELED') {
    return value;
  }
  return null;
}

function normalizePayrollStatus(value: string): PayrollProcessingStatus {
  if (
    value === 'PENDING_PAYROLL' ||
    value === 'SUBMITTED_SANDBOX' ||
    value === 'PAYROLL_CONFIRMED' ||
    value === 'PAYROLL_DELAYED' ||
    value === 'PAYROLL_FAILED'
  ) {
    return value;
  }
  return 'NOT_APPLICABLE';
}

function normalizePartnerTransactionStatus(value: string): PartnerTransactionStatus {
  if (
    value === 'PENDING_PARTNER' ||
    value === 'PROCESSING' ||
    value === 'DELAYED' ||
    value === 'CONFIRMED' ||
    value === 'FAILED'
  ) {
    return value;
  }
  return 'UNCONFIRMED';
}

function normalizeStatusSource(value: string): TransactionStatusSource {
  if (
    value === 'HRIS_SANDBOX' ||
    value === 'PARTNER_API' ||
    value === 'PARTNER_WEBHOOK'
  ) {
    return value;
  }
  return 'INTERNAL_ORCA';
}

function normalizeTransactionSource(value: string): TransactionSourceType {
  return value === 'PARTNER_DIRECT' ? 'PARTNER_DIRECT' : 'ORCA_STREAM_PAYROLL';
}

function normalizeEventStage(value: string): TransactionEventStageType {
  if (value === 'PAYROLL' || value === 'PARTNER_TRANSACTION') {
    return value;
  }
  return 'INSTRUCTION';
}

function normalizeIngestionStatus(value: string): TransactionEventIngestionStatus {
  if (
    value === 'IGNORED_OUT_OF_ORDER' ||
    value === 'QUARANTINED_INVALID' ||
    value === 'UNMATCHED_RECONCILIATION'
  ) {
    return value;
  }
  return 'APPLIED';
}

function normalizeHistoryActionType(value: string): InstructionHistoryActionType {
  if (
    value === 'UPDATED' ||
    value === 'PAUSED' ||
    value === 'RESUMED' ||
    value === 'CANCELED'
  ) {
    return value;
  }
  return 'CREATED';
}

function normalizeRequestStatus(value: string): InstructionRequestStatus {
  if (
    value === 'SUBMITTED' ||
    value === 'CONFIRMED' ||
    value === 'REJECTED' ||
    value === 'FAILED'
  ) {
    return value;
  }
  return 'PENDING_CONFIRMATION';
}

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  const num = Number(value.toString());
  return Number.isFinite(num) ? num : null;
}

/**
 * Menghitung status ringkas tampilan secara ketat sesuai aturan bisnis PB-19:
 * - AC-5: Selama `isPartnerConfirmed === false`, DILARANG mengembalikan `CONFIRMED`.
 * - Memisahkan Menunggu Payroll, Diproses, Tertunda, Belum Terkonfirmasi, Terkonfirmasi, dan Gagal.
 */
export function resolveDisplayTransactionStatus(params: {
  payrollStatus: PayrollProcessingStatus;
  partnerTransactionStatus: PartnerTransactionStatus;
  isPartnerConfirmed: boolean;
}): DisplayTransactionStatus {
  const { payrollStatus, partnerTransactionStatus, isPartnerConfirmed } = params;

  if (partnerTransactionStatus === 'CONFIRMED' && isPartnerConfirmed) {
    return 'CONFIRMED';
  }
  if (payrollStatus === 'PAYROLL_FAILED' || partnerTransactionStatus === 'FAILED') {
    return 'FAILED';
  }
  if (payrollStatus === 'PAYROLL_DELAYED' || partnerTransactionStatus === 'DELAYED') {
    return 'DELAYED';
  }
  if (payrollStatus === 'PENDING_PAYROLL') {
    return 'PENDING_PAYROLL';
  }
  if (
    payrollStatus === 'SUBMITTED_SANDBOX' ||
    partnerTransactionStatus === 'PROCESSING'
  ) {
    return 'PROCESSING';
  }
  return 'UNCONFIRMED';
}

function resolveRecordType(params: {
  transactionSource: TransactionSourceType;
  payrollStatus: PayrollProcessingStatus;
  partnerTransactionStatus: PartnerTransactionStatus;
}): HistoryRecordType {
  if (params.transactionSource === 'PARTNER_DIRECT') {
    return 'TRANSACTION';
  }
  if (
    params.payrollStatus === 'PAYROLL_CONFIRMED' ||
    params.partnerTransactionStatus === 'CONFIRMED' ||
    params.partnerTransactionStatus === 'PROCESSING'
  ) {
    return 'TRANSACTION';
  }
  return 'INSTRUCTION';
}

const transactionInclude = {
  partner: {
    select: {
      id: true,
      name: true,
    },
  },
  product: {
    select: {
      id: true,
      name: true,
    },
  },
  instruction: {
    select: {
      id: true,
      referenceCode: true,
      status: true,
      histories: {
        orderBy: [{ createdAt: 'desc' }],
        take: 10,
        select: {
          id: true,
          changeRequestRef: true,
          actionType: true,
          versionNumber: true,
          previousStatus: true,
          newStatus: true,
          requestStatus: true,
          effectiveDate: true,
          reason: true,
          createdAt: true,
        },
      },
    },
  },
  events: {
    orderBy: [{ sourceUpdatedAt: 'desc' }, { receivedAt: 'desc' }],
    select: {
      id: true,
      eventSource: true,
      stageType: true,
      externalEventId: true,
      rawStatus: true,
      normalizedStatus: true,
      responseCode: true,
      safeMessage: true,
      followUpGuidance: true,
      ingestionStatus: true,
      sourceUpdatedAt: true,
      receivedAt: true,
    },
  },
} satisfies Prisma.InvestmentTransactionInclude;

type TransactionWithRelations = Prisma.InvestmentTransactionGetPayload<{
  include: typeof transactionInclude;
}>;

function mapTransactionToRecord(tx: TransactionWithRelations): TransactionHistoryRecord {
  const transactionSource = normalizeTransactionSource(tx.transactionSource);
  const payrollStatus = normalizePayrollStatus(tx.payrollStatus);
  const partnerTransactionStatus = normalizePartnerTransactionStatus(
    tx.partnerTransactionStatus
  );
  const statusSource = normalizeStatusSource(tx.statusSource);
  const displayStatus = resolveDisplayTransactionStatus({
    payrollStatus,
    partnerTransactionStatus,
    isPartnerConfirmed: tx.isPartnerConfirmed,
  });
  const recordType = resolveRecordType({
    transactionSource,
    payrollStatus,
    partnerTransactionStatus,
  });

  // EF-02 & EF-04: Deduplikasi berdasarkan externalEventId dan urutkan menurut waktu sumber.
  const seenEventKeys = new Set<string>();
  let hasQuarantinedEvent = false;
  let isUnmatchedInstruction = tx.instructionId == null && transactionSource === 'ORCA_STREAM_PAYROLL';

  const mappedEvents: TransactionEventItem[] = [];
  for (const ev of tx.events) {
    const ingestion = normalizeIngestionStatus(ev.ingestionStatus);
    if (ingestion === 'QUARANTINED_INVALID') {
      hasQuarantinedEvent = true;
      continue;
    }
    if (ingestion === 'UNMATCHED_RECONCILIATION') {
      isUnmatchedInstruction = true;
    }
    if (ingestion === 'IGNORED_OUT_OF_ORDER') {
      continue;
    }

    const dedupeKey = ev.externalEventId
      ? `${ev.eventSource}:${ev.externalEventId}`
      : ev.id;
    if (seenEventKeys.has(dedupeKey)) {
      continue;
    }
    seenEventKeys.add(dedupeKey);

    const evSource = normalizeStatusSource(ev.eventSource);
    mappedEvents.push({
      id: ev.id,
      eventSource: evSource,
      eventSourceLabel: STATUS_SOURCE_LABELS[evSource],
      stageType: normalizeEventStage(ev.stageType),
      externalEventId: ev.externalEventId,
      rawStatus: ev.rawStatus,
      normalizedStatus: ev.normalizedStatus,
      responseCode: ev.responseCode,
      safeMessage:
        ev.safeMessage?.trim() ||
        DISPLAY_STATUS_META[displayStatus].shortDescription,
      followUpGuidance: ev.followUpGuidance,
      ingestionStatus: ingestion,
      sourceUpdatedAt: ev.sourceUpdatedAt ? ev.sourceUpdatedAt.toISOString() : null,
      receivedAt: ev.receivedAt.toISOString(),
    });
  }

  // Urutkan kronologi menurut sourceUpdatedAt terbaru (fallback receivedAt) sesuai EF-04.
  mappedEvents.sort((a, b) => {
    const timeA = new Date(a.sourceUpdatedAt ?? a.receivedAt).getTime();
    const timeB = new Date(b.sourceUpdatedAt ?? b.receivedAt).getTime();
    return timeB - timeA;
  });

  const instructionHistories: InstructionHistorySnapshotItem[] = (
    tx.instruction?.histories ?? []
  ).map((hist) => ({
    id: hist.id,
    changeRequestRef: hist.changeRequestRef,
    actionType: normalizeHistoryActionType(hist.actionType),
    versionNumber: hist.versionNumber,
    previousStatus: normalizeInstructionStatus(hist.previousStatus),
    newStatus: normalizeInstructionStatus(hist.newStatus) ?? 'ACTIVE',
    requestStatus: normalizeRequestStatus(hist.requestStatus),
    effectiveDate: hist.effectiveDate.toISOString(),
    reason: hist.reason,
    createdAt: hist.createdAt.toISOString(),
  }));

  const eventDate = tx.scheduledDate ?? tx.transactionDate ?? tx.createdAt;
  const partnerName = tx.partner?.name ?? null;
  const statusSourceLabel =
    partnerName && (statusSource === 'PARTNER_API' || statusSource === 'PARTNER_WEBHOOK')
      ? partnerName
      : STATUS_SOURCE_LABELS[statusSource];

  return {
    id: tx.id,
    referenceCode: tx.referenceCode,
    recordType,
    transactionSource,
    instructionId: tx.instructionId,
    instructionReferenceCode: tx.instruction?.referenceCode ?? null,
    instructionVersion: tx.instructionVersion,
    productId: tx.productId,
    productName: tx.productNameSnapshot ?? tx.product?.name ?? null,
    requestedAmountIdr: decimalToNumber(tx.requestedAmount),
    confirmedAmountIdr: decimalToNumber(tx.confirmedAmount),
    unitCount: decimalToNumber(tx.unitCount),
    navPerUnit: decimalToNumber(tx.navPerUnit),
    currency: tx.currency || 'IDR',
    periodYearMonth: tx.periodYearMonth,
    eventDate: eventDate.toISOString(),
    scheduledDate: tx.scheduledDate ? tx.scheduledDate.toISOString() : null,
    payrollProcessedAt: tx.payrollProcessedAt
      ? tx.payrollProcessedAt.toISOString()
      : null,
    transactionDate: tx.transactionDate ? tx.transactionDate.toISOString() : null,
    settledAt: tx.settledAt ? tx.settledAt.toISOString() : null,
    instructionStatus: normalizeInstructionStatus(
      tx.instruction?.status ?? tx.instructionStatusSnapshot
    ),
    payrollStatus,
    partnerTransactionStatus,
    isPartnerConfirmed: tx.isPartnerConfirmed,
    displayStatus,
    statusSource,
    statusSourceLabel,
    partnerName,
    externalTransactionRef: tx.externalTransactionRef,
    rawPartnerStatus: tx.rawPartnerStatus,
    rawResponseCode: tx.rawResponseCode,
    sourceUpdatedAt: tx.sourceUpdatedAt ? tx.sourceUpdatedAt.toISOString() : null,
    lastReceivedAt: tx.lastReceivedAt ? tx.lastReceivedAt.toISOString() : null,
    statusSummary: tx.statusSummary,
    followUpGuidance: tx.followUpGuidance,
    hasQuarantinedEvent,
    isUnmatchedInstruction,
    isSandboxSimulated: Boolean(tx.idempotencyKey?.startsWith('pb19-sandbox:')),
    events: mappedEvents,
    instructionHistories,
  };
}

function resolveDateRangeCutoff(
  filters: TransactionHistoryFilterParams,
  now: Date
): { fromMs: number | null; toMs: number | null } {
  if (filters.dateRange === '30D') {
    return {
      fromMs: now.getTime() - 30 * 24 * 60 * 60 * 1000,
      toMs: null,
    };
  }
  if (filters.dateRange === '90D') {
    return {
      fromMs: now.getTime() - 90 * 24 * 60 * 60 * 1000,
      toMs: null,
    };
  }
  if (filters.dateRange === '180D') {
    return {
      fromMs: now.getTime() - 180 * 24 * 60 * 60 * 1000,
      toMs: null,
    };
  }
  if (filters.dateRange === 'CUSTOM') {
    const fromMs = filters.startDate
      ? new Date(`${filters.startDate}T00:00:00.000+07:00`).getTime()
      : null;
    const toMs = filters.endDate
      ? new Date(`${filters.endDate}T23:59:59.999+07:00`).getTime()
      : null;
    return {
      fromMs: fromMs != null && !Number.isNaN(fromMs) ? fromMs : null,
      toMs: toMs != null && !Number.isNaN(toMs) ? toMs : null,
    };
  }
  return { fromMs: null, toMs: null };
}

function matchesFilters(
  record: TransactionHistoryRecord,
  filters: TransactionHistoryFilterParams,
  now: Date
): boolean {
  if (filters.recordType !== 'ALL' && record.recordType !== filters.recordType) {
    return false;
  }
  if (filters.status !== 'ALL' && record.displayStatus !== filters.status) {
    return false;
  }

  const { fromMs, toMs } = resolveDateRangeCutoff(filters, now);
  if (fromMs != null || toMs != null) {
    const recordMs = new Date(record.eventDate).getTime();
    if (fromMs != null && recordMs < fromMs) return false;
    if (toMs != null && recordMs > toMs) return false;
  }

  if (filters.query && filters.query.trim().length > 0) {
    const needle = filters.query.trim().toLowerCase();
    const haystack = [
      record.referenceCode,
      record.instructionReferenceCode ?? '',
      record.productName ?? C.notAvailable,
      formatHistoryDate(record.eventDate),
      DISPLAY_STATUS_META[record.displayStatus].label,
      record.statusSourceLabel,
      record.periodYearMonth ?? '',
    ]
      .join(' ')
      .toLowerCase();

    if (!haystack.includes(needle)) {
      return false;
    }
  }

  return true;
}

function computeSummaryCounts(
  records: TransactionHistoryRecord[]
): TransactionHistorySummaryCounts {
  const counts: TransactionHistorySummaryCounts = {
    total: records.length,
    pendingPayroll: 0,
    processing: 0,
    unconfirmed: 0,
    delayed: 0,
    confirmed: 0,
    failed: 0,
  };

  for (const r of records) {
    if (r.displayStatus === 'PENDING_PAYROLL') counts.pendingPayroll += 1;
    else if (r.displayStatus === 'PROCESSING') counts.processing += 1;
    else if (r.displayStatus === 'UNCONFIRMED') counts.unconfirmed += 1;
    else if (r.displayStatus === 'DELAYED') counts.delayed += 1;
    else if (r.displayStatus === 'CONFIRMED') counts.confirmed += 1;
    else if (r.displayStatus === 'FAILED') counts.failed += 1;
  }

  return counts;
}

async function verifyParticipantAccess(sessionUser: AuthSessionUser): Promise<
  | {
      ok: true;
      user: AuthSessionUser;
      companyName: string | null;
      isEmployeeParticipant: boolean;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'INACTIVE_ACCOUNT' | 'ROLE_NOT_ALLOWED';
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
          membershipStatus: true,
          company: {
            select: {
              name: true,
            },
          },
        },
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
      message: C.af07InactiveReason,
      actionHref: PROFILE_PATH,
      actionLabel: 'Lihat Profil Saya',
    };
  }

  if (dbUser.accountType === 'company_admin') {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.af07Message,
      reasonDetail: C.af07AdminReason,
      actionHref: '/dashboard/perusahaan',
      actionLabel: 'Kembali ke Dashboard Perusahaan',
    };
  }

  const normalizedType: AccountType = isAccountType(dbUser.accountType)
    ? dbUser.accountType
    : sessionUser.accountType;

  if (normalizedType === 'employee') {
    const membershipActive = dbUser.employeeProfile?.membershipStatus === 'active';
    if (!membershipActive) {
      return {
        ok: false,
        code: 'ROLE_NOT_ALLOWED',
        message: C.af07Message,
        reasonDetail:
          'Keanggotaan karyawan pada program perusahaan Anda belum aktif atau sedang menunggu verifikasi.',
        actionHref: PROFILE_PATH,
        actionLabel: 'Lihat Profil Saya',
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

  // Pengguna individu yang memiliki transaksi melalui partner berizin (us19)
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

/**
 * Data fetcher utama PB-19: memuat daftar riwayat instruksi & transaksi milik pengguna,
 * mendukung filter status, filter jenis, pencarian, filter rentang waktu, dan paginasi.
 */
export async function getTransactionHistoryWorkspaceBySession(
  sessionUser: AuthSessionUser,
  rawFilters?: Partial<Record<string, unknown>> | null,
  options?: { now?: Date }
): Promise<LoadTransactionHistoryResult> {
  const now = options?.now ?? new Date();
  const { filters, selectedId } = normalizeHistoryFilters(rawFilters);

  try {
    const access = await verifyParticipantAccess(sessionUser);
    if (!access.ok) {
      return access;
    }

    const [activeInstructionCount, rawTransactions] = await Promise.all([
      prisma.investmentInstruction.count({
        where: {
          userId: access.user.id,
          status: 'ACTIVE',
        },
      }),
      prisma.investmentTransaction.findMany({
        where: {
          userId: access.user.id,
        },
        include: transactionInclude,
        orderBy: [{ scheduledDate: 'desc' }, { createdAt: 'desc' }],
      }),
    ]);

    const allRecords = rawTransactions.map(mapTransactionToRecord);
    // Urutkan konsisten berdasarkan eventDate terbaru
    allRecords.sort(
      (a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
    );

    const summaryCounts = computeSummaryCounts(allRecords);
    const filteredRecords = allRecords.filter((record) =>
      matchesFilters(record, filters, now)
    );

    const totalFilteredCount = filteredRecords.length;
    const totalPages = Math.max(1, Math.ceil(totalFilteredCount / filters.pageSize));
    const safePage = Math.min(filters.page, totalPages);
    const startIdx = (safePage - 1) * filters.pageSize;
    const paginatedItems = filteredRecords.slice(startIdx, startIdx + filters.pageSize);

    let selectedRecord: TransactionHistoryRecord | null = null;
    if (selectedId) {
      selectedRecord =
        allRecords.find((r) => r.id === selectedId) ?? null;
    }
    if (!selectedRecord && paginatedItems.length > 0) {
      selectedRecord = paginatedItems[0];
    }

    // Hitung waktu pembaruan terakhir dari seluruh transaksi milik pengguna
    let latestUpdateMs = 0;
    for (const r of allRecords) {
      const candidate = r.lastReceivedAt ?? r.sourceUpdatedAt ?? r.eventDate;
      const ms = new Date(candidate).getTime();
      if (ms > latestUpdateMs) latestUpdateMs = ms;
    }

    const lastUpdatedAt =
      latestUpdateMs > 0 ? new Date(latestUpdateMs).toISOString() : null;

    return {
      ok: true,
      data: {
        sessionUser: access.user,
        companyName: access.companyName,
        hasActiveInstruction: activeInstructionCount > 0,
        activeInstructionCount,
        canSimulateSandbox: access.isEmployeeParticipant && activeInstructionCount > 0,
        hasAnyHistory: allRecords.length > 0,
        lastUpdatedAt,
        syncDegraded: false,
        syncWarningMessage: null,
        filters: {
          ...filters,
          page: safePage,
        },
        items: paginatedItems,
        totalFilteredCount,
        totalPages,
        summaryCounts,
        selectedRecordId: selectedRecord?.id ?? null,
        selectedRecord,
      },
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'UNAVAILABLE',
        message: C.ef06Message,
      };
    }

    return {
      ok: false,
      code: 'UNAVAILABLE',
      message: C.ef06Message,
    };
  }
}

/**
 * Mengambil detail satu riwayat transaksi dengan pemeriksaan ulang kepemilikan di server (AF-07).
 */
export async function getTransactionDetailBySession(
  sessionUser: AuthSessionUser,
  transactionId: string,
  auditMeta?: TransactionHistoryAuditMetadata
): Promise<LoadTransactionDetailResult> {
  const parsed = transactionDetailRequestSchema.safeParse({ transactionId });
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Referensi riwayat tidak valid.',
    };
  }

  try {
    const access = await verifyParticipantAccess(sessionUser);
    if (!access.ok) {
      return {
        ok: false,
        code: access.code,
        message: access.message,
        reasonDetail: access.reasonDetail,
      };
    }

    const record = await prisma.investmentTransaction.findUnique({
      where: { id: parsed.data.transactionId },
      include: transactionInclude,
    });

    if (!record) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Data riwayat tidak ditemukan.',
      };
    }

    if (record.userId !== access.user.id) {
      await recordAuditEvent({
        actorUserId: access.user.id,
        companyId: record.companyId,
        action: TRANSACTION_HISTORY_AUDIT_ACTIONS.accessDenied,
        entityType: 'investment_transaction',
        entityId: record.id,
        metadata: {
          reason: 'NOT_RESOURCE_OWNER',
        },
        ipAddress: auditMeta?.ipAddress ?? null,
        userAgent: auditMeta?.userAgent ?? null,
      }).catch(() => undefined);

      return {
        ok: false,
        code: 'FORBIDDEN_NOT_OWNER',
        message: C.af07Message,
      };
    }

    return {
      ok: true,
      record: mapTransactionToRecord(record),
    };
  } catch {
    return {
      ok: false,
      code: 'UNAVAILABLE',
      message: C.ef06Message,
    };
  }
}

/**
 * Menjalankan simulasi/seed transaksi dummy mode sandbox berdasarkan instruksi aktif pengguna
 * agar seluruh status PB-19 dapat langsung diuji di lokal.
 */
export async function simulateSandboxTransactionsBySession(
  sessionUser: AuthSessionUser,
  rawFilters?: Partial<Record<string, unknown>> | null,
  auditMeta?: TransactionHistoryAuditMetadata
): Promise<SimulateSandboxTransactionsResult> {
  try {
    const access = await verifyParticipantAccess(sessionUser);
    if (!access.ok) {
      return {
        ok: false,
        code: access.code,
        message: access.message,
      };
    }

    if (!access.isEmployeeParticipant) {
      return {
        ok: false,
        code: 'ROLE_NOT_ALLOWED',
        message:
          'Simulasi transaksi sandbox hanya tersedia untuk karyawan peserta program dengan instruksi Orca Stream aktif.',
      };
    }

    const seedResult = await seedSandboxTransactionsForUser(access.user.id);
    if (!seedResult) {
      return {
        ok: false,
        code: 'NO_ACTIVE_INSTRUCTION',
        message: `Belum ada instruksi investasi berkala yang aktif. Silakan buat instruksi terlebih dahulu di ${ORCA_STREAM_PATH}.`,
      };
    }

    await recordAuditEvent({
      actorUserId: access.user.id,
      action: TRANSACTION_HISTORY_AUDIT_ACTIONS.sandboxSimulated,
      entityType: 'investment_instruction',
      entityId: seedResult.instructionId,
      metadata: {
        instructionReferenceCode: seedResult.instructionReferenceCode,
        createdCount: seedResult.createdCount,
        skippedCount: seedResult.skippedCount,
        mode: 'sandbox',
      },
      ipAddress: auditMeta?.ipAddress ?? null,
      userAgent: auditMeta?.userAgent ?? null,
    }).catch(() => undefined);

    const refreshed = await getTransactionHistoryWorkspaceBySession(
      access.user,
      rawFilters
    );
    if (!refreshed.ok) {
      return {
        ok: false,
        code: refreshed.code,
        message: refreshed.message,
      };
    }

    const message =
      seedResult.createdCount > 0
        ? `${seedResult.createdCount} riwayat transaksi simulasi sandbox berhasil dibuat berdasarkan instruksi ${seedResult.instructionReferenceCode}.`
        : `Riwayat simulasi sandbox untuk instruksi ${seedResult.instructionReferenceCode} sudah tersedia.`;

    return {
      ok: true,
      createdCount: seedResult.createdCount,
      skippedCount: seedResult.skippedCount,
      message,
      data: refreshed.data,
    };
  } catch {
    return {
      ok: false,
      code: 'UNAVAILABLE',
      message: C.ef06Message,
    };
  }
}
