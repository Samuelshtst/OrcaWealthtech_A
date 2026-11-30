import type { AuthSessionUser } from '@/modules/auth/types/login';

export type SonarContentType = 'ARTICLE' | 'BEHAVIORAL_REMINDER' | 'RISK_LITERACY';

export type SonarCategory =
  | 'CONSISTENCY'
  | 'RISK_UNDERSTANDING'
  | 'EMERGENCY_HABIT'
  | 'GENERAL_LITERACY';

export type SonarContentStatus = 'DRAFT' | 'PUBLISHED' | 'RETRACTED' | 'ARCHIVED';

export type SonarTargetAudience = 'ALL_INVESTORS' | 'EMPLOYEE_ONLY' | 'INDIVIDUAL_ONLY';

export type SonarReminderStatus =
  | 'SUPPRESSED_BY_PREFERENCE'
  | 'DELIVERED_TO_INBOX'
  | 'SHOWN_IN_SONAR'
  | 'READ'
  | 'DISMISSED';

export type SonarTriggerContext =
  | 'PRE_PAYROLL_CYCLE'
  | 'INVESTMENT_STREAK_APPRECIATION'
  | 'RDPU_RISK_LITERACY_TIP'
  | 'GOAL_HABIT_CHECKIN'
  | 'PERIODIC_LITERACY';

export type SonarInteractionAction = 'MARK_READ' | 'DISMISS_REMINDER';

export interface SonarRelatedProductRef {
  id: string;
  slug: string;
  name: string;
  category: string;
}

export interface SonarContentItem {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  bodyParagraphs: string[];
  contentType: SonarContentType;
  category: SonarCategory | null;
  sourceName: string | null;
  sourceUrl: string | null;
  publishedAt: string | null;
  effectiveUntil: string | null;
  targetAudience: SonarTargetAudience;
  relatedProduct: SonarRelatedProductRef | null;
  isRead: boolean;
  readAt: string | null;
}

export interface SonarBehavioralReminder {
  reminderLogId: string | null;
  contentId: string;
  contentSlug: string;
  triggerContext: SonarTriggerContext;
  badgeLabel: string;
  title: string;
  message: string;
  nonBlockingNote: string;
  status: SonarReminderStatus;
  shownAt: string | null;
  readAt: string | null;
  dismissedAt: string | null;
}

export interface SonarPreferenceState {
  /** Bernilai null bila gagal mengambil preferensi (A7); sistem tidak boleh mengasumsikan aktif. */
  sonarRemindersEnabled: boolean | null;
  nonEssentialInAppEnabled: boolean | null;
  status: 'known' | 'unavailable';
  updatedAt: string | null;
}

export interface OrcaSonarDashboardSummary {
  status: 'ready' | 'empty' | 'unavailable';
  preference: SonarPreferenceState;
  activeReminder: SonarBehavioralReminder | null;
  featuredContents: SonarContentItem[];
  totalPublishedCount: number;
  readCount: number;
  unreadCount: number;
  errorMessage?: string;
}

export interface OrcaSonarWorkspaceData {
  user: Pick<AuthSessionUser, 'id' | 'fullName' | 'email' | 'accountType' | 'accountStatus'>;
  preference: SonarPreferenceState;
  contents: SonarContentItem[];
  selectedSlug: string | null;
  /** True bila pengguna membuka slug yang sudah dicabut/kedaluwarsa/tidak tersedia (A5). */
  unavailableRequestedContent: boolean;
  activeReminder: SonarBehavioralReminder | null;
  readCount: number;
  unreadCount: number;
  fetchedAt: string;
}

export type LoadOrcaSonarWorkspaceResult =
  | {
      ok: true;
      data: OrcaSonarWorkspaceData;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'ROLE_NOT_ALLOWED' | 'INACTIVE_ACCOUNT' | 'LOAD_FAILED';
      message: string;
      actionHref?: string;
      actionLabel?: string;
    };

export type OrcaSonarInitialState =
  | {
      kind: 'ready';
      data: OrcaSonarWorkspaceData;
      initialView: 'list' | 'detail';
    }
  | {
      kind: 'role_not_allowed';
      sessionUser: AuthSessionUser;
      message: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'inactive_account';
      sessionUser: AuthSessionUser;
      message: string;
      actionHref: string;
      actionLabel: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

export type RecordSonarInteractionResult =
  | {
      ok: true;
      interaction: SonarInteractionAction;
      contentId: string;
      reminderLogId: string;
      status: SonarReminderStatus;
      readAt: string | null;
      dismissedAt: string | null;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'INACTIVE_ACCOUNT'
        | 'VALIDATION_ERROR'
        | 'CONTENT_UNAVAILABLE'
        | 'SAVE_FAILED';
      message: string;
    };

export type UpdateSonarPreferenceResult =
  | {
      ok: true;
      preference: SonarPreferenceState;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'ROLE_NOT_ALLOWED'
        | 'INACTIVE_ACCOUNT'
        | 'VALIDATION_ERROR'
        | 'SAVE_FAILED';
      message: string;
    };
