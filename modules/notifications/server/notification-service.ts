import 'server-only';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import type { AccountType } from '@/modules/auth/types/register';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  DEFAULT_EXTERNAL_SAFE_BODY,
  NOTIFICATION_AUDIT_ACTIONS,
  NOTIFICATION_COPY as C,
} from '../constants/notification';
import type {
  GetNotificationsQueryInput,
  UpdateNotificationPreferenceInput,
} from '../schemas/notification-schema';
import type {
  GetNotificationsActionResult,
  GetUnreadCountActionResult,
  MarkAllNotificationsReadActionResult,
  MarkNotificationReadActionResult,
  NotificationCategory,
  NotificationCenterWorkspaceData,
  NotificationClassification,
  NotificationDeliveryStatus,
  NotificationExternalChannel,
  NotificationItem,
  NotificationPreferenceState,
  NotificationSourceFeature,
  OpenNotificationDetailActionResult,
  UpdateNotificationPreferenceActionResult,
} from '../types/notification';
import {
  formatRelativeNotificationTime,
  isActionPathAllowedForRole,
  normalizeSafeActionPath,
  resolveNotificationCategory,
  resolveNotificationIconKey,
} from '../utils/notification-rules';

export interface NotificationAuditMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

type SessionUserPick = Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;

interface RawNotificationRecord {
  id: string;
  userId: string;
  companyId: string | null;
  targetRole: string | null;
  sourceFeature: string;
  eventType: string;
  sourceEntityType: string | null;
  sourceEntityId: string | null;
  classification: string;
  title: string;
  body: string;
  externalSafeBody: string | null;
  actionPath: string | null;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
  deliveryAttempts: Array<{
    id: string;
    channel: string;
    status: string;
    attemptNumber: number;
    isSanitized: boolean;
    safeErrorCode: string | null;
    safeErrorSummary: string | null;
    sentAt: Date | null;
    createdAt: Date;
  }>;
}

function createEmptyCategoryCounts(): Record<NotificationCategory, number> {
  return {
    ALL: 0,
    INVITATION: 0,
    INSTRUCTION: 0,
    TRANSACTION: 0,
    SECURITY: 0,
    PROGRAM_OTHER: 0,
  };
}

function normalizeSourceFeature(value: string): NotificationSourceFeature {
  switch (value) {
    case 'AUTH_SECURITY':
    case 'ORGANIZATION':
    case 'HRIS_SANDBOX':
    case 'INVESTMENT_CONSENT':
    case 'ORCA_STREAM':
    case 'TRANSACTION_STATUS':
    case 'PORTFOLIO':
    case 'ORCA_SONAR':
    case 'SYSTEM':
      return value;
    default:
      return 'SYSTEM';
  }
}

function normalizeClassification(value: string): NotificationClassification {
  return value === 'NON_ESSENTIAL' ? 'NON_ESSENTIAL' : 'ESSENTIAL';
}

function normalizeChannel(value: string): NotificationExternalChannel {
  return value === 'PUSH' ? 'PUSH' : 'EMAIL';
}

function normalizeDeliveryStatus(value: string): NotificationDeliveryStatus {
  switch (value) {
    case 'SENT':
    case 'FAILED':
    case 'SKIPPED_BY_PREFERENCE':
      return value;
    default:
      return 'PENDING';
  }
}

