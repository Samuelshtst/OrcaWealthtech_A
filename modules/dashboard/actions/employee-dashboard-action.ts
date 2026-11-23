'use server';

import { getCurrentSession } from '@/modules/auth/server/session';
import { EMPLOYEE_DASHBOARD_COPY as C } from '../constants/employee-dashboard';
import { employeeShortcutCheckSchema } from '../schemas/employee-dashboard-schema';
import {
  getEmployeeDashboardBySession,
  reloadEmployeeContributionBySession,
  verifyEmployeeShortcutAccess,
} from '../server/employee-dashboard-service';
import type {
  LoadEmployeeDashboardResult,
  ReloadContributionResult,
  ShortcutAccessResult,
} from '../types/employee-dashboard';

/**
 * Memuat ulang seluruh data Dashboard Karyawan berbasis sesi JWT aktif (EF-04 tombol "Coba Lagi").
 */
export async function reloadEmployeeDashboardAction(): Promise<LoadEmployeeDashboardResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.ef01Message,
    };
  }

  return getEmployeeDashboardBySession(session.user);
}

/**
 * Memuat ulang khusus ringkasan kontribusi tanpa mengganggu kartu lain (AF-04 tombol "Muat Ulang").
 */
export async function reloadContributionSummaryAction(): Promise<ReloadContributionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.ef01Message,
    };
  }

  return reloadEmployeeContributionBySession(session.user);
}

/**
 * Memeriksa hak akses fitur tujuan pintasan di sisi server sebelum navigasi (uf10 langkah 11-12).
 */
export async function checkEmployeeShortcutAccessAction(
  payload: unknown
): Promise<ShortcutAccessResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.ef01Message,
    };
  }

  const parsed = employeeShortcutCheckSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'INVALID_SHORTCUT',
      message: C.shortcutDeniedMessage,
    };
  }

  return verifyEmployeeShortcutAccess(session.user, parsed.data.shortcutKey);
}
