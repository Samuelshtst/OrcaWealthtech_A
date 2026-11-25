'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import { ORCA_STREAM_COPY as C, ORCA_STREAM_PATH } from '../constants/orca-stream';
import { PROGRAM_CONSENT_PATH } from '../constants/program-consent';
import {
  createOrcaStreamInstructionBySession,
  getOrcaStreamWorkspaceBySession,
} from '../server/orca-stream-service';
import type {
  CreateOrcaStreamInstructionResult,
  LoadOrcaStreamWorkspaceResult,
} from '../types/orca-stream';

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

function revalidateOrcaStreamRoutes() {
  try {
    revalidatePath(ORCA_STREAM_PATH);
    revalidatePath(PROGRAM_CONSENT_PATH);
    revalidatePath('/dashboard/karyawan');
  } catch {
    // Aman diabaikan bila dipanggil dari skrip uji di luar siklus request Next.js.
  }
}

/**
 * 1. Memuat konfigurasi program, validasi persetujuan PB-16, daftar produk RDPU,
 *    serta pengaturan instruksi berkala Orca Stream milik karyawan.
 */
export async function loadOrcaStreamWorkspaceAction(
  preselectedProductSlug?: string | null
): Promise<LoadOrcaStreamWorkspaceResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  return getOrcaStreamWorkspaceBySession(session.user, {
    preselectedProductSlug,
  });
}

/**
 * 2. Menyimpan instruksi investasi berkala Orca Stream (PB-17) + riwayat awal + audit log.
 *    Wajib memvalidasi persetujuan eksplisit PB-16 yang masih aktif di sisi server.
 */
export async function createOrcaStreamInstructionAction(
  payload: unknown
): Promise<CreateOrcaStreamInstructionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await createOrcaStreamInstructionBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateOrcaStreamRoutes();
  }
  return result;
}
