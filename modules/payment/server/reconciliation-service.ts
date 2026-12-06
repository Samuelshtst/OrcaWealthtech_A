import 'server-only';
import { Prisma } from '@prisma/client';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import type { AccountType } from '@/modules/auth/types/register';
import { formatWibDateTime } from '@/modules/dashboard/constants/employee-dashboard';
import { notifyTransactionResolutionEvent } from '@/modules/notifications/server';
import { resolveHrisIntegrationAuthorization } from '@/modules/program/server/hris-integration-auth';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  FAILURE_CATEGORY_LABELS,
  PAYMENT_AUDIT_ACTIONS,
  RECONCILIATION_COPY as C,
  RECONCILIATION_SOURCE_LABELS,
  SOURCE_TRANSACTION_LABELS,
} from '../constants/reconciliation';
import {
  refreshRefundStatusSchema,
  resolveReconciliationSchema,
  runReconciliationBatchSchema,
  simulateFailedTransactionSchema,
  submitUserRefundSchema,
} from '../schemas/reconciliation-schema';
import type {
  CancellationRefundProviderOutcome,
  CancellationRefundRequestStatus,
  CancellationRefundRequestType,
  CaptureIncidentActionResult,
  FailedTransactionIncidentItem,
  IncidentFailureCategory,
  IncidentStatus,
  LoadReconciliationWorkspaceResult,
  OperatorCompanyOption,
  ReconciliationAccessMode,
  ReconciliationBatchStatus,
  ReconciliationBatchSummary,
  ReconciliationItemView,
  ReconciliationMatchStatus,
  ReconciliationReviewStatus,
  ReconciliationSourceType,
  ReconciliationSummaryMetrics,
  RefreshRefundStatusActionResult,
  RefundRequestSummary,
  ResolveReconciliationActionResult,
  RunReconciliationBatchResult,
  SourceTransactionType,
  SubmitUserRefundActionResult,
} from '../types/reconciliation';
import {
  buildSimulatedFailureBlueprint,
  compareOrcaWithSimulatedExternal,
  evaluateRefundEligibility,
  generatePaymentCode,
  resolveProviderNameForSource,
  simulateRefundProviderTransition,
} from './reconciliation-simulator';

export interface ReconciliationRequestContext {
  ipAddress?: string | null;
  userAgent?: string | null;
  now?: Date;
}

export interface CaptureFailedTransactionIncidentInput {
  actorUserId?: string | null;
  actorRole?: string | null;
  userId?: string | null;
  companyId?: string | null;
  sourceTransactionType: SourceTransactionType;
  paymentTransactionId?: string | null;
  investmentOrderId?: string | null;
  payrollContributionId?: string | null;
  payrollSettlementId?: string | null;
  redemptionOrderId?: string | null;
  investmentTransactionId?: string | null;
  internalReference?: string | null;
  externalReference?: string | null;
  providerOrPartnerName?: string | null;
  failureCategory: IncidentFailureCategory;
  failureCode?: string | null;
  failureReasonSafe: string;
  followUpAction?: string | null;
  initialStatus?: IncidentStatus;
  isSimulated?: boolean;
  reconciliationSnapshot?: {
    sourceType: ReconciliationSourceType;
    internalAmountIdr: number | null;
    externalAmountIdr: number | null;
    internalStatus: string | null;
    externalStatus: string | null;
    matchStatus: ReconciliationMatchStatus;
    timeDifferenceSeconds?: number | null;
    discrepancyDetails?: Record<string, unknown>;
  };
  ipAddress?: string | null;
  userAgent?: string | null;
  now?: Date;
}

type ResolvedAccess =
  | {
      ok: true;
      accessMode: 'operator';
      user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      company: OperatorCompanyOption;
      organizations: OperatorCompanyOption[];
    }
  | {
      ok: true;
      accessMode: 'user';
      user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      company: null;
      organizations: [];
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'FORBIDDEN_ACCESS' | 'FORBIDDEN_ORG_SCOPE';
      message: string;
      fallbackPath: string;
      fallbackLabel: string;
    };

function decimalToNumber(value: Prisma.Decimal | null | undefined): number | null {
  if (value == null) return null;
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeSourceTransactionType(value: string): SourceTransactionType {
  switch (value) {
    case 'PAYMENT':
    case 'PURCHASE_ORDER':
    case 'PAYROLL_CONTRIBUTION':
    case 'PAYROLL_SETTLEMENT':
    case 'REDEMPTION':
    case 'UNKNOWN_EXTERNAL':
      return value;
    default:
      return 'PAYMENT';
  }
}

function normalizeFailureCategory(value: string): IncidentFailureCategory {
  switch (value) {
    case 'PAYMENT_FAILED':
    case 'PAYMENT_EXPIRED':
    case 'PARTNER_REJECTED':
    case 'PARTNER_FAILED':
    case 'PAYROLL_MISMATCH':
    case 'SETTLEMENT_DISCREPANCY':
    case 'TIMEOUT_UNCONFIRMED':
    case 'INVALID_CALLBACK':
      return value;
    default:
      return 'PARTNER_FAILED';
  }
}

function normalizeIncidentStatus(value: string): IncidentStatus {
  switch (value) {
    case 'OPEN':
    case 'IN_REVIEW':
    case 'WAITING_PARTNER':
    case 'RESOLVED':
    case 'CLOSED':
      return value;
    default:
      return 'OPEN';
  }
}

function normalizeRefundRequestStatus(value: string): CancellationRefundRequestStatus {
  switch (value) {
    case 'REQUESTED':
    case 'SUBMITTED':
    case 'PROCESSING':
    case 'APPROVED':
    case 'REJECTED':
    case 'COMPLETED':
    case 'FAILED':
      return value;
    default:
      return 'REQUESTED';
  }
}

function normalizeRefundOutcome(value: string): CancellationRefundProviderOutcome {
  switch (value) {
    case 'PENDING':
    case 'APPROVED':
    case 'REJECTED':
    case 'REFUND_COMPLETED':
    case 'CANCELLATION_COMPLETED':
    case 'FAILED':
      return value;
    default:
      return 'PENDING';
  }
}

function normalizeMatchStatus(value: string): ReconciliationMatchStatus {
  switch (value) {
    case 'MATCHED':
    case 'MISMATCH_AMOUNT':
    case 'MISMATCH_STATUS':
    case 'MISMATCH_TIMESTAMP':
    case 'MISMATCH_MULTIPLE':
    case 'UNMATCHED_INTERNAL':
    case 'UNMATCHED_EXTERNAL':
    case 'NEEDS_REVIEW':
      return value;
    default:
      return 'NEEDS_REVIEW';
  }
}

function normalizeReviewStatus(value: string): ReconciliationReviewStatus {
  switch (value) {
    case 'NOT_REQUIRED':
    case 'NEEDS_REVIEW':
    case 'IN_REVIEW':
    case 'CONFIRMED_RESOLVED':
    case 'CLOSED':
      return value;
    default:
      return 'NEEDS_REVIEW';
  }
}

function normalizeBatchStatus(value: string): ReconciliationBatchStatus {
  switch (value) {
    case 'RUNNING':
    case 'COMPLETED':
    case 'INCOMPLETE':
    case 'FAILED':
      return value;
    default:
      return 'COMPLETED';
  }
}

function normalizeSourceType(value: string): ReconciliationSourceType {
  switch (value) {
    case 'PAYMENT_PROVIDER':
    case 'INVESTMENT_PARTNER':
    case 'PAYROLL_SETTLEMENT':
      return value;
    default:
      return 'INVESTMENT_PARTNER';
  }
}

function parseDiscrepancySummary(jsonText: string | null): string | null {
  if (!jsonText) return null;
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    if (typeof parsed.summary === 'string' && parsed.summary.trim()) {
      return parsed.summary.trim();
    }
    if (typeof parsed.issue === 'string' && parsed.issue.trim()) {
      return parsed.issue.trim();
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveReconciliationAccess(
  sessionUser: AuthSessionUser,
  requestedCompanyId?: string
): Promise<ResolvedAccess> {
  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      fullName: true,
      email: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      phoneVerified: true,
    },
  });

  if (
    !dbUser ||
    dbUser.accountStatus !== 'active' ||
    (!dbUser.emailVerified && !dbUser.phoneVerified)
  ) {
    const fallback = DASHBOARD_ROUTES[sessionUser.accountType];
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpired,
      fallbackPath: fallback.path,
      fallbackLabel: fallback.label,
    };
  }

  const accountType = (
    dbUser.accountType === 'company_admin' ||
    dbUser.accountType === 'individual' ||
    dbUser.accountType === 'employee'
      ? dbUser.accountType
      : sessionUser.accountType
  ) as AccountType;

  const normalizedUser = {
    id: dbUser.id,
    fullName: dbUser.fullName,
    email: dbUser.email,
    accountType,
  };

  // Cek apakah pengguna memiliki kewenangan operasional (admin perusahaan aktif atau petugas integrasi)
  const operatorAuth = await resolveHrisIntegrationAuthorization(
    sessionUser,
    requestedCompanyId
  );

  if (operatorAuth.ok) {
    const company: OperatorCompanyOption = {
      companyId: operatorAuth.company.companyId,
      legalName: operatorAuth.company.legalName,
      accessRole: operatorAuth.company.accessRole,
    };
    const organizations: OperatorCompanyOption[] = operatorAuth.organizations.map((org) => ({
      companyId: org.companyId,
      legalName: org.legalName,
      accessRole: org.accessRole,
    }));

    return {
      ok: true,
      accessMode: 'operator',
      user: normalizedUser,
      company,
      organizations,
    };
  }

  if (operatorAuth.code === 'FORBIDDEN_ORG_SCOPE') {
    const fallback = DASHBOARD_ROUTES[accountType];
    return {
      ok: false,
      code: 'FORBIDDEN_ORG_SCOPE',
      message: C.unauthorizedOperator,
      fallbackPath: fallback.path,
      fallbackLabel: fallback.label,
    };
  }

  // Admin perusahaan yang belum terverifikasi perusahaan aktifnya tidak bisa mengakses data operasional
  if (accountType === 'company_admin') {
    const fallback = DASHBOARD_ROUTES.company_admin;
    return {
      ok: false,
      code: 'FORBIDDEN_ACCESS',
      message: C.unauthorizedOperator,
      fallbackPath: fallback.path,
      fallbackLabel: fallback.label,
    };
  }

  // Pengguna karyawan / individu hanya melihat transaksi bermasalah miliknya sendiri
  return {
    ok: true,
    accessMode: 'user',
    user: normalizedUser,
    company: null,
    organizations: [],
  };
}

const incidentInclude = {
  user: {
    select: { id: true, fullName: true, accountType: true },
  },
  company: {
    select: {
      id: true,
      name: true,
      profile: { select: { legalName: true } },
    },
  },
  resolvedBy: {
    select: { id: true, fullName: true },
  },
  paymentTransaction: {
    select: { id: true, amount: true, referenceCode: true },
  },
  investmentOrder: {
    select: { id: true, orderAmount: true, referenceCode: true },
  },
  payrollContribution: {
    select: { id: true, expectedAmount: true, referenceCode: true },
  },
  payrollSettlement: {
    select: { id: true, expectedAmount: true, receivedAmount: true, referenceCode: true },
  },
  redemptionOrder: {
    select: { id: true, requestedAmount: true, netPayoutAmount: true, referenceCode: true },
  },
  investmentTransaction: {
    select: { id: true, requestedAmount: true, confirmedAmount: true, referenceCode: true },
  },
  cancellationRefundRequests: {
    orderBy: { createdAt: 'desc' as const },
    take: 1,
  },
  reconciliationItems: {
    orderBy: { createdAt: 'desc' as const },
    take: 1,
    include: {
      batch: { select: { batchCode: true } },
      reviewedBy: { select: { fullName: true } },
    },
  },
} satisfies Prisma.FailedTransactionIncidentInclude;

