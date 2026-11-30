'use server';

import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import { ORCA_POD_COPY as C } from '../constants/orca-pod';
import {
  hasForbiddenOrcaPodDrilldownRequest,
  orcaPodQuerySchema,
  rejectOrcaPodDrilldownSchema,
} from '../schemas/orca-pod-schema';
import {
  getOrcaPodBySession,
  rejectOrcaPodDrilldownBySession,
  type OrcaPodAuditMeta,
} from '../server/orca-pod-service';
import type {
  LoadOrcaPodResult,
  RejectOrcaPodDrilldownResult,
} from '../types/orca-pod';

async function readActionAuditMeta(): Promise<OrcaPodAuditMeta> {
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
 * Memuat atau menyegarkan data agregat Orca Pod berbasis sesi JWT aktif
 * dengan filter periode, kelompok, dan masa kerja tervalidasi Zod.
 */
export async function loadOrcaPodAction(payload?: unknown): Promise<LoadOrcaPodResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.a1Message,
    };
  }

  const auditMeta = await readActionAuditMeta();
  const rawRecord =
    payload && typeof payload === 'object'
      ? (payload as Record<string, string | string[] | undefined>)
      : undefined;

  const attemptedIndividualDrilldown = hasForbiddenOrcaPodDrilldownRequest(rawRecord);
  const parsed = orcaPodQuerySchema.safeParse(payload ?? {});

  if (!parsed.success) {
    return getOrcaPodBySession(session.user, {
      attemptedIndividualDrilldown,
      auditMeta,
    });
  }

  return getOrcaPodBySession(session.user, {
    requestedCompanyId: parsed.data.companyId ?? parsed.data.orgId,
    periodKey: parsed.data.periodKey,
    cohort: parsed.data.cohort,
    tenureBand: parsed.data.tenureBand,
    attemptedIndividualDrilldown,
    auditMeta,
  });
}

/**
 * Alias eksplisit untuk aksi tombol "Muat Ulang Data" di antarmuka Orca Pod.
 */
export async function reloadOrcaPodAction(payload?: unknown): Promise<LoadOrcaPodResult> {
  return loadOrcaPodAction(payload);
}

/**
 * Menolak setiap permintaan drill-down identitas, saldo portofolio, atau detail transaksi individu
 * dan mencatat jejak penolakan ke tabel `audit_logs` (AC-3 / A7).
 */
export async function rejectOrcaPodDrilldownAction(
  payload?: unknown
): Promise<RejectOrcaPodDrilldownResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.a1Message,
    };
  }

  const auditMeta = await readActionAuditMeta();
  const parsed = rejectOrcaPodDrilldownSchema.safeParse(payload ?? {});

  return rejectOrcaPodDrilldownBySession(session.user, {
    companyId: parsed.success ? parsed.data.companyId : undefined,
    requestedTarget: parsed.success ? parsed.data.requestedTarget : 'individual_detail',
    auditMeta,
  });
}
