import 'server-only';
import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  ADMIN_INVITATION_TTL_MS,
  AUDIT_ACTIONS,
  ORGANIZATION_COPY as C,
  ORGANIZATION_INVITATION_BASE_PATH,
  formatOrganizationPhoneForDisplay,
} from '../constants/organization-management';
import {
  acceptAdminInvitationSchema,
  assignCompanyAdminSchema,
  detectForbiddenOrganizationFields,
  inviteCompanyAdminSchema,
  resendAdminInvitationSchema,
  revokeAdminInvitationSchema,
  revokeCompanyAdminSchema,
  toInviteAdminFieldErrors,
  toOrganizationProfileFieldErrors,
  updateOrganizationProfileSchema,
} from '../schemas/organization-management-schema';
import type {
  AcceptAdminInvitationResult,
  AssignCompanyAdminResult,
  CompanyAdminDeliveryStatus,
  CompanyAdminInvitationStatus,
  CompanyAdminRole,
  CompanyAdminStatus,
  InvitationInspectResult,
  InviteCompanyAdminResult,
  LoadOrganizationSettingsResult,
  OrganizationAdminInvitationItem,
  OrganizationAdminItem,
  OrganizationAuthFailure,
  OrganizationProfileData,
  ResendAdminInvitationResult,
  RevokeAdminInvitationResult,
  RevokeCompanyAdminResult,
  UpdateOrganizationProfileResult,
} from '../types/organization-management';
import {
  type AuthorizedCompanyScope,
  ensureExplicitCompanyAdminRecord,
  normalizeCompanyAdminRole,
  queryCompanyAdminAuthorization,
} from './company-admin-auth';
import {
  type AdminInvitationDeliveryProvider,
  sendCompanyAdminInvitationNotice,
} from './organization-invitation-delivery';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export interface OrganizationServiceRequestContext {
  ipAddress?: string | null;
  userAgent?: string | null;
  /** Override waktu sekarang (opsional untuk pengujian kedaluwarsa EF-03). */
  now?: Date;
  /** Override adapter pengiriman undangan (opsional untuk pengujian EF-02). */
  deliveryProvider?: AdminInvitationDeliveryProvider;
}

function isUnavailableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return UNAVAILABLE_CODES.has(error.code);
  }
  return false;
}

function isEmailUniqueViolation(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const target = String(error.meta?.target ?? '').toLowerCase();
    return (
      error.code === 'P2002' &&
      (target.includes('email') ||
        target.includes('companyemail') ||
        target.includes('contactemail'))
    );
  }
  if (error instanceof Error && error.cause) {
    return isEmailUniqueViolation(error.cause);
  }
  return false;
}

function generateInvitationToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashInvitationToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashInvitationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function normalizeAdminStatus(status: string): CompanyAdminStatus {
  return status === 'revoked' ? 'revoked' : 'active';
}

function normalizeInvitationStatus(
  status: string,
  expiresAt: Date,
  now: Date
): CompanyAdminInvitationStatus {
  if (status === 'accepted') return 'accepted';
  if (status === 'revoked') return 'revoked';
  if (status === 'expired' || expiresAt.getTime() <= now.getTime()) return 'expired';
  return 'pending';
}

function normalizeDeliveryStatus(status: string): CompanyAdminDeliveryStatus {
  if (status === 'sent') return 'sent';
  if (status === 'failed') return 'failed';
  return 'pending';
}

type ResolvedAdminScopeResult =
  | {
      ok: true;
      user: {
        id: string;
        fullName: string;
        email: string;
        accountType: 'company_admin';
        accountStatus: 'active';
      };
      verifiedCompanies: AuthorizedCompanyScope[];
      selectedScope: AuthorizedCompanyScope;
    }
  | OrganizationAuthFailure;

async function resolveAuthorizedCompanyScope(
  sessionUser: AuthSessionUser,
  requestedCompanyId?: string | null
): Promise<ResolvedAdminScopeResult> {
  if (sessionUser.accountType !== 'company_admin') {
    const fallback = DASHBOARD_ROUTES[sessionUser.accountType];
    return {
      ok: false,
      code: 'FORBIDDEN_NON_ADMIN',
      message: C.af02NonAdminForbidden,
      fallbackPath: fallback.path,
      fallbackLabel: fallback.label,
    };
  }

  const authContext = await queryCompanyAdminAuthorization(sessionUser.id);
  if (
    !authContext ||
    authContext.user.accountStatus !== 'active' ||
    !authContext.user.emailVerified
  ) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  if (authContext.user.accountType !== 'company_admin') {
    const fallback = DASHBOARD_ROUTES[authContext.user.accountType];
    return {
      ok: false,
      code: 'FORBIDDEN_NON_ADMIN',
      message: C.af02NonAdminForbidden,
      fallbackPath: fallback.path,
      fallbackLabel: fallback.label,
    };
  }

  if (authContext.verifiedCompanies.length === 0) {
    return {
      ok: false,
      code: 'FORBIDDEN_NON_ADMIN',
      message: C.af02NonAdminForbidden,
    };
  }

  const trimmedCompanyId = requestedCompanyId?.trim() || null;
  let selectedScope = authContext.verifiedCompanies[0];

  if (trimmedCompanyId) {
    const matched = authContext.verifiedCompanies.find(
      (item) => item.companyId === trimmedCompanyId
    );
    if (!matched) {
      return {
        ok: false,
        code: 'FORBIDDEN_ORG_SCOPE',
        message: C.af03CrossOrgForbidden,
      };
    }
    selectedScope = matched;
  }

  // Pastikan admin yang berasal dari fallback PB-07 memiliki record resmi di `company_admins`.
  if (!selectedScope.companyAdminId) {
    const ensured = await ensureExplicitCompanyAdminRecord(
      selectedScope.companyId,
      authContext.user.id
    );
    if (ensured.status !== 'active') {
      return {
        ok: false,
        code: 'FORBIDDEN_ORG_SCOPE',
        message: C.af03CrossOrgForbidden,
      };
    }
    selectedScope = {
      ...selectedScope,
      companyAdminId: ensured.id,
      adminRole: ensured.adminRole,
    };
  }

  return {
    ok: true,
    user: {
      id: authContext.user.id,
      fullName: authContext.user.fullName,
      email: authContext.user.email,
      accountType: 'company_admin',
      accountStatus: 'active',
    },
    verifiedCompanies: authContext.verifiedCompanies,
    selectedScope,
  };
}

