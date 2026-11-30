'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import { ORCA_GOALS_COPY as C, ORCA_GOALS_PATH } from '../constants/orca-goals';
import type {
  CreateFinancialGoalInput,
  DeleteFinancialGoalInput,
  UpdateFinancialGoalInput,
} from '../schemas/orca-goals-schema';
import {
  createFinancialGoalBySession,
  deleteFinancialGoalBySession,
  getFinancialGoalDetailBySession,
  getOrcaGoalsWorkspaceBySession,
  updateFinancialGoalBySession,
} from '../server/orca-goals-service';
import type {
  DeleteFinancialGoalResult,
  GoalDetailResult,
  LoadOrcaGoalsResult,
  SaveFinancialGoalResult,
} from '../types/orca-goals';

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

function safeRevalidateGoalsPath(goalId?: string) {
  try {
    revalidatePath(ORCA_GOALS_PATH);
    if (goalId) {
      revalidatePath(`${ORCA_GOALS_PATH}/${goalId}`);
    }
  } catch {
    // Aman diabaikan saat dijalankan di luar siklus request Next.js (misal skrip uji)
  }
}

/**
 * Server Action PB-21: Memuat ulang daftar Orca Goals & kalkulasi progres milik sesi JWT aktif.
 */
export async function loadOrcaGoalsWorkspaceAction(): Promise<LoadOrcaGoalsResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.a8SessionExpired,
    };
  }

  const auditMeta = await readRequestMetadata();
  const result = await getOrcaGoalsWorkspaceBySession(session.user, { auditMeta });
  if (result.ok) {
    safeRevalidateGoalsPath();
  }
  return result;
}

/**
 * Server Action PB-21: Memuat detail satu tujuan finansial dengan verifikasi kepemilikan (AC-4).
 */
export async function getFinancialGoalDetailAction(
  goalId: string
): Promise<GoalDetailResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.a8SessionExpired,
    };
  }

  const auditMeta = await readRequestMetadata();
  return getFinancialGoalDetailBySession(session.user, goalId, { auditMeta });
}

/**
 * Server Action PB-21: Membuat tujuan finansial baru milik pengguna terautentikasi.
 */
export async function createFinancialGoalAction(
  input: CreateFinancialGoalInput
): Promise<SaveFinancialGoalResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.a8SessionExpired,
    };
  }

  const auditMeta = await readRequestMetadata();
  const result = await createFinancialGoalBySession(session.user, input, { auditMeta });
  if (result.ok) {
    safeRevalidateGoalsPath(result.goal.id);
  }
  return result;
}

/**
 * Server Action PB-21: Memperbarui tujuan finansial milik pengguna terautentikasi.
 */
export async function updateFinancialGoalAction(
  input: UpdateFinancialGoalInput
): Promise<SaveFinancialGoalResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.a8SessionExpired,
    };
  }

  const auditMeta = await readRequestMetadata();
  const result = await updateFinancialGoalBySession(session.user, input, { auditMeta });
  if (result.ok) {
    safeRevalidateGoalsPath(result.goal.id);
  }
  return result;
}

/**
 * Server Action PB-21: Menghapus tujuan finansial secara soft-delete setelah konfirmasi pengguna.
 */
export async function deleteFinancialGoalAction(
  input: DeleteFinancialGoalInput
): Promise<DeleteFinancialGoalResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.a8SessionExpired,
    };
  }

  const auditMeta = await readRequestMetadata();
  const result = await deleteFinancialGoalBySession(session.user, input, { auditMeta });
  if (result.ok) {
    safeRevalidateGoalsPath(result.deletedGoalId);
  }
  return result;
}
