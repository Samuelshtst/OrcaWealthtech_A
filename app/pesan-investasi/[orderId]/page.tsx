import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { InvestmentOrderView } from '@/modules/investment';
import { getInvestmentOrderWorkspaceBySession } from '@/modules/investment/server/investment-order-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Detail Pesanan Investasi | Orca Wealthtech',
  description: 'Ringkasan detail pesanan pembelian produk RDPU dan lanjutan pembayaran PB-30.',
};

interface PesanInvestasiDetailPageProps {
  params: {
    orderId: string;
  };
}

/** Rute tipis PB-29 (/pesan-investasi/[orderId]) terproteksi kepemilikan lintas pengguna. */
export default async function PesanInvestasiDetailPage({
  params,
}: PesanInvestasiDetailPageProps) {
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
    orderId: params.orderId,
    meta,
  });

  return <InvestmentOrderView initialState={initialState} />;
}
