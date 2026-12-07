import 'server-only';
import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { recordAuditEvent } from '@/shared/lib/audit-log';
import { prisma } from '@/shared/lib/prisma';
import {
  isPrototypeModeEnabled,
  PROTOTYPE_AUTO_VERIFIED_NOTE,
} from '@/shared/lib/prototype-mode';
import { KARYAWAN_MESSAGES } from '../constants/karyawan';
import type { KaryawanVerificationInput } from '../schemas/karyawan-schema';
import type { KaryawanVerificationResult } from '../types/karyawan';
import { getCurrentSession } from './session';

export const PROTOTYPE_DEMO_COMPANY_CODE = 'ID-CONTOH-001';
export const PROTOTYPE_DEMO_COMPANY_NAME = 'PT Contoh Sejahtera';
const PROTOTYPE_DEMO_BASE_SALARY_IDR = 10_000_000;

export function hashInviteCode(code: string): string {
  return createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
}

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

/** Memastikan data dummy perusahaan dan undangan ada untuk demonstrasi & pengujian PB-06. */
async function ensureSeedData() {
  const count = await prisma.company.count();
  if (count > 0) return;

  const now = new Date();
  const co1 = await prisma.company.create({
    data: {
      name: PROTOTYPE_DEMO_COMPANY_NAME,
      companyCode: PROTOTYPE_DEMO_COMPANY_CODE,
      registrationStatus: 'verified',
      programStatus: 'active',
      isProgramActive: true,
      hrisSandboxApprovalStatus: 'approved',
      hrisSandboxApprovedAt: now,
    },
  });

  await prisma.company.create({
    data: {
      name: 'PT Maju Terus',
      companyCode: 'ID-CONTOH-002',
      isProgramActive: false, // Untuk skenario EF-04 program belum aktif
    },
  });

  await prisma.company.create({
    data: {
      name: 'PT Eksternal Mitra',
      companyCode: 'ID-CONTOH-003',
      isProgramActive: true, // Untuk skenario EF-05 perusahaan lain
    },
  });

  // Buat undangan aktif
  await prisma.companyInvitation.create({
    data: {
      companyId: co1.id,
      codeHash: hashInviteCode('KODE-HR-2026'),
      codeSnippet: '2026',
      maxUses: 100,
      usedCount: 0,
      status: 'active',
    },
  });

  // Buat undangan kedaluwarsa/limit tercapai untuk skenario EF-03
  await prisma.companyInvitation.create({
    data: {
      companyId: co1.id,
      codeHash: hashInviteCode('KODE-LAMA-01'),
      codeSnippet: 'LA01',
      maxUses: 5,
      usedCount: 5,
      status: 'expired',
    },
  });
}

/**
 * Mode Bypass Prototipe (PB-06 / PB-13):
 * Memastikan karyawan yang mendaftar atau masuk tanpa undangan admin sebelumnya
 * otomatis tertaut ke organisasi demo/sandbox default berstatus ACTIVE
 * agar alur persetujuan & investasi berkala (PB-16/PB-17) dapat langsung diuji.
 */