function canActorRevokeTarget(params: {
  actorRole: CompanyAdminRole;
  targetRole: CompanyAdminRole;
  targetStatus: CompanyAdminStatus;
  activeAdminCount: number;
}): boolean {
  if (params.targetStatus !== 'active') return false;
  if (params.activeAdminCount <= 1) return false;
  if (params.targetRole === 'primary_admin' && params.actorRole !== 'primary_admin') {
    return false;
  }
  return true;
}

function buildInvitationItem(
  row: {
    id: string;
    inviteeName: string;
    inviteeEmail: string;
    adminRole: string;
    status: string;
    deliveryStatus: string;
    expiresAt: Date;
    lastSentAt: Date | null;
    createdAt: Date;
  },
  now: Date
): OrganizationAdminInvitationItem {
  const effectiveStatus = normalizeInvitationStatus(row.status, row.expiresAt, now);
  const deliveryStatus = normalizeDeliveryStatus(row.deliveryStatus);

  return {
    id: row.id,
    inviteeName: row.inviteeName,
    inviteeEmail: row.inviteeEmail,
    adminRole: normalizeCompanyAdminRole(row.adminRole),
    status: effectiveStatus,
    deliveryStatus,
    expiresAt: row.expiresAt.toISOString(),
    lastSentAt: row.lastSentAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    canResend: effectiveStatus !== 'accepted' && effectiveStatus !== 'revoked',
    canRevoke: effectiveStatus === 'pending' || effectiveStatus === 'expired',
  };
}

/**
 * 1. Memuat profil organisasi, daftar admin perusahaan, dan daftar undangan
 * sesuai kewenangan admin sesi aktif (PB-12: AC-1, AF-01, AF-02, AF-03).
 */
export async function getOrganizationSettingsBySession(
  sessionUser: AuthSessionUser,
  options: { requestedCompanyId?: string | null; now?: Date } = {}
): Promise<LoadOrganizationSettingsResult> {
  const now = options.now ?? new Date();

  try {
    const scopeResult = await resolveAuthorizedCompanyScope(
      sessionUser,
      options.requestedCompanyId
    );
    if (!scopeResult.ok) {
      return scopeResult;
    }

    const { user, verifiedCompanies, selectedScope } = scopeResult;

    const [companyRecord, adminRows, invitationRows] = await Promise.all([
      prisma.company.findUnique({
        where: { id: selectedScope.companyId },
        select: {
          id: true,
          name: true,
          companyEmail: true,
          companyCode: true,
          updatedAt: true,
          profile: {
            select: {
              legalName: true,
              registrationNumber: true,
              businessAddress: true,
              contactName: true,
              contactEmail: true,
              contactPhone: true,
              updatedAt: true,
            },
          },
        },
      }),
      prisma.companyAdmin.findMany({
        where: { companyId: selectedScope.companyId },
        orderBy: [{ status: 'asc' }, { assignedAt: 'asc' }],
        select: {
          id: true,
          userId: true,
          adminRole: true,
          status: true,
          assignedAt: true,
          revokedAt: true,
          user: {
            select: {
              fullName: true,
              email: true,
            },
          },
        },
      }),
      prisma.companyAdminInvitation.findMany({
        where: {
          companyId: selectedScope.companyId,
          status: { in: ['pending', 'expired'] },
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          inviteeName: true,
          inviteeEmail: true,
          adminRole: true,
          status: true,
          deliveryStatus: true,
          expiresAt: true,
          lastSentAt: true,
          createdAt: true,
        },
      }),
    ]);

    if (!companyRecord) {
      return {
        ok: false,
        code: 'FORBIDDEN_ORG_SCOPE',
        message: C.af03CrossOrgForbidden,
      };
    }

    const activeAdminCount = adminRows.filter((row) => row.status === 'active').length;

    const admins: OrganizationAdminItem[] = adminRows.map((row) => {
      const role = normalizeCompanyAdminRole(row.adminRole);
      const status = normalizeAdminStatus(row.status);
      return {
        id: row.id,
        userId: row.userId,
        fullName: row.user.fullName,
        email: row.user.email,
        adminRole: role,
        status,
        isCurrentUser: row.userId === user.id,
        canRevoke: canActorRevokeTarget({
          actorRole: selectedScope.adminRole,
          targetRole: role,
          targetStatus: status,
          activeAdminCount,
        }),
        assignedAt: row.assignedAt.toISOString(),
        revokedAt: row.revokedAt?.toISOString() ?? null,
      };
    });

    const invitations: OrganizationAdminInvitationItem[] = invitationRows.map((row) =>
      buildInvitationItem(row, now)
    );

    const contactPhone = companyRecord.profile?.contactPhone ?? '';
    const profile: OrganizationProfileData = {
      companyId: companyRecord.id,
      legalName: companyRecord.profile?.legalName ?? companyRecord.name,
      registrationNumber: companyRecord.profile?.registrationNumber ?? '-',
      companyCode: companyRecord.companyCode,
      registrationStatus: selectedScope.registrationStatus,
      programStatus: selectedScope.programStatus,
      businessAddress: companyRecord.profile?.businessAddress ?? '',
      contactEmail:
        companyRecord.profile?.contactEmail ?? companyRecord.companyEmail ?? '',
      contactPhone,
      contactPhoneDisplay: formatOrganizationPhoneForDisplay(contactPhone),
      contactName: companyRecord.profile?.contactName ?? user.fullName,
      updatedAt: (
        companyRecord.profile?.updatedAt ?? companyRecord.updatedAt
      ).toISOString(),
    };

    return {
      ok: true,
      data: {
        user,
        currentAdminRole: selectedScope.adminRole,
        organizations: verifiedCompanies.map((item) => ({
          companyId: item.companyId,
          legalName: item.companyName,
          adminRole: item.adminRole,
        })),
        profile,
        admins,
        invitations,
        fetchedAt: now.toISOString(),
      },
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceError,
      };
    }
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: C.ef01ServiceError,
    };
  }
}