function mapNotificationRecord(
  record: RawNotificationRecord,
  referenceNow: Date = new Date()
): NotificationItem {
  const sourceFeature = normalizeSourceFeature(record.sourceFeature);
  const category = resolveNotificationCategory(sourceFeature, record.eventType);
  const deliveryAttempts = record.deliveryAttempts.map((attempt) => ({
    id: attempt.id,
    channel: normalizeChannel(attempt.channel),
    status: normalizeDeliveryStatus(attempt.status),
    attemptNumber: attempt.attemptNumber,
    isSanitized: attempt.isSanitized,
    safeErrorCode: attempt.safeErrorCode,
    safeErrorSummary: attempt.safeErrorSummary,
    sentAtIso: attempt.sentAt ? attempt.sentAt.toISOString() : null,
    createdAtIso: attempt.createdAt.toISOString(),
  }));

  const hasFailedExternalDelivery = deliveryAttempts.some(
    (attempt) => attempt.status === 'FAILED'
  );

  return {
    id: record.id,
    userId: record.userId,
    companyId: record.companyId,
    targetRole:
      record.targetRole === 'employee' ||
      record.targetRole === 'company_admin' ||
      record.targetRole === 'individual'
        ? (record.targetRole as AccountType)
        : null,
    sourceFeature,
    eventType: record.eventType,
    category,
    sourceEntityType: record.sourceEntityType,
    sourceEntityId: record.sourceEntityId,
    classification: normalizeClassification(record.classification),
    title: record.title,
    body: record.body,
    externalSafeBody: record.externalSafeBody?.trim() || DEFAULT_EXTERNAL_SAFE_BODY,
    actionPath: normalizeSafeActionPath(record.actionPath),
    iconKey: resolveNotificationIconKey(sourceFeature, record.eventType),
    isRead: record.isRead,
    readAtIso: record.readAt ? record.readAt.toISOString() : null,
    createdAtIso: record.createdAt.toISOString(),
    relativeTimeLabel: formatRelativeNotificationTime(record.createdAt, referenceNow),
    hasFailedExternalDelivery,
    deliveryAttempts,
  };
}

async function verifySourceEntityAvailability(record: {
  sourceEntityType: string | null;
  sourceEntityId: string | null;
  userId: string;
}): Promise<boolean> {
  if (!record.sourceEntityType || !record.sourceEntityId) {
    return true;
  }

  switch (record.sourceEntityType) {
    case 'investment_instruction': {
      const instruction = await prisma.investmentInstruction.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(instruction);
    }
    case 'investment_transaction': {
      const tx = await prisma.investmentTransaction.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(tx);
    }
    case 'financial_goal': {
      const goal = await prisma.financialGoal.findFirst({
        where: {
          id: record.sourceEntityId,
          userId: record.userId,
          status: { not: 'DELETED' },
          deletedAt: null,
        },
        select: { id: true },
      });
      return Boolean(goal);
    }
    case 'sonar_content': {
      const content = await prisma.sonarContent.findFirst({
        where: {
          id: record.sourceEntityId,
          status: 'PUBLISHED',
        },
        select: { id: true, effectiveUntil: true },
      });
      if (!content) return false;
      if (content.effectiveUntil && content.effectiveUntil < new Date()) return false;
      return true;
    }
    case 'company_invitation': {
      const invitation = await prisma.companyInvitation.findUnique({
        where: { id: record.sourceEntityId },
        select: { id: true },
      });
      return Boolean(invitation);
    }
    case 'company_admin_invitation': {
      const invitation = await prisma.companyAdminInvitation.findUnique({
        where: { id: record.sourceEntityId },
        select: { id: true },
      });
      return Boolean(invitation);
    }
    case 'kyc_verification': {
      const kyc = await prisma.kycVerification.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(kyc);
    }
    case 'otp_verification': {
      const otp = await prisma.otpVerification.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(otp);
    }
    case 'investor_account_request': {
      const req = await prisma.investorAccountRequest.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(req);
    }
    case 'partner_account_link': {
      const link = await prisma.partnerAccountLink.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(link);
    }
    case 'investment_order': {
      const order = await prisma.investmentOrder.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(order);
    }
    case 'user_bank_account': {
      const bank = await prisma.userBankAccount.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(bank);
    }
    case 'payment_transaction': {
      const pay = await prisma.paymentTransaction.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(pay);
    }
    case 'redemption_order': {
      const rdm = await prisma.redemptionOrder.findFirst({
        where: { id: record.sourceEntityId, userId: record.userId },
        select: { id: true },
      });
      return Boolean(rdm);
    }
    case 'payroll_cycle_contribution': {
      const contrib = await prisma.payrollCycleContribution.findFirst({
        where: {
          id: record.sourceEntityId,
          OR: [
            { userId: record.userId },
            { company: { admins: { some: { userId: record.userId, status: 'active' } } } },
          ],
        },
        select: { id: true },
      });
      return Boolean(contrib);
    }
    case 'payroll_fund_settlement': {
      const settlement = await prisma.payrollFundSettlement.findFirst({
        where: {
          id: record.sourceEntityId,
          OR: [
            { userId: record.userId },
            { company: { admins: { some: { userId: record.userId, status: 'active' } } } },
          ],
        },
        select: { id: true },
      });
      return Boolean(settlement);
    }
    case 'failed_transaction_incident': {
      const incident = await prisma.failedTransactionIncident.findFirst({
        where: {
          id: record.sourceEntityId,
          OR: [
            { userId: record.userId },
            { company: { admins: { some: { userId: record.userId, status: 'active' } } } },
            {
              company: {
                integrationAccesses: {
                  some: { userId: record.userId, status: 'active' },
                },
              },
            },
          ],
        },
        select: { id: true },
      });
      return Boolean(incident);
    }
    case 'transaction_cancellation_refund_request': {
      const refundReq = await prisma.transactionCancellationRefundRequest.findFirst({
        where: {
          id: record.sourceEntityId,
          OR: [
            { userId: record.userId },
            { requestedByUserId: record.userId },
            {
              incident: {
                company: {
                  admins: { some: { userId: record.userId, status: 'active' } },
                },
              },
            },
          ],
        },
        select: { id: true },
      });
      return Boolean(refundReq);
    }
    default:
      return true;
  }
}

