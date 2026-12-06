import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { InvestorAccountView } from '@/modules/investment';
import { getInvestorAccountWorkspaceBySession } from '@/modules/investment/server/investor-account-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Akun Investor | Orca Wealthtech',
  description:
    'Buka akun investor baru atau kaitkan akun investor/SID eksisting melalui mitra berwenang di Orca Wealthtech.',
};

interface AkunInvestorPageProps {
  searchParams?: {
    id?: string;
    partnerId?: string;
  };
}

/** Rute tipis PB-28 (/akun-investor) terproteksi sesi JWT: delegasi penuh ke modules/investment/. */
export default async function AkunInvestorPage({ searchParams }: AkunInvestorPageProps) {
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
    targetAccountId: searchParams?.id ?? null,
    preferredPartnerId: searchParams?.partnerId ?? null,
    meta,
  });

  return <InvestorAccountView initialState={initialState} />;
}
