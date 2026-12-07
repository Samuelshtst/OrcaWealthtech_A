import 'server-only';
import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import { CONSENT_DOCUMENTS, INITIAL_STATUS } from '../constants/register';
import type { RegisterInput } from '../schemas/register-schema';
import type { RegisterResult } from '../types/register';
import { ensurePrototypeDemoEmployeeMembership } from './link-employee-company';
import { hashPassword } from './password';

export interface RegisterContext {
  ipAddress?: string | null;
  userAgent?: string | null;
}

/** Kode Prisma yang menandakan database/layanan tidak dapat dijangkau (E3). */
const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

/**
 * Membuat akun + detail peran + catatan persetujuan dalam SATU transaksi.
 * Input wajib sudah lolos `registerSchema` (email ternormalisasi, ponsel E.164).
 */
export async function registerAccount(
  input: RegisterInput,
  context: RegisterContext = {}
): Promise<RegisterResult> {
  try {
    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) return { ok: false, code: 'EMAIL_TAKEN' };

    const passwordHash = await hashPassword(input.password);
    const accountStatus = INITIAL_STATUS.account;

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash,
          fullName: input.fullName,
          phoneNumber: input.phoneNumber,
          accountType: input.accountType,
          accountStatus,
          emailVerified: false,
          consents: {
            create: CONSENT_DOCUMENTS.map((doc) => ({
              documentType: doc.type,
              documentVersion: doc.version,
              ipAddress: context.ipAddress ?? null,
              userAgent: context.userAgent ?? null,
            })),
          },
        },
        select: { id: true },
      });

      const isPrototype = isPrototypeModeEnabled();
      const now = new Date();

      switch (input.accountType) {
        case 'employee':
          if (isPrototype) {
            await ensurePrototypeDemoEmployeeMembership(user.id, {
              tx,
              trigger: 'register',
              ipAddress: context.ipAddress ?? null,
              userAgent: context.userAgent ?? null,
            });
          } else {
            await tx.employeeRegistrationDetail.create({
              data: { userId: user.id, membershipStatus: INITIAL_STATUS.employeeMembership },
            });
          }
          break;
        case 'individual':
          await tx.individualRegistrationDetail.create({
            data: {
              userId: user.id,
              serviceStatus: isPrototype ? 'active' : INITIAL_STATUS.individualService,
            },
          });
          await tx.customerProfile.create({
            data: {
              userId: user.id,
              affiliationType: 'independent',
              serviceAccessTier: 'individual_standard',
              serviceStatus: isPrototype ? 'active' : INITIAL_STATUS.individualService,
              limitationAcknowledged: true,
            },
          });
          break;
        case 'company_admin':
          if (isPrototype) {
            const generatedCode = `ID-ORCA-${randomBytes(3).toString('hex').toUpperCase()}`;
            const company = await tx.company.create({
              data: {
                name: input.companyName,
                companyCode: generatedCode,
                registrationStatus: 'verified',
                programStatus: 'active',
                isProgramActive: true,
                hrisSandboxApprovalStatus: 'approved',
                hrisSandboxApprovedAt: now,
                registeredByUserId: user.id,
                registrationRequests: {
                  create: {
                    submittedByUserId: user.id,
                    submitterJobTitle: input.jobTitle,
                    requestStatus: 'approved',
                    reviewedAt: now,
                  },
                },
                admins: {
                  create: {
                    userId: user.id,
                    adminRole: 'primary_admin',
                    status: 'active',
                    assignedByUserId: user.id,
                    assignedAt: now,
                  },
                },
              },
              select: { id: true, companyCode: true },
            });

            await recordAuditEvent(
              {
                actorUserId: user.id,
                subjectUserId: user.id,
                companyId: company.id,
                actorRole: 'company_admin',
                action: 'company.registration.auto_verified',
                entityType: 'company',
                entityId: company.id,
                eventCategory: 'ORGANIZATION',
                outcome: 'SUCCESS',
                severity: 'INFO',
                metadata: {
                  note: PROTOTYPE_AUTO_VERIFIED_NOTE,
                  prototypeAutoVerified: true,
                  companyName: input.companyName,
                  companyCode: company.companyCode,
                  registrationStatus: 'verified',
                  programStatus: 'active',
                },
                ipAddress: context.ipAddress ?? null,
                userAgent: context.userAgent ?? null,
              },
              tx
            );
          } else {
            // Organisasi TIDAK otomatis disetujui: hanya membuat permintaan pemeriksaan.
            await tx.company.create({
              data: {
                name: input.companyName,
                registrationRequests: {
                  create: {
                    submittedByUserId: user.id,
                    submitterJobTitle: input.jobTitle,
                    requestStatus: INITIAL_STATUS.companyRequest,
                  },
                },
              },
            });
          }
          break;
      }
    });

    return { ok: true, accountType: input.accountType, accountStatus, email: input.email };
  } catch (error) {
    return mapRegisterError(error);
  }
}

/** Cek apakah error (atau error.cause) adalah P2002 unique constraint pada email. */
function isEmailUniqueViolation(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === 'P2002' && String(error.meta?.target ?? '').includes('email');
  }
  // Error di dalam $transaction callback dibungkus Prisma; cek juga .cause.
  if (error instanceof Error && error.cause) {
    return isEmailUniqueViolation(error.cause);
  }
  // Prisma kadang melempar error dengan .message yang mengandung kode P2002.
  if (error instanceof Error && error.message.includes('Unique constraint') && error.message.includes('email')) {
    return true;
  }
  return false;
}

function mapRegisterError(error: unknown): RegisterResult {
  // Race condition: email didaftarkan bersamaan → unique constraint menolak.
  if (isEmailUniqueViolation(error)) {
    return { ok: false, code: 'EMAIL_TAKEN' };
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (UNAVAILABLE_CODES.has(error.code)) {
      logFailure('SERVICE_UNAVAILABLE', error.code);
      return { ok: false, code: 'SERVICE_UNAVAILABLE' };
    }
    logFailure('SAVE_FAILED', error.code);
    return { ok: false, code: 'SAVE_FAILED' };
  }
  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    logFailure('SERVICE_UNAVAILABLE', error.name);
    return { ok: false, code: 'SERVICE_UNAVAILABLE' };
  }
  logFailure('SAVE_FAILED', error instanceof Error ? error.name : 'unknown');
  return { ok: false, code: 'SAVE_FAILED' };
}

/** Log tanpa data pribadi maupun kata sandi. */
function logFailure(code: string, detail: string) {
  console.error(`[auth/register] ${code} (${detail})`);
}
