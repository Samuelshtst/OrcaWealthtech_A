import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '@/shared/lib/prisma';
import {
  EMAIL_CHANGE_TTL_MS,
  PROFILE_MESSAGES as M,
} from '../constants/profile';
import type { ProfileUpdateInput } from '../schemas/profile-schema';
import type {
  CancelEmailChangeResult,
  LoadProfileResult,
  PendingEmailChange,
  RoleSpecificProfileData,
  UpdateProfileResult,
  UserProfileData,
} from '../types/profile';
import {
  ACCOUNT_STATUSES,
  ACCOUNT_TYPES,
  type AccountStatus,
  type AccountType,
} from '../types/register';

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

function isAccountStatus(value: string): value is AccountStatus {
  return (ACCOUNT_STATUSES as readonly string[]).includes(value);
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

function hashVerificationToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

async function queryUserProfileRecord(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phoneNumber: true,
      accountType: true,
      accountStatus: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
      employeeProfile: {
        select: {
          id: true,
          employeeNumber: true,
          department: true,
          jobPosition: true,
          membershipStatus: true,
          company: {
            select: {
              name: true,
              companyCode: true,
            },
          },
        },
      },
      employeeDetail: {
        select: {
          membershipStatus: true,
          company: {
            select: {
              name: true,
              companyCode: true,
            },
          },
        },
      },
      customerProfile: {
        select: {
          affiliationType: true,
          serviceAccessTier: true,
          serviceStatus: true,
        },
      },
      individualDetail: {
        select: {
          serviceStatus: true,
        },
      },
      registeredCompanies: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          name: true,
          companyEmail: true,
          registrationStatus: true,
          programStatus: true,
          profile: {
            select: {
              legalName: true,
              contactEmail: true,
            },
          },
        },
      },
      companyRegistrationRequests: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          submitterJobTitle: true,
          requestStatus: true,
          company: {
            select: {
              name: true,
              companyEmail: true,
              registrationStatus: true,
              programStatus: true,
              profile: {
                select: {
                  legalName: true,
                  contactEmail: true,
                },
              },
            },
          },
        },
      },
      profileChangeRequests: {
        where: {
          fieldName: 'email',
          status: 'pending_verification',
        },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          currentValue: true,
          requestedValue: true,
          status: true,
          createdAt: true,
          expiresAt: true,
        },
      },
    },
  });
}

type RawUserProfileRecord = NonNullable<
  Awaited<ReturnType<typeof queryUserProfileRecord>>
>;

function mapRecordToUserProfile(record: RawUserProfileRecord): UserProfileData | null {
  if (!isAccountType(record.accountType) || !isAccountStatus(record.accountStatus)) {
    return null;
  }

  let roleData: RoleSpecificProfileData;

  if (record.accountType === 'employee') {
    const company = record.employeeProfile?.company ?? record.employeeDetail?.company ?? null;
    roleData = {
      accountType: 'employee',
      companyName: company?.name ?? null,
      companyCode: company?.companyCode ?? null,
      membershipStatus:
        record.employeeProfile?.membershipStatus ??
        record.employeeDetail?.membershipStatus ??
        'pending_verification',
      employeeNumber: record.employeeProfile?.employeeNumber ?? null,
      department: record.employeeProfile?.department ?? null,
      jobPosition: record.employeeProfile?.jobPosition ?? null,
      hasEmployeeProfile: Boolean(record.employeeProfile),
    };
  } else if (record.accountType === 'company_admin') {
    const latestReq = record.companyRegistrationRequests[0] ?? null;
    const company = latestReq?.company ?? record.registeredCompanies[0] ?? null;
    roleData = {
      accountType: 'company_admin',
      companyName: company?.profile?.legalName ?? company?.name ?? null,
      registrationStatus: latestReq?.requestStatus ?? company?.registrationStatus ?? null,
      programStatus: company?.programStatus ?? null,
      companyEmail: company?.profile?.contactEmail ?? company?.companyEmail ?? null,
      submitterJobTitle: latestReq?.submitterJobTitle ?? null,
      hasRegistrationRequest: Boolean(latestReq),
    };
  } else {
    roleData = {
      accountType: 'individual',
      affiliationType: record.customerProfile?.affiliationType ?? 'independent',
      serviceAccessTier: record.customerProfile?.serviceAccessTier ?? 'individual_standard',
      serviceStatus:
        record.customerProfile?.serviceStatus ??
        record.individualDetail?.serviceStatus ??
        'active',
    };
  }

  const now = new Date();
  const pendingReq = record.profileChangeRequests[0] ?? null;
  let pendingEmailChange: PendingEmailChange | null = null;
  if (
    pendingReq &&
    pendingReq.status === 'pending_verification' &&
    (!pendingReq.expiresAt || pendingReq.expiresAt > now)
  ) {
    pendingEmailChange = {
      id: pendingReq.id,
      currentValue: pendingReq.currentValue,
      requestedValue: pendingReq.requestedValue,
      status: 'pending_verification',
      createdAt: pendingReq.createdAt.toISOString(),
      expiresAt: pendingReq.expiresAt ? pendingReq.expiresAt.toISOString() : null,
    };
  }

  return {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
    phoneNumber: record.phoneNumber,
    accountType: record.accountType,
    accountStatus: record.accountStatus,
    emailVerified: record.emailVerified,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    pendingEmailChange,
    roleData,
  };
}

