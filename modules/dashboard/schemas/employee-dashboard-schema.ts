import { z } from 'zod';
import { DASHBOARD_SHORTCUT_KEYS } from '../constants/employee-dashboard';

/** Validasi input pengecekan hak akses pintasan dashboard karyawan (uf10 langkah 11-12). */
export const employeeShortcutCheckSchema = z.object({
  shortcutKey: z.enum(DASHBOARD_SHORTCUT_KEYS),
});

export type EmployeeShortcutCheckInput = z.infer<typeof employeeShortcutCheckSchema>;