type IncidentWithRelations = Prisma.FailedTransactionIncidentGetPayload<{
  include: typeof incidentInclude;
}>;

function mapRefundRow(
  row: IncidentWithRelations['cancellationRefundRequests'][number]
): RefundRequestSummary {
  const updatedAt = row.sourceUpdatedAt ?? row.updatedAt;
  return {
    id: row.id,
    referenceCode: row.referenceCode,
    requestType: (row.requestType === 'CANCELLATION'
      ? 'CANCELLATION'
      : 'REFUND') as CancellationRefundRequestType,
    currency: row.currency || 'IDR',
    requestedAmountIdr: decimalToNumber(row.requestedAmount),
    confirmedRefundAmountIdr: decimalToNumber(row.confirmedRefundAmount),
    reasonCategory: row.reasonCategory,
    reasonDetail: row.reasonDetail,
    requestStatus: normalizeRefundRequestStatus(row.requestStatus),
    providerOutcomeStatus: normalizeRefundOutcome(row.providerOutcomeStatus),
    providerOrPartnerName: row.providerOrPartnerName,
    externalRequestRef: row.externalRequestRef,
    externalOutcomeRef: row.externalOutcomeRef,
    rawProviderStatus: row.rawProviderStatus,
    rejectionReasonSafe: row.rejectionReasonSafe,
    isSimulated: row.isSimulated,
    submittedAtIso: row.submittedAt ? row.submittedAt.toISOString() : null,
    submittedAtLabel: row.submittedAt
      ? formatWibDateTime(row.submittedAt.toISOString())
      : null,
    completedAtIso: row.completedAt ? row.completedAt.toISOString() : null,
    completedAtLabel: row.completedAt
      ? formatWibDateTime(row.completedAt.toISOString())
      : null,
    updatedAtIso: updatedAt.toISOString(),
    updatedAtLabel: formatWibDateTime(updatedAt.toISOString()),
  };
}

function mapReconciliationItemRow(row: {
  id: string;
  batchId: string;
  batch: { batchCode: string };
  incidentId: string | null;
  sourceTransactionType: string;
  internalReference: string | null;
  internalAmount: Prisma.Decimal | null;
  internalStatus: string | null;
  internalTimestamp: Date | null;
  externalReference: string | null;
  externalAmount: Prisma.Decimal | null;
  externalStatus: string | null;
  externalTimestamp: Date | null;
  externalEventId: string | null;
  currency: string;
  amountDifference: Prisma.Decimal | null;
  timeDifferenceSeconds: number | null;
  matchStatus: string;
  discrepancyDetailsJson: string | null;
  reviewStatus: string;
  sourceOfTruthConfirmed: boolean;
  reviewedBy: { fullName: string } | null;
  reviewedAt: Date | null;
  resolutionDecision: string | null;
  resolutionNotes: string | null;
  historySyncedAt: Date | null;
  createdAt: Date;
}): ReconciliationItemView {
  const sourceTransactionType = normalizeSourceTransactionType(row.sourceTransactionType);
  return {
    id: row.id,
    batchId: row.batchId,
    batchCode: row.batch.batchCode,
    incidentId: row.incidentId,
    sourceTransactionType,
    sourceTransactionLabel: SOURCE_TRANSACTION_LABELS[sourceTransactionType],
    internalReference: row.internalReference,
    internalAmountIdr: decimalToNumber(row.internalAmount),
    internalStatus: row.internalStatus,
    internalTimestampIso: row.internalTimestamp ? row.internalTimestamp.toISOString() : null,
    internalTimestampLabel: row.internalTimestamp
      ? formatWibDateTime(row.internalTimestamp.toISOString())
      : null,
    externalReference: row.externalReference,
    externalAmountIdr: decimalToNumber(row.externalAmount),
    externalStatus: row.externalStatus,
    externalTimestampIso: row.externalTimestamp ? row.externalTimestamp.toISOString() : null,
    externalTimestampLabel: row.externalTimestamp
      ? formatWibDateTime(row.externalTimestamp.toISOString())
      : null,
    externalEventId: row.externalEventId,
    currency: row.currency || 'IDR',
    amountDifferenceIdr: decimalToNumber(row.amountDifference),
    timeDifferenceSeconds: row.timeDifferenceSeconds,
    matchStatus: normalizeMatchStatus(row.matchStatus),
    reviewStatus: normalizeReviewStatus(row.reviewStatus),
    sourceOfTruthConfirmed: row.sourceOfTruthConfirmed,
    discrepancySummary: parseDiscrepancySummary(row.discrepancyDetailsJson),
    resolutionDecision: row.resolutionDecision,
    resolutionNotes: row.resolutionNotes,
    reviewedByName: row.reviewedBy?.fullName ?? null,
    reviewedAtIso: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    reviewedAtLabel: row.reviewedAt ? formatWibDateTime(row.reviewedAt.toISOString()) : null,
    historySyncedAtIso: row.historySyncedAt ? row.historySyncedAt.toISOString() : null,
    fetchedAtLabel: formatWibDateTime(row.createdAt.toISOString()),
  };
}

function mapIncidentRow(row: IncidentWithRelations): FailedTransactionIncidentItem {
  const sourceTransactionType = normalizeSourceTransactionType(row.sourceTransactionType);
  const failureCategory = normalizeFailureCategory(row.failureCategory);
  const status = normalizeIncidentStatus(row.status);
  const latestRec = row.reconciliationItems[0]
    ? mapReconciliationItemRow(row.reconciliationItems[0])
    : null;
  const latestRefund = row.cancellationRefundRequests[0]
    ? mapRefundRow(row.cancellationRefundRequests[0])
    : null;

  const amountIdr =
    decimalToNumber(row.paymentTransaction?.amount) ??
    decimalToNumber(row.investmentOrder?.orderAmount) ??
    decimalToNumber(row.payrollSettlement?.expectedAmount) ??
    decimalToNumber(row.payrollContribution?.expectedAmount) ??
    decimalToNumber(row.redemptionOrder?.requestedAmount) ??
    decimalToNumber(row.investmentTransaction?.requestedAmount) ??
    latestRec?.internalAmountIdr ??
    latestRefund?.requestedAmountIdr ??
    null;

  const eligibility = evaluateRefundEligibility({
    sourceTransactionType,
    failureCategory,
    incidentStatus: status,
  });

  return {
    id: row.id,
    ticketCode: row.ticketCode,
    userId: row.userId,
    userFullName: row.user?.fullName ?? null,
    companyId: row.companyId,
    companyName: row.company?.profile?.legalName?.trim() || row.company?.name || null,
    sourceTransactionType,
    sourceTransactionLabel: SOURCE_TRANSACTION_LABELS[sourceTransactionType],
    internalReference: row.internalReference,
    externalReference: row.externalReference,
    providerOrPartnerName: row.providerOrPartnerName,
    failureCategory,
    failureCategoryLabel: FAILURE_CATEGORY_LABELS[failureCategory],
    failureCode: row.failureCode,
    failureReasonSafe: row.failureReasonSafe,
    followUpAction: row.followUpAction,
    status,
    amountIdr,
    resolutionNotes: row.resolutionNotes,
    resolvedByName: row.resolvedBy?.fullName ?? null,
    isSimulated: row.isSimulated,
    occurredAtIso: row.occurredAt.toISOString(),
    occurredAtLabel: formatWibDateTime(row.occurredAt.toISOString()),
    resolvedAtIso: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    resolvedAtLabel: row.resolvedAt ? formatWibDateTime(row.resolvedAt.toISOString()) : null,
    refundEligible: eligibility.eligible,
    refundIneligibleReason: eligibility.reason,
    latestRefundRequest: latestRefund,
    latestReconciliationItem: latestRec,
  };
}

async function notifyAffectedPartiesForIncident(params: {
  incidentId: string;
  ticketCode: string;
  internalReference: string | null;
  providerOrPartnerName: string | null;
  userId: string | null;
  companyId: string | null;
  eventKind:
    | 'incident_recorded'
    | 'retry_processed'
    | 'refund_requested'
    | 'refund_processing'
    | 'refund_completed'
    | 'refund_rejected'
    | 'manual_resolved';
  safeReason?: string | null;
  refundReferenceCode?: string | null;
  idempotencySeed: string;
}): Promise<number> {
  const recipients = new Map<string, AccountType>();

  if (params.userId) {
    const owner = await prisma.user.findUnique({
      where: { id: params.userId },
      select: { id: true, accountType: true, accountStatus: true },
    });
    if (owner && owner.accountStatus === 'active') {
      const role: AccountType =
        owner.accountType === 'company_admin' ||
        owner.accountType === 'individual' ||
        owner.accountType === 'employee'
          ? owner.accountType
          : 'employee';
      recipients.set(owner.id, role);
    }
  }

  if (params.companyId) {
    const admins = await prisma.companyAdmin.findMany({
      where: { companyId: params.companyId, status: 'active' },
      select: { userId: true },
      take: 5,
    });
    for (const admin of admins) {
      if (!recipients.has(admin.userId)) {
        recipients.set(admin.userId, 'company_admin');
      }
    }
  }

  let sentCount = 0;
  for (const [recipientUserId, recipientRole] of Array.from(recipients.entries())) {
    const result = await notifyTransactionResolutionEvent({
      recipientUserId,
      recipientRole,
      companyId: params.companyId,
      incidentId: params.incidentId,
      ticketCode: params.ticketCode,
      internalReference: params.internalReference,
      providerOrPartnerName: params.providerOrPartnerName,
      eventKind: params.eventKind,
      safeReason: params.safeReason,
      refundReferenceCode: params.refundReferenceCode,
      idempotencyKey: `pb35:${params.eventKind}:${params.idempotencySeed}:${recipientUserId}`,
    }).catch(() => null);

    if (result?.ok) {
      sentCount += 1;
    }
  }

  return sentCount;
}

/**
 * Helper lintas modul PB-35: menangkap transaksi gagal atau selisih rekonsiliasi secara atomik
 * (mencatat FailedTransactionIncident, opsional ReconciliationBatch/Item, AuditLog PB-25,
 * dan mengirim pemberitahuan PB-24 ke pihak terkait).
 */
