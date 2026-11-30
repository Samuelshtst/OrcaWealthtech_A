'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentSession } from '@/modules/auth/server/session';
import { PORTFOLIO_COPY as C, PORTFOLIO_PATH } from '../constants/portfolio';
import { refreshPortfolioRequestSchema } from '../schemas/portfolio-schema';
import { getPortfolioSummaryBySession } from '../server/portfolio-service';
import type { LoadPortfolioResult } from '../types/portfolio';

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

/**
 * Server Action PB-20: Memuat ulang ringkasan portofolio milik sesi JWT aktif.
 */
export async function refreshPortfolioSummaryAction(
  rawInput?: { forceSync?: boolean } | null
): Promise<LoadPortfolioResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      message: C.af01Message,
    };
  }

  refreshPortfolioRequestSchema.safeParse(rawInput ?? {});

  const auditMeta = await readRequestMetadata();
  const result = await getPortfolioSummaryBySession(session.user, { auditMeta });

  if (result.ok) {
    try {
      revalidatePath(PORTFOLIO_PATH);
    } catch {
      // Aman diabaikan di luar request Next.js
    }
  }

  return result;
}