/**
 * Mengambil profil milik pengguna yang sedang login sesuai peran & hak akses (PB-09 AC-1).
 * Jika requestedTargetUserId diberikan dan tidak cocok dengan sessionUserId,
 * akses langsung ditolak tanpa membaca data profil target (AC-4 / EF-04).
 */
export async function getUserProfileBySessionUser(
  sessionUserId: string,
  requestedTargetUserId?: string | null
): Promise<LoadProfileResult> {
  if (requestedTargetUserId && requestedTargetUserId.trim() !== sessionUserId) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: M.accessDeniedMessage,
    };
  }

  try {
    const record = await queryUserProfileRecord(sessionUserId);
    if (!record) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: M.sessionExpiredMessage,
      };
    }

    const profile = mapRecordToUserProfile(record);
    if (!profile) {
      return {
        ok: false,
        code: 'LOAD_FAILED',
        message: M.loadFailedMessage,
      };
    }

    return {
      ok: true,
      profile,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: M.loadFailedMessage,
      };
    }
    return {
      ok: false,
      code: 'LOAD_FAILED',
      message: M.loadFailedMessage,
    };
  }
}

/**
 * Memperbarui profil milik pengguna yang sedang login (PB-09 AC-2, AC-3, AC-4).
 * - Menolak akses lintas pengguna (EF-04) bila targetUserId !== sessionUserId.
 * - Field langsung (nama, nomor kontak, dan field opsional sesuai peran) disimpan atomik.
 * - Perubahan email tidak langsung menimpa `users.email`, melainkan dicatat pada
 *   `profile_change_requests` dengan status `pending_verification`.
 */
