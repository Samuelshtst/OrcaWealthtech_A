import 'server-only';
import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '@/shared/lib/prisma';
import { KARYAWAN_MESSAGES } from '../constants/karyawan';
import type { KaryawanVerificationInput } from '../schemas/karyawan-schema';
import type { KaryawanVerificationResult } from '../types/karyawan';
import { getCurrentSession } from './session';

export function hashInviteCode(code: string): string {
  return createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
}

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

/** Memastikan data dummy perusahaan dan undangan ada untuk demonstrasi & pengujian PB-06. */
async function ensureSeedData() {
  const count = await prisma.company.count();
  if (count > 0) return;

  const co1 = await prisma.company.create({
    data: {
      name: 'PT Contoh Sejahtera',
      companyCode: 'ID-CONTOH-001',
      isProgramActive: true,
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
