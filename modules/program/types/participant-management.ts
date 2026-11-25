import type { CompanyProgramStatus } from '@/modules/dashboard/types/employee-dashboard';
import type { CompanyAdminRole } from '@/modules/dashboard/types/organization-management';
import type { AuthSessionUser } from '@/modules/auth/types/login';

export type InvitationRawStatus = 'active' | 'revoked' | 'expired';

export type InvitationEffectiveStatus =
  | 'active'
  | 'expired'
  | 'revoked'
  | 'limit_reached'
  | 'delivery_failed';

export type InvitationDeliveryStatus = 'not_sent' | 'pending' | 'sent' | 'failed';

export type ParticipantMembershipStatus =
  | 'active'
  | 'pending_verification'
  | 'inactive'
  | 'rejected'
  | 'unavailable';

export interface EmployeeInvitationItem {
  id: string;
  maskedCode: string;
  status: InvitationEffectiveStatus;
  rawStatus: InvitationRawStatus;
  deliveryStatus: InvitationDeliveryStatus;
  deliveryError: string | null;
  maxUses: number;
  usedCount: number;
  expiresAt: string | null;
  revokedAt: string | null;
  lastSentAt: string | null;
  createdAt: string;
  inviteeEmail: string | null;
  inviteeName: string | null;
  employeeNumber: string | null;
  department: string | null;
  jobPosition: string | null;
  canRevoke: boolean;
  canResend: boolean;
}

export interface CompanyParticipantItem {
  userId: string;
  employeeProfileId: string | null;
  fullName: string;
  employeeNumber: string | null;
  department: string | null;
  jobPosition: string | null;
  membershipStatus: ParticipantMembershipStatus;
  verifiedAt: string | null;
  joinedAt: string | null;
  isPartialData: boolean;
  canDeactivate: boolean;
}

export interface ParticipantSummaryMetrics {
  activeInvitationsCount: number;
  totalParticipantsCount: number;
  activeParticipantsCount: number;
  pendingParticipantsCount: number;
}

export interface ParticipantManagementOrganizationOption {
  companyId: string;
  legalName: string;
  adminRole: CompanyAdminRole;
  programStatus: CompanyProgramStatus;
}

export interface ParticipantManagementCompanyMeta {
  companyId: string;
  legalName: string;
  companyCode: string | null;
  programStatus: CompanyProgramStatus;
}

export interface ParticipantManagementData {
  user: {
    id: string;
    fullName: string;
    email: string;
    accountType: 'company_admin';
    accountStatus: 'active';
  };
  currentAdminRole: CompanyAdminRole;
  company: ParticipantManagementCompanyMeta;
  organizations: ParticipantManagementOrganizationOption[];
  summary: ParticipantSummaryMetrics;
  invitations: EmployeeInvitationItem[];
  participants: CompanyParticipantItem[];
  hasPartialParticipantData: boolean;
  fetchedAt: string;
}

export type ParticipantAuthFailure =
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

export type LoadParticipantManagementResult =
  | {
      ok: true;
      data: ParticipantManagementData;
    }
  | ParticipantAuthFailure
  | {
      ok: false;
      code: 'SERVICE_UNAVAILABLE' | 'LOAD_FAILED';
      message: string;
    };

export type CreateEmployeeInvitationFieldName =
  | 'expiryDays'
  | 'maxUses'
  | 'inviteeEmail'
  | 'inviteeName'
  | 'employeeNumber'
  | 'department'
  | 'jobPosition';

export type CreateEmployeeInvitationFieldErrors = Partial<
  Record<CreateEmployeeInvitationFieldName, string>
>;

export type CreateEmployeeInvitationResult =
  | {
      ok: true;
      invitation: EmployeeInvitationItem;
      rawInviteCode: string;
      deliveryFailed: boolean;
      auditLogId: string;
      message: string;
    }
  | ParticipantAuthFailure
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'DUPLICATE_ACTIVE_INVITATION'
        | 'ALREADY_PARTICIPANT'
        | 'PROGRAM_INACTIVE'
        | 'SERVICE_UNAVAILABLE'
        | 'CREATE_FAILED';
      message: string;
      fieldErrors?: CreateEmployeeInvitationFieldErrors;
    };

export type ResendEmployeeInvitationResult =
  | {
      ok: true;
      invitation: EmployeeInvitationItem;
      rawInviteCode: string;
      deliveryFailed: boolean;
      auditLogId: string;
      message: string;
    }
  | ParticipantAuthFailure
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'NOT_FOUND'
        | 'INVITATION_NOT_RESENDABLE'
        | 'SERVICE_UNAVAILABLE'
        | 'RESEND_FAILED';
      message: string;
    };

export type RevokeEmployeeInvitationResult =
  | {
      ok: true;
      invitation: EmployeeInvitationItem;
      auditLogId: string;
      message: string;
    }
  | ParticipantAuthFailure
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'NOT_FOUND'
        | 'ALREADY_REVOKED'
        | 'SERVICE_UNAVAILABLE'
        | 'REVOKE_FAILED';
      message: string;
    };

export type DeactivateParticipantResult =
  | {
      ok: true;
      participant: CompanyParticipantItem;
      auditLogId: string;
      message: string;
    }
  | ParticipantAuthFailure
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'NOT_FOUND'
        | 'ALREADY_INACTIVE'
        | 'SERVICE_UNAVAILABLE'
        | 'DEACTIVATE_FAILED';
      message: string;
    };

export type ParticipantManagementInitialState =
  | {
      kind: 'ready';
      data: ParticipantManagementData;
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
