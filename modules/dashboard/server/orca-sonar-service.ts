import 'server-only';
import { Prisma } from '@prisma/client';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  buildSonarDetailPath,
  ORCA_SONAR_AUDIT_ACTIONS,
  ORCA_SONAR_COPY as C,
  SONAR_CATEGORIES,
  SONAR_CONTENT_TYPES,
  SONAR_TRIGGER_CONTEXTS,
} from '../constants/orca-sonar';
import type {
  DismissSonarReminderInput,
  MarkSonarContentReadInput,
  UpdateSonarPreferenceInput,
} from '../schemas/orca-sonar-schema';
import type {
  LoadOrcaSonarWorkspaceResult,
  OrcaSonarDashboardSummary,
  SonarBehavioralReminder,
  SonarCategory,
  SonarContentItem,
  SonarContentStatus,
  SonarContentType,
  SonarPreferenceState,
  SonarReminderStatus,
  SonarTargetAudience,
  SonarTriggerContext,
  RecordSonarInteractionResult,
  UpdateSonarPreferenceResult,
} from '../types/orca-sonar';
import {
  computeConsecutiveConfirmedMonths,
  evaluateSonarBehavioralTriggers,
  isSonarContentAvailableForUser,
  selectPrimarySonarReminder,
} from '../utils/orca-sonar-rules';

export interface SonarRequestAuditMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface LoadSonarWorkspaceOptions {
  requestedSlug?: string | null;
  auditMeta?: SonarRequestAuditMeta;
  /** Injeksi opsional untuk menguji jalur A7 (gagal mengambil preferensi) pada pengujian terisolasi. */
  simulatePreferenceFailure?: boolean;
}

type EligibleAccountType = 'employee' | 'individual';

function isEligibleAccountType(value: string): value is EligibleAccountType {
  return value === 'employee' || value === 'individual';
}

function normalizeContentType(value: string): SonarContentType {
  if ((SONAR_CONTENT_TYPES as readonly string[]).includes(value)) {
    return value as SonarContentType;
  }
  return 'ARTICLE';
}

function normalizeCategory(value: string | null): SonarCategory | null {
  if (!value) return null;
  if ((SONAR_CATEGORIES as readonly string[]).includes(value)) {
    return value as SonarCategory;
  }
  return 'GENERAL_LITERACY';
}

function normalizeTargetAudience(value: string): SonarTargetAudience {
  if (value === 'EMPLOYEE_ONLY' || value === 'INDIVIDUAL_ONLY') {
    return value;
  }
  return 'ALL_INVESTORS';
}

function normalizeContentStatus(value: string): SonarContentStatus {
  if (
    value === 'DRAFT' ||
    value === 'PUBLISHED' ||
    value === 'RETRACTED' ||
    value === 'ARCHIVED'
  ) {
    return value;
  }
  return 'DRAFT';
}

function normalizeReminderStatus(value: string): SonarReminderStatus {
  if (
    value === 'SUPPRESSED_BY_PREFERENCE' ||
    value === 'DELIVERED_TO_INBOX' ||
    value === 'SHOWN_IN_SONAR' ||
    value === 'READ' ||
    value === 'DISMISSED'
  ) {
    return value;
  }
  return 'SHOWN_IN_SONAR';
}

function normalizeTriggerContext(value: string | null | undefined): SonarTriggerContext {
  if (value && (SONAR_TRIGGER_CONTEXTS as readonly string[]).includes(value)) {
    return value as SonarTriggerContext;
  }
  return 'GOAL_HABIT_CHECKIN';
}

function splitBodyParagraphs(bodyContent: string): string[] {
  const parts = bodyContent
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [bodyContent.trim()];
}

async function queryAuthorizedSonarUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      employeeProfile: {
        select: {
          companyId: true,
          membershipStatus: true,
        },
      },
    },
  });
}

