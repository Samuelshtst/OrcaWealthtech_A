import 'server-only';
import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import {
  type AuthorizedCompanyScope,
  ensureExplicitCompanyAdminRecord,
  queryCompanyAdminAuthorization,
} from '@/modules/dashboard/server/company-admin-auth';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  PARTICIPANT_COPY as C,
  PROGRAM_AUDIT_ACTIONS,
} from '../constants/participant-management';
import {
  createEmployeeInvitationSchema,
  deactivateParticipantSchema,
  resendEmployeeInvitationSchema,
  revokeEmployeeInvitationSchema,
  toCreateInvitationFieldErrors,
} from '../schemas/participant-management-schema';
import type {
  CompanyParticipantItem,
  CreateEmployeeInvitationResult,
  DeactivateParticipantResult,
  EmployeeInvitationItem,
  InvitationDeliveryStatus,
  InvitationEffectiveStatus,
  InvitationRawStatus,
  LoadParticipantManagementResult,
  ParticipantAuthFailure,
  ParticipantMembershipStatus,
  ResendEmployeeInvitationResult,
  RevokeEmployeeInvitationResult,
} from '../types/participant-management';
import {
  type EmployeeInvitationDeliveryProvider,
  sendEmployeeInvitationNotice,
} from './employee-invitation-delivery';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);
const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface ParticipantServiceRequestContext {
  ipAddress?: string | null;
  userAgent?: string | null;
  now?: Date;
  deliveryProvider?: EmployeeInvitationDeliveryProvider;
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

/**
 * Hash SHA-256 kode undangan identik dengan PB-06 (`linkEmployeeToCompany`).
 */
export function hashEmployeeInviteCode(rawCode: string): string {
  return crypto
    .createHash('sha256')
    .update(rawCode.trim().toUpperCase())
    .digest('hex');
}

function randomCodeSegment(length: number): string {
  const bytes = crypto.randomBytes(length);
  let output = '';
  for (let i = 0; i < length; i += 1) {
    output += INVITE_CODE_ALPHABET[bytes[i] % INVITE_CODE_ALPHABET.length];
  }
  return output;
}

/**
 * Menghasilkan kode undangan acak aman berformat `ORCA-XXXX-XXXX`, hash SHA-256,
 * dan potongan 3 karakter akhir untuk display audit (`ORCA-****-XXX`).
 */
export function generateEmployeeInviteCode(): {
  rawCode: string;
  codeHash: string;
  codeSnippet: string;
} {
  const seg1 = randomCodeSegment(4);
  const seg2 = randomCodeSegment(4);
  const rawCode = `ORCA-${seg1}-${seg2}`;
  const codeHash = hashEmployeeInviteCode(rawCode);
  const codeSnippet = seg2.slice(-3);
  return { rawCode, codeHash, codeSnippet };
}

export function formatMaskedInviteCode(codeSnippet: string | null | undefined): string {
  const cleaned = codeSnippet?.trim().toUpperCase();
  if (!cleaned) return 'ORCA-****-***';
  const suffix = cleaned.length > 4 ? cleaned.slice(-4) : cleaned;
  return `ORCA-****-${suffix}`;
}

function normalizeRawInvitationStatus(status: string): InvitationRawStatus {
  if (status === 'revoked') return 'revoked';
  if (status === 'expired') return 'expired';
  return 'active';
}

function normalizeDeliveryStatus(status: string): InvitationDeliveryStatus {
  if (status === 'pending') return 'pending';
  if (status === 'sent') return 'sent';
  if (status === 'failed') return 'failed';
  return 'not_sent';
}

function computeEffectiveInvitationStatus(
  row: {
    status: string;
    deliveryStatus: string;
    usedCount: number;
    maxUses: number;
    expiresAt: Date | null;
  },
  now: Date
): InvitationEffectiveStatus {
  if (row.status === 'revoked') return 'revoked';
  if (row.status === 'expired') return 'expired';
  if (row.expiresAt && row.expiresAt.getTime() <= now.getTime()) return 'expired';
  if (row.usedCount >= row.maxUses) return 'limit_reached';
  if (row.deliveryStatus === 'failed') return 'delivery_failed';
  return 'active';
}

function buildInvitationItem(
  row: {
    id: string;
    codeSnippet: string | null;
    status: string;
    deliveryStatus: string;
    deliveryError: string | null;
    maxUses: number;
    usedCount: number;
    expiresAt: Date | null;
    revokedAt: Date | null;
    lastSentAt: Date | null;
    createdAt: Date;
    inviteeEmail: string | null;
    inviteeName: string | null;
    employeeNumber: string | null;
    department: string | null;
    jobPosition: string | null;
  },
  now: Date
): EmployeeInvitationItem {
  const rawStatus = normalizeRawInvitationStatus(row.status);
  const deliveryStatus = normalizeDeliveryStatus(row.deliveryStatus);
  const effectiveStatus = computeEffectiveInvitationStatus(row, now);
  const isManageable =
    effectiveStatus === 'active' || effectiveStatus === 'delivery_failed';

  return {
    id: row.id,
    maskedCode: formatMaskedInviteCode(row.codeSnippet),
    status: effectiveStatus,
    rawStatus,
    deliveryStatus,
    deliveryError: row.deliveryError,
    maxUses: row.maxUses,
    usedCount: row.usedCount,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    revokedAt: row.revokedAt?.toISOString() ?? null,
    lastSentAt: row.lastSentAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    inviteeEmail: row.inviteeEmail,
    inviteeName: row.inviteeName,
    employeeNumber: row.employeeNumber,
    department: row.department,
    jobPosition: row.jobPosition,
    canRevoke: isManageable,
    canResend:
      effectiveStatus === 'delivery_failed' ||
      (effectiveStatus === 'active' && Boolean(row.inviteeEmail)),
  };
}

function normalizeParticipantStatus(
  status: string | null | undefined
): ParticipantMembershipStatus {
  if (status === 'active') return 'active';
  if (status === 'pending_verification') return 'pending_verification';
  if (status === 'inactive') return 'inactive';
  if (status === 'rejected') return 'rejected';
  return 'unavailable';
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
  | ParticipantAuthFailure;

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
        message: C.ef02CrossOrgForbidden,
      };
    }
    selectedScope = matched;
  }

  if (!selectedScope.companyAdminId) {
    const ensured = await ensureExplicitCompanyAdminRecord(
      selectedScope.companyId,
      authContext.user.id
    );
    if (ensured.status !== 'active') {
      return {
        ok: false,
        code: 'FORBIDDEN_ORG_SCOPE',
        message: C.ef02CrossOrgForbidden,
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

/**
 * 1. Mengambil ringkasan undangan, daftar undangan, dan daftar peserta karyawan
 * sesuai kewenangan organisasi admin sesi aktif (PB-13 AC-1, AC-4, AF-01, AF-02, EF-02, EF-03).
 * Tidak pernah mengambil atau mengembalikan saldo, portofolio, maupun data investasi pribadi.
 */
export async function getParticipantManagementBySession(
  sessionUser: AuthSessionUser,
  options: { requestedCompanyId?: string | null; now?: Date } = {}
): Promise<LoadParticipantManagementResult> {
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

    const [invitationRows, profileRows, registrationDetailRows] = await Promise.all([
      prisma.companyInvitation.findMany({
        where: { companyId: selectedScope.companyId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          codeSnippet: true,
          status: true,
          deliveryStatus: true,
          deliveryError: true,
          maxUses: true,
          usedCount: true,
          expiresAt: true,
          revokedAt: true,
          lastSentAt: true,
          createdAt: true,
          inviteeEmail: true,
          inviteeName: true,
          employeeNumber: true,
          department: true,
          jobPosition: true,
        },
      }),
      prisma.employeeProfile.findMany({
        where: { companyId: selectedScope.companyId },
        orderBy: [{ createdAt: 'desc' }],
        select: {
          id: true,
          userId: true,
          employeeNumber: true,
          department: true,
          jobPosition: true,
          membershipStatus: true,
          verifiedAt: true,
          createdAt: true,
          user: {
            select: {
              fullName: true,
            },
          },
        },
      }),
      prisma.employeeRegistrationDetail.findMany({
        where: { companyId: selectedScope.companyId },
        orderBy: [{ createdAt: 'desc' }],
        select: {
          userId: true,
          membershipStatus: true,
          createdAt: true,
          user: {
            select: {
              fullName: true,
            },
          },
        },
      }),
    ]);

    const invitations = invitationRows.map((row) => buildInvitationItem(row, now));

    // Gabungkan sumber keanggotaan tanpa duplikasi userId (`employee_profiles` adalah sumber utama).
    const participantMap = new Map<string, CompanyParticipantItem>();

    for (const profile of profileRows) {
      const normalizedStatus = normalizeParticipantStatus(profile.membershipStatus);
      const cleanName = profile.user.fullName?.trim() || '-';
      const cleanDepartment = profile.department?.trim() || null;
      const isPartialData =
        cleanName === '-' || !cleanDepartment || normalizedStatus === 'unavailable';

      participantMap.set(profile.userId, {
        userId: profile.userId,
        employeeProfileId: profile.id,
        fullName: cleanName,
        employeeNumber: profile.employeeNumber?.trim() || null,
        department: cleanDepartment,
        jobPosition: profile.jobPosition?.trim() || null,
        membershipStatus: normalizedStatus,
        verifiedAt: profile.verifiedAt?.toISOString() ?? null,
        joinedAt: profile.createdAt.toISOString(),
        isPartialData,
        canDeactivate:
          normalizedStatus === 'active' || normalizedStatus === 'pending_verification',
      });
    }

    for (const detail of registrationDetailRows) {
      if (participantMap.has(detail.userId)) continue;
      const normalizedStatus = normalizeParticipantStatus(detail.membershipStatus);
      const cleanName = detail.user.fullName?.trim() || '-';

      participantMap.set(detail.userId, {
        userId: detail.userId,
        employeeProfileId: null,
        fullName: cleanName,
        employeeNumber: null,
        department: null,
        jobPosition: null,
        membershipStatus: normalizedStatus,
        verifiedAt: null,
        joinedAt: detail.createdAt.toISOString(),
        isPartialData: true,
        canDeactivate:
          normalizedStatus === 'active' || normalizedStatus === 'pending_verification',
      });
    }

    const participants = Array.from(participantMap.values());
    const hasPartialParticipantData = participants.some((item) => item.isPartialData);

    const activeInvitationsCount = invitations.filter(
      (item) => item.status === 'active'
    ).length;
    const activeParticipantsCount = participants.filter(
      (item) => item.membershipStatus === 'active'
    ).length;
    const pendingParticipantsCount = participants.filter(
      (item) => item.membershipStatus === 'pending_verification'
    ).length;

    return {
      ok: true,
      data: {
        user,
        currentAdminRole: selectedScope.adminRole,
        company: {
          companyId: selectedScope.companyId,
          legalName: selectedScope.companyName,
          companyCode: selectedScope.companyCode,
          programStatus: selectedScope.programStatus,
        },
        organizations: verifiedCompanies.map((item) => ({
          companyId: item.companyId,
          legalName: item.companyName,
          adminRole: item.adminRole,
          programStatus: item.programStatus,
        })),
        summary: {
          activeInvitationsCount,
          totalParticipantsCount: participants.length,
          activeParticipantsCount,
          pendingParticipantsCount,
        },
        invitations,
        participants,
        hasPartialParticipantData,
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
 * 2. Membuat undangan karyawan baru (PB-13 AC-1, Main Flow 4.2, AF-03):
 * - Menyimpan hanya hash SHA-256 kode undangan (kode mentah dikembalikan sekali saja).
 * - Mencegah duplikasi email aktif dalam satu organisasi (baik undangan aktif maupun peserta aktif).
 * - Mencatat aktivitas ke AuditLog (PB-25).
 */
export async function createEmployeeInvitationBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: ParticipantServiceRequestContext = {}
): Promise<CreateEmployeeInvitationResult> {
  const now = context.now ?? new Date();
  const deliver = context.deliveryProvider ?? sendEmployeeInvitationNotice;

  try {
    const parsed = createEmployeeInvitationSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: C.validationSummary,
        fieldErrors: toCreateInvitationFieldErrors(parsed.error),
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

    if (selectedScope.programStatus === 'suspended') {
      return {
        ok: false,
        code: 'PROGRAM_INACTIVE',
        message: C.programInactiveError,
      };
    }

    // Pencegahan duplikasi email aktif dalam satu organisasi.
    if (input.inviteeEmail) {
      const [existingProfile, existingDetail, existingActiveInvitations] =
        await Promise.all([
          prisma.employeeProfile.findFirst({
            where: {
              companyId: selectedScope.companyId,
              membershipStatus: { in: ['active', 'pending_verification'] },
              user: { email: input.inviteeEmail },
            },
            select: { id: true },
          }),
          prisma.employeeRegistrationDetail.findFirst({
            where: {
              companyId: selectedScope.companyId,
              membershipStatus: { in: ['active', 'pending_verification'] },
              user: { email: input.inviteeEmail },
            },
            select: { userId: true },
          }),
          prisma.companyInvitation.findMany({
            where: {
              companyId: selectedScope.companyId,
              inviteeEmail: input.inviteeEmail,
              status: 'active',
              OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
            },
            select: { id: true, usedCount: true, maxUses: true },
          }),
        ]);

      if (existingProfile || existingDetail) {
        return {
          ok: false,
          code: 'ALREADY_PARTICIPANT',
          message: C.alreadyParticipantError,
          fieldErrors: { inviteeEmail: C.alreadyParticipantError },
        };
      }

      const hasUsableActiveInvitation = existingActiveInvitations.some(
        (inv) => inv.usedCount < inv.maxUses
      );
      if (hasUsableActiveInvitation) {
        return {
          ok: false,
          code: 'DUPLICATE_ACTIVE_INVITATION',
          message: C.duplicateActiveInvitationError,
          fieldErrors: { inviteeEmail: C.duplicateActiveInvitationError },
        };
      }
    }

    const { rawCode, codeHash, codeSnippet } = generateEmployeeInviteCode();
    const expiresAt = new Date(
      now.getTime() + input.expiryDays * 24 * 60 * 60 * 1000
    );

    const createdRow = await prisma.companyInvitation.create({
      data: {
        companyId: selectedScope.companyId,
        createdByUserId: user.id,
        codeHash,
        codeSnippet,
        inviteeEmail: input.inviteeEmail ?? null,
        inviteeName: input.inviteeName ?? null,
        employeeNumber: input.employeeNumber ?? null,
        department: input.department ?? null,
        jobPosition: input.jobPosition ?? null,
        maxUses: input.maxUses,
        usedCount: 0,
        status: 'active',
        deliveryStatus: input.inviteeEmail ? 'pending' : 'not_sent',
        expiresAt,
      },
      select: {
        id: true,
        codeSnippet: true,
        status: true,
        deliveryStatus: true,
        deliveryError: true,
        maxUses: true,
        usedCount: true,
        expiresAt: true,
        revokedAt: true,
        lastSentAt: true,
        createdAt: true,
        inviteeEmail: true,
        inviteeName: true,
        employeeNumber: true,
        department: true,
        jobPosition: true,
      },
    });

    let finalRow = createdRow;
    let deliveryFailed = false;

    if (input.inviteeEmail) {
      const deliveryResult = await deliver({
        invitationId: createdRow.id,
        companyId: selectedScope.companyId,
        companyName: selectedScope.companyName,
        inviteeEmail: input.inviteeEmail,
        inviteeName: input.inviteeName ?? 'Karyawan',
        rawInviteCode: rawCode,
        expiresAt,
      }).catch(() => ({ ok: false as const, errorCode: 'DELIVERY_ERROR' }));

      if (deliveryResult.ok) {
        finalRow = await prisma.companyInvitation.update({
          where: { id: createdRow.id },
          data: {
            deliveryStatus: 'sent',
            deliveryError: null,
            lastSentAt: deliveryResult.deliveredAt,
          },
          select: {
            id: true,
            codeSnippet: true,
            status: true,
            deliveryStatus: true,
            deliveryError: true,
            maxUses: true,
            usedCount: true,
            expiresAt: true,
            revokedAt: true,
            lastSentAt: true,
            createdAt: true,
            inviteeEmail: true,
            inviteeName: true,
            employeeNumber: true,
            department: true,
            jobPosition: true,
          },
        });
      } else {
        deliveryFailed = true;
        finalRow = await prisma.companyInvitation.update({
          where: { id: createdRow.id },
          data: {
            deliveryStatus: 'failed',
            deliveryError: deliveryResult.errorCode,
          },
          select: {
            id: true,
            codeSnippet: true,
            status: true,
            deliveryStatus: true,
            deliveryError: true,
            maxUses: true,
            usedCount: true,
            expiresAt: true,
            revokedAt: true,
            lastSentAt: true,
            createdAt: true,
            inviteeEmail: true,
            inviteeName: true,
            employeeNumber: true,
            department: true,
            jobPosition: true,
          },
        });
      }
    }

    const audit = await recordAuditEvent({
      actorUserId: user.id,
      companyId: selectedScope.companyId,
      action: PROGRAM_AUDIT_ACTIONS.INVITATION_CREATED,
      entityType: 'company_invitation',
      entityId: finalRow.id,
      metadata: {
        codeSnippet: finalRow.codeSnippet,
        maxUses: finalRow.maxUses,
        expiryDays: input.expiryDays,
        hasTargetEmail: Boolean(finalRow.inviteeEmail),
        department: finalRow.department,
        deliveryStatus: finalRow.deliveryStatus,
      },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    return {
      ok: true,
      invitation: buildInvitationItem(finalRow, now),
      rawInviteCode: rawCode,
      deliveryFailed,
      auditLogId: audit.id,
      message: deliveryFailed ? C.af03DeliveryFailed : C.createSuccess,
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
      code: 'CREATE_FAILED',
      message: C.ef01ServiceError,
    };
  }
}

/**
 * 3. Mengirim ulang undangan karyawan (PB-13 AF-03):
 * Merotasi kode undangan secara aman (karena kode asli tidak disimpan di DB)
 * lalu mengirimkan ulang notifikasi dan memperbarui status pengiriman.
 */
export async function resendEmployeeInvitationBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: ParticipantServiceRequestContext = {}
): Promise<ResendEmployeeInvitationResult> {
  const now = context.now ?? new Date();
  const deliver = context.deliveryProvider ?? sendEmployeeInvitationNotice;

  try {
    const parsed = resendEmployeeInvitationSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? C.validationSummary,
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

    const existing = await prisma.companyInvitation.findUnique({
      where: { id: input.invitationId },
      select: {
        id: true,
        companyId: true,
        codeSnippet: true,
        status: true,
        deliveryStatus: true,
        deliveryError: true,
        maxUses: true,
        usedCount: true,
        expiresAt: true,
        revokedAt: true,
        lastSentAt: true,
        createdAt: true,
        inviteeEmail: true,
        inviteeName: true,
        employeeNumber: true,
        department: true,
        jobPosition: true,
      },
    });

    if (!existing) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.invitationNotFoundError,
      };
    }

    if (existing.companyId !== selectedScope.companyId) {
      return {
        ok: false,
        code: 'FORBIDDEN_ORG_SCOPE',
        message: C.ef02CrossOrgForbidden,
      };
    }

    const currentStatus = computeEffectiveInvitationStatus(existing, now);
    if (
      currentStatus === 'revoked' ||
      currentStatus === 'expired' ||
      currentStatus === 'limit_reached'
    ) {
      return {
        ok: false,
        code: 'INVITATION_NOT_RESENDABLE',
        message: C.invitationNotResendableError,
      };
    }

    const { rawCode, codeHash, codeSnippet } = generateEmployeeInviteCode();
    const effectiveExpiresAt =
      existing.expiresAt ?? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    let deliveryOk = true;
    let deliveredAt = now;
    let errorCode: string | null = null;

    if (existing.inviteeEmail) {
      const deliveryResult = await deliver({
        invitationId: existing.id,
        companyId: selectedScope.companyId,
        companyName: selectedScope.companyName,
        inviteeEmail: existing.inviteeEmail,
        inviteeName: existing.inviteeName ?? 'Karyawan',
        rawInviteCode: rawCode,
        expiresAt: effectiveExpiresAt,
      }).catch(() => ({ ok: false as const, errorCode: 'DELIVERY_ERROR' }));

      if (deliveryResult.ok) {
        deliveredAt = deliveryResult.deliveredAt;
      } else {
        deliveryOk = false;
        errorCode = deliveryResult.errorCode;
      }
    }

    const { updatedRow, auditId } = await prisma.$transaction(async (tx) => {
      const updated = await tx.companyInvitation.update({
        where: { id: existing.id },
        data: {
          codeHash,
          codeSnippet,
          deliveryStatus: deliveryOk ? 'sent' : 'failed',
          deliveryError: deliveryOk ? null : errorCode,
          lastSentAt: deliveryOk ? deliveredAt : existing.lastSentAt,
        },
        select: {
          id: true,
          codeSnippet: true,
          status: true,
          deliveryStatus: true,
          deliveryError: true,
          maxUses: true,
          usedCount: true,
          expiresAt: true,
          revokedAt: true,
          lastSentAt: true,
          createdAt: true,
          inviteeEmail: true,
          inviteeName: true,
          employeeNumber: true,
          department: true,
          jobPosition: true,
        },
      });

      const audit = await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: selectedScope.companyId,
          action: PROGRAM_AUDIT_ACTIONS.INVITATION_RESENT,
          entityType: 'company_invitation',
          entityId: updated.id,
          metadata: {
            codeSnippet: updated.codeSnippet,
            deliveryStatus: updated.deliveryStatus,
            hasTargetEmail: Boolean(updated.inviteeEmail),
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return { updatedRow: updated, auditId: audit.id };
    });

    return {
      ok: true,
      invitation: buildInvitationItem(updatedRow, now),
      rawInviteCode: rawCode,
      deliveryFailed: !deliveryOk,
      auditLogId: auditId,
      message: deliveryOk ? C.resendSuccess : C.resendFailed,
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
 * 4. Mencabut undangan karyawan agar tidak dapat digunakan lagi (PB-13 Main Flow 4.5, AF-04).
 */
export async function revokeEmployeeInvitationBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: ParticipantServiceRequestContext = {}
): Promise<RevokeEmployeeInvitationResult> {
  const now = context.now ?? new Date();

  try {
    const parsed = revokeEmployeeInvitationSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? C.validationSummary,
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

    const existing = await prisma.companyInvitation.findUnique({
      where: { id: input.invitationId },
      select: {
        id: true,
        companyId: true,
        status: true,
        codeSnippet: true,
      },
    });

    if (!existing) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.invitationNotFoundError,
      };
    }

    if (existing.companyId !== selectedScope.companyId) {
      return {
        ok: false,
        code: 'FORBIDDEN_ORG_SCOPE',
        message: C.ef02CrossOrgForbidden,
      };
    }

    if (existing.status === 'revoked') {
      return {
        ok: false,
        code: 'ALREADY_REVOKED',
        message: C.invitationAlreadyRevokedError,
      };
    }

    const { updatedRow, auditId } = await prisma.$transaction(async (tx) => {
      const updated = await tx.companyInvitation.update({
        where: { id: existing.id },
        data: {
          status: 'revoked',
          revokedAt: now,
          revokedByUserId: user.id,
          revokeReason: input.reason ?? null,
        },
        select: {
          id: true,
          codeSnippet: true,
          status: true,
          deliveryStatus: true,
          deliveryError: true,
          maxUses: true,
          usedCount: true,
          expiresAt: true,
          revokedAt: true,
          lastSentAt: true,
          createdAt: true,
          inviteeEmail: true,
          inviteeName: true,
          employeeNumber: true,
          department: true,
          jobPosition: true,
        },
      });

      const audit = await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: selectedScope.companyId,
          action: PROGRAM_AUDIT_ACTIONS.INVITATION_REVOKED,
          entityType: 'company_invitation',
          entityId: updated.id,
          metadata: {
            codeSnippet: updated.codeSnippet,
            reason: input.reason ?? null,
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return { updatedRow: updated, auditId: audit.id };
    });

    return {
      ok: true,
      invitation: buildInvitationItem(updatedRow, now),
      auditLogId: auditId,
      message: C.revokeSuccess,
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
 * 5. Mencabut / menonaktifkan keanggotaan peserta karyawan pada organisasi terkait
 * secara atomik pada `employee_profiles` & `employee_registration_details` + AuditLog (PB-13 / PB-25).
 */
export async function deactivateParticipantBySession(
  sessionUser: AuthSessionUser,
  rawPayload: unknown,
  context: ParticipantServiceRequestContext = {}
): Promise<DeactivateParticipantResult> {
  try {
    const parsed = deactivateParticipantSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? C.validationSummary,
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

    const [profile, regDetail] = await Promise.all([
      prisma.employeeProfile.findUnique({
        where: { userId: input.userId },
        select: {
          id: true,
          userId: true,
          companyId: true,
          employeeNumber: true,
          department: true,
          jobPosition: true,
          membershipStatus: true,
          verifiedAt: true,
          createdAt: true,
          user: { select: { fullName: true } },
        },
      }),
      prisma.employeeRegistrationDetail.findUnique({
        where: { userId: input.userId },
        select: {
          userId: true,
          companyId: true,
          membershipStatus: true,
          createdAt: true,
          user: { select: { fullName: true } },
        },
      }),
    ]);

    const belongsToProfile = profile?.companyId === selectedScope.companyId;
    const belongsToDetail = regDetail?.companyId === selectedScope.companyId;

    if (!belongsToProfile && !belongsToDetail) {
      if (profile || regDetail) {
        return {
          ok: false,
          code: 'FORBIDDEN_ORG_SCOPE',
          message: C.ef02CrossOrgForbidden,
        };
      }
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: C.participantNotFoundError,
      };
    }

    const currentStatus = normalizeParticipantStatus(
      belongsToProfile ? profile?.membershipStatus : regDetail?.membershipStatus
    );

    if (currentStatus === 'inactive') {
      return {
        ok: false,
        code: 'ALREADY_INACTIVE',
        message: C.participantAlreadyInactiveError,
      };
    }

    const { auditId } = await prisma.$transaction(async (tx) => {
      if (belongsToProfile && profile) {
        await tx.employeeProfile.update({
          where: { id: profile.id },
          data: { membershipStatus: 'inactive' },
        });
      }

      if (belongsToDetail && regDetail) {
        await tx.employeeRegistrationDetail.update({
          where: { userId: regDetail.userId },
          data: { membershipStatus: 'inactive' },
        });
      }

      const audit = await recordAuditEvent(
        {
          actorUserId: user.id,
          companyId: selectedScope.companyId,
          action: PROGRAM_AUDIT_ACTIONS.PARTICIPANT_DEACTIVATED,
          entityType: 'employee_profile',
          entityId: profile?.id ?? input.userId,
          metadata: {
            targetUserId: input.userId,
            previousStatus: currentStatus,
            newStatus: 'inactive',
            reason: input.reason ?? null,
          },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
        },
        tx
      );

      return { auditId: audit.id };
    });

    const fullName =
      (belongsToProfile ? profile?.user.fullName : regDetail?.user.fullName)?.trim() || '-';
    const department = belongsToProfile ? profile?.department?.trim() || null : null;

    const participant: CompanyParticipantItem = {
      userId: input.userId,
      employeeProfileId: belongsToProfile ? profile?.id ?? null : null,
      fullName,
      employeeNumber: belongsToProfile ? profile?.employeeNumber?.trim() || null : null,
      department,
      jobPosition: belongsToProfile ? profile?.jobPosition?.trim() || null : null,
      membershipStatus: 'inactive',
      verifiedAt: belongsToProfile ? profile?.verifiedAt?.toISOString() ?? null : null,
      joinedAt: (
        (belongsToProfile ? profile?.createdAt : regDetail?.createdAt) ?? new Date()
      ).toISOString(),
      isPartialData: fullName === '-' || !department,
      canDeactivate: false,
    };

    return {
      ok: true,
      participant,
      auditLogId: auditId,
      message: C.deactivateSuccess,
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
      code: 'DEACTIVATE_FAILED',
      message: C.ef01ServiceError,
    };
  }
}