export async function updateUserProfileBySession(
  sessionUserId: string,
  input: ProfileUpdateInput
): Promise<UpdateProfileResult> {
  if (input.targetUserId && input.targetUserId !== sessionUserId) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: M.accessDeniedMessage,
    };
  }

  try {
    const current = await prisma.user.findUnique({
      where: { id: sessionUserId },
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        accountType: true,
        accountStatus: true,
        emailVerified: true,
        employeeProfile: {
          select: {
            id: true,
            department: true,
            jobPosition: true,
          },
        },
        companyRegistrationRequests: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            submitterJobTitle: true,
          },
        },
      },
    });

    if (!current || current.accountStatus !== 'active' || !current.emailVerified) {
      return {
        ok: false,
        code: 'UNAUTHENTICATED',
        message: M.sessionExpiredMessage,
      };
    }

    const normalizedRequestedEmail = input.email.trim().toLowerCase();
    const currentEmailNormalized = current.email.trim().toLowerCase();
    const emailChanged = normalizedRequestedEmail !== currentEmailNormalized;

    if (emailChanged) {
      const existingEmailOwner = await prisma.user.findFirst({
        where: {
          email: normalizedRequestedEmail,
          id: { not: sessionUserId },
        },
        select: { id: true },
      });

      if (existingEmailOwner) {
        return {
          ok: false,
          code: 'EMAIL_TAKEN',
          message: M.emailTaken,
          fieldErrors: {
            email: M.emailTaken,
          },
        };
      }
    }

    let directFieldsUpdated =
      input.fullName !== current.fullName || input.phoneNumber !== current.phoneNumber;

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: sessionUserId },
        data: {
          fullName: input.fullName,
          phoneNumber: input.phoneNumber,
        },
      });

      if (current.accountType === 'employee' && current.employeeProfile) {
        const nextDepartment =
          input.department !== undefined ? input.department : current.employeeProfile.department;
        const nextJobPosition =
          input.jobPosition !== undefined ? input.jobPosition : current.employeeProfile.jobPosition;

        if (
          nextDepartment !== current.employeeProfile.department ||
          nextJobPosition !== current.employeeProfile.jobPosition
        ) {
          directFieldsUpdated = true;
          await tx.employeeProfile.update({
            where: { id: current.employeeProfile.id },
            data: {
              department: nextDepartment,
              jobPosition: nextJobPosition,
            },
          });
        }
      }

      if (
        current.accountType === 'company_admin' &&
        current.companyRegistrationRequests[0] &&
        input.submitterJobTitle
      ) {
        const req = current.companyRegistrationRequests[0];
        if (input.submitterJobTitle !== req.submitterJobTitle) {
          directFieldsUpdated = true;
          await tx.companyRegistrationRequest.update({
            where: { id: req.id },
            data: {
              submitterJobTitle: input.submitterJobTitle,
            },
          });
        }
      }

      if (emailChanged) {
        const now = new Date();
        // Batalkan pengajuan email pending sebelumnya agar hanya ada 1 pengajuan aktif per pengguna.
        await tx.profileChangeRequest.updateMany({
          where: {
            userId: sessionUserId,
            fieldName: 'email',
            status: 'pending_verification',
          },
          data: {
            status: 'cancelled',
            reviewedAt: now,
          },
        });

        const rawVerificationToken = randomBytes(32).toString('hex');
        await tx.profileChangeRequest.create({
          data: {
            userId: sessionUserId,
            fieldName: 'email',
            currentValue: current.email,
            requestedValue: normalizedRequestedEmail,
            status: 'pending_verification',
            verificationTokenHash: hashVerificationToken(rawVerificationToken),
            expiresAt: new Date(now.getTime() + EMAIL_CHANGE_TTL_MS),
          },
        });
      }
    });

    const refreshed = await getUserProfileBySessionUser(sessionUserId);
    if (!refreshed.ok) {
      return {
        ok: false,
        code: 'SAVE_FAILED',
        message: M.saveFailedMessage,
      };
    }

    return {
      ok: true,
      profile: refreshed.profile,
      verificationRequired: emailChanged,
      directFieldsUpdated,
      message: emailChanged ? M.verificationPendingBanner : M.updateSuccess,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: M.saveFailedMessage,
      };
    }
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: M.saveFailedMessage,
    };
  }
}

/**
 * Membatalkan permintaan perubahan email yang masih berstatus `pending_verification`
 * milik pengguna yang sedang login.
 */
export async function cancelPendingEmailChangeBySession(
  sessionUserId: string,
  requestId: string
): Promise<CancelEmailChangeResult> {
  try {
    const existing = await prisma.profileChangeRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        userId: true,
        fieldName: true,
        status: true,
      },
    });

    if (!existing || existing.userId !== sessionUserId) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: M.accessDeniedMessage,
      };
    }

    if (existing.status === 'pending_verification') {
      await prisma.profileChangeRequest.update({
        where: { id: existing.id },
        data: {
          status: 'cancelled',
          reviewedAt: new Date(),
        },
      });
    }

    const refreshed = await getUserProfileBySessionUser(sessionUserId);
    if (!refreshed.ok) {
      return {
        ok: false,
        code: 'SAVE_FAILED',
        message: M.saveFailedMessage,
      };
    }

    return {
      ok: true,
      profile: refreshed.profile,
      message: M.pendingEmailCancelled,
    };
  } catch (error) {
    if (isUnavailableError(error)) {
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: M.saveFailedMessage,
      };
    }
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: M.saveFailedMessage,
    };
  }
}