async function recordSonarAccessDeniedAudit(
  userId: string,
  accountType: string,
  companyId: string | null,
  reason: string,
  auditMeta?: SonarRequestAuditMeta
) {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: userId,
        subjectUserId: userId,
        companyId,
        actorRole: accountType,
        eventCategory: 'DATA_ACCESS',
        action: ORCA_SONAR_AUDIT_ACTIONS.accessDenied,
        entityType: 'orca_sonar',
        entityId: userId,
        outcome: 'DENIED',
        severity: 'WARNING',
        denialReason: reason,
        visibilityScope: 'USER_AND_ADMIN',
        isSanitized: true,
        metadataJson: JSON.stringify({ accountType, reason }),
        ipAddress: auditMeta?.ipAddress?.slice(0, 128) ?? null,
        userAgent: auditMeta?.userAgent?.slice(0, 512) ?? null,
      },
    });
  } catch {
    // Jangan gagal-total karena kegagalan log audit sekunder.
  }
}

async function readSonarPreferenceSafe(
  userId: string,
  simulateFailure = false
): Promise<SonarPreferenceState> {
  if (simulateFailure) {
    return {
      sonarRemindersEnabled: null,
      nonEssentialInAppEnabled: null,
      status: 'unavailable',
      updatedAt: null,
    };
  }

  try {
    const setting = await prisma.userPrivacySecuritySetting.findUnique({
      where: { userId },
      select: {
        sonarRemindersEnabled: true,
        nonEssentialInAppEnabled: true,
        updatedAt: true,
      },
    });

    if (!setting) {
      return {
        sonarRemindersEnabled: true,
        nonEssentialInAppEnabled: true,
        status: 'known',
        updatedAt: null,
      };
    }

    return {
      sonarRemindersEnabled: setting.sonarRemindersEnabled,
      nonEssentialInAppEnabled: setting.nonEssentialInAppEnabled,
      status: 'known',
      updatedAt: setting.updatedAt.toISOString(),
    };
  } catch {
    // A7: Gagal mengambil preferensi — jangan mengasumsikan pengguna menyetujui pengingat non-esensial.
    return {
      sonarRemindersEnabled: null,
      nonEssentialInAppEnabled: null,
      status: 'unavailable',
      updatedAt: null,
    };
  }
}

