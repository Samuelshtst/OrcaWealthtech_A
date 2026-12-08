import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { RedemptionView } from '@/modules/payment';
import { getRedemptionWorkspaceBySession } from '@/modules/payment/server/redemption-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Penjualan Kembali & Pencairan Investasi | Orca Wealthtech',
  description:
    'Ajukan penjualan kembali (redemption) unit RDPU menuju rekening bank utama terverifikasi Anda (PB-34).',
};

interface PenjualanKembaliPageProps {
  searchParams?: {
    productId?: string;
    redemptionId?: string;
  };
}

/** Rute tipis PB-34 (/portofolio/penjualan-kembali) terproteksi sesi JWT. */
export default async function PenjualanKembaliPage({
  searchParams,
}: PenjualanKembaliPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const initialState = await getRedemptionWorkspaceBySession(session, {
    productId: searchParams?.productId ?? null,
    redemptionId: searchParams?.redemptionId ?? null,
  });

  return <RedemptionView initialState={initialState} />;
}
