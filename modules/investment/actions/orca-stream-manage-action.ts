'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import { ORCA_STREAM_PATH } from '../constants/orca-stream';
import {
  buildOrcaStreamManagePath,
  ORCA_STREAM_MANAGE_COPY as M,
} from '../constants/orca-stream-manage';
import {
  cancelOrcaStreamInstructionBySession,
  getOrcaStreamInstructionDetailBySession,
  pauseOrcaStreamInstructionBySession,
  resumeOrcaStreamInstructionBySession,
  updateOrcaStreamInstructionBySession,
} from '../server/orca-stream-manage-service';
import type {
  LoadOrcaStreamManageResult,
  MutateOrcaStreamInstructionResult,
} from '../types/orca-stream-manage';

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

function revalidateInstructionRoutes(instructionId: string) {
  try {
    revalidatePath(ORCA_STREAM_PATH);
    revalidatePath(buildOrcaStreamManagePath(instructionId));
    revalidatePath('/dashboard/karyawan');
  } catch {
    // Aman diabaikan bila dipanggil dari skrip uji di luar siklus request Next.js.
  }
}

/**
 * 1. Memuat detail instruksi PB-18 milik karyawan yang login beserta riwayat & status cut-off.
 */
export async function loadOrcaStreamInstructionDetailAction(
  instructionId: string
): Promise<LoadOrcaStreamManageResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: M.af01Message,
    };
  }

  return getOrcaStreamInstructionDetailBySession(session.user, instructionId);
}

/**
 * 2. Memperbarui nominal, persentase, frekuensi, atau tanggal potongan instruksi aktif (PB-18).
 */
export async function updateOrcaStreamInstructionAction(
  payload: unknown
): Promise<MutateOrcaStreamInstructionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: M.af01Message,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await updateOrcaStreamInstructionBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateInstructionRoutes(result.instruction.id);
  }
  return result;
}

/**
 * 3. Menonaktifkan sementara instruksi aktif (ACTIVE -> PAUSED) beserta pencatatan riwayat & alasan.
 */
export async function pauseOrcaStreamInstructionAction(
  payload: unknown
): Promise<MutateOrcaStreamInstructionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: M.af01Message,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await pauseOrcaStreamInstructionBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateInstructionRoutes(result.instruction.id);
  }
  return result;
}

/**
 * 4. Mengaktifkan kembali instruksi yang sedang dijeda (PAUSED -> ACTIVE) + revalidasi PB-16 & cut-off.
 */
export async function resumeOrcaStreamInstructionAction(
  payload: unknown
): Promise<MutateOrcaStreamInstructionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: M.af01Message,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await resumeOrcaStreamInstructionBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateInstructionRoutes(result.instruction.id);
  }
  return result;
}

/**
 * 5. Membatalkan instruksi secara permanen (ACTIVE | PAUSED -> CANCELED) + log riwayat & audit.
 */
export async function cancelOrcaStreamInstructionAction(
  payload: unknown
): Promise<MutateOrcaStreamInstructionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: M.af01Message,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await cancelOrcaStreamInstructionBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateInstructionRoutes(result.instruction.id);
  }
  return result;
}