export async function ensurePrototypeDemoEmployeeMembership(
  userId: string,
  options: {
    tx?: Prisma.TransactionClient;
    trigger?: 'register' | 'login' | 'verify';
    ipAddress?: string | null;
    userAgent?: string | null;
  } = {}
): Promise<{ linked: boolean; companyId: string | null; companyName: string | null }> {
  if (!isPrototypeModeEnabled()) {
    return { linked: false, companyId: null, companyName: null };
  }

  const db = options.tx ?? prisma;
  const now = new Date();

  const existingProfile = await db.employeeProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      companyId: true,
      membershipStatus: true,
      company: { select: { name: true } },
    },
  });

  if (existingProfile && existingProfile.membershipStatus === 'active') {
    return {
      linked: false,
      companyId: existingProfile.companyId,
      companyName: existingProfile.company.name,
    };
  }

  // Pastikan organisasi demo default tersedia dalam status verified & active
  let demoCompany = await db.company.findUnique({
    where: { companyCode: PROTOTYPE_DEMO_COMPANY_CODE },
    select: {
      id: true,
      name: true,
      companyCode: true,
      registrationStatus: true,
      programStatus: true,
      isProgramActive: true,
    },
  });

  if (!demoCompany) {
    demoCompany = await db.company.create({
      data: {
        name: PROTOTYPE_DEMO_COMPANY_NAME,
        companyCode: PROTOTYPE_DEMO_COMPANY_CODE,
        registrationStatus: 'verified',
        programStatus: 'active',
        isProgramActive: true,
        hrisSandboxApprovalStatus: 'approved',
        hrisSandboxApprovedAt: now,
      },
      select: {
        id: true,
        name: true,
        companyCode: true,
        registrationStatus: true,
        programStatus: true,
        isProgramActive: true,
      },
    });
  } else if (
    demoCompany.registrationStatus !== 'verified' ||
    demoCompany.programStatus !== 'active' ||
    !demoCompany.isProgramActive
  ) {
    demoCompany = await db.company.update({
      where: { id: demoCompany.id },
      data: {
        registrationStatus: 'verified',
        programStatus: 'active',
        isProgramActive: true,
        hrisSandboxApprovalStatus: 'approved',
        hrisSandboxApprovedAt: now,
      },
      select: {
        id: true,
        name: true,
        companyCode: true,
        registrationStatus: true,
        programStatus: true,
        isProgramActive: true,
      },
    });
  }

  await db.employeeProfile.upsert({
    where: { userId },
    create: {
      userId,
      companyId: demoCompany.id,
      verificationMethod: 'company_identifier',
      membershipStatus: 'active',
      verifiedAt: now,
      department: 'Operasional Sandbox',
      jobPosition: 'Karyawan Demo',
      baseSalaryIdr: PROTOTYPE_DEMO_BASE_SALARY_IDR,
      salarySyncedAt: now,
    },
    update: {
      companyId: demoCompany.id,
      verificationMethod: 'company_identifier',
      membershipStatus: 'active',
      verifiedAt: now,
      baseSalaryIdr: PROTOTYPE_DEMO_BASE_SALARY_IDR,
      salarySyncedAt: now,
    },
  });

  await db.employeeRegistrationDetail.upsert({
    where: { userId },
    create: {
      userId,
      companyId: demoCompany.id,
      membershipStatus: 'active',
    },
    update: {
      companyId: demoCompany.id,
      membershipStatus: 'active',
    },
  });

  await recordAuditEvent(
    {
      actorUserId: userId,
      subjectUserId: userId,
      companyId: demoCompany.id,
      actorRole: 'employee',
      action: 'employee.membership.auto_linked',
      entityType: 'employee_profile',
      entityId: userId,
      eventCategory: 'ORGANIZATION',
      outcome: 'SUCCESS',
      severity: 'INFO',
      metadata: {
        note: PROTOTYPE_AUTO_VERIFIED_NOTE,
        prototypeAutoLinked: true,
        trigger: options.trigger ?? 'login',
        companyCode: demoCompany.companyCode,
        companyName: demoCompany.name,
        membershipStatus: 'active',
      },
      ipAddress: options.ipAddress ?? null,
      userAgent: options.userAgent ?? null,
    },
    db
  );

  return {
    linked: true,
    companyId: demoCompany.id,
    companyName: demoCompany.name,
  };
}