async function loadSonarContentsAndBehavioralState(params: {
  userId: string;
  accountType: EligibleAccountType;
  companyId: string | null;
  preference: SonarPreferenceState;
  now: Date;
}) {
  const { userId, accountType, companyId, preference, now } = params;

  const [rawContents, userLogs, activeInstructions, confirmedTransactions, activeGoalCount] =
    await Promise.all([
      prisma.sonarContent.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }],
        },
        include: {
          relatedProduct: {
            select: {
              id: true,
              slug: true,
              name: true,
              category: true,
              status: true,
              isMvpEligible: true,
            },
          },
        },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.sonarReminderLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          contentId: true,
          triggerContext: true,
          status: true,
          idempotencyKey: true,
          shownAt: true,
          readAt: true,
          dismissedAt: true,
          createdAt: true,
        },
      }),
      accountType === 'employee'
        ? prisma.investmentInstruction.findMany({
            where: {
              userId,
              status: 'ACTIVE',
            },
            orderBy: { cutoffDate: 'asc' },
            select: {
              cutoffDate: true,
              nextExecutionDate: true,
              scheduleDayOfMonth: true,
            },
          })
        : Promise.resolve([]),
      prisma.investmentTransaction.findMany({
        where: {
          userId,
          partnerTransactionStatus: 'CONFIRMED',
          isPartnerConfirmed: true,
        },
        select: {
          periodYearMonth: true,
        },
      }),
      prisma.financialGoal.count({
        where: {
          userId,
          status: 'ACTIVE',
          deletedAt: null,
        },
      }),
    ]);

  // Map status baca per contentId (baca sekali tetap dianggap sudah dibaca)
  const readAtByContentId = new Map<string, string>();
  const dismissedKeys = new Set<string>();
  const logByIdempotencyKey = new Map<string, (typeof userLogs)[number]>();

  for (const log of userLogs) {
    if (log.idempotencyKey) {
      logByIdempotencyKey.set(log.idempotencyKey, log);
      if (log.status === 'DISMISSED' || log.dismissedAt) {
        dismissedKeys.add(log.idempotencyKey);
      }
    }
    if (log.readAt || log.status === 'READ') {
      const existing = readAtByContentId.get(log.contentId);
      const readIso = (log.readAt ?? log.createdAt).toISOString();
      if (!existing || readIso > existing) {
        readAtByContentId.set(log.contentId, readIso);
      }
    }
  }

  // Filter audiens & kelayakan tayang
  const eligibleRawContents = rawContents.filter((item) =>
    isSonarContentAvailableForUser(
      {
        status: normalizeContentStatus(item.status),
        targetAudience: normalizeTargetAudience(item.targetAudience),
        effectiveUntil: item.effectiveUntil,
      },
      accountType,
      now
    )
  );

  const contents: SonarContentItem[] = eligibleRawContents.map((item) => {
    const readAt = readAtByContentId.get(item.id) ?? null;
    const relatedProduct =
      item.relatedProduct &&
      item.relatedProduct.status === 'active' &&
      item.relatedProduct.isMvpEligible
        ? {
            id: item.relatedProduct.id,
            slug: item.relatedProduct.slug,
            name: item.relatedProduct.name,
            category: item.relatedProduct.category,
          }
        : null;

    return {
      id: item.id,
      slug: item.slug,
      title: item.title,
      summary: item.summary,
      bodyParagraphs: splitBodyParagraphs(item.bodyContent),
      contentType: normalizeContentType(item.contentType),
      category: normalizeCategory(item.category),
      sourceName: item.sourceName,
      sourceUrl: item.sourceUrl,
      publishedAt: item.publishedAt ? item.publishedAt.toISOString() : null,
      effectiveUntil: item.effectiveUntil ? item.effectiveUntil.toISOString() : null,
      targetAudience: normalizeTargetAudience(item.targetAudience),
      relatedProduct,
      isRead: readAt !== null,
      readAt,
    };
  });

  const contentBySlug = new Map(contents.map((item) => [item.slug, item]));
  const availableSlugs = new Set(contents.map((item) => item.slug));
  const hasReadRiskLiteracy = contents.some(
    (item) =>
      (item.contentType === 'RISK_LITERACY' || item.category === 'RISK_UNDERSTANDING') &&
      item.isRead
  );

  // Evaluasi pengingat perilaku HANYA jika preferensi diketahui aktif (A3 & A7)
  let activeReminder: SonarBehavioralReminder | null = null;
  if (preference.status === 'known' && preference.sonarRemindersEnabled === true) {
    const periodYearMonths = confirmedTransactions
      .map((tx) => tx.periodYearMonth)
      .filter((period): period is string => Boolean(period));

    const consecutiveConfirmedMonths = computeConsecutiveConfirmedMonths(periodYearMonths);
    const nearestInstruction = activeInstructions[0] ?? null;

    const candidates = evaluateSonarBehavioralTriggers({
      accountType,
      now,
      nearestPayrollCutoffDate: nearestInstruction?.cutoffDate ?? null,
      nearestPayrollExecutionDate: nearestInstruction?.nextExecutionDate ?? null,
      activeInstructionScheduleDay: nearestInstruction?.scheduleDayOfMonth ?? null,
      hasActiveInstruction: activeInstructions.length > 0,
      confirmedTransactionCount: confirmedTransactions.length,
      consecutiveConfirmedMonths,
      activeGoalCount,
      hasReadRiskLiteracy,
    });

    const selected = selectPrimarySonarReminder(
      candidates,
      availableSlugs,
      dismissedKeys,
      userId
    );

    if (selected) {
      const targetContent = contentBySlug.get(selected.candidate.contentSlug);
      if (targetContent) {
        let logRecord = logByIdempotencyKey.get(selected.idempotencyKey) ?? null;

        if (!logRecord) {
          logRecord = await ensureBehavioralReminderLogAndNotification({
            userId,
            accountType,
            companyId,
            contentId: targetContent.id,
            contentSlug: targetContent.slug,
            triggerContext: selected.candidate.triggerContext,
            title: selected.candidate.title,
            message: selected.candidate.message,
            idempotencyKey: selected.idempotencyKey,
            deliverToInbox: preference.nonEssentialInAppEnabled !== false,
            now,
          });
        }

        const effectiveStatus = logRecord
          ? normalizeReminderStatus(logRecord.status)
          : 'SHOWN_IN_SONAR';

        if (effectiveStatus !== 'DISMISSED') {
          activeReminder = {
            reminderLogId: logRecord?.id ?? null,
            contentId: targetContent.id,
            contentSlug: targetContent.slug,
            triggerContext: selected.candidate.triggerContext,
            badgeLabel: selected.candidate.badgeLabel,
            title: selected.candidate.title,
            message: selected.candidate.message,
            nonBlockingNote: selected.candidate.nonBlockingNote,
            status: effectiveStatus,
            shownAt: logRecord?.shownAt ? logRecord.shownAt.toISOString() : now.toISOString(),
            readAt: logRecord?.readAt ? logRecord.readAt.toISOString() : null,
            dismissedAt: null,
          };
        }
      }
    }
  }

  const readCount = contents.filter((item) => item.isRead).length;
  const unreadCount = Math.max(0, contents.length - readCount);

  return {
    contents,
    activeReminder,
    readCount,
    unreadCount,
  };
}

