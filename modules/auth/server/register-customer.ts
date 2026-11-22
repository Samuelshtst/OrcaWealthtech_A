import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/shared/lib/prisma';
import {
  INDIVIDUAL_SERVICE_ACCESS_MAP,
  INDIVIDU_INITIAL_STATUS,
  INDIVIDU_MESSAGES as M,
} from '../constants/individu';
import { CONSENT_DOCUMENTS } from '../constants/register';
import type { IndividuRegistrationInput } from '../schemas/individu-schema';
import type {
  CustomerServiceScopeKey,
  IndividuRegistrationResult,
  ServiceAccessCheckResult,
} from '../types/individu';
import type { AccountType } from '../types/register';
import { hashPassword } from './password';

export interface RegisterCustomerContext {
  ipAddress?: string | null;
  userAgent?: string | null;
}

const UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

/**
 * Menyimpan akun Customer Individu (PB-08) secara atomik pada tabel bersama `users`,
 * `registration_consents`, `individual_registration_details`, dan `customer_profiles`.
 * Tanpa afiliasi/kode perusahaan, status akun mengikuti kebijakan verifikasi bersama (PB-04/PB-02).
 */
export async function registerCustomerIndividu(
  input: IndividuRegistrationInput,
  context: RegisterCustomerContext = {}
): Promise<IndividuRegistrationResult> {
  try {
    const normalizedEmail = input.email.trim().toLowerCase();

    // Periksa email duplikat pada tabel akun bersama `users` (EF-02)
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      return {
        ok: false,
        code: 'EMAIL_TAKEN',
        message: M.emailTakenBanner,
        fieldErrors: {
          email: M.emailTakenInline,
        },
      };
    }

    const passwordHash = await hashPassword(input.password);
    const accountStatus = INDIVIDU_INITIAL_STATUS.account;
    const serviceStatus = INDIVIDU_INITIAL_STATUS.serviceStatus;
    const affiliationType = INDIVIDU_INITIAL_STATUS.affiliationType;
    const serviceAccessTier = INDIVIDU_INITIAL_STATUS.serviceAccessTier;

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          fullName: input.fullName,
          phoneNumber: input.phoneNumber,
          accountType: 'individual',
          role: 'individual',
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
          individualDetail: {
            create: {
              serviceStatus,
            },
          },
          customerProfile: {
            create: {
              affiliationType,
              serviceAccessTier,
              serviceStatus,
              limitationAcknowledged: input.agreedToTerms,
            },
          },
        },
        select: {
          id: true,
          customerProfile: {
            select: {
              id: true,
            },
          },
        },
      });

      return user;
    });

    return {
      ok: true,
      userId: created.id,
      customerProfileId: created.customerProfile?.id ?? '',
      fullName: input.fullName,
      email: normalizedEmail,
      accountType: 'individual',
      accountStatus,
      serviceStatus,
      affiliationType,
      serviceAccessTier,
      message: M.successMessage,
    };
  } catch (error) {
    return mapCustomerRegistrationError(error);
  }
}

/**
 * Evaluasi otorisasi layanan di sisi server untuk akun Customer Individu (AC-03 / EF-04).
 * Layanan khusus perusahaan mitra / partner berizin ditolak untuk akun `individual`.
 */
export function evaluateCustomerServiceAccess(
  accountType: AccountType,
  serviceKey: CustomerServiceScopeKey
): ServiceAccessCheckResult {
  const policy = INDIVIDUAL_SERVICE_ACCESS_MAP[serviceKey];

  if (accountType === 'individual' && !policy.allowIndividual) {
    return {
      allowed: false,
      serviceKey,
      title: policy.title,
      message: policy.deniedMessage,
    };
  }

  return {
    allowed: true,
    serviceKey,
    title: policy.title,
    message: policy.allowedMessage,
  };
}

function isEmailUniqueViolation(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const target = String(error.meta?.target ?? '').toLowerCase();
    return error.code === 'P2002' && target.includes('email');
  }
  if (error instanceof Error && error.cause) {
    return isEmailUniqueViolation(error.cause);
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

function mapCustomerRegistrationError(
  error: unknown
): IndividuRegistrationResult {
  if (isEmailUniqueViolation(error)) {
    return {
      ok: false,
      code: 'EMAIL_TAKEN',
      message: M.emailTakenBanner,
      fieldErrors: {
        email: M.emailTakenInline,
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

  logFailure(
    'SERVICE_UNAVAILABLE',
    error instanceof Error ? error.name : 'unknown'
  );
  return {
    ok: false,
    code: 'SERVICE_UNAVAILABLE',
    message: M.serviceUnavailable,
  };
}

/** Log tanpa data pribadi maupun kata sandi. */
function logFailure(code: string, detail: string) {
  console.error(`[auth/individu] ${code} (${detail})`);
}
