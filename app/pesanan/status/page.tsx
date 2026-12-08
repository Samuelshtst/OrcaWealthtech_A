import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { OrderProcessingView } from '@/modules/payment';
import { getOrderProcessingWorkspaceBySession } from '@/modules/payment/server/order-processing-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Status Pemrosesan Investasi | Orca Wealthtech',
  description:
    'Pantau status pemrosesan pesanan investasi, konfirmasi settlement mitra, dan alokasi unit RDPU (PB-31).',
};

interface PesananStatusPageProps {
  searchParams?: {
    orderId?: string;
  };
}

/** Rute tipis PB-31 (/pesanan/status) terproteksi sesi JWT. */
export default async function PesananStatusPage({ searchParams }: PesananStatusPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const initialState = await getOrderProcessingWorkspaceBySession(session, {
    orderId: searchParams?.orderId ?? null,
  });

  return <OrderProcessingView initialState={initialState} />;
}
