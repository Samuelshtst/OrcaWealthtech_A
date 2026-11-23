import type { AuthSessionUser } from '@/modules/auth/types/login';
import type { CompanyVerificationStatus } from './company-dashboard';
import type { CompanyProgramStatus } from './employee-dashboard';

export const COMPANY_ADMIN_ROLES = ['primary_admin', 'admin'] as const;
export type CompanyAdminRole = (typeof COMPANY_ADMIN_ROLES)[number];

export const COMPANY_ADMIN_STATUSES = ['active', 'revoked'] as const;
export type CompanyAdminStatus = (typeof COMPANY_ADMIN_STATUSES)[number];

export const COMPANY_ADMIN_INVITATION_STATUSES = [
  'pending',
  'accepted',
  'expired',
  'revoked',
] as const;
export type CompanyAdminInvitationStatus =
  (typeof COMPANY_ADMIN_INVITATION_STATUSES)[number];

export const COMPANY_ADMIN_DELIVERY_STATUSES = ['pending', 'sent', 'failed'] as const;
export type CompanyAdminDeliveryStatus =
  (typeof COMPANY_ADMIN_DELIVERY_STATUSES)[number];

export type OrganizationProfileFieldName =
  | 'businessAddress'
  | 'contactEmail'
  | 'contactPhone';

export type InviteAdminFieldName = 'inviteeName' | 'inviteeEmail' | 'adminRole';

export type OrganizationProfileFieldErrors = Partial<
  Record<OrganizationProfileFieldName, string>
>;

export type InviteAdminFieldErrors = Partial<Record<InviteAdminFieldName, string>>;

export interface AuthorizedOrganizationOption {
  companyId: string;
  legalName: string;
  adminRole: CompanyAdminRole;
}

export interface OrganizationProfileData {
  companyId: string;
  /** Field terkunci ([Lock], AF-05) */
  legalName: string;
  /** Field terkunci ([Lock], AF-05) */
  registrationNumber: string;
  /** Field terkunci ([Lock], AF-05) */
  companyCode: string | null;
  /** Field terkunci ([Lock], AF-05) */
  registrationStatus: CompanyVerificationStatus;
  /** Field terkunci ([Lock], AF-05) */
  programStatus: CompanyProgramStatus;
  /** Field diizinkan diubah (AC-2 / wf12) */
  businessAddress: string;
  /** Field diizinkan diubah (AC-2 / wf12) */
  contactEmail: string;
  /** Field diizinkan diubah dalam format E.164 (AC-2 / wf12) */
  contactPhone: string;
  /** Representasi telepon ramah tampilan (contoh: 0211234567 / 0812...) */
  contactPhoneDisplay: string;
  contactName: string;
  updatedAt: string;
}

export interface OrganizationAdminItem {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  adminRole: CompanyAdminRole;
  status: CompanyAdminStatus;
  isCurrentUser: boolean;
  canRevoke: boolean;
  assignedAt: string;
  revokedAt: string | null;
}

export interface OrganizationAdminInvitationItem {
  id: string;
  inviteeName: string;
  inviteeEmail: string;
  adminRole: CompanyAdminRole;
  status: CompanyAdminInvitationStatus;
  deliveryStatus: CompanyAdminDeliveryStatus;
  expiresAt: string;
  lastSentAt: string | null;
  createdAt: string;
  canResend: boolean;
  canRevoke: boolean;
}

export interface OrganizationSettingsData {
  user: Pick<
    AuthSessionUser,
    'id' | 'fullName' | 'email' | 'accountType' | 'accountStatus'
  >;
  currentAdminRole: CompanyAdminRole;
  organizations: AuthorizedOrganizationOption[];
  profile: OrganizationProfileData;
  admins: OrganizationAdminItem[];
  invitations: OrganizationAdminInvitationItem[];
  fetchedAt: string;
}

export type OrganizationAuthFailure =
  | {
      ok: false;
      code: 'UNAUTHENTICATED';
      message: string;
    }
  | {
      ok: false;
      code: 'FORBIDDEN_NON_ADMIN';
      message: string;
      fallbackPath?: string;
      fallbackLabel?: string;
    }
  | {
      ok: false;
      code: 'FORBIDDEN_ORG_SCOPE';
      message: string;
    };

export type LoadOrganizationSettingsResult =
  | {
      ok: true;
      data: OrganizationSettingsData;
    }
  | OrganizationAuthFailure
  | {
      ok: false;
      code: 'SERVICE_UNAVAILABLE' | 'LOAD_FAILED';
      message: string;
    };

export type UpdateOrganizationProfileResult =
  | {
      ok: true;
      profile: OrganizationProfileData;
      auditLogId: string;
      message: string;
    }
  | OrganizationAuthFailure
  | {
      ok: false;
      code: 'FORBIDDEN_FIELD_EDIT';
      forbiddenFields: string[];
      message: string;
    }
  | {
      ok: false;
      code: 'VALIDATION_ERROR';
      message: string;
      fieldErrors: OrganizationProfileFieldErrors;
    }
  | {
      ok: false;
      code: 'EMAIL_ALREADY_USED';
      message: string;
      fieldErrors: OrganizationProfileFieldErrors;
    }
  | {
      ok: false;
      code: 'SERVICE_UNAVAILABLE' | 'UPDATE_FAILED';
      message: string;
    };