/**
 * 2. Memperbarui profil organisasi yang diizinkan secara atomik + mencatat audit PB-25
 * (PB-12: AC-2, Main Flow 4.2, AF-04, AF-05, EF-01).
 */
export async function updateOrganizationProfileBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: OrganizationServiceRequestContext = {}
): Promise<UpdateOrganizationProfileResult> {
  try {
    const requestedCompanyId =
      rawPayload &&
      typeof rawPayload === 'object' &&
      !Array.isArray(rawPayload) &&
      typeof (rawPayload as Record<string, unknown>).companyId === 'string'
        ? ((rawPayload as Record<string, unknown>).companyId as string)
        : null;

    const scopeResult = await resolveAuthorizedCompanyScope(
      sessionUser,
      requestedCompanyId
    );
    if (!scopeResult.ok) {
      return scopeResult;
    }

    const { user, selectedScope } = scopeResult;

    // AF-05: Tolak keras bila payload menyertakan field master/terkunci.
    const forbiddenFields = detectForbiddenOrganizationFields(rawPayload);
    if (forbiddenFields.length > 0) {
      await recordAuditEvent({
        actorUserId: user.id,
        companyId: selectedScope.companyId,
        action: AUDIT_ACTIONS.PROFILE_FORBIDDEN_FIELD_ATTEMPT,
        entityType: 'company_profile',
        entityId: selectedScope.companyId,
        metadata: { attemptedFields: forbiddenFields },
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      }).catch(() => undefined);

      return {
        ok: false,
        code: 'FORBIDDEN_FIELD_EDIT',
        forbiddenFields,
        message: C.af05ForbiddenFieldEdit,
      };
    }

    const parsed = updateOrganizationProfileSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const unrecognizedIssue = parsed.error.issues.find(
        (issue) => issue.code === 'unrecognized_keys'
      );
      if (unrecognizedIssue) {
        return {
          ok: false,
          code: 'FORBIDDEN_FIELD_EDIT',
          forbiddenFields:
            'keys' in unrecognizedIssue && Array.isArray(unrecognizedIssue.keys)
              ? unrecognizedIssue.keys.map(String)
              : [],
          message: C.af05ForbiddenFieldEdit,
        };
      }

      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: C.af04ValidationSummary,
        fieldErrors: toOrganizationProfileFieldErrors(parsed.error),
      };
    }

    const input = parsed.data;

    // Pastikan email kontak baru belum digunakan perusahaan lain.
    const [conflictingCompany, conflictingProfile] = await Promise.all([
      prisma.company.findFirst({
        where: {
          companyEmail: input.contactEmail,
          NOT: { id: selectedScope.companyId },
        },
        select: { id: true },
      }),
      prisma.companyProfile.findFirst({
        where: {
          contactEmail: input.contactEmail,
          NOT: { companyId: selectedScope.companyId },
        },
        select: { id: true },
      }),
    ]);

    if (conflictingCompany || conflictingProfile) {
      return {
        ok: false,
        code: 'EMAIL_ALREADY_USED',
        message: C.emailAlreadyUsed,
        fieldErrors: {
          contactEmail: C.emailAlreadyUsed,
        },
      };
    }

    const existingCompany = await prisma.company.findUnique({
      where: { id: selectedScope.companyId },
      select: {
        id: true,
        name: true,
        companyCode: true,
        companyEmail: true,
        profile: {
          select: {
            id: true,
            legalName: true,
            registrationNumber: true,
            businessAddress: true,
            contactName: true,
            contactEmail: true,
            contactPhone: true,
          },
        },
      },
    });

    if (!existingCompany) {
      return {
        ok: false,
        code: 'FORBIDDEN_ORG_SCOPE',
        message: C.af03CrossOrgForbidden,
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.company.update({
        where: { id: selectedScope.companyId },
        data: {
          companyEmail: input.contactEmail,
        },
      });

      const updatedProfile = existingCompany.profile
        ? await tx.companyProfile.update({
            where: { companyId: selectedScope.companyId },
            data: {
              businessAddress: input.businessAddress,
              contactEmail: input.contactEmail,
              contactPhone: input.contactPhone,
            },
          })
        : await tx.companyProfile.create({
            data: {
              companyId: selectedScope.companyId,
              legalName: existingCompany.name,
              registrationNumber: '-',
              businessAddress: input.businessAddress,
              contactName: user.fullName,
              contactEmail: input.contactEmail,
              contactPhone: input.contactPhone,
              authorizedRepresentative: true,
              registeredByUserId: user.id,
            },
          });

      const changedFields: string[] = [];
      if (existingCompany.profile?.businessAddress !== input.businessAddress) {
        changedFields.push('businessAddress');
      }
      if (existingCompany.profile?.contactEmail !== input.contactEmail) {
        changedFields.push('contactEmail');
      }
      if (existingCompany.profile?.contactPhone !== input.contactPhone) {
        changedFields.push('contactPhone');
      }

      const audit = await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: selectedScope.companyId,
          action: AUDIT_ACTIONS.PROFILE_UPDATED,
          entityType: 'company_profile',
          entityId: updatedProfile.id,
          metadata: {
            changedFields,
            previous: {
              businessAddress: existingCompany.profile?.businessAddress ?? null,
              contactEmail: existingCompany.profile?.contactEmail ?? null,
              contactPhone: existingCompany.profile?.contactPhone ?? null,
            },
            updated: {
              businessAddress: updatedProfile.businessAddress,
              contactEmail: updatedProfile.contactEmail,
              contactPhone: updatedProfile.contactPhone,
            },
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return { updatedProfile, auditId: audit.id };
    });

    return {
      ok: true,
      profile: {
        companyId: selectedScope.companyId,
        legalName: result.updatedProfile.legalName,
        registrationNumber: result.updatedProfile.registrationNumber,
        companyCode: existingCompany.companyCode,
        registrationStatus: selectedScope.registrationStatus,
        programStatus: selectedScope.programStatus,
        businessAddress: result.updatedProfile.businessAddress,
        contactEmail: result.updatedProfile.contactEmail,
        contactPhone: result.updatedProfile.contactPhone,
        contactPhoneDisplay: formatOrganizationPhoneForDisplay(
          result.updatedProfile.contactPhone
        ),
        contactName: result.updatedProfile.contactName,
        updatedAt: result.updatedProfile.updatedAt.toISOString(),
      },
      auditLogId: result.auditId,
      message: C.profileUpdateSuccess,
    };
  } catch (error) {
    if (isEmailUniqueViolation(error)) {
      return {
        ok: false,
        code: 'EMAIL_ALREADY_USED',
        message: C.emailAlreadyUsed,
        fieldErrors: {
          contactEmail: C.emailAlreadyUsed,
        },
      };
    }
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceError,
      };
    }
    return {
      ok: false,
      code: 'UPDATE_FAILED',
      message: C.ef01ServiceError,
    };
  }
}