async function verifyCompanyAccessForDetail(
  sessionUser: SessionUserPick,
  companyId: string | null,
  eventType: string
): Promise<boolean> {
  if (!companyId) return true;
  if (eventType.toLowerCase().startsWith('invitation.')) return true;

  if (sessionUser.accountType === 'company_admin') {
    const activeAdmin = await prisma.companyAdmin.findFirst({
      where: {
        companyId,
        userId: sessionUser.id,
        status: 'active',
      },
      select: { id: true },
    });
    return Boolean(activeAdmin);
  }

  if (sessionUser.accountType === 'employee') {
    const [profile, reg] = await Promise.all([
      prisma.employeeProfile.findFirst({
        where: {
          companyId,
          userId: sessionUser.id,
          membershipStatus: { in: ['active', 'pending_verification'] },
        },
        select: { id: true },
      }),
      prisma.employeeRegistrationDetail.findFirst({
        where: {
          companyId,
          userId: sessionUser.id,
          membershipStatus: { in: ['active', 'pending_verification'] },
        },
        select: { userId: true },
      }),
    ]);

    return Boolean(profile || reg);
  }

  return false;
}

/**
 * Mengambil seluruh data ruang kerja Pusat Pemberitahuan PB-24 untuk user yang login.
 */
export async function getNotificationCenterWorkspaceBySession(
  sessionUser: SessionUserPick,
  query: Partial<GetNotificationsQueryInput> = {}
): Promise<
  | { ok: true; data: NotificationCenterWorkspaceData }
  | { ok: false; code: 'LOAD_FAILED'; message: string }
