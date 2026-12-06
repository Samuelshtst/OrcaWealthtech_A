'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { ACTIVITY_PATH, SECURITY_COPY } from '../constants/security';
import { KYC_VERIFY_PATH } from '../constants/kyc';
import {
  kycPartnerCallbackSchema,
  kycSubmissionSchema,
  toKycFieldErrors,
} from '../schemas/kyc-schema';
import {
  processKycPartnerCallbackBySession,
  reloadKycStatusBySession,
  submitKycApplicationBySession,
  type KycRequestMeta,
} from '../server/kyc-service';
import { getCurrentSession } from '../server/session';
import type {
  ReloadKycStatusActionResult,
  SimulateKycCallbackActionResult,
  SubmitKycActionResult,
} from '../types/kyc';

function readKycRequestMeta(): KycRequestMeta {
  try {
    const h = headers();
    const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim();
    return {
      ipAddress: forwarded || h.get('x-real-ip')?.trim() || null,
      userAgent: h.get('user-agent')?.trim() || null,
    };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/**
 * Server Action pengajuan / pengajuan ulang verifikasi identitas KYC (PB-27).
 * Dilindungi sesi JWT, divalidasi Zod di server, idempoten, dan terintegrasi notifikasi + audit log.
 */
export async function submitKycApplicationAction(
  payload: unknown
): Promise<SubmitKycActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = kycSubmissionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Periksa kembali kelengkapan data KYC Anda.',
      fieldErrors: toKycFieldErrors(parsed.error),
    };
  }

  const result = await submitKycApplicationBySession(session, parsed.data, readKycRequestMeta());
  if (result.ok) {
    revalidatePath(KYC_VERIFY_PATH);
    revalidatePath('/notifikasi');
    revalidatePath(ACTIVITY_PATH);
  }
  return result;
}

/**
 * Server Action simulasi callback / perubahan status dari mitra KYC (PB-27):
 * PENDING, VERIFIED (-> APPROVED), NEEDS_CORRECTION, REJECTED, TIMEOUT_ERROR, INVALID_CALLBACK.
 */
export async function simulateKycPartnerCallbackAction(
  payload: unknown
): Promise<SimulateKycCallbackActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = kycPartnerCallbackSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message ?? 'Payload simulasi callback mitra tidak valid.',
    };
  }

  const result = await processKycPartnerCallbackBySession(
    session,
    parsed.data,
    readKycRequestMeta()
  );

  if (result.ok) {
    revalidatePath(KYC_VERIFY_PATH);
    revalidatePath('/notifikasi');
    revalidatePath(ACTIVITY_PATH);
  }
  return result;
}

/** Server Action muat ulang status verifikasi KYC terbaru (wf27 & mo27). */
export async function reloadKycStatusAction(): Promise<ReloadKycStatusActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const result = await reloadKycStatusBySession(session);
  if (result.ok) {
    revalidatePath(KYC_VERIFY_PATH);
  }
  return result;
}