/**
 * 3. Mengundang admin perusahaan baru dengan masa berlaku & token aman
 * (PB-12: AC-3, Main Flow 4.3, AF-06, EF-02).
 */
export async function inviteCompanyAdminBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: OrganizationServiceRequestContext = {}
): Promise<InviteCompanyAdminResult> {
  const now = context.now ?? new Date();
  const deliver = context.deliveryProvider ?? sendCompanyAdminInvitationNotice;

  try {
    const parsed = inviteCompanyAdminSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: C.af04ValidationSummary,
        fieldErrors: toInviteAdminFieldErrors(parsed.error),
      };
    }

    const input = parsed.data;
    const scopeResult = await resolveAuthorizedCompanyScope(
      sessionUser,
      input.companyId
    );
    if (!scopeResult.ok) {
      return scopeResult;
    }

    const { user, selectedScope } = scopeResult;

    if (
      input.adminRole === 'primary_admin' &&
      selectedScope.adminRole !== 'primary_admin'
    ) {
      return {
        ok: false,
        code: 'FORBIDDEN_ROLE_ASSIGNMENT',
        message: C.forbiddenRoleAssignment,
        fieldErrors: { adminRole: C.forbiddenRoleAssignment },
      };
    }

    // Tolak bila calon admin sudah aktif sebagai admin di perusahaan ini.
    const existingActiveAdmin = await prisma.companyAdmin.findFirst({
      where: {
        companyId: selectedScope.companyId,
        status: 'active',
        user: {
          email: input.inviteeEmail,
        },
      },
      select: { id: true },
    });

    if (existingActiveAdmin) {
      return {
        ok: false,
        code: 'ALREADY_ADMIN',
        message: C.alreadyActiveAdmin,
        fieldErrors: { inviteeEmail: C.alreadyActiveAdmin },
      };
    }

    // Tolak bila masih ada undangan pending yang belum kedaluwarsa untuk email yang sama.
    const existingPendingInvitation = await prisma.companyAdminInvitation.findFirst({
      where: {
        companyId: selectedScope.companyId,
        inviteeEmail: input.inviteeEmail,
        status: 'pending',
        expiresAt: { gt: now },
      },
      select: { id: true },
    });

    if (existingPendingInvitation) {
      return {
        ok: false,
        code: 'INVITATION_ALREADY_PENDING',
        message: C.invitationAlreadyPending,
        fieldErrors: { inviteeEmail: C.invitationAlreadyPending },
      };
    }

    const { rawToken, tokenHash } = generateInvitationToken();
    const expiresAt = new Date(now.getTime() + ADMIN_INVITATION_TTL_MS);
    const invitationPath = `${ORGANIZATION_INVITATION_BASE_PATH}/${rawToken}`;

    const createdInvitation = await prisma.companyAdminInvitation.create({
      data: {
        companyId: selectedScope.companyId,
        invitedByUserId: user.id,
        inviteeName: input.inviteeName,
        inviteeEmail: input.inviteeEmail,
        adminRole: input.adminRole,
        tokenHash,
        status: 'pending',
        deliveryStatus: 'pending',
        expiresAt,
      },
    });

    // Kirim undangan secara terisolasi agar kegagalan pengiriman tetap jujur tercatat (EF-02).
    let deliveryResult = { delivered: false, errorMessage: 'Pengiriman gagal.' } as {
      delivered: boolean;
      errorMessage?: string;
    };
    try {
      deliveryResult = await deliver({
        invitationId: createdInvitation.id,
        companyId: selectedScope.companyId,
        companyName: selectedScope.companyName,
        inviteeName: input.inviteeName,
        inviteeEmail: input.inviteeEmail,
        inviterName: user.fullName,
        invitationPath,
        expiresAt,
      });
    } catch (deliveryErr) {
      deliveryResult = {
        delivered: false,
        errorMessage:
          deliveryErr instanceof Error ? deliveryErr.message : 'Delivery adapter error.',
      };
    }

    const finalDeliveryStatus: 'sent' | 'failed' = deliveryResult.delivered
      ? 'sent'
      : 'failed';

    const { updatedInvitation, auditId } = await prisma.$transaction(async (tx) => {
      const updated = await tx.companyAdminInvitation.update({
        where: { id: createdInvitation.id },
        data: {
          deliveryStatus: finalDeliveryStatus,
          deliveryError: deliveryResult.delivered
            ? null
            : (deliveryResult.errorMessage ?? 'Delivery failed').slice(0, 300),
          lastSentAt: deliveryResult.delivered ? now : null,
        },
      });

      const audit = await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: selectedScope.companyId,
          action: AUDIT_ACTIONS.ADMIN_INVITED,
          entityType: 'company_admin_invitation',
          entityId: updated.id,
          metadata: {
            inviteeName: updated.inviteeName,
            inviteeEmail: updated.inviteeEmail,
            adminRole: updated.adminRole,
            deliveryStatus: finalDeliveryStatus,
            expiresAt: updated.expiresAt.toISOString(),
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return { updatedInvitation: updated, auditId: audit.id };
    });

    return {
      ok: true,
      invitation: buildInvitationItem(updatedInvitation, now),
      deliveryStatus: finalDeliveryStatus,
      auditLogId: auditId,
      message:
        finalDeliveryStatus === 'sent'
          ? C.invitationCreatedSuccess
          : C.ef02DeliveryFailed,
      invitationPath:
        process.env.NODE_ENV !== 'production' ? invitationPath : undefined,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceError,
      };
    }
    return {
      ok: false,
      code: 'INVITE_FAILED',
      message: C.ef01ServiceError,
    };
  }
}

