import type { AccountType } from './register';

export type ActivityTab = 'me' | 'audit';
export type ActivityTypeFilter =
  | 'all'
  | 'security'
  | 'consent'
  | 'instruction'
  | 'configuration'
  | 'denied';
export type ActivityPeriodValue = '1' | '7' | '30' | '90';
export type ActivityOutcome = 'SUCCESS' | 'DENIED' | 'FAILED';

export type PrivacySettingKey =
  | 'shareAggregateDataEnabled'
  | 'maskBalancesByDefault'
  | 'securityLoginAlertEnabled'
  | 'recordSessionMetadata';

export type PrivacySettingsState = Record<PrivacySettingKey, boolean>;

export interface SecurityOverview {
  user: {
    fullName: string;
    email: string;
    accountType: AccountType;
  };
  privacy: PrivacySettingsState;
  lastPasswordChangedAt: string | null;
}

export type ChangePasswordFieldName = 'currentPassword' | 'newPassword' | 'confirmPassword';
export type ChangePasswordFieldErrors = Partial<Record<ChangePasswordFieldName, string>>;

export type SecurityFailureCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'VALIDATION'
  | 'AUDIT_UNAVAILABLE'
  | 'SERVICE_UNAVAILABLE';

export type ChangePasswordResult =
  | { ok: true; message: string; changedAt: string }
  | {
      ok: false;
      code: SecurityFailureCode | 'INVALID_CURRENT_PASSWORD';
      message: string;
      fieldErrors?: ChangePasswordFieldErrors;
    };

export type UpdatePrivacyResult =
  | { ok: true; message: string; privacy: PrivacySettingsState; changed: boolean }
  | { ok: false; code: SecurityFailureCode; message: string };

/** Satu baris catatan aktivitas yang aman ditampilkan (tanpa rahasia/payload pribadi). */
export interface ActivityLogItem {
  id: string;
  occurredAt: string;
  action: string;
  label: string;
  category: string;
  objectLabel: string;
  outcome: ActivityOutcome;
  summary: string | null;
  isMasked: boolean;
  actorLabel: string | null;
}

export interface ActivityLogQueryState {
  tab: ActivityTab;
  type: ActivityTypeFilter;
  period: ActivityPeriodValue;
  page: number;
}

export interface ActivityLogPage {
  query: ActivityLogQueryState;
  items: ActivityLogItem[];
  total: number;
  pageSize: number;
  hasMasked: boolean;
  /** AF-05: sebagian catatan disaring karena di luar kewenangan. */
  partiallyFiltered: boolean;
  canViewSystemAudit: boolean;
}

export type LoadActivityLogResult =
  | { ok: true; data: ActivityLogPage }
  | { ok: false; code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'VALIDATION' | 'SERVICE_UNAVAILABLE'; message: string };
