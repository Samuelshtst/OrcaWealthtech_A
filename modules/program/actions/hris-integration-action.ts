'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  HRIS_COPY as C,
  HRIS_INTEGRATION_PATH,
} from '../constants/hris-integration';
import { hrisIntegrationQuerySchema } from '../schemas/hris-integration-schema';
import {
  disconnectHrisIntegrationBySession,
  getHrisIntegrationsBySession,
  retestHrisConnectionBySession,
  runHrisSandboxSyncBySession,
  saveAndTestHrisIntegrationBySession,
} from '../server/hris-integration-service';
import type {
  DisconnectHrisIntegrationResult,
  LoadHrisIntegrationsResult,
  RetestHrisConnectionResult,
  RunHrisSandboxSyncResult,
  SaveAndTestHrisIntegrationResult,
} from '../types/hris-integration';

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

function revalidateIntegrationRoutes() {
  try {
    revalidatePath(HRIS_INTEGRATION_PATH);
  } catch {
    // Aman diabaikan bila dipanggil dari skrip uji di luar request Next.js.
  }
}

/**
 * 1. Mengambil daftar konfigurasi HRIS/Payroll Mode Sandbox & riwayat uji perusahaan.
 */
export async function loadHrisIntegrationsAction(
  payload?: unknown
): Promise<LoadHrisIntegrationsResult> {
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
    const parsed = hrisIntegrationQuerySchema.safeParse(payload);
    if (parsed.success) {
      requestedCompanyId = parsed.data.companyId ?? parsed.data.orgId;
    }
  }

  return getHrisIntegrationsBySession(session.user, {
    requestedCompanyId,
  });
}

/**
 * 2. Menyimpan/memperbarui konfigurasi konektor sandbox dan langsung menjalankan uji koneksi.
 */
export async function saveAndTestHrisIntegrationAction(
  payload: unknown
): Promise<SaveAndTestHrisIntegrationResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await saveAndTestHrisIntegrationBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateIntegrationRoutes();
  }
  return result;
}

/**
 * 3. Menjalankan uji ulang koneksi pada konfigurasi sandbox yang sudah tersimpan.
 */
export async function retestHrisConnectionAction(
  payload: unknown
): Promise<RetestHrisConnectionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await retestHrisConnectionBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateIntegrationRoutes();
  }
  return result;
}

/**
 * 4. Menjalankan sinkronisasi uji data karyawan dummy dalam Mode Sandbox.
 */
export async function runHrisSandboxSyncAction(
  payload: unknown
): Promise<RunHrisSandboxSyncResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await runHrisSandboxSyncBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateIntegrationRoutes();
  }
  return result;
}

/**
 * 5. Memutuskan koneksi HRIS/Payroll Mode Sandbox.
 */
export async function disconnectHrisIntegrationAction(
  payload: unknown
): Promise<DisconnectHrisIntegrationResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01SessionExpired,
    };
  }

  const requestMeta = await readRequestMetadata();
  const result = await disconnectHrisIntegrationBySession(
    session.user,
    payload,
    requestMeta
  );

  if (result.ok) {
    revalidateIntegrationRoutes();
  }
  return result;
}