> {
  const readFilter = query.readFilter ?? 'all';
  const category = query.category ?? 'ALL';
  const limit = query.limit ?? 50;

  try {
    const [allUserRecords, preferenceRow] = await Promise.all([
      prisma.userNotification.findMany({
        where: {
          userId: sessionUser.id,
          archivedAt: null,
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: {
          deliveryAttempts: {
            orderBy: { createdAt: 'desc' },
            take: 3,
          },
        },
      }),
      prisma.userPrivacySecuritySetting.findUnique({
        where: { userId: sessionUser.id },
        select: {
          nonEssentialInAppEnabled: true,
          nonEssentialEmailEnabled: true,
          nonEssentialPushEnabled: true,
          updatedAt: true,
        },
      }),
    ]);

    const now = new Date();
    const mappedAll = allUserRecords.map((row) => mapNotificationRecord(row, now));

    const categoryCounts = createEmptyCategoryCounts();
    let unreadCount = 0;
    let hasExternalDeliveryFailure = false;

    for (const item of mappedAll) {
      if (!item.isRead) {
        unreadCount += 1;
      }
      if (item.hasFailedExternalDelivery) {
        hasExternalDeliveryFailure = true;
      }

      if (readFilter === 'all' || !item.isRead) {
        categoryCounts.ALL += 1;
        categoryCounts[item.category] += 1;
      }
    }

    const filteredItems = mappedAll
      .filter((item) => {
        if (readFilter === 'unread' && item.isRead) return false;
        if (category !== 'ALL' && item.category !== category) return false;
        return true;
      })
      .slice(0, limit);

    const preference: NotificationPreferenceState = {
      nonEssentialInAppEnabled: preferenceRow?.nonEssentialInAppEnabled ?? true,
      nonEssentialEmailEnabled: preferenceRow?.nonEssentialEmailEnabled ?? false,
      nonEssentialPushEnabled: preferenceRow?.nonEssentialPushEnabled ?? false,
      updatedAtIso: preferenceRow?.updatedAt ? preferenceRow.updatedAt.toISOString() : null,
    };

    return {
      ok: true,
      data: {
        sessionUser,
        items: filteredItems,
        totalCount: mappedAll.length,
        unreadCount,
        categoryCounts,
        activeReadFilter: readFilter,
        activeCategory: category,
        preference,
        hasExternalDeliveryFailure,
        externalSafePreview: DEFAULT_EXTERNAL_SAFE_BODY,
      },
    };
  } catch {
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.loadFailedMessage,
    };
  }
}

/**
 * Mengambil daftar notifikasi terfilter (tab baca, kategori, dan limit) untuk halaman maupun popover lonceng.
 */
export async function getNotificationsBySession(
  sessionUser: SessionUserPick,
  query: GetNotificationsQueryInput
): Promise<GetNotificationsActionResult> {
  const workspace = await getNotificationCenterWorkspaceBySession(sessionUser, query);
  if (!workspace.ok) {
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: workspace.message,
    };
  }

  return {
    ok: true,
    data: {
      items: workspace.data.items,
      totalCount: workspace.data.totalCount,
      unreadCount: workspace.data.unreadCount,
      categoryCounts: workspace.data.categoryCounts,
      hasExternalDeliveryFailure: workspace.data.hasExternalDeliveryFailure,
    },
  };
}

/**
 * Menghitung jumlah notifikasi belum dibaca milik user yang sedang login.
 */
export async function getUnreadNotificationCountBySession(
  sessionUser: Pick<AuthSessionUser, 'id'>
): Promise<GetUnreadCountActionResult> {
  try {
    const unreadCount = await prisma.userNotification.count({
      where: {
        userId: sessionUser.id,
        isRead: false,
        archivedAt: null,
      },
    });

    return {
      ok: true,
      unreadCount,
    };
  } catch {
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.loadFailedMessage,
    };
  }
}

/**
 * Menandai satu notifikasi milik user sebagai sudah dibaca.
 * Menolak notifikasi milik pengguna lain (A11).
 */
