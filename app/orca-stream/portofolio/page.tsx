import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { PortfolioView } from '@/modules/investment';
import { getPortfolioSummaryBySession } from '@/modules/investment/server/portfolio-service';

export const metadata: Metadata = {
  title: 'Ringkasan Portofolio — Orca Stream | Orca Wealthtech',
  description:
    'Pantau total modal disetor, estimasi nilai pasar terkini, imbal hasil, dan komposisi alokasi produk RDPU Anda.',
};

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
 * Thin route PB-20: Ringkasan Portofolio (/orca-stream/portofolio).
 * Memverifikasi sesi JWT dan hak akses peserta di server,
 * lalu mendelegasikan seluruh tampilan dan interaksi ke modules/investment.
 */
export default async function PortfolioPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const auditMeta = await readRequestMetadata();
  const result = await getPortfolioSummaryBySession(session.user, { auditMeta });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'INACTIVE_ACCOUNT') {
      return (
        <PortfolioView
          initialState={{
            kind: 'inactive_account',
            sessionUser: session.user,
            message: result.message,
            actionHref: result.actionHref ?? PROFILE_PATH,
            actionLabel: result.actionLabel ?? 'Lihat Profil Saya',
          }}
        />
      );
    }

    if (result.code === 'ROLE_NOT_ALLOWED') {
      return (
        <PortfolioView
          initialState={{
            kind: 'forbidden',
            sessionUser: session.user,
            message: result.message,
            reasonDetail: result.reasonDetail,
            actionHref: result.actionHref ?? '/dashboard/perusahaan',
            actionLabel: result.actionLabel ?? 'Kembali ke Dashboard Perusahaan',
          }}
        />
      );
    }

    if (result.code === 'ACCESS_NOT_VALIDATED') {
      return (
        <PortfolioView
          initialState={{
            kind: 'access_not_validated',
            sessionUser: session.user,
            message: result.message,
            reasonDetail: result.reasonDetail,
            actionHref: result.actionHref ?? PROFILE_PATH,
            actionLabel: result.actionLabel ?? 'Lihat Profil Saya',
          }}
        />
      );
    }

    if (result.code === 'OWNER_MISMATCH') {
      return (
        <PortfolioView
          initialState={{
            kind: 'owner_mismatch',
            sessionUser: session.user,
            message: result.message,
            actionHref: result.actionHref ?? PROFILE_PATH,
            actionLabel: result.actionLabel ?? 'Kembali ke Dashboard',
          }}
        />
      );
    }

    if (result.code === 'STALE_EXPIRED') {
      return (
        <PortfolioView
          initialState={{
            kind: 'stale_expired',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }

    return (
      <PortfolioView
        initialState={{
          kind: 'unavailable',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <PortfolioView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