export async function captureFailedTransactionIncident(
  input: CaptureFailedTransactionIncidentInput
): Promise<{
  incidentId: string;
  ticketCode: string;
  reconciliationItemId: string | null;
}> {
  const now = input.now ?? new Date();
  const ticketCode = generatePaymentCode('INC', now);

  const created = await prisma.$transaction(async (tx) => {
    const incident = await tx.failedTransactionIncident.create({
      data: {
        ticketCode,
        userId: input.userId ?? null,
        companyId: input.companyId ?? null,
        sourceTransactionType: input.sourceTransactionType,
        paymentTransactionId: input.paymentTransactionId ?? null,
        investmentOrderId: input.investmentOrderId ?? null,
        payrollContributionId: input.payrollContributionId ?? null,
        payrollSettlementId: input.payrollSettlementId ?? null,
        redemptionOrderId: input.redemptionOrderId ?? null,
        investmentTransactionId: input.investmentTransactionId ?? null,
        internalReference: input.internalReference ?? null,
        externalReference: input.externalReference ?? null,
        providerOrPartnerName: input.providerOrPartnerName ?? null,
        failureCategory: input.failureCategory,
        failureCode: input.failureCode ?? null,
        failureReasonSafe: input.failureReasonSafe,
        followUpAction: input.followUpAction ?? null,
        status: input.initialStatus ?? 'OPEN',
        isSimulated: input.isSimulated ?? true,
        occurredAt: now,
      },
      select: { id: true, ticketCode: true },
    });

    let reconciliationItemId: string | null = null;
    if (input.reconciliationSnapshot) {
      const snap = input.reconciliationSnapshot;
      const batch = await tx.reconciliationBatch.create({
        data: {
          batchCode: generatePaymentCode('REC', now),
          sourceType: snap.sourceType,
          providerName:
            input.providerOrPartnerName ?? resolveProviderNameForSource(snap.sourceType),
          triggerMode: 'MANUAL',
          triggeredByUserId: input.actorUserId ?? null,
          periodStart: new Date(now.getTime() - 24 * 60 * 60 * 1000),
          periodEnd: now,
          status: 'COMPLETED',
          totalRecordsChecked: 1,
          matchedCount: snap.matchStatus === 'MATCHED' ? 1 : 0,
          mismatchCount: snap.matchStatus.startsWith('MISMATCH') ? 1 : 0,
          unmatchedCount: snap.matchStatus.startsWith('UNMATCHED') ? 1 : 0,
          needsReviewCount: snap.matchStatus === 'MATCHED' ? 0 : 1,
          resolvedCount: 0,
          isSimulated: input.isSimulated ?? true,
          startedAt: now,
          completedAt: now,
        },
        select: { id: true },
      });

      const amountDifference =
        snap.internalAmountIdr != null && snap.externalAmountIdr != null
          ? snap.internalAmountIdr - snap.externalAmountIdr
          : null;

      const recItem = await tx.reconciliationItem.create({
        data: {
          batchId: batch.id,
          incidentId: incident.id,
          sourceTransactionType: input.sourceTransactionType,
          paymentTransactionId: input.paymentTransactionId ?? null,
          investmentOrderId: input.investmentOrderId ?? null,
          payrollSettlementId: input.payrollSettlementId ?? null,
          redemptionOrderId: input.redemptionOrderId ?? null,
          investmentTransactionId: input.investmentTransactionId ?? null,
          internalReference: input.internalReference ?? null,
          internalAmount:
            snap.internalAmountIdr != null
              ? new Prisma.Decimal(snap.internalAmountIdr)
              : null,
          internalStatus: snap.internalStatus,
          internalTimestamp: now,
          externalReference: input.externalReference ?? null,
          externalAmount:
            snap.externalAmountIdr != null
              ? new Prisma.Decimal(snap.externalAmountIdr)
              : null,
          externalStatus: snap.externalStatus,
          externalTimestamp:
            snap.timeDifferenceSeconds != null
              ? new Date(now.getTime() + snap.timeDifferenceSeconds * 1000)
              : now,
          externalEventId: `pb35-inc:${incident.ticketCode}`,
          currency: 'IDR',
          amountDifference:
            amountDifference != null ? new Prisma.Decimal(amountDifference) : null,
          timeDifferenceSeconds: snap.timeDifferenceSeconds ?? null,
          matchStatus: snap.matchStatus,
          discrepancyDetailsJson: snap.discrepancyDetails
            ? JSON.stringify(snap.discrepancyDetails)
            : null,
          reviewStatus: snap.matchStatus === 'MATCHED' ? 'NOT_REQUIRED' : 'NEEDS_REVIEW',
          sourceOfTruthConfirmed: false,
        },
        select: { id: true },
      });

      reconciliationItemId = recItem.id;
    }

    await recordAuditEvent(
      {
        actorUserId: input.actorUserId ?? null,
        subjectUserId: input.userId ?? input.actorUserId ?? null,
        companyId: input.companyId ?? null,
        actorRole: input.actorRole ?? null,
        action: PAYMENT_AUDIT_ACTIONS.incidentCaptured,
        entityType: 'failed_transaction_incident',
        entityId: incident.id,
        eventCategory: 'INTEGRATION',
        severity: 'WARNING',
        metadata: {
          ticketCode: incident.ticketCode,
          sourceTransactionType: input.sourceTransactionType,
          failureCategory: input.failureCategory,
          failureCode: input.failureCode ?? null,
          internalReference: input.internalReference ?? null,
          externalReference: input.externalReference ?? null,
          isSimulated: input.isSimulated ?? true,
        },
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
      },
      tx
    );

    return {
      incidentId: incident.id,
      ticketCode: incident.ticketCode,
      reconciliationItemId,
    };
  });

  await notifyAffectedPartiesForIncident({
    incidentId: created.incidentId,
    ticketCode: created.ticketCode,
    internalReference: input.internalReference ?? null,
    providerOrPartnerName: input.providerOrPartnerName ?? null,
    userId: input.userId ?? null,
    companyId: input.companyId ?? null,
    eventKind: 'incident_recorded',
    safeReason: input.failureReasonSafe,
    idempotencySeed: `captured-${created.incidentId}`,
  });

  return created;
}

/**
 * Secara otomatis menangkap transaksi gagal/selisih nyata dari tabel PB-30..PB-34 yang belum
 * memiliki tiket insiden pada ruang lingkup pengguna atau perusahaan.
 */
async function syncUncapturedRealFailures(params: {
  accessMode: ReconciliationAccessMode;
  userId: string;
  companyId: string | null;
}) {
  // Tangkap PayrollFundSettlement berstatus FAILED / MISMATCH_HELD / NEEDS_REVIEW yang belum tercatat
  const problemSettlements = await prisma.payrollFundSettlement.findMany({
    where: {
      ...(params.accessMode === 'operator' && params.companyId
        ? { companyId: params.companyId }
        : { userId: params.userId }),
      OR: [
        { disbursementStatus: { in: ['FAILED', 'NEEDS_REVIEW'] } },
        { receiptConfirmationStatus: { in: ['FAILED', 'MISMATCH_HELD'] } },
      ],
      failedTransactionIncidents: { none: {} },
    },
    include: {
      partner: { select: { name: true } },
    },
    take: 10,
  });

  for (const row of problemSettlements) {
    const isMismatch =
      row.receiptConfirmationStatus === 'MISMATCH_HELD' ||
      row.partnerResponseStatus === 'MISMATCH';
    const expected = Math.round(decimalToNumber(row.expectedAmount) ?? 0);
    const received =
      row.receivedAmount != null ? Math.round(decimalToNumber(row.receivedAmount) ?? 0) : null;

    await captureFailedTransactionIncident({
      actorUserId: params.userId,
      actorRole: params.accessMode === 'operator' ? 'company_admin' : 'employee',
      userId: row.userId,
      companyId: row.companyId,
      sourceTransactionType: 'PAYROLL_SETTLEMENT',
      payrollContributionId: row.contributionId,
      payrollSettlementId: row.id,
      internalReference: row.referenceCode,
      externalReference: row.externalSettlementRef,
      providerOrPartnerName: row.partner.name,
      failureCategory: isMismatch ? 'SETTLEMENT_DISCREPANCY' : 'PARTNER_FAILED',
      failureCode: isMismatch ? 'PB33-MISMATCH-HELD' : 'PB33-DISB-FAILED',
      failureReasonSafe:
        row.discrepancyReasonSafe ||
        row.failureReasonSafe ||
        'Penyaluran atau konfirmasi penerimaan dana payroll memerlukan pemeriksaan lanjut.',
      followUpAction: isMismatch
        ? 'Periksa selisih nominal bersama mitra investasi, lalu selesaikan secara manual setelah ada konfirmasi sumber berwenang.'
        : 'Jalankan ulang penyaluran dana payroll atau tandai pengembalian dana sesuai hasil verifikasi mitra.',
      initialStatus: isMismatch ? 'IN_REVIEW' : 'OPEN',
      isSimulated: row.isSimulated,
      reconciliationSnapshot: {
        sourceType: 'PAYROLL_SETTLEMENT',
        internalAmountIdr: expected,
        externalAmountIdr: received,
        internalStatus: row.disbursementStatus,
        externalStatus: row.rawPartnerStatus ?? row.partnerResponseStatus,
        matchStatus: isMismatch ? 'MISMATCH_AMOUNT' : 'MISMATCH_STATUS',
        discrepancyDetails: {
          summary:
            row.discrepancyReasonSafe ||
            row.failureReasonSafe ||
            'Tertangkap otomatis dari penyelesaian dana payroll PB-33.',
        },
      },
    }).catch(() => {});
  }

  // Tangkap InvestmentOrder yang berstatus FAILED / REJECTED yang belum tercatat
  const problemOrders = await prisma.investmentOrder.findMany({
    where: {
      ...(params.accessMode === 'user' ? { userId: params.userId } : {}),
      orderStatus: { in: ['FAILED', 'REJECTED'] },
      failedTransactionIncidents: { none: {} },
    },
    include: {
      partner: { select: { name: true } },
    },
    take: 10,
  });

  for (const order of problemOrders) {
    if (params.accessMode === 'operator' && params.companyId) {
      const emp = await prisma.employeeProfile.findUnique({
        where: { userId: order.userId },
        select: { companyId: true },
      });
      if (emp?.companyId !== params.companyId) continue;
    }

    await captureFailedTransactionIncident({
      actorUserId: params.userId,
      actorRole: params.accessMode === 'operator' ? 'company_admin' : 'employee',
      userId: order.userId,
      companyId: params.companyId,
      sourceTransactionType: 'PURCHASE_ORDER',
      investmentOrderId: order.id,
      investmentTransactionId: order.investmentTransactionId,
      internalReference: order.referenceCode,
      externalReference: order.externalOrderRef,
      providerOrPartnerName: order.partner.name,
      failureCategory:
        order.orderStatus === 'REJECTED' ? 'PARTNER_REJECTED' : 'PARTNER_FAILED',
      failureCode: order.safeErrorCode ?? 'PB31-ORDER-FAILED',
      failureReasonSafe:
        order.statusReasonSafe ??
        'Pesanan pembelian investasi tidak berhasil diproses oleh mitra investasi.',
      followUpAction:
        'Jalankan ulang penerusan pesanan ke mitra atau ajukan pengembalian dana bila dana sudah terdebet.',
      initialStatus: 'OPEN',
      isSimulated: order.isSimulated,
    }).catch(() => {});
  }
}

/**
 * Memuat ruang kerja Penanganan Transaksi Gagal & Rekonsiliasi (PB-35) sesuai peran sesi JWT.
 */
