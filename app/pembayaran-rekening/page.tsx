import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { BankAccountView } from '@/modules/payment';
import { getBankAccountWorkspaceBySession } from '@/modules/payment/server/bank-account-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pembayaran & Rekening Bank Utama | Orca Wealthtech',
  description:
    'Pengelolaan metode pembayaran pesanan investasi dan rekening bank utama pencairan (PB-30).',
};

interface PembayaranRekeningPageProps {
  searchParams?: {
    orderId?: string;
    orderRef?: string;
    tab?: string;
  };
}

/** Rute tipis PB-30 (/pembayaran-rekening) terproteksi sesi JWT. */
export default async function PembayaranRekeningPage({
  searchParams,
}: PembayaranRekeningPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const initialState = await getBankAccountWorkspaceBySession(session, {
    orderId: searchParams?.orderId ?? null,
    orderRef: searchParams?.orderRef ?? null,
    tab: searchParams?.tab ?? null,
  });

  return <BankAccountView initialState={initialState} />;
}