export async function markNotificationAsReadBySession(
  sessionUser: SessionUserPick,
  notificationId: string,
  auditMeta?: NotificationAuditMeta
): Promise<MarkNotificationReadActionResult> {
  try {
    const existing = await prisma.userNotification.findUnique({
      where: { id: notificationId },
      select: {
        id: true,
        userId: true,
        isRead: true,
        readAt: true,
        archivedAt: true,
      },
    });

    if (!existing || existing.archivedAt !== null || existing.userId !== sessionUser.id) {
      if (existing && existing.userId !== sessionUser.id) {
        await recordAuditEvent({
          actorUserId: sessionUser.id,
          action: NOTIFICATION_AUDIT_ACTIONS.OWNERSHIP_VIOLATION,
          entityType: 'user_notification',
          entityId: notificationId,
          metadata: {
            operation: 'mark_read',
            outcome: 'DENIED',
          },
          ipAddress: auditMeta?.ipAddress ?? null,
          userAgent: auditMeta?.userAgent ?? null,
        }).catch(() => {});
      }

      return {
        ok: false,
        code: 'NOT_OWNER_OR_NOT_FOUND',
        message: C.notOwnerMessage,
      };
    }

    const readAt = existing.isRead && existing.readAt ? existing.readAt : new Date();

    if (!existing.isRead) {
      await prisma.userNotification.update({
        where: { id: existing.id },
        data: {
          isRead: true,
          readAt,
        },
      });
    }

    const unreadCount = await prisma.userNotification.count({
      where: {
        userId: sessionUser.id,
        isRead: false,
        archivedAt: null,
      },
    });

    return {
      ok: true,
      notificationId: existing.id,
      readAtIso: readAt.toISOString(),
      unreadCount,
    };
  } catch {
    return {
      ok: false,
      code: 'UPDATE_FAILED',
      message: 'Status baca notifikasi belum dapat diperbarui. Silakan coba lagi.',
    };
  }
}

/**
 * Menandai seluruh notifikasi belum dibaca milik user sebagai sudah dibaca
 * (mendukung filter kategori opsional).
 */
export async function markAllNotificationsAsReadBySession(
  sessionUser: SessionUserPick,
  category: NotificationCategory = 'ALL'
): Promise<MarkAllNotificationsReadActionResult> {
  try {
    const now = new Date();
    let updatedCount = 0;

    if (category === 'ALL') {
      const updated = await prisma.userNotification.updateMany({
        where: {
          userId: sessionUser.id,
          isRead: false,
          archivedAt: null,
        },
        data: {
          isRead: true,
          readAt: now,
        },
      });
      updatedCount = updated.count;
    } else {
      const unreadRows = await prisma.userNotification.findMany({
        where: {
          userId: sessionUser.id,
          isRead: false,
          archivedAt: null,
        },
        select: {
          id: true,
          sourceFeature: true,
          eventType: true,
        },
      });

      const targetIds = unreadRows
        .filter(
          (row) => resolveNotificationCategory(row.sourceFeature, row.eventType) === category
        )
        .map((row) => row.id);

      if (targetIds.length > 0) {
        const updated = await prisma.userNotification.updateMany({
          where: {
            id: { in: targetIds },
            userId: sessionUser.id,
          },
          data: {
            isRead: true,
            readAt: now,
          },
        });
        updatedCount = updated.count;
      }
    }

    const unreadCount = await prisma.userNotification.count({
      where: {
        userId: sessionUser.id,
        isRead: false,
        archivedAt: null,
      },
    });

    return {
      ok: true,
      updatedCount,
      unreadCount,
    };
  } catch {
    return {
      ok: false,
      code: 'UPDATE_FAILED',
      message: 'Gagal menandai semua notifikasi sebagai sudah dibaca. Silakan coba lagi.',
    };
  }
}

/**
 * Memvalidasi kepemilikan (A11), otorisasi peran & organisasi (A9), serta ketersediaan
 * entitas sumber (A8) sebelum menandai notifikasi dibaca dan mengembalikan rute tujuan aman (AC-2).
 */
