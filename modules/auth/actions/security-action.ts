'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { ACTIVITY_PATH, SECURITY_COPY as M, SECURITY_PATH } from '../constants/security';
import {
  activityLogQuerySchema,
  changePasswordSchema,
  privacySettingsSchema,
  toChangePasswordFieldErrors,
} from '../schemas/security-schema';
import { listActivityLogsBySession } from '../server/audit-log-service';
import {
  changePasswordBySession,
  updatePrivacySettingsBySession,
  type SecurityRequestMeta,
} from '../server/security-service';
import { getCurrentSession } from '../server/session';
import type {
  ChangePasswordResult,
  LoadActivityLogResult,
  UpdatePrivacyResult,
} from '../types/security';

function readRequestMeta(): SecurityRequestMeta {
  try {
    const headerStore = headers();
    const forwarded = headerStore.get('x-forwarded-for')?.split(',')[0]?.trim();
    return {
      ipAddress: forwarded || headerStore.get('x-real-ip')?.trim() || null,
      userAgent: headerStore.get('user-agent')?.trim() || null,
    };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/** Server Action ubah kata sandi (PB-25): sesi JWT → Zod → bcrypt verify → hash baru + audit. */
export async function changePasswordAction(payload: unknown): Promise<ChangePasswordResult> {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false, code: 'UNAUTHENTICATED', message: M.sessionExpiredMessage };
  }

  const parsed = changePasswordSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION',
      message: M.invalidChange,
      fieldErrors: toChangePasswordFieldErrors(parsed.error),
    };
  }

  const result = await changePasswordBySession(session, parsed.data, readRequestMeta());
  if (result.ok) {
    revalidatePath(SECURITY_PATH);
    revalidatePath(ACTIVITY_PATH);
  }
  return result;
}

/** Server Action preferensi privasi & berbagi data agregat. */
export async function updatePrivacySettingsAction(payload: unknown): Promise<UpdatePrivacyResult> {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false, code: 'UNAUTHENTICATED', message: M.sessionExpiredMessage };
  }

  const parsed = privacySettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', message: M.invalidChange };
  }

  const result = await updatePrivacySettingsBySession(session, parsed.data, readRequestMeta());
  if (result.ok && result.changed) {
    revalidatePath(SECURITY_PATH);
    revalidatePath(ACTIVITY_PATH);
  }
  return result;
}

/** Server Action memuat catatan aktivitas/audit sesuai hak akses (filter tab, jenis, periode, halaman). */
export async function loadActivityLogsAction(payload: unknown): Promise<LoadActivityLogResult> {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false, code: 'UNAUTHENTICATED', message: M.sessionExpiredMessage };
  }

  const parsed = activityLogQuerySchema.safeParse(
    payload && typeof payload === 'object' ? payload : {}
  );
  if (!parsed.success) {
    return { ok: false, code: 'VALIDATION', message: M.invalidChange };
  }

  return listActivityLogsBySession(session, parsed.data, readRequestMeta());
}