export async function getReconciliationWorkspaceBySession(
  sessionUser: AuthSessionUser,
  options?: {
    requestedCompanyId?: string;
    focusedIncidentId?: string;
    ipAddress?: string | null;
    userAgent?: string | null;
  }
): Promise<LoadReconciliationWorkspaceResult> {
  try {
    const access = await resolveReconciliationAccess(
      sessionUser,
      options?.requestedCompanyId
    );

    if (!access.ok) {
      if (
        access.code === 'FORBIDDEN_ACCESS' ||
        access.code === 'FORBIDDEN_ORG_SCOPE'
      ) {
        await recordAuditEvent({
          actorUserId: sessionUser.id,
          actorRole: sessionUser.accountType,
          action: PAYMENT_AUDIT_ACTIONS.reconciliationAccessDenied,
          entityType: 'reconciliation_batch',
          entityId: options?.requestedCompanyId ?? sessionUser.id,
          outcome: 'DENIED',
          denialReason: access.code,
          ipAddress: options?.ipAddress ?? null,
          userAgent: options?.userAgent ?? null,
        }).catch(() => {});
      }

      return access;
    }

    // Sinkronisasi transaksi gagal eksisting dari PB-30..PB-34 agar langsung muncul
    await syncUncapturedRealFailures({
      accessMode: access.accessMode,
      userId: access.user.id,
      companyId: access.company?.companyId ?? null,
    });

    // Validasi khusus bila membuka detail insiden langsung (/penanganan-transaksi/[incidentId])
    if (options?.focusedIncidentId) {
      const targetIncident = await prisma.failedTransactionIncident.findUnique({
        where: { id: options.focusedIncidentId },
        select: { id: true, userId: true, companyId: true },
      });

      if (!targetIncident) {
        const fallback = DASHBOARD_ROUTES[access.user.accountType];
        return {
          ok: false,
          code: 'INCIDENT_NOT_FOUND',
          message: 'Data insiden transaksi tidak ditemukan atau sudah tidak tersedia.',
          fallbackPath: fallback.path,
          fallbackLabel: fallback.label,
        };
      }

      const isAllowed =
        access.accessMode === 'operator'
          ? targetIncident.companyId === access.company.companyId ||
            targetIncident.userId === access.user.id
          : targetIncident.userId === access.user.id;

      if (!isAllowed) {
        await recordAuditEvent({
          actorUserId: access.user.id,
          actorRole: access.user.accountType,
          companyId: access.company?.companyId ?? null,
          action: PAYMENT_AUDIT_ACTIONS.incidentAccessDenied,
          entityType: 'failed_transaction_incident',
          entityId: targetIncident.id,
          outcome: 'DENIED',
          denialReason:
            access.accessMode === 'operator'
              ? 'FORBIDDEN_ORG_SCOPE'
              : 'NOT_RESOURCE_OWNER',
          ipAddress: options.ipAddress ?? null,
          userAgent: options.userAgent ?? null,
        }).catch(() => {});

        const fallback = DASHBOARD_ROUTES[access.user.accountType];
        return {
          ok: false,
          code: 'FORBIDDEN_ACCESS',
          message: C.unauthorizedTransaction,
          fallbackPath: fallback.path,
          fallbackLabel: fallback.label,
        };
      }
    }

    const incidentWhere: Prisma.FailedTransactionIncidentWhereInput =
      access.accessMode === 'operator'
        ? {
            OR: [
              { companyId: access.company.companyId },
              { userId: access.user.id },
            ],
          }
        : { userId: access.user.id };

    const incidentRows = await prisma.failedTransactionIncident.findMany({
      where: incidentWhere,
      include: incidentInclude,
      orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
      take: 60,
    });

    const incidents = incidentRows.map(mapIncidentRow);

    let batches: ReconciliationBatchSummary[] = [];
    let reconciliationItems: ReconciliationItemView[] = [];

    if (access.accessMode === 'operator') {
      const incidentIds = incidentRows.map((r) => r.id);
      const batchRows = await prisma.reconciliationBatch.findMany({
        where: {
          OR: [
            { triggeredByUserId: access.user.id },
            ...(incidentIds.length > 0
              ? [{ items: { some: { incidentId: { in: incidentIds } } } }]
              : []),
            {
              items: {
                some: {
                  payrollSettlement: { companyId: access.company.companyId },
                },
              },
            },
          ],
        },
        include: {
          triggeredBy: { select: { fullName: true } },
        },
        orderBy: { startedAt: 'desc' },
        take: 15,
      });

      batches = batchRows.map((b) => {
        const sourceType = normalizeSourceType(b.sourceType);
        return {
          id: b.id,
          batchCode: b.batchCode,
          sourceType,
          sourceTypeLabel: RECONCILIATION_SOURCE_LABELS[sourceType],
          providerName: b.providerName,
          triggerMode: b.triggerMode === 'SCHEDULED' ? 'SCHEDULED' : 'MANUAL',
          status: normalizeBatchStatus(b.status),
          totalRecordsChecked: b.totalRecordsChecked,
          matchedCount: b.matchedCount,
          mismatchCount: b.mismatchCount,
          unmatchedCount: b.unmatchedCount,
          needsReviewCount: b.needsReviewCount,
          resolvedCount: b.resolvedCount,
          isSimulated: b.isSimulated,
          safeErrorCode: b.safeErrorCode,
          safeErrorSummary: b.safeErrorSummary,
          startedAtIso: b.startedAt.toISOString(),
          startedAtLabel: formatWibDateTime(b.startedAt.toISOString()),
          completedAtIso: b.completedAt ? b.completedAt.toISOString() : null,
          completedAtLabel: b.completedAt
            ? formatWibDateTime(b.completedAt.toISOString())
            : null,
          triggeredByName: b.triggeredBy?.fullName ?? null,
        };
      });

      const batchIds = batchRows.map((b) => b.id);
      if (batchIds.length > 0) {
        const itemRows = await prisma.reconciliationItem.findMany({
          where: { batchId: { in: batchIds } },
          include: {
            batch: { select: { batchCode: true } },
            reviewedBy: { select: { fullName: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 80,
        });
        reconciliationItems = itemRows.map(mapReconciliationItemRow);
      }
    }

    const metrics: ReconciliationSummaryMetrics = {
      totalIncidents: incidents.length,
      openIncidentsCount: incidents.filter(
        (i) => i.status === 'OPEN' || i.status === 'WAITING_PARTNER'
      ).length,
      inReviewCount: incidents.filter((i) => i.status === 'IN_REVIEW').length,
      matchedCount: reconciliationItems.filter(
        (r) => r.matchStatus === 'MATCHED' && r.reviewStatus !== 'CONFIRMED_RESOLVED'
      ).length,
      needsReviewCount: reconciliationItems.filter(
        (r) =>
          (r.reviewStatus === 'NEEDS_REVIEW' || r.reviewStatus === 'IN_REVIEW') &&
          !r.matchStatus.startsWith('UNMATCHED')
      ).length,
      incompleteCount:
        reconciliationItems.filter((r) => r.matchStatus.startsWith('UNMATCHED')).length +
        batches.filter((b) => b.status === 'INCOMPLETE' || b.status === 'FAILED').length,
      resolvedCount: incidents.filter(
        (i) => i.status === 'RESOLVED' || i.status === 'CLOSED'
      ).length,
      activeRefundsCount: incidents.filter(
        (i) =>
          i.latestRefundRequest &&
          ['REQUESTED', 'SUBMITTED', 'PROCESSING', 'APPROVED'].includes(
            i.latestRefundRequest.requestStatus
          )
      ).length,
    };

    return {
      ok: true,
      data: {
        accessMode: access.accessMode,
        user: access.user,
        company: access.company,
        organizations: access.organizations,
        focusedIncidentId: options?.focusedIncidentId ?? null,
        metrics,
        incidents,
        latestBatch: batches[0] ?? null,
        batches,
        reconciliationItems,
      },
    };
  } catch {
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.loadFailed,
    };
  }
}

/**
 * Mensimulasikan & menangkap transaksi gagal atau selisih rekonsiliasi baru di mode sandbox.
 */
export async function simulateFailedTransactionBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: ReconciliationRequestContext
): Promise<CaptureIncidentActionResult> {
  const parsed = simulateFailedTransactionSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message:
        parsed.error.issues[0]?.message ?? 'Parameter simulasi transaksi gagal tidak valid.',
    };
  }

  const access = await resolveReconciliationAccess(sessionUser, parsed.data.companyId);
  if (!access.ok) {
    return {
      ok: false,
      code: access.code === 'UNAUTHENTICATED' ? 'UNAUTHENTICATED' : 'FORBIDDEN',
      message: access.message,
    };
  }

  const now = ctx?.now ?? new Date();
  const blueprint = buildSimulatedFailureBlueprint(parsed.data.scenario, now);

  let targetUserId: string = access.user.id;
  let targetCompanyId: string | null = access.company?.companyId ?? null;

  if (access.accessMode === 'operator' && targetCompanyId) {
    const firstEmployee = await prisma.employeeProfile.findFirst({
      where: { companyId: targetCompanyId, membershipStatus: 'active' },
      orderBy: { createdAt: 'asc' },
      select: { userId: true },
    });
    if (firstEmployee) {
      targetUserId = firstEmployee.userId;
    }
  } else if (access.accessMode === 'user') {
    const emp = await prisma.employeeProfile.findUnique({
      where: { userId: access.user.id },
      select: { companyId: true },
    });
    targetCompanyId = emp?.companyId ?? null;
  }

  try {
    const sourceTypeForRec: ReconciliationSourceType =
      blueprint.sourceTransactionType === 'PAYROLL_SETTLEMENT'
        ? 'PAYROLL_SETTLEMENT'
        : blueprint.sourceTransactionType === 'PAYMENT'
          ? 'PAYMENT_PROVIDER'
          : 'INVESTMENT_PARTNER';

    const captured = await captureFailedTransactionIncident({
      actorUserId: access.user.id,
      actorRole: access.user.accountType,
      userId: targetUserId,
      companyId: targetCompanyId,
      sourceTransactionType: blueprint.sourceTransactionType,
      internalReference: blueprint.internalReference,
      externalReference: blueprint.externalReference,
      providerOrPartnerName: blueprint.providerOrPartnerName,
      failureCategory: blueprint.failureCategory,
      failureCode: blueprint.failureCode,
      failureReasonSafe: blueprint.failureReasonSafe,
      followUpAction: blueprint.followUpAction,
      initialStatus:
        blueprint.failureCategory === 'SETTLEMENT_DISCREPANCY' ? 'IN_REVIEW' : 'OPEN',
      isSimulated: true,
      reconciliationSnapshot: {
        sourceType: sourceTypeForRec,
        internalAmountIdr: blueprint.internalAmountIdr,
        externalAmountIdr: blueprint.externalAmountIdr,
        internalStatus: blueprint.internalStatus,
        externalStatus: blueprint.externalStatus,
        matchStatus: blueprint.matchStatus,
        timeDifferenceSeconds: blueprint.timeDifferenceSeconds,
        discrepancyDetails: blueprint.discrepancyDetails,
      },
      ipAddress: ctx?.ipAddress,
      userAgent: ctx?.userAgent,
      now,
    });

    return {
      ok: true,
      incidentId: captured.incidentId,
      ticketCode: captured.ticketCode,
      reconciliationItemId: captured.reconciliationItemId,
      message: `Insiden simulasi ${captured.ticketCode} berhasil ditangkap beserta jejak audit dan pemberitahuan terkait.`,
    };
  } catch {
    return {
      ok: false,
      code: 'FAILED',
      message: 'Gagal mencatat simulasi transaksi bermasalah. Silakan coba lagi.',
    };
  }
}

/**
 * Menjalankan batch rekonsiliasi manual untuk membandingkan referensi, nominal, status, dan waktu
 * antara data Orca dan penyedia pembayaran / mitra investasi (AC-3 & AC-4).
 */
