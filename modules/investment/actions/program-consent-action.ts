'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  PROGRAM_CONSENT_COPY as C,
  PROGRAM_CONSENT_PATH,
} from '../constants/program-consent';
import {
  getProgramConsentWorkspaceBySession,
  revokeProgramConsentBySession,
  submitProgramConsentBySession,
  updateProgramConsentBySession,
} from '../server/program-consent-service';
import type {
  LoadProgramConsentWorkspaceResult,
  RevokeProgramConsentResult,
  SubmitProgramConsentResult,
  UpdateProgramConsentResult,
} from '../types/program-consent';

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

function revalidateProgramConsentRoutes() {
  try {
    revalidatePath(PROGRAM_CONSENT_PATH);
    revalidatePath('/dashboard/karyawan');
  } catch {
    // Aman diabaikan bila dipanggil dari skrip uji di luar siklus request Next.js.
  }
}

/**
 * 1. Memeriksa status kepesertaan karyawan dan memuat data persetujuan PB-16.
 */
export async function loadProgramConsentWorkspaceAction(
  preselectedProductSlug?: string | null
): Promise<LoadProgramConsentWorkspaceResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionMessage,
    };
  }

  return getProgramConsentWorkspaceBySession(session.user, {
    preselectedProductSlug,
  });
}

/**
 * 2. Menyimpan instruksi investasi berkala + catatan audit trail persetujuan eksplisit PB-16.
 */
export async function submitProgramConsentAction(
  payload: unknown
): Promise<SubmitProgramConsentResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionMessage,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await submitProgramConsentBySession(session.user, payload, requestMeta);

  if (result.ok) {
    revalidateProgramConsentRoutes();
  }
  return result;
}

/**
 * 3. Mengubah nominal/persentase, produk RDPU, atau frekuensi instruksi berkala aktif.
 */
export async function updateProgramConsentAction(
  payload: unknown
): Promise<UpdateProgramConsentResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionMessage,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await updateProgramConsentBySession(session.user, payload, requestMeta);

  if (result.ok) {
    revalidateProgramConsentRoutes();
  }
  return result;
}

/**
 * 4. Menghentikan / mencabut persetujuan instruksi investasi berkala secara eksplisit.
 */
export async function revokeProgramConsentAction(
  payload: unknown
): Promise<RevokeProgramConsentResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionMessage,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await revokeProgramConsentBySession(session.user, payload, requestMeta);

  if (result.ok) {
    revalidateProgramConsentRoutes();
  }
  return result;
}
