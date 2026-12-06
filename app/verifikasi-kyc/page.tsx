import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { KycVerificationView } from '@/modules/auth';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getKycWorkspaceBySession } from '@/modules/auth/server/kyc-service';
import { getCurrentSession } from '@/modules/auth/server/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verifikasi Identitas (KYC) | Orca Wealthtech',
  description:
    'Lengkapi verifikasi identitas (KYC) melalui mitra berwenang untuk membuka kelayakan transaksi investasi Anda di Orca Wealthtech.',
};

/** Rute tipis PB-27 (/verifikasi-kyc) terproteksi sesi JWT: delegasi penuh ke modul modules/auth/. */
export default async function VerifikasiKycPage() {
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

  const initialState = await getKycWorkspaceBySession(session, meta);
  return <KycVerificationView initialState={initialState} />;
}