/**
 * 4. Mengirim ulang undangan admin (untuk EF-02 gagal terkirim atau EF-03 kedaluwarsa)
 * dengan rotasi token aman dan perpanjangan masa berlaku.
 */
export async function resendCompanyAdminInvitationBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: OrganizationServiceRequestContext = {}
): Promise<ResendAdminInvitationResult> {
  const now = context.now ?? new Date();
  const deliver = context.deliveryProvider ?? sendCompanyAdminInvitationNotice;

  try {
    const parsed = resendAdminInvitationSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? C.af04ValidationSummary,
      };
    }

    const input = parsed.data;
    const scopeResult = await resolveAuthorizedCompanyScope(
      sessionUser,
      input.companyId
    );
    if (!scopeResult.ok) {
      return scopeResult;
    }

    const { user, selectedScope } = scopeResult;

    const invitation = await prisma.companyAdminInvitation.findFirst({
      where: {
        id: input.invitationId,
        companyId: selectedScope.companyId,
      },
    });

    if (!invitation) {
      return {
        ok: false,
        code: 'INVITATION_NOT_FOUND',
        message: C.invitationNotFound,
      };
    }

    if (invitation.status === 'accepted' || invitation.status === 'revoked') {
      return {
        ok: false,
        code: 'INVITATION_NOT_RESENDABLE',
        message: C.invitationNotResendable,
      };
    }

    const { rawToken, tokenHash } = generateInvitationToken();
    const newExpiresAt = new Date(now.getTime() + ADMIN_INVITATION_TTL_MS);
    const invitationPath = `${ORGANIZATION_INVITATION_BASE_PATH}/${rawToken}`;

    let deliveryResult: { delivered: boolean; errorMessage?: string };
    try {
      deliveryResult = await deliver({
        invitationId: invitation.id,
        companyId: selectedScope.companyId,
        companyName: selectedScope.companyName,
        inviteeName: invitation.inviteeName,
        inviteeEmail: invitation.inviteeEmail,
        inviterName: user.fullName,
        invitationPath,
        expiresAt: newExpiresAt,
      });
    } catch (deliveryErr) {
      deliveryResult = {
        delivered: false,
        errorMessage:
          deliveryErr instanceof Error ? deliveryErr.message : 'Delivery adapter error.',
      };
    }

    const finalDeliveryStatus: 'sent' | 'failed' = deliveryResult.delivered
      ? 'sent'
      : 'failed';

    const { updatedInvitation, auditId } = await prisma.$transaction(async (tx) => {
      const updated = await tx.companyAdminInvitation.update({
        where: { id: invitation.id },
        data: {
          tokenHash,
          status: 'pending',
          expiresAt: newExpiresAt,
          deliveryStatus: finalDeliveryStatus,
          deliveryError: deliveryResult.delivered
            ? null
            : (deliveryResult.errorMessage ?? 'Delivery failed').slice(0, 300),
          lastSentAt: deliveryResult.delivered ? now : invitation.lastSentAt,
        },
      });

      const audit = await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: selectedScope.companyId,
          action: AUDIT_ACTIONS.ADMIN_INVITATION_RESENT,
          entityType: 'company_admin_invitation',
          entityId: updated.id,
          metadata: {
            inviteeEmail: updated.inviteeEmail,
            deliveryStatus: finalDeliveryStatus,
            expiresAt: updated.expiresAt.toISOString(),
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return { updatedInvitation: updated, auditId: audit.id };
    });

    return {
      ok: true,
      invitation: buildInvitationItem(updatedInvitation, now),
      deliveryStatus: finalDeliveryStatus,
      auditLogId: auditId,
      message:
        finalDeliveryStatus === 'sent'
          ? C.invitationResentSuccess
          : C.ef02DeliveryFailed,
      invitationPath:
        process.env.NODE_ENV !== 'production' ? invitationPath : undefined,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceError,
      };
    }
    return {
      ok: false,
      code: 'RESEND_FAILED',
      message: C.ef01ServiceError,
    };
  }
}

