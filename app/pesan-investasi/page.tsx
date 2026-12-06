import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { InvestmentOrderView } from '@/modules/investment';
import { getInvestmentOrderWorkspaceBySession } from '@/modules/investment/server/investment-order-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Beli Reksa Dana (Pemesanan Produk) | Orca Wealthtech',
  description:
    'Buat pesanan pembelian langsung produk Reksa Dana Pasar Uang (RDPU) dengan refleksi Orca Sonar di Orca Wealthtech.',
};

interface PesanInvestasiPageProps {
  searchParams?: {
    produk?: string;
    orderId?: string;
  };
}

/** Rute tipis PB-29 (/pesan-investasi) terproteksi sesi JWT: delegasi penuh ke modules/investment/. */
export default async function PesanInvestasiPage({ searchParams }: PesanInvestasiPageProps) {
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

  const initialState = await getInvestmentOrderWorkspaceBySession(session, {
    orderId: searchParams?.orderId ?? null,
    preselectedProductSlug: searchParams?.produk ?? null,
    meta,
  });

  return <InvestmentOrderView initialState={initialState} />;
}
