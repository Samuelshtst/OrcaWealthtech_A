'use server';

import { karyawanVerificationSchema } from '../schemas/karyawan-schema';
import { linkEmployeeToCompany } from '../server/link-employee-company';
import type { KaryawanVerificationResult } from '../types/karyawan';

export async function verifyAndLinkKaryawanAction(
  payload: unknown
): Promise<KaryawanVerificationResult> {
  const parsed = karyawanVerificationSchema.safeParse(payload);
  if (!parsed.success) {
    const issues = parsed.error.issues;
    const fieldErrors: Record<string, string> = {};
    for (const issue of issues) {
      const field = issue.path[0] ? String(issue.path[0]) : 'value';
      fieldErrors[field] = issue.message;
    }
    return {
      ok: false,
      code: 'VALIDATION',
      message: issues[0]?.message ?? 'Validasi input gagal.',
      fieldErrors,
    };
  }

  return linkEmployeeToCompany(parsed.data);
}