/**
 * 5. Membatalkan undangan admin yang belum diterima.
 */
export async function revokeCompanyAdminInvitationBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: OrganizationServiceRequestContext = {}
): Promise<RevokeAdminInvitationResult> {
  const now = context.now ?? new Date();

  try {
    const parsed = revokeAdminInvitationSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? C.af04ValidationSummary,
      };
    }

    const input = parsed.data;
    const scopeResult = await resolveAuthorizedCompanyScope(
      sessionUser,
      input.companyId
    );
    if (!scopeResult.ok) {
      return scopeResult;
    }

    const { user, selectedScope } = scopeResult;

    const invitation = await prisma.companyAdminInvitation.findFirst({
      where: {
        id: input.invitationId,
        companyId: selectedScope.companyId,
      },
    });

    if (!invitation) {
      return {
        ok: false,
        code: 'INVITATION_NOT_FOUND',
        message: C.invitationNotFound,
      };
    }

    if (invitation.status === 'accepted' || invitation.status === 'revoked') {
      return {
        ok: false,
        code: 'INVITATION_NOT_REVOKABLE',
        message: C.invitationNotRevokable,
      };
    }

    const auditId = await prisma.$transaction(async (tx) => {
      await tx.companyAdminInvitation.update({
        where: { id: invitation.id },
        data: {
          status: 'revoked',
          revokedAt: now,
          revokedByUserId: user.id,
        },
      });

      const audit = await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: selectedScope.companyId,
          action: AUDIT_ACTIONS.ADMIN_INVITATION_REVOKED,
          entityType: 'company_admin_invitation',
          entityId: invitation.id,
          metadata: {
            inviteeEmail: invitation.inviteeEmail,
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return audit.id;
    });

    return {
      ok: true,
      invitationId: invitation.id,
      auditLogId: auditId,
      message: C.invitationRevokedSuccess,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceError,
      };
    }
    return {
      ok: false,
      code: 'REVOKE_FAILED',
      message: C.ef01ServiceError,
    };
  }
}

/**
 * 6. Menerima undangan admin melalui token unik berbatas masa berlaku (EF-03).
 * Memvalidasi kecocokan email pengguna sesi aktif dan menetapkan record `CompanyAdmin`.
 */
export async function acceptCompanyAdminInvitationBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: OrganizationServiceRequestContext = {}
): Promise<AcceptAdminInvitationResult> {
  const now = context.now ?? new Date();

  try {
    const parsed = acceptAdminInvitationSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? C.invitationNotFound,
      };
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        email: true,
        accountType: true,
        accountStatus: true,
        emailVerified: true,
      },
    });

    if (
      !currentUser ||
      currentUser.accountStatus !== 'active' ||
      !currentUser.emailVerified
    ) {
      return {
        ok: false,
        code: 'ACCOUNT_INELIGIBLE',
        message: C.accountIneligibleForAdmin,
      };
    }

    const tokenHash = hashInvitationToken(parsed.data.token);
    const invitation = await prisma.companyAdminInvitation.findUnique({
      where: { tokenHash },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            profile: { select: { legalName: true } },
          },
        },
      },
    });

    if (!invitation) {
      return {
        ok: false,
        code: 'INVITATION_NOT_FOUND',
        message: C.invitationNotFound,
      };
    }

    if (invitation.status === 'accepted') {
      return {
        ok: false,
        code: 'INVITATION_ALREADY_ACCEPTED',
        message: C.invitationAlreadyAccepted,
      };
    }

    if (invitation.status === 'revoked') {
      return {
        ok: false,
        code: 'INVITATION_REVOKED',
        message: C.invitationRevoked,
      };
    }

    // EF-03: Tolak penggunaan undangan kedaluwarsa dan tandai status `expired`.
    if (
      invitation.status === 'expired' ||
      invitation.expiresAt.getTime() <= now.getTime()
    ) {
      if (invitation.status !== 'expired') {
        await prisma.companyAdminInvitation
          .update({
            where: { id: invitation.id },
            data: { status: 'expired' },
          })
          .catch(() => undefined);
      }
      return {
        ok: false,
        code: 'INVITATION_EXPIRED',
        message: C.ef03InvitationExpired,
      };
    }

    if (currentUser.email.trim().toLowerCase() !== invitation.inviteeEmail) {
      return {
        ok: false,
        code: 'EMAIL_MISMATCH',
        message: C.invitationEmailMismatch,
      };
    }

    const targetRole = normalizeCompanyAdminRole(invitation.adminRole);

    const txResult = await prisma.$transaction(async (tx) => {
      // Pastikan akun menerima peran company_admin bila sebelumnya belum disetel.
      if (currentUser.accountType !== 'company_admin') {
        await tx.user.update({
          where: { id: currentUser.id },
          data: {
            accountType: 'company_admin',
            role: 'company_admin',
          },
        });
      }

      const adminRecord = await tx.companyAdmin.upsert({
        where: {
          companyId_userId: {
            companyId: invitation.companyId,
            userId: currentUser.id,
          },
        },
        create: {
          companyId: invitation.companyId,
          userId: currentUser.id,
          adminRole: targetRole,
          status: 'active',
          assignedByUserId: invitation.invitedByUserId,
          assignedAt: now,
        },
        update: {
          adminRole: targetRole,
          status: 'active',
          assignedByUserId: invitation.invitedByUserId,
          assignedAt: now,
          revokedAt: null,
          revokedByUserId: null,
          revokeReason: null,
        },
      });

      await tx.companyAdminInvitation.update({
        where: { id: invitation.id },
        data: {
          status: 'accepted',
          acceptedAt: now,
          acceptedByUserId: currentUser.id,
        },
      });

      const audit = await recordAuditEvent(
        {
          actorUserId: currentUser.id,
          companyId: invitation.companyId,
          action: AUDIT_ACTIONS.ADMIN_INVITATION_ACCEPTED,
          entityType: 'company_admin',
          entityId: adminRecord.id,
          metadata: {
            invitationId: invitation.id,
            adminRole: targetRole,
            invitedByUserId: invitation.invitedByUserId,
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return { adminRecord, auditId: audit.id };
    });

    return {
      ok: true,
      companyId: invitation.companyId,
      companyName:
        invitation.company.profile?.legalName ?? invitation.company.name,
      adminId: txResult.adminRecord.id,
      adminRole: targetRole,
      auditLogId: txResult.auditId,
      message: C.invitationAcceptedSuccess,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceError,
      };
    }
    return {
      ok: false,
      code: 'ACCEPT_FAILED',
      message: C.ef01ServiceError,
    };
  }
}