export async function linkEmployeeToCompany(
  input: KaryawanVerificationInput
): Promise<KaryawanVerificationResult> {
  try {
    await ensureSeedData();

    // Dapatkan sesi login jika ada
    const session = await getCurrentSession();
    const effectiveUserId = session?.user.id ?? input.userId;

    let targetCompanyId: string;
    let targetCompanyName: string;
    let targetCompanyCode: string | undefined;
    let invitationIdToIncrement: string | null = null;

    const trimmedValue = input.value.trim().toUpperCase();

    if (input.method === 'company_identifier') {
      const company = await prisma.company.findFirst({
        where: {
          companyCode: {
            equals: trimmedValue,
          },
        },
      });

      if (!company) {
        return {
          ok: false,
          code: 'NOT_FOUND',
          message: KARYAWAN_MESSAGES.notFound,
        };
      }

      if (!company.isProgramActive) {
        return {
          ok: false,
          code: 'PROGRAM_INACTIVE',
          companyName: company.name,
          membershipStatus: 'unavailable',
          message: KARYAWAN_MESSAGES.programInactive,
        };
      }

      targetCompanyId = company.id;
      targetCompanyName = company.name;
      targetCompanyCode = company.companyCode ?? undefined;
    } else {
      const hashed = hashInviteCode(trimmedValue);
      const invitation = await prisma.companyInvitation.findUnique({
        where: { codeHash: hashed },
        include: { company: true },
      });

      if (!invitation) {
        return {
          ok: false,
          code: 'NOT_FOUND',
          message: KARYAWAN_MESSAGES.notFound,
        };
      }

      const isExpired =
        invitation.status !== 'active' ||
        invitation.usedCount >= invitation.maxUses ||
        (invitation.expiresAt !== null && invitation.expiresAt <= new Date());

      if (isExpired) {
        return {
          ok: false,
          code: 'INVITATION_INVALID',
          message: KARYAWAN_MESSAGES.invitationInvalid,
        };
      }

      if (!invitation.company.isProgramActive) {
        return {
          ok: false,
          code: 'PROGRAM_INACTIVE',
          companyName: invitation.company.name,
          membershipStatus: 'unavailable',
          message: KARYAWAN_MESSAGES.programInactive,
        };
      }

      targetCompanyId = invitation.company.id;
      targetCompanyName = invitation.company.name;
      targetCompanyCode = invitation.company.companyCode ?? undefined;
      invitationIdToIncrement = invitation.id;
    }

    // Periksa status akun dan keanggotaan pengguna jika sudah terautentikasi
    if (effectiveUserId) {
      const existingProfile = await prisma.employeeProfile.findUnique({
        where: { userId: effectiveUserId },
        include: { company: true },
      });

      const existingDetail = await prisma.employeeRegistrationDetail.findUnique({
        where: { userId: effectiveUserId },
        include: { company: true },
      });

      const linkedCompanyId = existingProfile?.companyId ?? existingDetail?.companyId;

      if (linkedCompanyId) {
        if (linkedCompanyId === targetCompanyId) {
          return {
            ok: true,
            companyName: targetCompanyName,
            companyCode: targetCompanyCode,
            membershipStatus: 'active',
            message: KARYAWAN_MESSAGES.alreadyLinkedSame,
            isExisting: true,
          };
        } else {
          return {
            ok: false,
            code: 'ALREADY_LINKED_OTHER',
            message: KARYAWAN_MESSAGES.alreadyLinkedOther,
          };
        }
      }

      // Hubungkan akun dan perbarui data keanggotaan secara atomik
      await prisma.$transaction(async (tx) => {
        await tx.employeeProfile.upsert({
          where: { userId: effectiveUserId },
          create: {
            userId: effectiveUserId,
            companyId: targetCompanyId,
            verificationMethod: input.method,
            membershipStatus: 'active',
            verifiedAt: new Date(),
          },
          update: {
            companyId: targetCompanyId,
            verificationMethod: input.method,
            membershipStatus: 'active',
            verifiedAt: new Date(),
          },
        });

        // Sinkronkan ke employee_registration_details untuk kompatibilitas PB-04
        await tx.employeeRegistrationDetail.upsert({
          where: { userId: effectiveUserId },
          create: {
            userId: effectiveUserId,
            companyId: targetCompanyId,
            membershipStatus: 'active',
          },
          update: {
            companyId: targetCompanyId,
            membershipStatus: 'active',
          },
        });

        if (invitationIdToIncrement) {
          await tx.companyInvitation.update({
            where: { id: invitationIdToIncrement },
            data: { usedCount: { increment: 1 } },
          });
        }
      });
    } else {
      // Jika belum ada user terikat (tahap awal sebelum submit data pendaftaran)
      // Jalankan pembaruan atomic counter undangan jika pengguna mengonfirmasi
      if (invitationIdToIncrement) {
        await prisma.companyInvitation.update({
          where: { id: invitationIdToIncrement },
          data: { usedCount: { increment: 1 } },
        });
      }
    }

    return {
      ok: true,
      companyName: targetCompanyName,
      companyCode: targetCompanyCode,
      membershipStatus: 'active',
      message: KARYAWAN_MESSAGES.success,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (UNAVAILABLE_CODES.has(error.code)) {
        return {
          ok: false,
          code: 'SERVICE_UNAVAILABLE',
          message: KARYAWAN_MESSAGES.serviceUnavailable,
        };
      }
    }
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message: KARYAWAN_MESSAGES.serviceUnavailable,
    };
  }
}
