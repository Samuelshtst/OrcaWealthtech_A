import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { OrderProcessingView } from '@/modules/payment';
import { getOrderProcessingWorkspaceBySession } from '@/modules/payment/server/order-processing-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Detail Status Pemrosesan Investasi | Orca Wealthtech',
  description:
    'Detail tahapan pemrosesan pesanan investasi, simulasi settlement mitra, dan alokasi unit RDPU (PB-31).',
};

interface PesananStatusDetailPageProps {
  params: {
    orderId: string;
  };
}

/** Rute tipis PB-31 (/pesanan/status/[orderId]) terproteksi sesi JWT. */
export default async function PesananStatusDetailPage({ params }: PesananStatusDetailPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const initialState = await getOrderProcessingWorkspaceBySession(session, {
    orderId: params.orderId,
  });

  return <OrderProcessingView initialState={initialState} />;
}
