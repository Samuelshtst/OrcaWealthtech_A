import type { AccountType } from '@/modules/auth/types/register';
import type { AuthSessionUser } from '@/modules/auth/types/login';

export const NOTIFICATION_SOURCE_FEATURES = [
  'AUTH_SECURITY',
  'ORGANIZATION',
  'HRIS_SANDBOX',
  'INVESTMENT_CONSENT',
  'ORCA_STREAM',
  'TRANSACTION_STATUS',
  'PORTFOLIO',
  'ORCA_SONAR',
  'SYSTEM',
] as const;

export type NotificationSourceFeature = (typeof NOTIFICATION_SOURCE_FEATURES)[number];

export const NOTIFICATION_CLASSIFICATIONS = ['ESSENTIAL', 'NON_ESSENTIAL'] as const;

export type NotificationClassification = (typeof NOTIFICATION_CLASSIFICATIONS)[number];

export const NOTIFICATION_EXTERNAL_CHANNELS = ['EMAIL', 'PUSH'] as const;

export type NotificationExternalChannel = (typeof NOTIFICATION_EXTERNAL_CHANNELS)[number];

export const NOTIFICATION_DELIVERY_STATUSES = [
  'PENDING',
  'SENT',
  'FAILED',
  'SKIPPED_BY_PREFERENCE',
] as const;

export type NotificationDeliveryStatus = (typeof NOTIFICATION_DELIVERY_STATUSES)[number];

export const NOTIFICATION_READ_FILTERS = ['all', 'unread'] as const;

export type NotificationReadFilter = (typeof NOTIFICATION_READ_FILTERS)[number];

/**
 * Kategori tingkat tinggi yang ditampilkan pada filter Pusat Pemberitahuan
 * untuk mengelompokkan event lintas modul secara ramah pengguna.
 */
export const NOTIFICATION_CATEGORIES = [
  'ALL',
  'INVITATION',
  'INSTRUCTION',
  'TRANSACTION',
  'SECURITY',
  'PROGRAM_OTHER',
] as const;

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export type NotificationIconKey =
  | 'bell'
  | 'users'
  | 'calendar-clock'
  | 'receipt'
  | 'shield-alert'
  | 'clock'
  | 'radar'
  | 'building';

export interface NotificationDeliverySummary {
  id: string;
  channel: NotificationExternalChannel;
  status: NotificationDeliveryStatus;
  attemptNumber: number;
  isSanitized: boolean;
  safeErrorCode: string | null;
  safeErrorSummary: string | null;
  sentAtIso: string | null;
  createdAtIso: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  companyId: string | null;
  targetRole: AccountType | null;
  sourceFeature: NotificationSourceFeature;
  eventType: string;
  category: Exclude<NotificationCategory, 'ALL'>;
  sourceEntityType: string | null;
  sourceEntityId: string | null;
  classification: NotificationClassification;
  title: string;
  body: string;
  externalSafeBody: string;
  actionPath: string | null;
  iconKey: NotificationIconKey;
  isRead: boolean;
  readAtIso: string | null;
  createdAtIso: string;
  relativeTimeLabel: string;
  hasFailedExternalDelivery: boolean;
  deliveryAttempts: NotificationDeliverySummary[];
}

export interface NotificationPreferenceState {
  nonEssentialInAppEnabled: boolean;
  nonEssentialEmailEnabled: boolean;
  nonEssentialPushEnabled: boolean;
  updatedAtIso: string | null;
}

export interface NotificationCenterWorkspaceData {
  sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
  items: NotificationItem[];
  totalCount: number;
  unreadCount: number;
  categoryCounts: Record<NotificationCategory, number>;
  activeReadFilter: NotificationReadFilter;
  activeCategory: NotificationCategory;
  preference: NotificationPreferenceState;
  hasExternalDeliveryFailure: boolean;
  externalSafePreview: string;
}

export type NotificationCenterInitialState =
  | {
      kind: 'ready';
      data: NotificationCenterWorkspaceData;
    }
  | {
      kind: 'session_expired';
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      message: string;
    };

export type NotificationDetailGuardState =
  | {
      kind: 'session_expired';
      message: string;
    }
  | {
      kind: 'not_owner';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      message: string;
    }
  | {
      kind: 'access_denied';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      message: string;
    }
  | {
      kind: 'detail_unavailable';
      sessionUser: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType'>;
      message: string;
    };

export interface CreateNotificationResult {
  ok: boolean;
  status:
    | 'CREATED'
    | 'DUPLICATE_SKIPPED'
    | 'SUPPRESSED_BY_PREFERENCE'
    | 'INVALID_EVENT'
    | 'RECIPIENT_NOT_ELIGIBLE'
    | 'ERROR';
  notificationId?: string;
  externalSafeBody?: string;
  deliveryAttemptIds?: string[];
  reason?: string;
}

export type GetNotificationsActionResult =
  | {
      ok: true;
      data: {
        items: NotificationItem[];
        totalCount: number;
        unreadCount: number;
        categoryCounts: Record<NotificationCategory, number>;
        hasExternalDeliveryFailure: boolean;
      };
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'VALIDATION_ERROR' | 'LOAD_FAILED';
      message: string;
    };

export type GetUnreadCountActionResult =
  | {
      ok: true;
      unreadCount: number;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'LOAD_FAILED';
      message: string;
    };

export type MarkNotificationReadActionResult =
  | {
      ok: true;
      notificationId: string;
      readAtIso: string;
      unreadCount: number;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'VALIDATION_ERROR' | 'NOT_OWNER_OR_NOT_FOUND' | 'UPDATE_FAILED';
      message: string;
    };

export type MarkAllNotificationsReadActionResult =
  | {
      ok: true;
      updatedCount: number;
      unreadCount: number;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'VALIDATION_ERROR' | 'UPDATE_FAILED';
      message: string;
    };

export type OpenNotificationDetailActionResult =
  | {
      ok: true;
      notificationId: string;
      redirectPath: string;
      unreadCount: number;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'VALIDATION_ERROR'
        | 'NOT_OWNER'
        | 'ACCESS_DENIED'
        | 'DETAIL_UNAVAILABLE'
        | 'LOAD_FAILED';
      message: string;
    };

export type UpdateNotificationPreferenceActionResult =
  | {
      ok: true;
      preference: NotificationPreferenceState;
      message: string;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'VALIDATION_ERROR' | 'SAVE_FAILED';
      message: string;
    };
