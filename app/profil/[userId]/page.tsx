import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProfileSettingsView } from '@/modules/auth';
import { PROFILE_MESSAGES, PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';

export const metadata: Metadata = {
  title: 'Profil Saya | Orca Wealthtech',
  description: 'Perlindungan akses profil akun Orca Wealthtech.',
};

interface ProfilByIdPageProps {
  params: {
    userId: string;
  };
}

export default async function ProfilByIdPage({ params }: ProfilByIdPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  if (params.userId === session.user.id) {
    redirect(PROFILE_PATH);
  }

  // AC-4 / EF-04: Tolak akses profil orang lain tanpa mengambil data profil target.
  return (
    <ProfileSettingsView
      initialState={{
        kind: 'forbidden',
        sessionUser: session.user,
        message: PROFILE_MESSAGES.accessDeniedMessage,
      }}
    />
  );
}
