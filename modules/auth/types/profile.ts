import type { AccountStatus, AccountType } from './register';

export const PROFILE_CHANGE_STATUSES = [
  'pending_verification',
  'verified',
  'rejected',
  'cancelled',
  'expired',
] as const;

export type ProfileChangeStatus = (typeof PROFILE_CHANGE_STATUSES)[number];

export interface PendingEmailChange {
  id: string;
  currentValue: string;
  requestedValue: string;
  status: 'pending_verification';
  createdAt: string;
  expiresAt: string | null;
}

export interface EmployeeRoleProfileData {
  accountType: 'employee';
  companyName: string | null;
  companyCode: string | null;
  membershipStatus: string;
  employeeNumber: string | null;
  department: string | null;
  jobPosition: string | null;
  hasEmployeeProfile: boolean;
}

export interface CompanyAdminRoleProfileData {
  accountType: 'company_admin';
  companyName: string | null;
  registrationStatus: string | null;
  programStatus: string | null;
  companyEmail: string | null;
  submitterJobTitle: string | null;
  hasRegistrationRequest: boolean;
}

export interface IndividualRoleProfileData {
  accountType: 'individual';
  affiliationType: string;
  serviceAccessTier: string;
  serviceStatus: string;
}

export type RoleSpecificProfileData =
  | EmployeeRoleProfileData
  | CompanyAdminRoleProfileData
  | IndividualRoleProfileData;

export interface UserProfileData {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  accountType: AccountType;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  pendingEmailChange: PendingEmailChange | null;
  roleData: RoleSpecificProfileData;
}

export type ProfileFieldName =
  | 'fullName'
  | 'phoneNumber'
  | 'email'
  | 'department'
  | 'jobPosition'
  | 'submitterJobTitle';

export type ProfileFieldErrors = Partial<Record<ProfileFieldName, string>>;

export interface ProfileEditFormValues {
  fullName: string;
  phoneNumber: string;
  email: string;
  department: string;
  jobPosition: string;
  submitterJobTitle: string;
}

export type ProfileErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'VALIDATION'
  | 'EMAIL_TAKEN'
  | 'LOAD_FAILED'
  | 'SAVE_FAILED'
  | 'SERVICE_UNAVAILABLE';

export type LoadProfileResult =
  | {
      ok: true;
      profile: UserProfileData;
    }
  | {
      ok: false;
      code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'LOAD_FAILED' | 'SERVICE_UNAVAILABLE';
      message: string;
    };

export type UpdateProfileResult =
  | {
      ok: true;
      profile: UserProfileData;
      verificationRequired: boolean;
      directFieldsUpdated: boolean;
      message: string;
    }
  | {
      ok: false;
      code: ProfileErrorCode;
      message: string;
      fieldErrors?: ProfileFieldErrors;
    };

export type CancelEmailChangeResult =
  | {
      ok: true;
      profile: UserProfileData;
      message: string;
    }
  | {
      ok: false;
      code: ProfileErrorCode;
      message: string;
    };
