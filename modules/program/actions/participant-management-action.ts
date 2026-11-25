'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import { COMPANY_DASHBOARD_PATH } from '@/modules/dashboard/constants/company-dashboard';
import {
  PARTICIPANT_COPY as C,
  PARTICIPANTS_PATH,
} from '../constants/participant-management';
import { participantQuerySchema } from '../schemas/participant-management-schema';
import {
  createEmployeeInvitationBySession,
  deactivateParticipantBySession,
  getParticipantManagementBySession,
  resendEmployeeInvitationBySession,
  revokeEmployeeInvitationBySession,
} from '../server/participant-management-service';
import type {
  CreateEmployeeInvitationResult,
  DeactivateParticipantResult,
  LoadParticipantManagementResult,
  ResendEmployeeInvitationResult,
  RevokeEmployeeInvitationResult,
} from '../types/participant-management';

async function readRequestMetadata(): Promise<{
  ipAddress: string | null;
  userAgent: string | null;
}> {
  try {
    const headerStore = await headers();
    const forwardedFor = headerStore.get('x-forwarded-for');
    const ipAddress =
      forwardedFor?.split(',')[0]?.trim() ||
      headerStore.get('x-real-ip')?.trim() ||
      null;
    const userAgent = headerStore.get('user-agent')?.trim() || null;
    return { ipAddress, userAgent };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

function revalidateParticipantRoutes() {
  try {
    revalidatePath(PARTICIPANTS_PATH);
    revalidatePath(COMPANY_DASHBOARD_PATH);
  } catch {
    // Aman diabaikan bila dipanggil dari skrip uji di luar request Next.js.
  }
}

/**
 * 1. Mengambil ringkasan, daftar undangan, dan daftar peserta organisasi admin aktif (PB-13).
 */
export async function loadParticipantManagementAction(
  payload?: unknown
): Promise<LoadParticipantManagementResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  let requestedCompanyId: string | undefined;
  if (payload && typeof payload === 'object') {
    const parsed = participantQuerySchema.safeParse(payload);
    if (parsed.success) {
      requestedCompanyId = parsed.data.companyId ?? parsed.data.orgId;
    }
  }

  return getParticipantManagementBySession(session.user, {
    requestedCompanyId,
  });
}

/**
 * 2. Membuat undangan karyawan baru (mencegah duplikasi email aktif dalam satu organisasi).
 */
export async function createEmployeeInvitationAction(
  payload: unknown
): Promise<CreateEmployeeInvitationResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await createEmployeeInvitationBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateParticipantRoutes();
  }
  return result;
}

/**
 * 3. Mengirim ulang undangan karyawan (mendukung AF-03 pengiriman gagal & rotasi kode aman).
 */
export async function resendEmployeeInvitationAction(
  payload: unknown
): Promise<ResendEmployeeInvitationResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await resendEmployeeInvitationBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateParticipantRoutes();
  }
  return result;
}

/**
 * 4. Mencabut undangan karyawan agar tidak dapat dipakai lagi (AF-04).
 */
export async function revokeEmployeeInvitationAction(
  payload: unknown
): Promise<RevokeEmployeeInvitationResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await revokeEmployeeInvitationBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateParticipantRoutes();
  }
  return result;
}

/**
 * 5. Mencabut / menonaktifkan status keanggotaan peserta karyawan pada organisasi terkait.
 */
export async function deactivateParticipantAction(
  payload: unknown
): Promise<DeactivateParticipantResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await deactivateParticipantBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateParticipantRoutes();
  }
  return result;
}