/**
 * 7. Menetapkan atau mengaktifkan kembali admin perusahaan secara langsung
 * untuk akun terverifikasi yang berada dalam cakupan kewenangan.
 */
export async function assignCompanyAdminBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: OrganizationServiceRequestContext = {}
): Promise<AssignCompanyAdminResult> {
  const now = context.now ?? new Date();

  try {
    const parsed = assignCompanyAdminSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? C.af04ValidationSummary,
      };
    }

    const input = parsed.data;
    const scopeResult = await resolveAuthorizedCompanyScope(
      sessionUser,
      input.companyId
    );
    if (!scopeResult.ok) {
      return scopeResult;
    }

    const { user, selectedScope } = scopeResult;

    if (
      input.adminRole === 'primary_admin' &&
      selectedScope.adminRole !== 'primary_admin'
    ) {
      return {
        ok: false,
        code: 'FORBIDDEN_ROLE_ASSIGNMENT',
        message: C.forbiddenRoleAssignment,
      };
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: input.targetUserId },
      select: {
        id: true,
        fullName: true,
        email: true,
        accountType: true,
        accountStatus: true,
        emailVerified: true,
      },
    });

    if (!targetUser) {
      return {
        ok: false,
        code: 'TARGET_USER_NOT_FOUND',
        message: C.targetUserNotFound,
      };
    }

    if (
      targetUser.accountType !== 'company_admin' ||
      targetUser.accountStatus !== 'active' ||
      !targetUser.emailVerified
    ) {
      return {
        ok: false,
        code: 'TARGET_USER_INELIGIBLE',
        message: C.targetUserIneligible,
      };
    }

    const txResult = await prisma.$transaction(async (tx) => {
      const assigned = await tx.companyAdmin.upsert({
        where: {
          companyId_userId: {
            companyId: selectedScope.companyId,
            userId: targetUser.id,
          },
        },
        create: {
          companyId: selectedScope.companyId,
          userId: targetUser.id,
          adminRole: input.adminRole,
          status: 'active',
          assignedByUserId: user.id,
          assignedAt: now,
        },
        update: {
          adminRole: input.adminRole,
          status: 'active',
          assignedByUserId: user.id,
          assignedAt: now,
          revokedAt: null,
          revokedByUserId: null,
          revokeReason: null,
        },
      });

      const activeCount = await tx.companyAdmin.count({
        where: {
          companyId: selectedScope.companyId,
          status: 'active',
        },
      });

      const audit = await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: selectedScope.companyId,
          action: AUDIT_ACTIONS.ADMIN_ASSIGNED,
          entityType: 'company_admin',
          entityId: assigned.id,
          metadata: {
            targetUserId: targetUser.id,
            targetEmail: targetUser.email,
            adminRole: input.adminRole,
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return { assigned, activeCount, auditId: audit.id };
    });

    const role = normalizeCompanyAdminRole(txResult.assigned.adminRole);

    return {
      ok: true,
      admin: {
        id: txResult.assigned.id,
        userId: targetUser.id,
        fullName: targetUser.fullName,
        email: targetUser.email,
        adminRole: role,
        status: 'active',
        isCurrentUser: targetUser.id === user.id,
        canRevoke: canActorRevokeTarget({
          actorRole: selectedScope.adminRole,
          targetRole: role,
          targetStatus: 'active',
          activeAdminCount: txResult.activeCount,
        }),
        assignedAt: txResult.assigned.assignedAt.toISOString(),
        revokedAt: null,
      },
      auditLogId: txResult.auditId,
      message: C.adminAssignedSuccess,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceError,
      };
    }
    return {
      ok: false,
      code: 'ASSIGN_FAILED',
      message: C.ef01ServiceError,
    };
  }
}

