import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { InvestorAccountView } from '@/modules/investment';
import { getInvestorAccountWorkspaceBySession } from '@/modules/investment/server/investor-account-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Detail Akun Investor | Orca Wealthtech',
  description: 'Rincian status akun investor terproteksi kepemilikan di Orca Wealthtech.',
};

interface AkunInvestorDetailPageProps {
  params: {
    id: string;
  };
}

/** Rute tipis PB-28 (/akun-investor/[id]) dengan verifikasi kepemilikan lintas pengguna (AC-5). */
export default async function AkunInvestorDetailPage({ params }: AkunInvestorDetailPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const headerStore = headers();
  const forwarded = headerStore.get('x-forwarded-for')?.split(',')[0]?.trim();
  const meta = {
    ipAddress: forwarded || headerStore.get('x-real-ip')?.trim() || null,
    userAgent: headerStore.get('user-agent')?.trim() || null,
  };

  const initialState = await getInvestorAccountWorkspaceBySession(session, {
    targetAccountId: params.id,
    meta,
  });

  return <InvestorAccountView initialState={initialState} />;
}