export async function runReconciliationBatchBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: ReconciliationRequestContext
): Promise<RunReconciliationBatchResult> {
  const parsed = runReconciliationBatchSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Parameter rekonsiliasi tidak valid.',
    };
  }

  const access = await resolveReconciliationAccess(sessionUser, parsed.data.companyId);
  if (!access.ok) {
    return {
      ok: false,
      code: access.code === 'UNAUTHENTICATED' ? 'UNAUTHENTICATED' : 'FORBIDDEN',
      message: access.message,
    };
  }

  if (access.accessMode !== 'operator') {
    await recordAuditEvent({
      actorUserId: access.user.id,
      actorRole: access.user.accountType,
      action: PAYMENT_AUDIT_ACTIONS.reconciliationAccessDenied,
      entityType: 'reconciliation_batch',
      entityId: access.user.id,
      outcome: 'DENIED',
      denialReason: 'OPERATOR_ROLE_REQUIRED',
      ipAddress: ctx?.ipAddress ?? null,
      userAgent: ctx?.userAgent ?? null,
    }).catch(() => {});

    return {
      ok: false,
      code: 'FORBIDDEN',
      message: C.unauthorizedOperator,
    };
  }

  const now = ctx?.now ?? new Date();
  const batchCode = generatePaymentCode('REC', now);
  const providerName = resolveProviderNameForSource(parsed.data.sourceType);
  const periodStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // UF35 H: Data pembanding tidak tersedia atau integrasi timeout
  if (parsed.data.scenario === 'provider_timeout') {
    try {
      const incompleteBatch = await prisma.$transaction(async (tx) => {
        const created = await tx.reconciliationBatch.create({
          data: {
            batchCode,
            sourceType: parsed.data.sourceType,
            providerName,
            triggerMode: 'MANUAL',
            triggeredByUserId: access.user.id,
            periodStart,
            periodEnd: now,
            status: 'INCOMPLETE',
            totalRecordsChecked: 0,
            matchedCount: 0,
            mismatchCount: 0,
            unmatchedCount: 0,
            needsReviewCount: 0,
            resolvedCount: 0,
            isSimulated: true,
            safeErrorCode: 'ERR-RECON-TIMEOUT',
            safeErrorSummary: C.providerTimeoutBanner,
            startedAt: now,
            completedAt: now,
          },
          select: { id: true, batchCode: true },
        });

        await recordAuditEvent(
          {
            actorUserId: access.user.id,
            actorRole: access.user.accountType,
            companyId: access.company.companyId,
            action: PAYMENT_AUDIT_ACTIONS.reconciliationBatchIncomplete,
            entityType: 'reconciliation_batch',
            entityId: created.id,
            eventCategory: 'INTEGRATION',
            outcome: 'FAILED',
            severity: 'WARNING',
            metadata: {
              batchCode: created.batchCode,
              sourceType: parsed.data.sourceType,
              safeErrorCode: 'ERR-RECON-TIMEOUT',
            },
            ipAddress: ctx?.ipAddress ?? null,
            userAgent: ctx?.userAgent ?? null,
          },
          tx
        );

        return created;
      });

      return {
        ok: false,
        code: 'PROVIDER_UNAVAILABLE',
        message: C.providerTimeoutBanner,
        batchId: incompleteBatch.id,
        batchCode: incompleteBatch.batchCode,
      };
    } catch {
      return {
        ok: false,
        code: 'FAILED',
        message: 'Gagal mencatat status timeout rekonsiliasi.',
      };
    }
  }

  try {
    // Kumpulkan sumber transaksi Orca untuk dibandingkan (prioritas data nyata dari perusahaan)
    const settlements = await prisma.payrollFundSettlement.findMany({
      where: { companyId: access.company.companyId },
      orderBy: { createdAt: 'desc' },
      take: 4,
      select: {
        id: true,
        referenceCode: true,
        userId: true,
        expectedAmount: true,
        disbursementStatus: true,
        createdAt: true,
        investmentOrder: {
          select: { id: true, investmentTransactionId: true },
        },
      },
    });

    type CandidateRow = {
      userId: string | null;
      sourceTransactionType: SourceTransactionType;
      payrollSettlementId: string | null;
      investmentOrderId: string | null;
      investmentTransactionId: string | null;
      internalReference: string;
      internalAmountIdr: number;
      internalStatus: string;
      internalTimestamp: Date;
    };

    const candidates: CandidateRow[] = settlements.map((s) => ({
      userId: s.userId,
      sourceTransactionType: 'PAYROLL_SETTLEMENT',
      payrollSettlementId: s.id,
      investmentOrderId: s.investmentOrder?.id ?? null,
      investmentTransactionId: s.investmentOrder?.investmentTransactionId ?? null,
      internalReference: s.referenceCode,
      internalAmountIdr: Math.round(decimalToNumber(s.expectedAmount) ?? 500_000),
      internalStatus: s.disbursementStatus,
      internalTimestamp: s.createdAt,
    }));

    // Bila perusahaan belum memiliki data settlement/transaksi, gunakan 3 sampel simulasi sandbox
    if (candidates.length === 0) {
      const sampleEmp = await prisma.employeeProfile.findFirst({
        where: { companyId: access.company.companyId, membershipStatus: 'active' },
        select: { userId: true },
      });
      const fallbackUserId = sampleEmp?.userId ?? access.user.id;
      const defaultType: SourceTransactionType =
        parsed.data.sourceType === 'PAYMENT_PROVIDER'
          ? 'PAYMENT'
          : parsed.data.sourceType === 'PAYROLL_SETTLEMENT'
            ? 'PAYROLL_SETTLEMENT'
            : 'PURCHASE_ORDER';
      const prefix =
        defaultType === 'PAYMENT' ? 'PAY' : defaultType === 'PAYROLL_SETTLEMENT' ? 'STL' : 'ORD';

      candidates.push(
        {
          userId: fallbackUserId,
          sourceTransactionType: defaultType,
          payrollSettlementId: null,
          investmentOrderId: null,
          investmentTransactionId: null,
          internalReference: generatePaymentCode(prefix, now),
          internalAmountIdr: 500_000,
          internalStatus: 'BERHASIL',
          internalTimestamp: new Date(now.getTime() - 45 * 60 * 1000),
        },
        {
          userId: fallbackUserId,
          sourceTransactionType: defaultType,
          payrollSettlementId: null,
          investmentOrderId: null,
          investmentTransactionId: null,
          internalReference: generatePaymentCode(prefix, now),
          internalAmountIdr: 750_000,
          internalStatus: 'GAGAL',
          internalTimestamp: new Date(now.getTime() - 25 * 60 * 1000),
        },
        {
          userId: fallbackUserId,
          sourceTransactionType: defaultType,
          payrollSettlementId: null,
          investmentOrderId: null,
          investmentTransactionId: null,
          internalReference: generatePaymentCode(prefix, now),
          internalAmountIdr: 300_000,
          internalStatus: 'BERHASIL',
          internalTimestamp: new Date(now.getTime() - 10 * 60 * 1000),
        }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const batch = await tx.reconciliationBatch.create({
        data: {
          batchCode,
          sourceType: parsed.data.sourceType,
          providerName,
          triggerMode: 'MANUAL',
          triggeredByUserId: access.user.id,
          periodStart,
          periodEnd: now,
          status: 'RUNNING',
          isSimulated: true,
          startedAt: now,
        },
        select: { id: true, batchCode: true },
      });

      let matchedCount = 0;
      let mismatchCount = 0;
      let unmatchedCount = 0;
      let needsReviewCount = 0;
      const newIncidentNotifications: Array<{
        incidentId: string;
        ticketCode: string;
        internalReference: string | null;
        userId: string | null;
        safeReason: string;
      }> = [];

      for (let i = 0; i < candidates.length; i += 1) {
        const candidate = candidates[i];
        const compared = compareOrcaWithSimulatedExternal({
          internalReference: candidate.internalReference,
          internalAmountIdr: candidate.internalAmountIdr,
          internalStatus: candidate.internalStatus,
          internalTimestamp: candidate.internalTimestamp,
          scenario: parsed.data.scenario,
          index: i,
          now,
        });

        let incidentId: string | null = null;
        if (compared.matchStatus !== 'MATCHED') {
          mismatchCount += 1;
          needsReviewCount += 1;

          const incident = await tx.failedTransactionIncident.create({
            data: {
              ticketCode: generatePaymentCode('INC', now),
              userId: candidate.userId,
              companyId: access.company.companyId,
              sourceTransactionType: candidate.sourceTransactionType,
              payrollSettlementId: candidate.payrollSettlementId,
              investmentOrderId: candidate.investmentOrderId,
              investmentTransactionId: candidate.investmentTransactionId,
              internalReference: candidate.internalReference,
              externalReference: compared.externalReference,
              providerOrPartnerName: providerName,
              failureCategory:
                compared.matchStatus === 'MISMATCH_AMOUNT'
                  ? 'SETTLEMENT_DISCREPANCY'
                  : 'PARTNER_FAILED',
              failureCode: `RECON-${compared.matchStatus}`,
              failureReasonSafe: compared.discrepancySummary,
              followUpAction:
                'Periksa perbandingan data Orca vs eksternal, lalu jalankan ulang, tandai refund, atau selesaikan secara manual dengan catatan audit.',
              status: 'IN_REVIEW',
              isSimulated: true,
              occurredAt: now,
            },
            select: { id: true, ticketCode: true },
          });

          incidentId = incident.id;
          newIncidentNotifications.push({
            incidentId: incident.id,
            ticketCode: incident.ticketCode,
            internalReference: candidate.internalReference,
            userId: candidate.userId,
            safeReason: compared.discrepancySummary,
          });
        } else {
          matchedCount += 1;
        }

        await tx.reconciliationItem.create({
          data: {
            batchId: batch.id,
            incidentId,
            sourceTransactionType: candidate.sourceTransactionType,
            payrollSettlementId: candidate.payrollSettlementId,
            investmentOrderId: candidate.investmentOrderId,
            investmentTransactionId: candidate.investmentTransactionId,
            internalReference: candidate.internalReference,
            internalAmount: new Prisma.Decimal(candidate.internalAmountIdr),
            internalStatus: candidate.internalStatus,
            internalTimestamp: candidate.internalTimestamp,
            externalReference: compared.externalReference,
            externalAmount:
              compared.externalAmountIdr != null
                ? new Prisma.Decimal(compared.externalAmountIdr)
                : null,
            externalStatus: compared.externalStatus,
            externalTimestamp: compared.externalTimestamp,
            externalEventId: compared.externalEventId,
            currency: 'IDR',
            amountDifference:
              compared.amountDifferenceIdr != null
                ? new Prisma.Decimal(compared.amountDifferenceIdr)
                : null,
            timeDifferenceSeconds: compared.timeDifferenceSeconds,
            matchStatus: compared.matchStatus,
            discrepancyDetailsJson: JSON.stringify({
              summary: compared.discrepancySummary,
            }),
            reviewStatus: compared.matchStatus === 'MATCHED' ? 'NOT_REQUIRED' : 'NEEDS_REVIEW',
            sourceOfTruthConfirmed: false,
          },
        });
      }

      // UF35 A: Referensi eksternal tidak ditemukan di Orca (tidak membuat transaksi baru otomatis)
      if (parsed.data.scenario === 'external_unmatched') {
        const orphanExtRef = generatePaymentCode('EXT', now);
        const orphanSummary = `Data eksternal dengan referensi ${orphanExtRef} tidak ditemukan di Orca. Ditandai untuk pemeriksaan; tidak ada transaksi baru dibuat.`;
        unmatchedCount += 1;
        needsReviewCount += 1;

        const orphanIncident = await tx.failedTransactionIncident.create({
          data: {
            ticketCode: generatePaymentCode('INC', now),
            userId: null,
            companyId: access.company.companyId,
            sourceTransactionType: 'UNKNOWN_EXTERNAL',
            internalReference: null,
            externalReference: orphanExtRef,
            providerOrPartnerName: providerName,
            failureCategory: 'INVALID_CALLBACK',
            failureCode: 'RECON-UNMATCHED-EXT',
            failureReasonSafe: orphanSummary,
            followUpAction:
              'Telusuri laporan mitra terkait referensi eksternal ini sebelum mencatat keputusan penyelesaian.',
            status: 'IN_REVIEW',
            isSimulated: true,
            occurredAt: now,
          },
          select: { id: true, ticketCode: true },
        });

        await tx.reconciliationItem.create({
          data: {
            batchId: batch.id,
            incidentId: orphanIncident.id,
            sourceTransactionType: 'UNKNOWN_EXTERNAL',
            internalReference: null,
            internalAmount: null,
            internalStatus: null,
            internalTimestamp: null,
            externalReference: orphanExtRef,
            externalAmount: new Prisma.Decimal(500_000),
            externalStatus: 'SETTLED_EXTERNAL',
            externalTimestamp: now,
            externalEventId: `pb35-orphan:${orphanExtRef}`,
            currency: 'IDR',
            amountDifference: null,
            timeDifferenceSeconds: null,
            matchStatus: 'UNMATCHED_EXTERNAL',
            discrepancyDetailsJson: JSON.stringify({
              summary: orphanSummary,
            }),
            reviewStatus: 'NEEDS_REVIEW',
            sourceOfTruthConfirmed: false,
          },
        });

        newIncidentNotifications.push({
          incidentId: orphanIncident.id,
          ticketCode: orphanIncident.ticketCode,
          internalReference: orphanExtRef,
          userId: null,
          safeReason: orphanSummary,
        });
      }

      const totalRecordsChecked = matchedCount + mismatchCount + unmatchedCount;

      await tx.reconciliationBatch.update({
        where: { id: batch.id },
        data: {
          status: 'COMPLETED',
          totalRecordsChecked,
          matchedCount,
          mismatchCount,
          unmatchedCount,
          needsReviewCount,
          completedAt: now,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: access.user.id,
          actorRole: access.user.accountType,
          companyId: access.company.companyId,
          action: PAYMENT_AUDIT_ACTIONS.reconciliationBatchRun,
          entityType: 'reconciliation_batch',
          entityId: batch.id,
          eventCategory: 'INTEGRATION',
          metadata: {
            batchCode: batch.batchCode,
            sourceType: parsed.data.sourceType,
            scenario: parsed.data.scenario,
            totalRecordsChecked,
            matchedCount,
            mismatchCount,
            unmatchedCount,
            needsReviewCount,
            isSimulated: true,
          },
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        },
        tx
      );

      return {
        batchId: batch.id,
        batchCode: batch.batchCode,
        matchedCount,
        needsReviewCount,
        unmatchedCount,
        newIncidentNotifications,
      };
    });

    for (const item of result.newIncidentNotifications) {
      await notifyAffectedPartiesForIncident({
        incidentId: item.incidentId,
        ticketCode: item.ticketCode,
        internalReference: item.internalReference,
        providerOrPartnerName: providerName,
        userId: item.userId,
        companyId: access.company.companyId,
        eventKind: 'incident_recorded',
        safeReason: item.safeReason,
        idempotencySeed: `batch-${result.batchId}-${item.incidentId}`,
      });
    }

    return {
      ok: true,
      batchId: result.batchId,
      batchCode: result.batchCode,
      status: 'COMPLETED',
      matchedCount: result.matchedCount,
      needsReviewCount: result.needsReviewCount,
      unmatchedCount: result.unmatchedCount,
      message: `Batch rekonsiliasi ${result.batchCode} selesai: ${result.matchedCount} cocok, ${result.needsReviewCount} perlu pemeriksaan.`,
    };
  } catch {
    return {
      ok: false,
      code: 'FAILED',
      message: 'Proses rekonsiliasi gagal dijalankan. Silakan coba lagi.',
    };
  }
}