/**
 * Mencatat log pengingat perilaku PB-22 dan menyerahkan pengingat non-esensial
 * ke tabel pusat pemberitahuan PB-24 (`UserNotification`) secara idempoten.
 */
async function ensureBehavioralReminderLogAndNotification(params: {
  userId: string;
  accountType: EligibleAccountType;
  companyId: string | null;
  contentId: string;
  contentSlug: string;
  triggerContext: SonarTriggerContext;
  title: string;
  message: string;
  idempotencyKey: string;
  deliverToInbox: boolean;
  now: Date;
}) {
  const {
    userId,
    accountType,
    companyId,
    contentId,
    contentSlug,
    triggerContext,
    title,
    message,
    idempotencyKey,
    deliverToInbox,
    now,
  } = params;

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.sonarReminderLog.findUnique({
        where: { idempotencyKey },
        select: {
          id: true,
          contentId: true,
          triggerContext: true,
          status: true,
          idempotencyKey: true,
          shownAt: true,
          readAt: true,
          dismissedAt: true,
          createdAt: true,
        },
      });
      if (existing) {
        return existing;
      }

      let notificationId: string | null = null;
      if (deliverToInbox) {
        const notifKey = `notif:${idempotencyKey}`;
        const existingNotif = await tx.userNotification.findUnique({
          where: { idempotencyKey: notifKey },
          select: { id: true },
        });
        if (existingNotif) {
          notificationId = existingNotif.id;
        } else {
          const createdNotif = await tx.userNotification.create({
            data: {
              userId,
              companyId,
              targetRole: accountType,
              sourceFeature: 'ORCA_SONAR',
              eventType: 'sonar.behavioral_reminder',
              sourceEntityType: 'sonar_content',
              sourceEntityId: contentId,
              classification: 'NON_ESSENTIAL',
              title,
              body: message,
              externalSafeBody:
                'Ada catatan edukasi kebiasaan finansial baru di Orca Sonar. Buka aplikasi untuk membacanya.',
              actionPath: buildSonarDetailPath(contentSlug),
              isRead: false,
              idempotencyKey: notifKey,
            },
            select: { id: true },
          });
          notificationId = createdNotif.id;
        }
      }

      return tx.sonarReminderLog.create({
        data: {
          userId,
          contentId,
          notificationId,
          triggerContext,
          status: notificationId ? 'DELIVERED_TO_INBOX' : 'SHOWN_IN_SONAR',
          idempotencyKey,
          shownAt: now,
        },
        select: {
          id: true,
          contentId: true,
          triggerContext: true,
          status: true,
          idempotencyKey: true,
          shownAt: true,
          readAt: true,
          dismissedAt: true,
          createdAt: true,
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return prisma.sonarReminderLog.findUnique({
        where: { idempotencyKey },
        select: {
          id: true,
          contentId: true,
          triggerContext: true,
          status: true,
          idempotencyKey: true,
          shownAt: true,
          readAt: true,
          dismissedAt: true,
          createdAt: true,
        },
      });
    }
    return null;
  }
}

/**
 * Fetcher ringan & non-blocking untuk kartu Orca Sonar pada Dashboard Karyawan (PB-10 + PB-22).
 * Kegagalan memuat Sonar tidak boleh mengganggu tampilan kartu dashboard lainnya.
 */
export async function getEmployeeSonarDashboardSummary(params: {
  userId: string;
  companyId: string | null;
}): Promise<OrcaSonarDashboardSummary> {
  const now = new Date();
  const preference = await readSonarPreferenceSafe(params.userId);

  try {
    const state = await loadSonarContentsAndBehavioralState({
      userId: params.userId,
      accountType: 'employee',
      companyId: params.companyId,
      preference,
      now,
    });

    if (state.contents.length === 0) {
      return {
        status: 'empty',
        preference,
        activeReminder: null,
        featuredContents: [],
        totalPublishedCount: 0,
        readCount: 0,
        unreadCount: 0,
      };
    }

    // Prioritaskan materi pengingat aktif (jika ada), lalu materi belum dibaca, hingga maksimal 3 kartu.
    const sorted = [...state.contents].sort((a, b) => {
      const aIsReminder = state.activeReminder?.contentId === a.id ? 1 : 0;
      const bIsReminder = state.activeReminder?.contentId === b.id ? 1 : 0;
      if (aIsReminder !== bIsReminder) return bIsReminder - aIsReminder;
      if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
      return 0;
    });

    return {
      status: 'ready',
      preference,
      activeReminder: state.activeReminder,
      featuredContents: sorted.slice(0, 3),
      totalPublishedCount: state.contents.length,
      readCount: state.readCount,
      unreadCount: state.unreadCount,
    };
  } catch {
    return {
      status: 'unavailable',
      preference,
      activeReminder: null,
      featuredContents: [],
      totalPublishedCount: 0,
      readCount: 0,
      unreadCount: 0,
      errorMessage: C.loadErrorBanner,
    };
  }
}

/**
 * Fetcher utama ruang kerja Orca Sonar (PB-22: /orca-sonar dan /orca-sonar/[slug]).
 */
export async function getOrcaSonarWorkspaceBySession(
  sessionUser: AuthSessionUser,
  options: LoadSonarWorkspaceOptions = {}
): Promise<LoadOrcaSonarWorkspaceResult> {
  if (!isEligibleAccountType(sessionUser.accountType)) {
    const target = DASHBOARD_ROUTES[sessionUser.accountType];
    await recordSonarAccessDeniedAudit(
      sessionUser.id,
      sessionUser.accountType,
      null,
      'ROLE_NOT_ALLOWED',
      options.auditMeta
    );
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
      actionHref: target.path,
      actionLabel: `Kembali ke ${target.label}`,
    };
  }

  try {
    const record = await queryAuthorizedSonarUser(sessionUser.id);
    if (!record) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.sessionExpiredMessage,
      };
    }

    if (!isEligibleAccountType(record.accountType)) {
      const target =
        record.accountType === 'company_admin'
          ? DASHBOARD_ROUTES.company_admin
          : DASHBOARD_ROUTES.employee;
      await recordSonarAccessDeniedAudit(
        record.id,
        record.accountType,
        null,
        'ROLE_NOT_ALLOWED',
        options.auditMeta
      );
      return {
        ok: false,
        code: 'ROLE_NOT_ALLOWED',
        message: C.roleNotAllowedMessage,
        actionHref: target.path,
        actionLabel: `Kembali ke ${target.label}`,
      };
    }

    if (record.accountStatus !== 'active' || !record.emailVerified) {
      return {
        ok: false,
        code: 'INACTIVE_ACCOUNT',
        message: C.inactiveAccountMessage,
        actionHref: PROFILE_PATH,
        actionLabel: 'Lihat Profil Saya',
      };
    }

    const now = new Date();
    const preference = await readSonarPreferenceSafe(
      record.id,
      options.simulatePreferenceFailure
    );

    const state = await loadSonarContentsAndBehavioralState({
      userId: record.id,
      accountType: record.accountType,
      companyId: record.employeeProfile?.companyId ?? null,
      preference,
      now,
    });

    const requestedSlug = options.requestedSlug?.trim() || null;
    let selectedSlug: string | null = null;
    let unavailableRequestedContent = false;

    if (requestedSlug) {
      const matched = state.contents.find((item) => item.slug === requestedSlug);
      if (matched) {
        selectedSlug = matched.slug;
      } else {
        // A5: Materi tidak lagi tersedia / dicabut / kedaluwarsa / tidak ditemukan.
        unavailableRequestedContent = true;
        selectedSlug = null;
      }
    } else if (state.contents.length > 0) {
      selectedSlug = state.contents[0].slug;
    }

    return {
      ok: true,
      data: {
        user: {
          id: record.id,
          fullName: record.fullName,
          email: record.email,
          accountType: record.accountType,
          accountStatus: 'active',
        },
        preference,
        contents: state.contents,
        selectedSlug,
        unavailableRequestedContent,
        activeReminder: state.activeReminder,
        readCount: state.readCount,
        unreadCount: state.unreadCount,
        fetchedAt: now.toISOString(),
      },
    };
  } catch {
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.loadErrorBanner,
    };
  }
}

