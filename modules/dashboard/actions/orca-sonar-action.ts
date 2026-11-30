'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import { EMPLOYEE_DASHBOARD_PATH } from '../constants/employee-dashboard';
import { ORCA_SONAR_COPY as C, ORCA_SONAR_PATH } from '../constants/orca-sonar';
import {
  dismissSonarReminderSchema,
  markSonarContentReadSchema,
  updateSonarPreferenceSchema,
} from '../schemas/orca-sonar-schema';
import {
  dismissSonarReminderBySession,
  getOrcaSonarWorkspaceBySession,
  markSonarContentReadBySession,
  updateSonarPreferenceBySession,
  type SonarRequestAuditMeta,
} from '../server/orca-sonar-service';
import type {
  LoadOrcaSonarWorkspaceResult,
  RecordSonarInteractionResult,
  UpdateSonarPreferenceResult,
} from '../types/orca-sonar';

async function readActionAuditMeta(): Promise<SonarRequestAuditMeta> {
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

/**
 * Memuat ulang ruang kerja Orca Sonar berbasis sesi JWT aktif (tombol "Coba Lagi" A6).
 */
export async function reloadOrcaSonarWorkspaceAction(
  requestedSlug?: string | null
): Promise<LoadOrcaSonarWorkspaceResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  const auditMeta = await readActionAuditMeta();
  return getOrcaSonarWorkspaceBySession(session.user, {
    requestedSlug: requestedSlug ?? null,
    auditMeta,
  });
}

/**
 * Menandai materi edukasi Orca Sonar telah dibaca oleh pengguna (`status: 'READ'`).
 */
export async function markSonarContentReadAction(
  payload: unknown
): Promise<RecordSonarInteractionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  const parsed = markSonarContentReadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Permintaan penandaan status baca tidak valid.',
    };
  }

  const auditMeta = await readActionAuditMeta();
  const result = await markSonarContentReadBySession(
    session.user,
    parsed.data,
    auditMeta
  );

  if (result.ok) {
    revalidatePath(ORCA_SONAR_PATH);
    revalidatePath(EMPLOYEE_DASHBOARD_PATH);
  }

  return result;
}

/**
 * Menutup/mengabaikan pengingat perilaku netral Orca Sonar (`status: 'DISMISSED'`)
 * tanpa menghalangi transaksi/instruksi yang valid (AC-3 & A4).
 */
export async function dismissSonarReminderAction(
  payload: unknown
): Promise<RecordSonarInteractionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  const parsed = dismissSonarReminderSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Permintaan penutupan pengingat tidak valid.',
    };
  }

  const auditMeta = await readActionAuditMeta();
  const result = await dismissSonarReminderBySession(
    session.user,
    parsed.data,
    auditMeta
  );

  if (result.ok) {
    revalidatePath(ORCA_SONAR_PATH);
    revalidatePath(EMPLOYEE_DASHBOARD_PATH);
  }

  return result;
}

/**
 * Menyimpan preferensi pengingat perilaku non-esensial Orca Sonar (AC-4 & A3).
 */
export async function updateSonarReminderPreferenceAction(
  payload: unknown
): Promise<UpdateSonarPreferenceResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  const parsed = updateSonarPreferenceSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: C.preferenceSaveError,
    };
  }

  const auditMeta = await readActionAuditMeta();
  const result = await updateSonarPreferenceBySession(
    session.user,
    parsed.data,
    auditMeta
  );

  if (result.ok) {
    revalidatePath(ORCA_SONAR_PATH);
    revalidatePath(EMPLOYEE_DASHBOARD_PATH);
  }

  return result;
}
