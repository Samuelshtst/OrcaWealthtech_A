'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { ACTIVITY_PATH, SECURITY_COPY } from '@/modules/auth/constants/security';
import { getCurrentSession } from '@/modules/auth/server/session';
import { INVESTOR_ACCOUNT_PATH } from '../constants/investor-account';
import {
  investorAccountCallbackSchema,
  investorAccountRequestSchema,
  toInvestorAccountFieldErrors,
} from '../schemas/investor-account-schema';
import {
  processInvestorAccountPartnerCallbackBySession,
  reloadInvestorAccountStatusBySession,
  submitInvestorAccountRequestBySession,
  type InvestorAccountRequestMeta,
} from '../server/investor-account-service';
import type {
  ReloadInvestorAccountActionResult,
  SimulateInvestorAccountCallbackActionResult,
  SubmitInvestorAccountActionResult,
} from '../types/investor-account';

function readRequestMeta(): InvestorAccountRequestMeta {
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
 * Server Action pengajuan pembukaan akun investor baru atau pengaitan SID eksisting (PB-28).
 * Terproteksi sesi JWT, validasi Zod, cek prasyarat KYC APPROVED (PB-27), idempoten, dan audit PB-25.
 */
export async function submitInvestorAccountRequestAction(
  payload: unknown
): Promise<SubmitInvestorAccountActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = investorAccountRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message:
        parsed.error.issues[0]?.message ??
        'Periksa kembali pilihan alur dan persetujuan pembukaan akun investor Anda.',
      fieldErrors: toInvestorAccountFieldErrors(parsed.error),
    };
  }

  const result = await submitInvestorAccountRequestBySession(
    session,
    parsed.data,
    readRequestMeta()
  );

  if (result.ok) {
    revalidatePath(INVESTOR_ACCOUNT_PATH);
    revalidatePath('/pesan-investasi');
    revalidatePath('/notifikasi');
    revalidatePath(ACTIVITY_PATH);
  }

  return result;
}

/**
 * Server Action simulasi respons/callback mitra akun investor mode sandbox (PB-28):
 * PENDING, ACTIVE, NEEDS_ACTION, REJECTED, OWNERSHIP_MISMATCH, TIMEOUT_ERROR, INVALID_RESPONSE.
 */
export async function simulateInvestorAccountPartnerCallbackAction(
  payload: unknown
): Promise<SimulateInvestorAccountCallbackActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const parsed = investorAccountCallbackSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message:
        parsed.error.issues[0]?.message ?? 'Payload simulasi respons mitra tidak valid.',
    };
  }

  const result = await processInvestorAccountPartnerCallbackBySession(
    session,
    parsed.data,
    readRequestMeta()
  );

  if (result.ok) {
    revalidatePath(INVESTOR_ACCOUNT_PATH);
    revalidatePath('/pesan-investasi');
    revalidatePath('/orca-stream/portofolio');
    revalidatePath('/notifikasi');
    revalidatePath(ACTIVITY_PATH);
  }

  return result;
}

/** Server Action muat ulang status akun investor terbaru (wf28 & mo28). */
export async function reloadInvestorAccountStatusAction(
  preferredPartnerId?: string
): Promise<ReloadInvestorAccountActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: SECURITY_COPY.sessionExpiredMessage,
    };
  }

  const result = await reloadInvestorAccountStatusBySession(session, preferredPartnerId);
  if (result.ok) {
    revalidatePath(INVESTOR_ACCOUNT_PATH);
  }
  return result;
}