/**
 * Tindak lanjut rekonsiliasi oleh admin operasional berwenang:
 * - retry: jalankan ulang transaksi (simulasi)
 * - refund: tandai pengembalian dana secara terpisah dari status investasi
 * - manual_resolve: selesaikan selisih secara manual setelah konfirmasi sumber berwenang
 * Seluruh tindakan WAJIB mencatat AuditLog PB-25 secara atomik & mengirim notifikasi PB-24.
 */
export async function resolveReconciliationBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: ReconciliationRequestContext
): Promise<ResolveReconciliationActionResult> {
  const parsed = resolveReconciliationSchema.safeParse(rawPayload);
  if (!parsed.success) {
    const fieldErrors: Partial<
      Record<'resolutionNotes' | 'sourceOfTruthConfirmed' | 'actionType', string>
    > = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (
        key === 'resolutionNotes' ||
        key === 'sourceOfTruthConfirmed' ||
        key === 'actionType'
      ) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Data penyelesaian tidak valid.',
      fieldErrors,
    };
  }

  const access = await resolveReconciliationAccess(sessionUser, parsed.data.companyId);
  if (!access.ok) {
    return {
      ok: false,
      code: access.code === 'UNAUTHENTICATED' ? 'UNAUTHENTICATED' : 'FORBIDDEN',
      message: access.message,
    };
  }

  if (access.accessMode !== 'operator') {
    await recordAuditEvent({
      actorUserId: access.user.id,
      actorRole: access.user.accountType,
      action: PAYMENT_AUDIT_ACTIONS.reconciliationAccessDenied,
      entityType: 'failed_transaction_incident',
      entityId: parsed.data.incidentId,
      outcome: 'DENIED',
      denialReason: 'OPERATOR_ROLE_REQUIRED',
      ipAddress: ctx?.ipAddress ?? null,
      userAgent: ctx?.userAgent ?? null,
    }).catch(() => {});

    return {
      ok: false,
      code: 'FORBIDDEN',
      message: C.unauthorizedOperator,
    };
  }

  const incident = await prisma.failedTransactionIncident.findUnique({
    where: { id: parsed.data.incidentId },
    include: {
      reconciliationItems: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      cancellationRefundRequests: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      paymentTransaction: { select: { id: true, amount: true } },
      investmentOrder: { select: { id: true, orderAmount: true, investmentTransactionId: true } },
      payrollSettlement: { select: { id: true, expectedAmount: true } },
      redemptionOrder: { select: { id: true, requestedAmount: true } },
    },
  });

  if (!incident) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      message: 'Tiket insiden transaksi tidak ditemukan.',
    };
  }

  // Isolasi organisasi
  if (
    incident.companyId &&
    incident.companyId !== access.company.companyId &&
    incident.userId !== access.user.id
  ) {
    await recordAuditEvent({
      actorUserId: access.user.id,
      actorRole: access.user.accountType,
      companyId: access.company.companyId,
      action: PAYMENT_AUDIT_ACTIONS.reconciliationAccessDenied,
      entityType: 'failed_transaction_incident',
      entityId: incident.id,
      outcome: 'DENIED',
      denialReason: 'FORBIDDEN_ORG_SCOPE',
      ipAddress: ctx?.ipAddress ?? null,
      userAgent: ctx?.userAgent ?? null,
    }).catch(() => {});

    return {
      ok: false,
      code: 'FORBIDDEN',
      message: C.unauthorizedOperator,
    };
  }

  const now = ctx?.now ?? new Date();
  const { actionType, resolutionNotes, sourceOfTruthConfirmed, manualFinalOutcome } =
    parsed.data;
  const sourceType = normalizeSourceTransactionType(incident.sourceTransactionType);
  const failureCategory = normalizeFailureCategory(incident.failureCategory);
  const linkedRecItem =
    (parsed.data.reconciliationItemId
      ? await prisma.reconciliationItem.findUnique({
          where: { id: parsed.data.reconciliationItemId },
        })
      : null) ?? incident.reconciliationItems[0] ?? null;

  if (actionType === 'refund') {
    const eligibility = evaluateRefundEligibility({
      sourceTransactionType: sourceType,
      failureCategory,
      incidentStatus: incident.status,
    });
    if (!eligibility.eligible) {
      await recordAuditEvent({
        actorUserId: access.user.id,
        subjectUserId: incident.userId ?? access.user.id,
        actorRole: access.user.accountType,
        companyId: access.company.companyId,
        action: PAYMENT_AUDIT_ACTIONS.refundIneligibleDenied,
        entityType: 'failed_transaction_incident',
        entityId: incident.id,
        outcome: 'DENIED',
        denialReason: 'REFUND_NOT_ELIGIBLE',
        metadata: { ticketCode: incident.ticketCode, reason: eligibility.reason },
        ipAddress: ctx?.ipAddress ?? null,
        userAgent: ctx?.userAgent ?? null,
      }).catch(() => {});

      return {
        ok: false,
        code: 'NOT_ELIGIBLE',
        message: `${C.refundNotEligiblePrefix} ${eligibility.reason ?? ''}`.trim(),
      };
    }
  }

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      let nextIncidentStatus: IncidentStatus = 'RESOLVED';
      let refundReferenceCode: string | null = null;
      let auditAction: string = PAYMENT_AUDIT_ACTIONS.reconciliationManuallyResolved;
      let eventKind:
        | 'retry_processed'
        | 'refund_requested'
        | 'manual_resolved' = 'manual_resolved';
      let resolutionDecision = 'MANUAL_RESOLVED_CONFIRMED';

      const targetInvestmentTxId =
        incident.investmentTransactionId ??
        incident.investmentOrder?.investmentTransactionId ??
        null;

      if (actionType === 'retry') {
        nextIncidentStatus = 'RESOLVED';
        auditAction = PAYMENT_AUDIT_ACTIONS.reconciliationRetryExecuted;
        eventKind = 'retry_processed';
        resolutionDecision = 'RETRY_EXECUTED_SIMULATED';

        await tx.failedTransactionIncident.update({
          where: { id: incident.id },
          data: {
            status: nextIncidentStatus,
            followUpAction:
              'Transaksi telah dijalankan ulang ke penyedia/mitra pada mode simulasi.',
            resolvedByUserId: access.user.id,
            resolutionNotes,
            resolvedAt: now,
          },
        });

        if (linkedRecItem) {
          await tx.reconciliationItem.update({
            where: { id: linkedRecItem.id },
            data: {
              reviewStatus: 'CONFIRMED_RESOLVED',
              sourceOfTruthConfirmed: true,
              reviewedByUserId: access.user.id,
              reviewedAt: now,
              resolutionDecision,
              resolutionNotes,
              historySyncedAt: now,
            },
          });

          await tx.reconciliationBatch.update({
            where: { id: linkedRecItem.batchId },
            data: { resolvedCount: { increment: 1 } },
          });
        }

        // Perbarui riwayat transaksi PB-19 bila tertaut
        if (targetInvestmentTxId) {
          await tx.investmentTransaction.update({
            where: { id: targetInvestmentTxId },
            data: {
              partnerTransactionStatus: 'PROCESSING',
              statusSummary: `Tindak lanjut jalankan ulang (retry) dicatat oleh operasional (${incident.ticketCode}) pada mode simulasi.`,
              followUpGuidance: resolutionNotes,
              sourceUpdatedAt: now,
              lastReceivedAt: now,
            },
          });

          await tx.investmentTransactionEvent.upsert({
            where: {
              eventSource_externalEventId: {
                eventSource: 'INTERNAL_ORCA',
                externalEventId: `pb35-retry:${incident.id}:${now.getTime()}`,
              },
            },
            update: {},
            create: {
              transactionId: targetInvestmentTxId,
              eventSource: 'INTERNAL_ORCA',
              stageType: 'PARTNER_TRANSACTION',
              externalEventId: `pb35-retry:${incident.id}:${now.getTime()}`,
              externalReference: incident.externalReference,
              rawStatus: 'RETRY_DISPATCHED',
              normalizedStatus: 'PROCESSING',
              safeMessage: `Transaksi dijalankan ulang (PB-35 ${incident.ticketCode}).`,
              ingestionStatus: 'APPLIED',
              sourceUpdatedAt: now,
              receivedAt: now,
            },
          });
        }
      } else if (actionType === 'refund') {
        nextIncidentStatus = 'WAITING_PARTNER';
        auditAction = PAYMENT_AUDIT_ACTIONS.reconciliationRefundMarked;
        eventKind = 'refund_requested';
        resolutionDecision = 'REFUND_REQUESTED_TO_PROVIDER';

        const refundAmount =
          decimalToNumber(incident.paymentTransaction?.amount) ??
          decimalToNumber(incident.investmentOrder?.orderAmount) ??
          decimalToNumber(incident.payrollSettlement?.expectedAmount) ??
          decimalToNumber(linkedRecItem?.internalAmount) ??
          500_000;

        const existingActiveRefund = incident.cancellationRefundRequests[0];
        if (
          existingActiveRefund &&
          ['REQUESTED', 'SUBMITTED', 'PROCESSING', 'APPROVED'].includes(
            existingActiveRefund.requestStatus
          )
        ) {
          refundReferenceCode = existingActiveRefund.referenceCode;
          await tx.transactionCancellationRefundRequest.update({
            where: { id: existingActiveRefund.id },
            data: {
              reviewedByUserId: access.user.id,
              requestStatus: 'PROCESSING',
              reasonDetail: resolutionNotes,
              sourceUpdatedAt: now,
            },
          });
        } else {
          const newRefundRef = generatePaymentCode('RFD', now);
          refundReferenceCode = newRefundRef;
          await tx.transactionCancellationRefundRequest.create({
            data: {
              referenceCode: newRefundRef,
              userId: incident.userId ?? access.user.id,
              requestedByUserId: access.user.id,
              reviewedByUserId: access.user.id,
              incidentId: incident.id,
              sourceTransactionType:
                sourceType === 'PAYROLL_CONTRIBUTION' || sourceType === 'UNKNOWN_EXTERNAL'
                  ? 'PAYROLL_SETTLEMENT'
                  : sourceType,
              paymentTransactionId: incident.paymentTransactionId,
              investmentOrderId: incident.investmentOrderId,
              payrollSettlementId: incident.payrollSettlementId,
              redemptionOrderId: incident.redemptionOrderId,
              requestType: 'REFUND',
              currency: 'IDR',
              requestedAmount: new Prisma.Decimal(refundAmount),
              confirmedRefundAmount: null, // Hanya terisi setelah konfirmasi penyedia/mitra (AC-2)
              reasonCategory: incident.failureCategory,
              reasonDetail: resolutionNotes,
              requestStatus: 'PROCESSING',
              providerOutcomeStatus: 'PENDING',
              providerOrPartnerName:
                incident.providerOrPartnerName ?? 'Penyedia Pembayaran Contoh (Sandbox)',
              externalRequestRef: generatePaymentCode('EXT', now),
              rawProviderStatus: 'PROVIDER_REFUND_SUBMITTED',
              idempotencyKey:
                parsed.data.idempotencyKey ?? `pb35-op-rfd:${incident.id}`,
              isSimulated: true,
              submittedAt: now,
              sourceUpdatedAt: now,
            },
          });
        }

        await tx.failedTransactionIncident.update({
          where: { id: incident.id },
          data: {
            status: nextIncidentStatus,
            followUpAction: `Permintaan pengembalian dana (${refundReferenceCode}) telah ditandai & diteruskan ke penyedia. Status refund dicatat terpisah dari status investasi.`,
            assignedToUserId: access.user.id,
            resolutionNotes,
          },
        });

        if (linkedRecItem) {
          await tx.reconciliationItem.update({
            where: { id: linkedRecItem.id },
            data: {
              reviewStatus: 'IN_REVIEW',
              reviewedByUserId: access.user.id,
              reviewedAt: now,
              resolutionDecision,
              resolutionNotes,
            },
          });
        }
      } else {
        // manual_resolve (AC-5): wajib sourceOfTruthConfirmed === true + catatan audit wajib
        const finalChoice = manualFinalOutcome ?? 'CONFIRM_MATCHED_RESOLVED';
        nextIncidentStatus =
          finalChoice === 'KEEP_FAILED_CLOSED'
            ? 'CLOSED'
            : finalChoice === 'ESCALATE_WAITING_PARTNER'
              ? 'WAITING_PARTNER'
              : 'RESOLVED';
        resolutionDecision = finalChoice;
        auditAction = PAYMENT_AUDIT_ACTIONS.reconciliationManuallyResolved;
        eventKind = 'manual_resolved';

        await tx.failedTransactionIncident.update({
          where: { id: incident.id },
          data: {
            status: nextIncidentStatus,
            resolvedByUserId:
              nextIncidentStatus === 'WAITING_PARTNER' ? null : access.user.id,
            resolvedAt: nextIncidentStatus === 'WAITING_PARTNER' ? null : now,
            resolutionNotes,
            followUpAction:
              finalChoice === 'KEEP_FAILED_CLOSED'
                ? 'Ditutup sebagai gagal sesuai konfirmasi sumber berwenang.'
                : finalChoice === 'ESCALATE_WAITING_PARTNER'
                  ? 'Dieskalasi dan ditahan menunggu bukti konfirmasi tambahan dari mitra.'
                  : 'Diselesaikan berdasarkan konfirmasi sumber berwenang; riwayat dan audit telah diperbarui.',
          },
        });

        if (linkedRecItem) {
          const nextReviewStatus: ReconciliationReviewStatus =
            finalChoice === 'KEEP_FAILED_CLOSED'
              ? 'CLOSED'
              : finalChoice === 'ESCALATE_WAITING_PARTNER'
                ? 'IN_REVIEW'
                : 'CONFIRMED_RESOLVED';

          await tx.reconciliationItem.update({
            where: { id: linkedRecItem.id },
            data: {
              reviewStatus: nextReviewStatus,
              sourceOfTruthConfirmed,
              reviewedByUserId: access.user.id,
              reviewedAt: now,
              resolutionDecision,
              resolutionNotes,
              historySyncedAt: now,
            },
          });

          if (nextReviewStatus === 'CONFIRMED_RESOLVED' || nextReviewStatus === 'CLOSED') {
            await tx.reconciliationBatch.update({
              where: { id: linkedRecItem.batchId },
              data: { resolvedCount: { increment: 1 } },
            });
          }
        }

        // Perbarui riwayat transaksi PB-19 jika terhubung dan sudah terkonfirmasi sumber berwenang
        if (targetInvestmentTxId && finalChoice !== 'ESCALATE_WAITING_PARTNER') {
          const normalizedStatus =
            finalChoice === 'KEEP_FAILED_CLOSED' ? 'FAILED' : 'CONFIRMED';

          await tx.investmentTransaction.update({
            where: { id: targetInvestmentTxId },
            data: {
              partnerTransactionStatus: normalizedStatus,
              isPartnerConfirmed: normalizedStatus === 'CONFIRMED',
              rawPartnerStatus:
                finalChoice === 'KEEP_FAILED_CLOSED'
                  ? 'RECON_CONFIRMED_FAILED'
                  : 'RECON_CONFIRMED_RESOLVED',
              statusSummary:
                finalChoice === 'KEEP_FAILED_CLOSED'
                  ? `Hasil rekonsiliasi terkonfirmasi gagal (${incident.ticketCode}).`
                  : `Hasil rekonsiliasi terkonfirmasi selesai (${incident.ticketCode}).`,
              followUpGuidance: resolutionNotes,
              sourceUpdatedAt: now,
              lastReceivedAt: now,
            },
          });

          await tx.investmentTransactionEvent.upsert({
            where: {
              eventSource_externalEventId: {
                eventSource: 'INTERNAL_ORCA',
                externalEventId: `pb35-manual:${incident.id}:${now.getTime()}`,
              },
            },
            update: {},
            create: {
              transactionId: targetInvestmentTxId,
              eventSource: 'INTERNAL_ORCA',
              stageType: 'PARTNER_TRANSACTION',
              externalEventId: `pb35-manual:${incident.id}:${now.getTime()}`,
              externalReference: incident.externalReference,
              rawStatus: finalChoice,
              normalizedStatus,
              safeMessage: `Hasil rekonsiliasi dikonfirmasi (PB-35 ${incident.ticketCode}).`,
              ingestionStatus: 'APPLIED',
              sourceUpdatedAt: now,
              receivedAt: now,
            },
          });
        }
      }

      // Wajib mencatat AuditLog PB-25 secara atomik
      const auditRow = await recordAuditEvent(
        {
          actorUserId: access.user.id,
          subjectUserId: incident.userId ?? access.user.id,
          companyId: access.company.companyId,
          actorRole: access.user.accountType,
          action: auditAction,
          entityType: 'failed_transaction_incident',
          entityId: incident.id,
          eventCategory: 'INTEGRATION',
          severity: actionType === 'manual_resolve' ? 'INFO' : 'WARNING',
          metadata: {
            ticketCode: incident.ticketCode,
            internalReference: incident.internalReference,
            actionType,
            resolutionDecision,
            sourceOfTruthConfirmed,
            refundReferenceCode,
            resolutionNotes,
            reconciliationItemId: linkedRecItem?.id ?? null,
          },
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        },
        tx
      );

      return {
        nextIncidentStatus,
        refundReferenceCode,
        auditLogId: auditRow.id,
        eventKind,
      };
    });

    const notifiedUserCount = await notifyAffectedPartiesForIncident({
      incidentId: incident.id,
      ticketCode: incident.ticketCode,
      internalReference: incident.internalReference,
      providerOrPartnerName: incident.providerOrPartnerName,
      userId: incident.userId,
      companyId: access.company.companyId,
      eventKind: txResult.eventKind,
      safeReason:
        actionType === 'refund'
          ? 'Permintaan pengembalian dana diteruskan ke penyedia terkait.'
          : undefined,
      refundReferenceCode: txResult.refundReferenceCode,
      idempotencySeed: `${actionType}-${txResult.auditLogId}`,
    });

    const successMessage =
      actionType === 'retry'
        ? `Tindak lanjut jalankan ulang transaksi ${incident.ticketCode} berhasil dicatat. Riwayat, audit PB-25, dan pemberitahuan PB-24 diperbarui.`
        : actionType === 'refund'
          ? `Pengembalian dana (${txResult.refundReferenceCode}) berhasil ditandai secara terpisah dari status investasi. Audit PB-25 dan pemberitahuan PB-24 telah dikirim.`
          : C.resolutionSavedToast;

    return {
      ok: true,
      incidentId: incident.id,
      ticketCode: incident.ticketCode,
      actionType,
      incidentStatus: txResult.nextIncidentStatus,
      refundReferenceCode: txResult.refundReferenceCode,
      notifiedUserCount,
      auditLogId: txResult.auditLogId,
      message: successMessage,
    };
  } catch {
    return {
      ok: false,
      code: 'FAILED',
      message: 'Penyelesaian rekonsiliasi belum dapat disimpan. Silakan coba lagi.',
    };
  }
}

