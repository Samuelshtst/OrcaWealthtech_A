import 'server-only';
import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import {
  PERUSAHAAN_INITIAL_STATUS,
  PERUSAHAAN_MESSAGES as M,
} from '../constants/perusahaan';
import { CONSENT_DOCUMENTS } from '../constants/register';
import type { PerusahaanRegistrationInput } from '../schemas/perusahaan-schema';
import type { PerusahaanRegistrationResult } from '../types/perusahaan';
import { getCurrentSession } from './session';

export interface RegisterCompanyContext {
  ipAddress?: string | null;
  userAgent?: string | null;
  userId?: string | null;
}

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

/**
 * Menyimpan pendaftaran perusahaan baru (PB-07) ke master `companies` + `company_profiles`
 * secara atomik dengan status awal menunggu verifikasi & aktivasi (tidak langsung aktif).
 */
export async function registerCompanyProfile(
  input: PerusahaanRegistrationInput,
  context: RegisterCompanyContext = {}
): Promise<PerusahaanRegistrationResult> {
  try {
    const normalizedEmail = input.companyEmail.trim().toLowerCase();

    // Periksa duplikasi email perusahaan pada master companies & company_profiles
    const [existingCompany, existingProfile] = await Promise.all([
      prisma.company.findUnique({
        where: { companyEmail: normalizedEmail },
        select: { id: true },
      }),
      prisma.companyProfile.findUnique({
        where: { contactEmail: normalizedEmail },
        select: { id: true },
      }),
    ]);

    if (existingCompany || existingProfile) {
      return {
        ok: false,
        code: 'EMAIL_ALREADY_USED',
        message: M.emailAlreadyUsedBanner,
        fieldErrors: {
          companyEmail: M.emailAlreadyUsedInline,
        },
      };
    }

    // Kaitkan dengan akun perwakilan jika pengguna sudah memiliki sesi aktif
    const session = context.userId ? null : await getCurrentSession();
    const effectiveUserId = context.userId ?? session?.user.id ?? null;
    const isPrototype = isPrototypeModeEnabled();
    const now = new Date();
    const registrationStatus = isPrototype
      ? ('verified' as const)
      : PERUSAHAAN_INITIAL_STATUS.registration;
    const programStatus = isPrototype
      ? ('active' as const)
      : PERUSAHAAN_INITIAL_STATUS.program;
    const generatedCompanyCode = isPrototype
      ? `ID-ORCA-${randomBytes(3).toString('hex').toUpperCase()}`
      : undefined;

    const created = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: input.legalName,
          companyEmail: normalizedEmail,
          ...(generatedCompanyCode ? { companyCode: generatedCompanyCode } : {}),
          registrationStatus,
          programStatus,
          // Pendaftaran baru TIDAK boleh langsung dianggap aktif kecuali Mode Prototipe aktif
          isProgramActive: isPrototype,
          ...(isPrototype
            ? {
                hrisSandboxApprovalStatus: 'approved',
                hrisSandboxApprovedAt: now,
              }
            : {}),
          registeredByUserId: effectiveUserId,
          profile: {
            create: {
              legalName: input.legalName,
              registrationNumber: input.registrationNumber,
              businessAddress: input.businessAddress,
              contactName: input.contactName,
              contactEmail: normalizedEmail,
              contactPhone: input.contactPhone,
              authorizedRepresentative: input.authorizedAgreement,
              registeredByUserId: effectiveUserId,
            },
          },
        },
        select: {
          id: true,
          companyCode: true,
          registrationStatus: true,
          programStatus: true,
        },
      });

      if (effectiveUserId) {
        await tx.companyRegistrationRequest.create({
          data: {
            companyId: company.id,
            submittedByUserId: effectiveUserId,
            submitterJobTitle: 'Perwakilan Perusahaan',
            requestStatus: isPrototype ? 'approved' : 'pending_verification',
            reviewedAt: isPrototype ? now : null,
          },
        });

        if (isPrototype) {
          await tx.companyAdmin.upsert({
            where: {
              companyId_userId: {
                companyId: company.id,
                userId: effectiveUserId,
              },
            },
            create: {
              companyId: company.id,
              userId: effectiveUserId,
              adminRole: 'primary_admin',
              status: 'active',
              assignedByUserId: effectiveUserId,
              assignedAt: now,
            },
            update: {
              adminRole: 'primary_admin',
              status: 'active',
              revokedAt: null,
              revokedByUserId: null,
              revokeReason: null,
            },
          });
        }

        for (const doc of CONSENT_DOCUMENTS) {
          await tx.registrationConsent.upsert({
            where: {
              userId_documentType_documentVersion: {
                userId: effectiveUserId,
                documentType: doc.type,
                documentVersion: doc.version,
              },
            },
            create: {
              userId: effectiveUserId,
              documentType: doc.type,
              documentVersion: doc.version,
              ipAddress: context.ipAddress ?? null,
              userAgent: context.userAgent ?? null,
            },
            update: {
              ipAddress: context.ipAddress ?? null,
              userAgent: context.userAgent ?? null,
            },
          });
        }
      }

      if (isPrototype) {
        await recordAuditEvent(
          {
            actorUserId: effectiveUserId,
            subjectUserId: effectiveUserId,
            companyId: company.id,
            actorRole: session?.user.accountType ?? (effectiveUserId ? 'company_admin' : 'anonymous'),
            action: 'company.registration.auto_verified',
            entityType: 'company',
            entityId: company.id,
            eventCategory: 'ORGANIZATION',
            outcome: 'SUCCESS',
            severity: 'INFO',
            metadata: {
              note: PROTOTYPE_AUTO_VERIFIED_NOTE,
              prototypeAutoVerified: true,
              legalName: input.legalName,
              companyCode: company.companyCode,
              registrationStatus,
              programStatus,
            },
            ipAddress: context.ipAddress ?? null,
            userAgent: context.userAgent ?? null,
          },
          tx
        );
      }

      return company;
    });

    return {
      ok: true,
      companyId: created.id,
      legalName: input.legalName,
      registrationNumber: input.registrationNumber,
      companyEmail: normalizedEmail,
      contactName: input.contactName,
      registrationStatus,
      programStatus,
      message: isPrototype
        ? 'Pengajuan perusahaan Anda telah terverifikasi dan program investasi perusahaan langsung aktif.'
        : M.successMessage,
    };
  } catch (error) {
    return mapCompanyRegistrationError(error);
  }
}

