'use server';

import { revalidatePath } from 'next/cache';
import { DASHBOARD_ROUTES } from '../constants/login';
import { PROFILE_MESSAGES as M, PROFILE_PATH } from '../constants/profile';
import {
  cancelEmailChangeSchema,
  profileUpdateSchema,
  toProfileFieldErrors,
} from '../schemas/profile-schema';
import {
  cancelPendingEmailChangeBySession,
  getUserProfileBySessionUser,
  updateUserProfileBySession,
} from '../server/profile-service';
import { getCurrentSession } from '../server/session';
import type {
  CancelEmailChangeResult,
  LoadProfileResult,
  UpdateProfileResult,
} from '../types/profile';

/**
 * Server Action untuk memuat (atau memuat ulang) profil pengguna yang sedang login.
 * Memverifikasi sesi di server dan menolak akses profil orang lain (EF-01, EF-04).
 */
export async function getProfileAction(
  targetUserId?: string
): Promise<LoadProfileResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: M.sessionExpiredMessage,
    };
  }

  return getUserProfileBySessionUser(session.user.id, targetUserId);
}

/**
 * Server Action untuk memperbarui profil pengguna yang sedang login (PB-09).
 * Selalu memvalidasi sesi, kepemilikan data, dan aturan validasi Zod di server.
 */
export async function updateProfileAction(
  payload: unknown
): Promise<UpdateProfileResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: M.sessionExpiredMessage,
    };
  }

  const parsed = profileUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors = toProfileFieldErrors(parsed.error);
    return {
      ok: false,
      code: 'VALIDATION',
      message: parsed.error.issues[0]?.message ?? M.required,
      fieldErrors,
    };
  }

  if (parsed.data.targetUserId && parsed.data.targetUserId !== session.user.id) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: M.accessDeniedMessage,
    };
  }

  const result = await updateUserProfileBySession(session.user.id, parsed.data);

  if (result.ok) {
    revalidatePath(PROFILE_PATH);
    revalidatePath(DASHBOARD_ROUTES[session.user.accountType].path);
  }

  return result;
}

/**
 * Server Action untuk membatalkan pengajuan perubahan email yang masih menunggu verifikasi.
 */
export async function cancelPendingEmailChangeAction(
  payload: unknown
): Promise<CancelEmailChangeResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: M.sessionExpiredMessage,
    };
  }

  const parsed = cancelEmailChangeSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION',
      message: M.required,
    };
  }

  const result = await cancelPendingEmailChangeBySession(
    session.user.id,
    parsed.data.requestId
  );

  if (result.ok) {
    revalidatePath(PROFILE_PATH);
  }

  return result;
}