/**
 * 8. Mencabut kewenangan admin perusahaan dengan pagar pengaman:
 * - Organisasi harus selalu memiliki minimal satu admin aktif (last-active-admin guard).
 * - Admin standar tidak dapat mencabut Admin Utama.
 * - Perubahan status & pencatatan audit dijalankan dalam satu transaksi atomik.
 */
export async function revokeCompanyAdminBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: OrganizationServiceRequestContext = {}
): Promise<RevokeCompanyAdminResult> {
  const now = context.now ?? new Date();

  try {
    const parsed = revokeCompanyAdminSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? C.af04ValidationSummary,
      };
    }

    const input = parsed.data;
    const scopeResult = await resolveAuthorizedCompanyScope(
      sessionUser,
      input.companyId
    );
    if (!scopeResult.ok) {
      return scopeResult;
    }

    const { user, selectedScope } = scopeResult;

    const targetAdmin = await prisma.companyAdmin.findFirst({
      where: {
        id: input.companyAdminId,
        companyId: selectedScope.companyId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    if (!targetAdmin) {
      return {
        ok: false,
        code: 'ADMIN_NOT_FOUND',
        message: C.adminNotFound,
      };
    }

    if (targetAdmin.status === 'revoked') {
      return {
        ok: false,
        code: 'ALREADY_REVOKED',
        message: C.adminAlreadyRevoked,
      };
    }

    const targetRole = normalizeCompanyAdminRole(targetAdmin.adminRole);
    if (
      targetRole === 'primary_admin' &&
      selectedScope.adminRole !== 'primary_admin'
    ) {
      return {
        ok: false,
        code: 'FORBIDDEN_REVOKE_PRIMARY',
        message: C.forbiddenRevokePrimary,
      };
    }

    const txOutcome = await prisma.$transaction(async (tx) => {
      const activeAdminCount = await tx.companyAdmin.count({
        where: {
          companyId: selectedScope.companyId,
          status: 'active',
        },
      });

      if (activeAdminCount <= 1) {
        return { kind: 'LAST_ACTIVE_ADMIN_PROTECTED' as const };
      }

      const updated = await tx.companyAdmin.update({
        where: { id: targetAdmin.id },
        data: {
          status: 'revoked',
          revokedAt: now,
          revokedByUserId: user.id,
          revokeReason: input.reason ?? null,
        },
      });

      const audit = await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: selectedScope.companyId,
          action: AUDIT_ACTIONS.ADMIN_REVOKED,
          entityType: 'company_admin',
          entityId: updated.id,
          metadata: {
            revokedUserId: targetAdmin.userId,
            revokedEmail: targetAdmin.user.email,
            previousRole: targetRole,
            reason: input.reason ?? null,
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return { kind: 'REVOKED' as const, auditId: audit.id };
    });

    if (txOutcome.kind === 'LAST_ACTIVE_ADMIN_PROTECTED') {
      return {
        ok: false,
        code: 'LAST_ACTIVE_ADMIN_PROTECTED',
        message: C.lastActiveAdminProtected,
      };
    }

    return {
      ok: true,
      revokedAdminId: targetAdmin.id,
      revokedUserId: targetAdmin.userId,
      auditLogId: txOutcome.auditId,
      message: C.adminRevokedSuccess,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: C.ef01ServiceError,
      };
    }
    return {
      ok: false,
      code: 'REVOKE_FAILED',
      message: C.ef01ServiceError,
    };
  }
}

/**
 * Memeriksa status token undangan admin pada halaman `/organisasi/undangan/[token]`
 * tanpa mengonsumsi token, termasuk validasi kedaluwarsa EF-03.
 */
export async function inspectCompanyAdminInvitationByToken(
  sessionUser: AuthSessionUser,
  rawToken: string,
  now: Date = new Date()
): Promise<InvitationInspectResult> {
  const parsed = acceptAdminInvitationSchema.safeParse({ token: rawToken });
  if (!parsed.success) {
    return {
      kind: 'not_found',
      message: C.invitationNotFound,
    };
  }

  const tokenHash = hashInvitationToken(parsed.data.token);
  const invitation = await prisma.companyAdminInvitation.findUnique({
    where: { tokenHash },
    include: {
      company: {
        select: {
          name: true,
          profile: { select: { legalName: true } },
        },
      },
    },
  });

  if (!invitation) {
    return {
      kind: 'not_found',
      message: C.invitationNotFound,
    };
  }

  if (invitation.status === 'accepted') {
    return {
      kind: 'accepted',
      message: C.invitationAlreadyAccepted,
    };
  }

  if (invitation.status === 'revoked') {
    return {
      kind: 'revoked',
      message: C.invitationRevoked,
    };
  }

  if (
    invitation.status === 'expired' ||
    invitation.expiresAt.getTime() <= now.getTime()
  ) {
    if (invitation.status !== 'expired') {
      await prisma.companyAdminInvitation
        .update({
          where: { id: invitation.id },
          data: { status: 'expired' },
        })
        .catch(() => undefined);
    }
    return {
      kind: 'expired',
      message: C.ef03InvitationExpired,
    };
  }

  return {
    kind: 'valid',
    invitationId: invitation.id,
    companyName: invitation.company.profile?.legalName ?? invitation.company.name,
    inviteeName: invitation.inviteeName,
    inviteeEmail: invitation.inviteeEmail,
    adminRole: normalizeCompanyAdminRole(invitation.adminRole),
    expiresAt: invitation.expiresAt.toISOString(),
    emailMatchesSession:
      sessionUser.email.trim().toLowerCase() === invitation.inviteeEmail,
  };
}