/**
 * Menandai materi edukasi Orca Sonar telah dibaca oleh pengguna (`status: 'READ'`).
 * Tidak pernah memblokir instruksi/transaksi apa pun (AC-3).
 */
export async function markSonarContentReadBySession(
  sessionUser: AuthSessionUser,
  input: MarkSonarContentReadInput,
  auditMeta?: SonarRequestAuditMeta
): Promise<RecordSonarInteractionResult> {
  if (!isEligibleAccountType(sessionUser.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
    };
  }

  try {
    const record = await queryAuthorizedSonarUser(sessionUser.id);
    if (!record) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.sessionExpiredMessage,
      };
    }

    if (!isEligibleAccountType(record.accountType)) {
      return {
        ok: false,
        code: 'ROLE_NOT_ALLOWED',
        message: C.roleNotAllowedMessage,
      };
    }

    if (record.accountStatus !== 'active' || !record.emailVerified) {
      return {
        ok: false,
        code: 'INACTIVE_ACCOUNT',
        message: C.inactiveAccountMessage,
      };
    }

    const now = new Date();
    const content = await prisma.sonarContent.findUnique({
      where: { id: input.contentId },
      select: {
        id: true,
        slug: true,
        status: true,
        targetAudience: true,
        effectiveUntil: true,
      },
    });

    if (
      !content ||
      !isSonarContentAvailableForUser(
        {
          status: normalizeContentStatus(content.status),
          targetAudience: normalizeTargetAudience(content.targetAudience),
          effectiveUntil: content.effectiveUntil,
        },
        record.accountType,
        now
      )
    ) {
      return {
        ok: false,
        code: 'CONTENT_UNAVAILABLE',
        message: C.contentUnavailableBanner,
      };
    }

    const updatedLog = await prisma.$transaction(async (tx) => {
      let targetLog = input.reminderLogId
        ? await tx.sonarReminderLog.findFirst({
            where: {
              id: input.reminderLogId,
              userId: record.id,
            },
          })
        : null;

      if (!targetLog) {
        targetLog = await tx.sonarReminderLog.findFirst({
          where: {
            userId: record.id,
            contentId: content.id,
          },
          orderBy: { createdAt: 'desc' },
        });
      }

      const nextStatus: SonarReminderStatus =
        targetLog?.status === 'DISMISSED' ? 'DISMISSED' : 'READ';

      const saved = targetLog
        ? await tx.sonarReminderLog.update({
            where: { id: targetLog.id },
            data: {
              status: nextStatus,
              shownAt: targetLog.shownAt ?? now,
              readAt: targetLog.readAt ?? now,
            },
          })
        : await tx.sonarReminderLog.create({
            data: {
              userId: record.id,
              contentId: content.id,
              triggerContext: normalizeTriggerContext(input.triggerContext),
              status: 'READ',
              shownAt: now,
              readAt: now,
            },
          });

      if (saved.notificationId) {
        await tx.userNotification.updateMany({
          where: {
            id: saved.notificationId,
            userId: record.id,
            isRead: false,
          },
          data: {
            isRead: true,
            readAt: now,
          },
        });
      }

      await recordAuditEvent(
        {
          actorUserId: record.id,
          companyId: record.employeeProfile?.companyId ?? null,
          action: ORCA_SONAR_AUDIT_ACTIONS.contentRead,
          entityType: 'sonar_reminder_log',
          entityId: saved.id,
          metadata: {
            contentId: content.id,
            contentSlug: content.slug,
            status: saved.status,
          },
          ipAddress: auditMeta?.ipAddress ?? null,
          userAgent: auditMeta?.userAgent ?? null,
        },
        tx
      );

      return saved;
    });

    return {
      ok: true,
      interaction: 'MARK_READ',
      contentId: content.id,
      reminderLogId: updatedLog.id,
      status: normalizeReminderStatus(updatedLog.status),
      readAt: updatedLog.readAt ? updatedLog.readAt.toISOString() : now.toISOString(),
      dismissedAt: updatedLog.dismissedAt ? updatedLog.dismissedAt.toISOString() : null,
      message: C.contentReadToast,
    };
  } catch {
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Status baca belum tersimpan. Silakan coba lagi.',
    };
  }
}

