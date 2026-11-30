'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import { NOTIFICATION_COPY as C, NOTIFICATIONS_PATH } from '../constants/notification';
import {
  getNotificationsQuerySchema,
  markAllNotificationsReadSchema,
  markNotificationReadSchema,
  openNotificationDetailSchema,
  updateNotificationPreferenceSchema,
} from '../schemas/notification-schema';
import {
  getNotificationsBySession,
  getUnreadNotificationCountBySession,
  markAllNotificationsAsReadBySession,
  markNotificationAsReadBySession,
  openNotificationDetailBySession,
  updateNotificationPreferenceBySession,
  type NotificationAuditMeta,
} from '../server/notification-service';
import type {
  GetNotificationsActionResult,
  GetUnreadCountActionResult,
  MarkAllNotificationsReadActionResult,
  MarkNotificationReadActionResult,
  OpenNotificationDetailActionResult,
  UpdateNotificationPreferenceActionResult,
} from '../types/notification';

async function readActionAuditMeta(): Promise<NotificationAuditMeta> {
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
 * Mengambil daftar notifikasi pengguna login dengan dukungan filter tab baca & kategori.
 */
export async function getNotificationsAction(
  payload?: unknown
): Promise<GetNotificationsActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  const parsed = getNotificationsQuerySchema.safeParse(payload ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Parameter filter notifikasi tidak valid.',
    };
  }

  return getNotificationsBySession(session.user, parsed.data);
}

/**
 * Menghitung jumlah notifikasi belum dibaca (unread count) milik pengguna login.
 */
export async function getUnreadNotificationCountAction(): Promise<GetUnreadCountActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  return getUnreadNotificationCountBySession(session.user);
}

/**
 * Menandai satu notifikasi sebagai sudah dibaca.
 */
export async function markNotificationAsReadAction(
  payload: unknown
): Promise<MarkNotificationReadActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  const parsed = markNotificationReadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'ID notifikasi tidak valid.',
    };
  }

  const auditMeta = await readActionAuditMeta();
  const result = await markNotificationAsReadBySession(
    session.user,
    parsed.data.notificationId,
    auditMeta
  );

  if (result.ok) {
    revalidatePath(NOTIFICATIONS_PATH);
  }

  return result;
}

/**
 * Menandai semua notifikasi belum dibaca (seluruhnya atau pada kategori tertentu) sebagai sudah dibaca.
 */
export async function markAllNotificationsAsReadAction(
  payload?: unknown
): Promise<MarkAllNotificationsReadActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  const parsed = markAllNotificationsReadSchema.safeParse(payload ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Parameter penandaan notifikasi tidak valid.',
    };
  }

  const result = await markAllNotificationsAsReadBySession(
    session.user,
    parsed.data.category
  );

  if (result.ok) {
    revalidatePath(NOTIFICATIONS_PATH);
  }

  return result;
}

/**
 * Memvalidasi akses detail notifikasi, menandai sudah dibaca, dan mengembalikan rute tujuan aman.
 */
export async function openNotificationDetailAction(
  payload: unknown
): Promise<OpenNotificationDetailActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  const parsed = openNotificationDetailSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'ID notifikasi tidak valid.',
    };
  }

  const auditMeta = await readActionAuditMeta();
  const result = await openNotificationDetailBySession(
    session.user,
    parsed.data.notificationId,
    auditMeta
  );

  if (result.ok) {
    revalidatePath(NOTIFICATIONS_PATH);
  }

  return result;
}

/**
 * Memperbarui preferensi notifikasi non-esensial milik pengguna login (AC-3 / A5).
 */
export async function updateNotificationPreferenceAction(
  payload: unknown
): Promise<UpdateNotificationPreferenceActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.sessionExpiredMessage,
    };
  }

  const parsed = updateNotificationPreferenceSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Format preferensi notifikasi tidak valid.',
    };
  }

  const auditMeta = await readActionAuditMeta();
  const result = await updateNotificationPreferenceBySession(
    session.user,
    parsed.data,
    auditMeta
  );

  if (result.ok) {
    revalidatePath(NOTIFICATIONS_PATH);
  }

  return result;
}
