'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import { COMPANY_DASHBOARD_PATH } from '../constants/company-dashboard';
import {
  ORGANIZATION_COPY as C,
  ORGANIZATION_SETTINGS_PATH,
} from '../constants/organization-management';
import { organizationQuerySchema } from '../schemas/organization-management-schema';
import {
  acceptCompanyAdminInvitationBySession,
  assignCompanyAdminBySession,
  getOrganizationSettingsBySession,
  inviteCompanyAdminBySession,
  resendCompanyAdminInvitationBySession,
  revokeCompanyAdminBySession,
  revokeCompanyAdminInvitationBySession,
  updateOrganizationProfileBySession,
} from '../server/organization-management-service';
import type {
  AcceptAdminInvitationResult,
  AssignCompanyAdminResult,
  InviteCompanyAdminResult,
  LoadOrganizationSettingsResult,
  ResendAdminInvitationResult,
  RevokeAdminInvitationResult,
  RevokeCompanyAdminResult,
  UpdateOrganizationProfileResult,
} from '../types/organization-management';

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

function revalidateOrganizationRoutes() {
  try {
    revalidatePath(ORGANIZATION_SETTINGS_PATH);
    revalidatePath(COMPANY_DASHBOARD_PATH);
  } catch {
    // Aman diabaikan jika dipanggil di luar konteks request Next.js (misal skrip uji).
  }
}

/**
 * 1. Memuat data profil organisasi, daftar admin perusahaan, dan undangan admin
 * sesuai kewenangan admin sesi aktif (PB-12: AC-1, AF-01..AF-03).
 */
export async function loadOrganizationSettingsAction(
  payload?: unknown
): Promise<LoadOrganizationSettingsResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  let requestedCompanyId: string | undefined;
  if (payload && typeof payload === 'object') {
    const parsed = organizationQuerySchema.safeParse(payload);
    if (parsed.success) {
      requestedCompanyId = parsed.data.companyId ?? parsed.data.orgId;
    }
  }

  return getOrganizationSettingsBySession(session.user, {
    requestedCompanyId,
  });
}

/**
 * 2. Memperbarui field profil organisasi yang diizinkan dan mencatat aktivitas audit (PB-12: AC-2, AF-04, AF-05).
 */
export async function updateOrganizationProfileAction(
  payload: unknown
): Promise<UpdateOrganizationProfileResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await updateOrganizationProfileBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateOrganizationRoutes();
  }
  return result;
}

/**
 * 3. Mengundang admin perusahaan baru dengan masa berlaku (PB-12: AC-3, AF-06, EF-02).
 */
export async function inviteCompanyAdminAction(
  payload: unknown
): Promise<InviteCompanyAdminResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await inviteCompanyAdminBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateOrganizationRoutes();
  }
  return result;
}

/**
 * 4. Mengirim ulang undangan admin yang gagal terkirim atau kedaluwarsa (PB-12: EF-02, EF-03).
 */
export async function resendCompanyAdminInvitationAction(
  payload: unknown
): Promise<ResendAdminInvitationResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await resendCompanyAdminInvitationBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateOrganizationRoutes();
  }
  return result;
}

/**
 * 5. Membatalkan undangan admin yang masih menunggu.
 */
export async function revokeCompanyAdminInvitationAction(
  payload: unknown
): Promise<RevokeAdminInvitationResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await revokeCompanyAdminInvitationBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateOrganizationRoutes();
  }
  return result;
}

/**
 * 6. Menerima undangan admin perusahaan melalui token berbatas waktu (PB-12: EF-03).
 */
export async function acceptCompanyAdminInvitationAction(
  payload: unknown
): Promise<AcceptAdminInvitationResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await acceptCompanyAdminInvitationBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateOrganizationRoutes();
  }
  return result;
}

/**
 * 7. Menetapkan atau mengaktifkan kembali admin perusahaan yang berwenang secara langsung.
 */
export async function assignCompanyAdminAction(
  payload: unknown
): Promise<AssignCompanyAdminResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await assignCompanyAdminBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateOrganizationRoutes();
  }
  return result;
}

/**
 * 8. Mencabut kewenangan admin perusahaan dengan perlindungan admin aktif terakhir.
 */
export async function revokeCompanyAdminAction(
  payload: unknown
): Promise<RevokeCompanyAdminResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await revokeCompanyAdminBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateOrganizationRoutes();
  }
  return result;
}