/**
 * Pengajuan refund mandiri oleh pengguna terdampak (AC-2, UF35 B & E, wf35 Layar C).
 * Status permintaan refund dicatat terpisah dari status investasi.
 */
export async function submitUserRefundRequestBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: ReconciliationRequestContext
): Promise<SubmitUserRefundActionResult> {
  const parsed = submitUserRefundSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Permintaan refund tidak valid.',
    };
  }

  const access = await resolveReconciliationAccess(sessionUser);
  if (!access.ok) {
    return {
      ok: false,
      code: access.code === 'UNAUTHENTICATED' ? 'UNAUTHENTICATED' : 'FORBIDDEN',
      message: access.message,
    };
  }

  const incident = await prisma.failedTransactionIncident.findUnique({
    where: { id: parsed.data.incidentId },
    include: {
      cancellationRefundRequests: { orderBy: { createdAt: 'desc' }, take: 1 },
      paymentTransaction: { select: { amount: true } },
      investmentOrder: { select: { orderAmount: true } },
      payrollSettlement: { select: { expectedAmount: true } },
      reconciliationItems: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });

  if (!incident) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      message: 'Transaksi bermasalah tidak ditemukan.',
    };
  }

  // Kepemilikan ketat: pengguna hanya bisa mengajukan refund atas transaksi miliknya sendiri
  if (incident.userId !== access.user.id) {
    await recordAuditEvent({
      actorUserId: access.user.id,
      actorRole: access.user.accountType,
      action: PAYMENT_AUDIT_ACTIONS.incidentAccessDenied,
      entityType: 'failed_transaction_incident',
      entityId: incident.id,
      outcome: 'DENIED',
      denialReason: 'NOT_RESOURCE_OWNER',
      ipAddress: ctx?.ipAddress ?? null,
      userAgent: ctx?.userAgent ?? null,
    }).catch(() => {});

    return {
      ok: false,
      code: 'FORBIDDEN',
      message: C.unauthorizedTransaction,
    };
  }

  const sourceType = normalizeSourceTransactionType(incident.sourceTransactionType);
  const failureCategory = normalizeFailureCategory(incident.failureCategory);
  const eligibility = evaluateRefundEligibility({
    sourceTransactionType: sourceType,
    failureCategory,
    incidentStatus: incident.status,
  });

  if (!eligibility.eligible) {
    await recordAuditEvent({
      actorUserId: access.user.id,
      subjectUserId: access.user.id,
      companyId: incident.companyId,
      actorRole: access.user.accountType,
      action: PAYMENT_AUDIT_ACTIONS.refundIneligibleDenied,
      entityType: 'failed_transaction_incident',
      entityId: incident.id,
      outcome: 'DENIED',
      denialReason: 'REFUND_NOT_ELIGIBLE',
      metadata: { ticketCode: incident.ticketCode, reason: eligibility.reason },
      ipAddress: ctx?.ipAddress ?? null,
      userAgent: ctx?.userAgent ?? null,
    }).catch(() => {});

    return {
      ok: false,
      code: 'NOT_ELIGIBLE',
      message: `${C.refundNotEligiblePrefix} ${eligibility.reason ?? ''}`.trim(),
    };
  }

  // Idempotensi: jika sudah ada permintaan refund aktif, kembalikan tanpa menggandakan
  const existing = incident.cancellationRefundRequests[0];
  if (
    existing &&
    ['REQUESTED', 'SUBMITTED', 'PROCESSING', 'APPROVED', 'COMPLETED'].includes(
      existing.requestStatus
    )
  ) {
    return {
      ok: true,
      refundRequestId: existing.id,
      referenceCode: existing.referenceCode,
      requestStatus: normalizeRefundRequestStatus(existing.requestStatus),
      message: `Permintaan refund sudah tercatat dengan ID ${existing.referenceCode}.`,
    };
  }

  const now = ctx?.now ?? new Date();
  const refundRef = generatePaymentCode('RFD', now);
  const requestedAmount =
    decimalToNumber(incident.paymentTransaction?.amount) ??
    decimalToNumber(incident.investmentOrder?.orderAmount) ??
    decimalToNumber(incident.payrollSettlement?.expectedAmount) ??
    decimalToNumber(incident.reconciliationItems[0]?.internalAmount) ??
    500_000;

  try {
    const created = await prisma.$transaction(async (tx) => {
      const reqRow = await tx.transactionCancellationRefundRequest.create({
        data: {
          referenceCode: refundRef,
          userId: access.user.id,
          requestedByUserId: access.user.id,
          incidentId: incident.id,
          sourceTransactionType:
            sourceType === 'PAYROLL_CONTRIBUTION' || sourceType === 'UNKNOWN_EXTERNAL'
              ? 'PAYMENT'
              : sourceType,
          paymentTransactionId: incident.paymentTransactionId,
          investmentOrderId: incident.investmentOrderId,
          payrollSettlementId: incident.payrollSettlementId,
          redemptionOrderId: incident.redemptionOrderId,
          requestType: 'REFUND',
          currency: 'IDR',
          requestedAmount: new Prisma.Decimal(requestedAmount),
          confirmedRefundAmount: null,
          reasonCategory: incident.failureCategory,
          reasonDetail:
            parsed.data.reasonDetail?.trim() ||
            'Pengajuan pengembalian dana atas transaksi gagal oleh pengguna.',
          requestStatus: 'PROCESSING',
          providerOutcomeStatus: 'PENDING',
          providerOrPartnerName:
            incident.providerOrPartnerName ?? 'Penyedia Pembayaran Contoh (Sandbox)',
          externalRequestRef: generatePaymentCode('EXT', now),
          rawProviderStatus: 'PROVIDER_REFUND_RECEIVED',
          idempotencyKey:
            parsed.data.idempotencyKey ?? `pb35-user-rfd:${incident.id}:${access.user.id}`,
          isSimulated: true,
          submittedAt: now,
          sourceUpdatedAt: now,
        },
        select: { id: true, referenceCode: true, requestStatus: true },
      });

      await tx.failedTransactionIncident.update({
        where: { id: incident.id },
        data: {
          status: 'WAITING_PARTNER',
          followUpAction: `Permintaan refund (${reqRow.referenceCode}) sedang diproses oleh ${incident.providerOrPartnerName ?? 'penyedia terkait'}. Dana belum dikembalikan sampai ada konfirmasi.`,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: access.user.id,
          subjectUserId: access.user.id,
          companyId: incident.companyId,
          actorRole: access.user.accountType,
          action: PAYMENT_AUDIT_ACTIONS.refundRequested,
          entityType: 'transaction_cancellation_refund_request',
          entityId: reqRow.id,
          eventCategory: 'GENERAL',
          metadata: {
            refundReferenceCode: reqRow.referenceCode,
            ticketCode: incident.ticketCode,
            internalReference: incident.internalReference,
            requestedAmountIdr: requestedAmount,
            isSimulated: true,
          },
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        },
        tx
      );

      return reqRow;
    });

    await notifyAffectedPartiesForIncident({
      incidentId: incident.id,
      ticketCode: incident.ticketCode,
      internalReference: incident.internalReference,
      providerOrPartnerName: incident.providerOrPartnerName,
      userId: access.user.id,
      companyId: incident.companyId,
      eventKind: 'refund_requested',
      refundReferenceCode: created.referenceCode,
      idempotencySeed: `user-rfd-${created.id}`,
    });

    return {
      ok: true,
      refundRequestId: created.id,
      referenceCode: created.referenceCode,
      requestStatus: normalizeRefundRequestStatus(created.requestStatus),
      message: `Permintaan refund diajukan dengan ID ${created.referenceCode}. Refund belum selesai.`,
    };
  } catch {
    return {
      ok: false,
      code: 'FAILED',
      message: 'Permintaan refund belum dapat dikirim. Silakan coba lagi.',
    };
  }
}