/** Deteksi race condition P2002 pada kolom email perusahaan (companyEmail / contactEmail). */
function isCompanyEmailUniqueViolation(error: unknown): boolean {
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
    return isCompanyEmailUniqueViolation(error.cause);
  }
  if (
    error instanceof Error &&
    error.message.includes('Unique constraint') &&
    error.message.toLowerCase().includes('email')
  ) {
    return true;
  }
  return false;
}

function mapCompanyRegistrationError(
  error: unknown
): PerusahaanRegistrationResult {
  if (isCompanyEmailUniqueViolation(error)) {
    return {
      ok: false,
      code: 'EMAIL_ALREADY_USED',
      message: M.emailAlreadyUsedBanner,
      fieldErrors: {
        companyEmail: M.emailAlreadyUsedInline,
      },
    };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (UNAVAILABLE_CODES.has(error.code)) {
      logFailure('SERVICE_UNAVAILABLE', error.code);
      return {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: M.serviceUnavailable,
      };
    }
    logFailure('SAVE_FAILED', error.code);
    return {
      ok: false,
      code: 'SAVE_FAILED',
      message: M.serviceUnavailable,
    };
  }

  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    logFailure('SERVICE_UNAVAILABLE', error.name);
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: M.serviceUnavailable,
    };
  }

  logFailure('SERVICE_UNAVAILABLE', error instanceof Error ? error.name : 'unknown');
  return {
    ok: false,
    code: 'SERVICE_UNAVAILABLE',
    message: M.serviceUnavailable,
  };
}

function logFailure(code: string, detail: string) {
  console.error(`[auth/perusahaan] ${code} (${detail})`);
}