/**
 * Menutup/mengabaikan pengingat perilaku netral Orca Sonar (`status: 'DISMISSED'`).
 * Sesuai AC-3 & A4: tidak memblokir atau menunda transaksi/instruksi valid apa pun.
 */
export async function dismissSonarReminderBySession(
  sessionUser: AuthSessionUser,
  input: DismissSonarReminderInput,
  auditMeta?: SonarRequestAuditMeta
): Promise<RecordSonarInteractionResult> {
  if (!isEligibleAccountType(sessionUser.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
    };
  }

  try {
    const record = await queryAuthorizedSonarUser(sessionUser.id);
    if (!record) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.sessionExpiredMessage,
      };
    }

    if (!isEligibleAccountType(record.accountType)) {
      return {
        ok: false,
        code: 'ROLE_NOT_ALLOWED',
        message: C.roleNotAllowedMessage,
      };
    }

    if (record.accountStatus !== 'active' || !record.emailVerified) {
      return {
        ok: false,
        code: 'INACTIVE_ACCOUNT',
        message: C.inactiveAccountMessage,
      };
    }

    const now = new Date();
    const content = await prisma.sonarContent.findUnique({
      where: { id: input.contentId },
      select: { id: true, slug: true },
    });

    if (!content) {
      return {
        ok: false,
        code: 'CONTENT_UNAVAILABLE',
        message: C.contentUnavailableBanner,
      };
    }

    const triggerContext = normalizeTriggerContext(input.triggerContext);
    const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const periodKey = `${wib.getUTCFullYear()}-${String(wib.getUTCMonth() + 1).padStart(2, '0')}`;
    const fallbackIdempotencyKey = `sonar:${record.id}:${triggerContext}:${periodKey}`;

    const updatedLog = await prisma.$transaction(async (tx) => {
      let targetLog = input.reminderLogId
        ? await tx.sonarReminderLog.findFirst({
            where: {
              id: input.reminderLogId,
              userId: record.id,
            },
          })
        : null;

      if (!targetLog) {
        targetLog = await tx.sonarReminderLog.findUnique({
          where: { idempotencyKey: fallbackIdempotencyKey },
        });
      }

      const saved = targetLog
        ? await tx.sonarReminderLog.update({
            where: { id: targetLog.id },
            data: {
              status: 'DISMISSED',
              shownAt: targetLog.shownAt ?? now,
              dismissedAt: now,
            },
          })
        : await tx.sonarReminderLog.create({
            data: {
              userId: record.id,
              contentId: content.id,
              triggerContext,
              status: 'DISMISSED',
              idempotencyKey: fallbackIdempotencyKey,
              shownAt: now,
              dismissedAt: now,
            },
          });

      if (saved.notificationId) {
        await tx.userNotification.updateMany({
          where: {
            id: saved.notificationId,
            userId: record.id,
            isRead: false,
          },
          data: {
            isRead: true,
            readAt: now,
          },
        });
      }

      await recordAuditEvent(
        {
          actorUserId: record.id,
          companyId: record.employeeProfile?.companyId ?? null,
          action: ORCA_SONAR_AUDIT_ACTIONS.reminderDismissed,
          entityType: 'sonar_reminder_log',
          entityId: saved.id,
          metadata: {
            contentId: content.id,
            contentSlug: content.slug,
            triggerContext,
            status: 'DISMISSED',
          },
          ipAddress: auditMeta?.ipAddress ?? null,
          userAgent: auditMeta?.userAgent ?? null,
        },
        tx
      );

      return saved;
    });

    return {
      ok: true,
      interaction: 'DISMISS_REMINDER',
      contentId: content.id,
      reminderLogId: updatedLog.id,
      status: 'DISMISSED',
      readAt: updatedLog.readAt ? updatedLog.readAt.toISOString() : null,
      dismissedAt: updatedLog.dismissedAt
        ? updatedLog.dismissedAt.toISOString()
        : now.toISOString(),
      message: C.reminderDismissedToast,
    };
  } catch {
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: 'Pengingat belum dapat ditutup saat ini. Silakan coba lagi.',
    };
  }
}