export type InviteCompanyAdminResult =
  | {
      ok: true;
      invitation: OrganizationAdminInvitationItem;
      deliveryStatus: 'sent' | 'failed';
      auditLogId: string;
      message: string;
      /** Token mentah hanya dikembalikan pada mode pengujian/pengembangan jika diaktifkan. */
      invitationPath?: string;
    }
  | OrganizationAuthFailure
  | {
      ok: false;
      code: 'VALIDATION_ERROR';
      message: string;
      fieldErrors: InviteAdminFieldErrors;
    }
  | {
      ok: false;
      code: 'ALREADY_ADMIN' | 'INVITATION_ALREADY_PENDING' | 'FORBIDDEN_ROLE_ASSIGNMENT';
      message: string;
      fieldErrors?: InviteAdminFieldErrors;
    }
  | {
      ok: false;
      code: 'SERVICE_UNAVAILABLE' | 'INVITE_FAILED';
      message: string;
    };

export type ResendAdminInvitationResult =
  | {
      ok: true;
      invitation: OrganizationAdminInvitationItem;
      deliveryStatus: 'sent' | 'failed';
      auditLogId: string;
      message: string;
      invitationPath?: string;
    }
  | OrganizationAuthFailure
  | {
      ok: false;
      code: 'VALIDATION_ERROR' | 'INVITATION_NOT_FOUND' | 'INVITATION_NOT_RESENDABLE';
      message: string;
    }
  | {
      ok: false;
      code: 'SERVICE_UNAVAILABLE' | 'RESEND_FAILED';
      message: string;
    };

export type RevokeAdminInvitationResult =
  | {
      ok: true;
      invitationId: string;
      auditLogId: string;
      message: string;
    }
  | OrganizationAuthFailure
  | {
      ok: false;
      code: 'VALIDATION_ERROR' | 'INVITATION_NOT_FOUND' | 'INVITATION_NOT_REVOKABLE';
      message: string;
    }
  | {
      ok: false;
      code: 'SERVICE_UNAVAILABLE' | 'REVOKE_FAILED';
      message: string;
    };

export type AcceptAdminInvitationResult =
  | {
      ok: true;
      companyId: string;
      companyName: string;
      adminId: string;
      adminRole: CompanyAdminRole;
      auditLogId: string;
      message: string;
    }
  | {
      ok: false;
      code:
        | 'UNAUTHENTICATED'
        | 'VALIDATION_ERROR'
        | 'INVITATION_NOT_FOUND'
        | 'INVITATION_EXPIRED'
        | 'INVITATION_REVOKED'
        | 'INVITATION_ALREADY_ACCEPTED'
        | 'EMAIL_MISMATCH'
        | 'ACCOUNT_INELIGIBLE'
        | 'SERVICE_UNAVAILABLE'
        | 'ACCEPT_FAILED';
      message: string;
    };

export type AssignCompanyAdminResult =
  | {
      ok: true;
      admin: OrganizationAdminItem;
      auditLogId: string;
      message: string;
    }
  | OrganizationAuthFailure
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'TARGET_USER_NOT_FOUND'
        | 'TARGET_USER_INELIGIBLE'
        | 'FORBIDDEN_ROLE_ASSIGNMENT'
        | 'SERVICE_UNAVAILABLE'
        | 'ASSIGN_FAILED';
      message: string;
    };

export type RevokeCompanyAdminResult =
  | {
      ok: true;
      revokedAdminId: string;
      revokedUserId: string;
      auditLogId: string;
      message: string;
    }
  | OrganizationAuthFailure
    | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'ADMIN_NOT_FOUND'
        | 'ALREADY_REVOKED'
        | 'LAST_ACTIVE_ADMIN_PROTECTED'
        | 'FORBIDDEN_REVOKE_PRIMARY'
        | 'SERVICE_UNAVAILABLE'
        | 'REVOKE_FAILED';
      message: string;
    };

export type OrganizationSettingsInitialState =
  | {
      kind: 'ready';
      data: OrganizationSettingsData;
    }
  | {
      kind: 'non_admin';
      sessionUser: AuthSessionUser;
      message: string;
      fallbackPath?: string;
      fallbackLabel?: string;
    }
  | {
      kind: 'cross_org_forbidden';
      sessionUser: AuthSessionUser;
      message: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message: string;
    };

export type InvitationInspectResult =
  | {
      kind: 'valid';
      invitationId: string;
      companyName: string;
      inviteeName: string;
      inviteeEmail: string;
      adminRole: CompanyAdminRole;
      expiresAt: string;
      emailMatchesSession: boolean;
    }
  | {
      kind: 'expired' | 'revoked' | 'accepted' | 'not_found';
      message: string;
    };