/**
 * Memuat ulang / menyimulasikan hasil status permintaan refund dari penyedia/mitra (wf35 Layar D, E, F).
 * Nominal refund terkonfirmasi hanya diisi setelah penyedia mengonfirmasi COMPLETED.
 */
export async function refreshRefundRequestStatusBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  ctx?: ReconciliationRequestContext
): Promise<RefreshRefundStatusActionResult> {
  const parsed = refreshRefundStatusSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Permintaan muat ulang status tidak valid.',
    };
  }

  const access = await resolveReconciliationAccess(sessionUser);
  if (!access.ok) {
    return {
      ok: false,
      code: access.code === 'UNAUTHENTICATED' ? 'UNAUTHENTICATED' : 'FORBIDDEN',
      message: access.message,
    };
  }

  const refundRow = await prisma.transactionCancellationRefundRequest.findUnique({
    where: { id: parsed.data.refundRequestId },
    include: {
      incident: {
        select: {
          id: true,
          ticketCode: true,
          companyId: true,
          internalReference: true,
          providerOrPartnerName: true,
        },
      },
    },
  });

  if (!refundRow) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      message: 'Permintaan refund tidak ditemukan.',
    };
  }

  const isAllowed =
    refundRow.userId === access.user.id ||
    (access.accessMode === 'operator' &&
      refundRow.incident?.companyId === access.company.companyId);

  if (!isAllowed) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: C.unauthorizedTransaction,
    };
  }

  // Cegah penurunan status final (UF35 G: event duplikat/terlambat)
  if (refundRow.requestStatus === 'COMPLETED') {
    return {
      ok: true,
      refundRequestId: refundRow.id,
      referenceCode: refundRow.referenceCode,
      requestStatus: 'COMPLETED',
      providerOutcomeStatus: 'REFUND_COMPLETED',
      message: `Refund ${refundRow.referenceCode} sudah terkonfirmasi selesai oleh penyedia.`,
    };
  }

  const now = ctx?.now ?? new Date();
  const transition = simulateRefundProviderTransition(
    refundRow.requestStatus,
    parsed.data.simulateOutcome
  );

  try {
    await prisma.$transaction(async (tx) => {
      await tx.transactionCancellationRefundRequest.update({
        where: { id: refundRow.id },
        data: {
          requestStatus: transition.nextRequestStatus,
          providerOutcomeStatus: transition.nextProviderOutcome,
          rawProviderStatus: transition.rawProviderStatus,
          rejectionReasonSafe: transition.rejectionReasonSafe,
          confirmedRefundAmount:
            transition.nextRequestStatus === 'COMPLETED'
              ? refundRow.requestedAmount
              : null,
          externalOutcomeRef:
            transition.nextRequestStatus === 'COMPLETED'
              ? refundRow.externalOutcomeRef ?? generatePaymentCode('EXT', now)
              : refundRow.externalOutcomeRef,
          completedAt:
            transition.nextRequestStatus === 'COMPLETED' ? now : refundRow.completedAt,
          sourceUpdatedAt: now,
        },
      });

      if (refundRow.incidentId && transition.nextRequestStatus === 'COMPLETED') {
        await tx.failedTransactionIncident.update({
          where: { id: refundRow.incidentId },
          data: {
            status: 'RESOLVED',
            resolvedAt: now,
            followUpAction: `Pengembalian dana (${refundRow.referenceCode}) dikonfirmasi selesai oleh ${refundRow.providerOrPartnerName ?? 'penyedia terkait'}.`,
          },
        });
      }

      await recordAuditEvent(
        {
          actorUserId: access.user.id,
          subjectUserId: refundRow.userId,
          companyId: refundRow.incident?.companyId ?? null,
          actorRole: access.user.accountType,
          action: PAYMENT_AUDIT_ACTIONS.refundStatusUpdated,
          entityType: 'transaction_cancellation_refund_request',
          entityId: refundRow.id,
          eventCategory: 'INTEGRATION',
          metadata: {
            refundReferenceCode: refundRow.referenceCode,
            nextRequestStatus: transition.nextRequestStatus,
            nextProviderOutcome: transition.nextProviderOutcome,
            rawProviderStatus: transition.rawProviderStatus,
          },
          ipAddress: ctx?.ipAddress ?? null,
          userAgent: ctx?.userAgent ?? null,
        },
        tx
      );
    });

    if (refundRow.incident) {
      const eventKind =
        transition.nextRequestStatus === 'COMPLETED'
          ? 'refund_completed'
          : transition.nextRequestStatus === 'REJECTED'
            ? 'refund_rejected'
            : 'refund_processing';

      await notifyAffectedPartiesForIncident({
        incidentId: refundRow.incident.id,
        ticketCode: refundRow.incident.ticketCode,
        internalReference: refundRow.incident.internalReference,
        providerOrPartnerName:
          refundRow.providerOrPartnerName ?? refundRow.incident.providerOrPartnerName,
        userId: refundRow.userId,
        companyId: refundRow.incident.companyId,
        eventKind,
        safeReason: transition.rejectionReasonSafe,
        refundReferenceCode: refundRow.referenceCode,
        idempotencySeed: `rfd-status-${refundRow.id}-${transition.nextRequestStatus}`,
      });
    }

    const message =
      transition.nextRequestStatus === 'COMPLETED'
        ? `Refund dikonfirmasi oleh ${refundRow.providerOrPartnerName ?? 'penyedia terkait'}.`
        : transition.nextRequestStatus === 'REJECTED'
          ? `Permintaan refund ditolak. ${transition.rejectionReasonSafe ?? ''}`.trim()
          : C.refundProcessingNote;

    return {
      ok: true,
      refundRequestId: refundRow.id,
      referenceCode: refundRow.referenceCode,
      requestStatus: transition.nextRequestStatus,
      providerOutcomeStatus: transition.nextProviderOutcome,
      message,
    };
  } catch {
    return {
      ok: false,
      code: 'FAILED',
      message: 'Status permintaan refund belum dapat dimuat ulang. Silakan coba lagi.',
    };
  }
}