export async function openNotificationDetailBySession(
  sessionUser: SessionUserPick,
  notificationId: string,
  auditMeta?: NotificationAuditMeta
): Promise<OpenNotificationDetailActionResult> {
  try {
    const record = await prisma.userNotification.findUnique({
      where: { id: notificationId },
      select: {
        id: true,
        userId: true,
        companyId: true,
        targetRole: true,
        sourceFeature: true,
        eventType: true,
        sourceEntityType: true,
        sourceEntityId: true,
        actionPath: true,
        isRead: true,
        archivedAt: true,
      },
    });

    // A11: Notifikasi tidak ada atau bukan milik pengguna login
    if (!record || record.userId !== sessionUser.id) {
      if (record && record.userId !== sessionUser.id) {
        await recordAuditEvent({
          actorUserId: sessionUser.id,
          companyId: record.companyId,
          action: NOTIFICATION_AUDIT_ACTIONS.OWNERSHIP_VIOLATION,
          entityType: 'user_notification',
          entityId: notificationId,
          metadata: {
            operation: 'open_detail',
            outcome: 'DENIED',
          },
          ipAddress: auditMeta?.ipAddress ?? null,
          userAgent: auditMeta?.userAgent ?? null,
        }).catch(() => {});

        return {
          ok: false,
          code: 'NOT_OWNER',
          message: C.notOwnerMessage,
        };
      }

      return {
        ok: false,
        code: 'DETAIL_UNAVAILABLE',
        message: C.detailUnavailableMessage,
      };
    }

    if (record.archivedAt !== null) {
      return {
        ok: false,
        code: 'DETAIL_UNAVAILABLE',
        message: C.detailUnavailableMessage,
      };
    }

    // A9: Validasi ulang peran & kewenangan organisasi di sisi server
    if (record.targetRole && record.targetRole !== sessionUser.accountType) {
      await recordAuditEvent({
        actorUserId: sessionUser.id,
        companyId: record.companyId,
        action: NOTIFICATION_AUDIT_ACTIONS.DETAIL_ACCESS_DENIED,
        entityType: 'user_notification',
        entityId: record.id,
        metadata: {
          reason: 'ROLE_CHANGED_OR_FORBIDDEN',
          expectedRole: record.targetRole,
          actualRole: sessionUser.accountType,
        },
        ipAddress: auditMeta?.ipAddress ?? null,
        userAgent: auditMeta?.userAgent ?? null,
      }).catch(() => {});

      return {
        ok: false,
        code: 'ACCESS_DENIED',
        message: C.accessDeniedMessage,
      };
    }

    const hasCompanyAccess = await verifyCompanyAccessForDetail(
      sessionUser,
      record.companyId,
      record.eventType
    );

    if (!hasCompanyAccess) {
      await recordAuditEvent({
        actorUserId: sessionUser.id,
        companyId: record.companyId,
        action: NOTIFICATION_AUDIT_ACTIONS.DETAIL_ACCESS_DENIED,
        entityType: 'user_notification',
        entityId: record.id,
        metadata: {
          reason: 'COMPANY_MEMBERSHIP_REVOKED',
          eventType: record.eventType,
        },
        ipAddress: auditMeta?.ipAddress ?? null,
        userAgent: auditMeta?.userAgent ?? null,
      }).catch(() => {});

      return {
        ok: false,
        code: 'ACCESS_DENIED',
        message: C.accessDeniedMessage,
      };
    }

    const safeActionPath =
      normalizeSafeActionPath(record.actionPath) ??
      DASHBOARD_ROUTES[sessionUser.accountType].path;

    if (!isActionPathAllowedForRole(safeActionPath, sessionUser.accountType)) {
      await recordAuditEvent({
        actorUserId: sessionUser.id,
        companyId: record.companyId,
        action: NOTIFICATION_AUDIT_ACTIONS.DETAIL_ACCESS_DENIED,
        entityType: 'user_notification',
        entityId: record.id,
        metadata: {
          reason: 'ACTION_PATH_FORBIDDEN_FOR_ROLE',
          actionPath: safeActionPath,
        },
        ipAddress: auditMeta?.ipAddress ?? null,
        userAgent: auditMeta?.userAgent ?? null,
      }).catch(() => {});

      return {
        ok: false,
        code: 'ACCESS_DENIED',
        message: C.accessDeniedMessage,
      };
    }

    // A8: Validasi ketersediaan entitas sumber
    const isEntityAvailable = await verifySourceEntityAvailability(record);
    if (!isEntityAvailable) {
      return {
        ok: false,
        code: 'DETAIL_UNAVAILABLE',
        message: C.detailUnavailableMessage,
      };
    }

    // Tandai dibaca sesuai Main Flow langkah 14
    if (!record.isRead) {
      await prisma.userNotification.update({
        where: { id: record.id },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });
    }

    const unreadCount = await prisma.userNotification.count({
      where: {
        userId: sessionUser.id,
        isRead: false,
        archivedAt: null,
      },
    });

    return {
      ok: true,
      notificationId: record.id,
      redirectPath: safeActionPath,
      unreadCount,
    };
  } catch {
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.loadFailedMessage,
    };
  }
}

