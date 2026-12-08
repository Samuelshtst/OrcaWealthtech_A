import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { RedemptionView } from '@/modules/payment';
import { getRedemptionWorkspaceBySession } from '@/modules/payment/server/redemption-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Status Penjualan Kembali | Orca Wealthtech',
  description:
    'Pantau status penjualan kembali (redemption) dan konfirmasi pencairan dana ke rekening bank utama Anda (PB-34).',
};

interface PenjualanKembaliDetailPageProps {
  params: {
    redemptionId: string;
  };
}

/** Rute tipis PB-34 (/portofolio/penjualan-kembali/[redemptionId]) terproteksi sesi JWT. */
export default async function PenjualanKembaliDetailPage({
  params,
}: PenjualanKembaliDetailPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const initialState = await getRedemptionWorkspaceBySession(session, {
    redemptionId: params.redemptionId,
  });

  return <RedemptionView initialState={initialState} />;
}
