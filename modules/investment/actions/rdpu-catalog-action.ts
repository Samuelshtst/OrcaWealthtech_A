'use server';

import { getCurrentSession } from '@/modules/auth/server/session';
import { RDPU_COPY as C } from '../constants/rdpu-catalog';
import {
  getRdpuCatalogBySession,
  getRdpuProductDetailBySession,
} from '../server/rdpu-catalog-service';
import type {
  LoadRdpuCatalogResult,
  LoadRdpuProductDetailResult,
  RdpuCatalogFilter,
} from '../types/rdpu-catalog';

/**
 * Server Action memuat / memfilter katalog RDPU (PB-15) dengan verifikasi sesi JWT di server.
 */
export async function loadRdpuCatalogAction(
  filter?: RdpuCatalogFilter
): Promise<LoadRdpuCatalogResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  return getRdpuCatalogBySession(session.user, filter);
}

/**
 * Server Action memuat detail satu produk RDPU (PB-15) dengan verifikasi sesi JWT di server.
 */
export async function loadRdpuProductDetailAction(
  slug: string
): Promise<LoadRdpuProductDetailResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  return getRdpuProductDetailBySession(session.user, slug);
}