/**
 * Memperbarui preferensi notifikasi non-esensial pada UserPrivacySecuritySetting (AC-3 / A5).
 */
export async function updateNotificationPreferenceBySession(
  sessionUser: SessionUserPick,
  input: UpdateNotificationPreferenceInput,
  auditMeta?: NotificationAuditMeta
): Promise<UpdateNotificationPreferenceActionResult> {
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const setting = await tx.userPrivacySecuritySetting.upsert({
        where: { userId: sessionUser.id },
        create: {
          userId: sessionUser.id,
          nonEssentialInAppEnabled: input.nonEssentialInAppEnabled,
          nonEssentialEmailEnabled: input.nonEssentialEmailEnabled ?? false,
          nonEssentialPushEnabled: input.nonEssentialPushEnabled ?? false,
          updatedByIp: auditMeta?.ipAddress?.slice(0, 128) ?? null,
        },
        update: {
          nonEssentialInAppEnabled: input.nonEssentialInAppEnabled,
          ...(input.nonEssentialEmailEnabled !== undefined
            ? { nonEssentialEmailEnabled: input.nonEssentialEmailEnabled }
            : {}),
          ...(input.nonEssentialPushEnabled !== undefined
            ? { nonEssentialPushEnabled: input.nonEssentialPushEnabled }
            : {}),
          updatedByIp: auditMeta?.ipAddress?.slice(0, 128) ?? null,
        },
        select: {
          id: true,
          nonEssentialInAppEnabled: true,
          nonEssentialEmailEnabled: true,
          nonEssentialPushEnabled: true,
          updatedAt: true,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: sessionUser.id,
          action: NOTIFICATION_AUDIT_ACTIONS.PREFERENCE_UPDATED,
          entityType: 'user_privacy_security_setting',
          entityId: setting.id,
          metadata: {
            nonEssentialInAppEnabled: setting.nonEssentialInAppEnabled,
            nonEssentialEmailEnabled: setting.nonEssentialEmailEnabled,
            nonEssentialPushEnabled: setting.nonEssentialPushEnabled,
          },
          ipAddress: auditMeta?.ipAddress ?? null,
          userAgent: auditMeta?.userAgent ?? null,
        },
        tx
      );

      return setting;
    });

    return {
      ok: true,
      preference: {
        nonEssentialInAppEnabled: updated.nonEssentialInAppEnabled,
        nonEssentialEmailEnabled: updated.nonEssentialEmailEnabled,
        nonEssentialPushEnabled: updated.nonEssentialPushEnabled,
        updatedAtIso: updated.updatedAt.toISOString(),
      },
      message: updated.nonEssentialInAppEnabled
        ? C.preferenceSavedToast
        : C.preferenceDisabledNote,
    };
  } catch {
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: C.preferenceSaveFailed,
    };
  }
}