/**
 * Menyimpan preferensi pengingat perilaku non-esensial pengguna (PB-22 AC-4 & A3).
 * Pemberitahuan esensial keamanan dan status layanan tidak terpengaruh.
 */
export async function updateSonarPreferenceBySession(
  sessionUser: AuthSessionUser,
  input: UpdateSonarPreferenceInput,
  auditMeta?: SonarRequestAuditMeta
): Promise<UpdateSonarPreferenceResult> {
  if (!isEligibleAccountType(sessionUser.accountType)) {
    return {
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
      message: C.roleNotAllowedMessage,
    };
  }

  try {
    const record = await queryAuthorizedSonarUser(sessionUser.id);
    if (!record) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: C.sessionExpiredMessage,
      };
    }

    if (!isEligibleAccountType(record.accountType)) {
      return {
        ok: false,
        code: 'ROLE_NOT_ALLOWED',
        message: C.roleNotAllowedMessage,
      };
    }

    if (record.accountStatus !== 'active' || !record.emailVerified) {
      return {
        ok: false,
        code: 'INACTIVE_ACCOUNT',
        message: C.inactiveAccountMessage,
      };
    }

    const saved = await prisma.$transaction(async (tx) => {
      const setting = await tx.userPrivacySecuritySetting.upsert({
        where: { userId: record.id },
        update: {
          sonarRemindersEnabled: input.sonarRemindersEnabled,
          updatedByIp: auditMeta?.ipAddress?.slice(0, 128) ?? null,
        },
        create: {
          userId: record.id,
          sonarRemindersEnabled: input.sonarRemindersEnabled,
          nonEssentialInAppEnabled: true,
          updatedByIp: auditMeta?.ipAddress?.slice(0, 128) ?? null,
        },
        select: {
          id: true,
          sonarRemindersEnabled: true,
          nonEssentialInAppEnabled: true,
          updatedAt: true,
        },
      });

      await recordAuditEvent(
        {
          actorUserId: record.id,
          companyId: record.employeeProfile?.companyId ?? null,
          action: ORCA_SONAR_AUDIT_ACTIONS.preferenceUpdated,
          entityType: 'user_privacy_security_setting',
          entityId: setting.id,
          metadata: {
            sonarRemindersEnabled: setting.sonarRemindersEnabled,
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
        sonarRemindersEnabled: saved.sonarRemindersEnabled,
        nonEssentialInAppEnabled: saved.nonEssentialInAppEnabled,
        status: 'known',
        updatedAt: saved.updatedAt.toISOString(),
      },
      message: saved.sonarRemindersEnabled
        ? C.preferenceSavedToast
        : C.preferenceDisabledToast,
    };
  } catch {
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: C.preferenceSaveError,
    };
  }
}
