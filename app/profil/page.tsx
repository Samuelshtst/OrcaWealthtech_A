import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProfileSettingsView } from '@/modules/auth';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getUserProfileBySessionUser } from '@/modules/auth/server/profile-service';
import { getCurrentSession } from '@/modules/auth/server/session';

export const metadata: Metadata = {
  title: 'Profil Saya | Orca Wealthtech',
  description: 'Lihat dan perbarui informasi profil serta pengaturan akun Orca Wealthtech Anda.',
};

interface ProfilPageProps {
  searchParams?: {
    userId?: string | string[];
  };
}

export default async function ProfilPage({ searchParams }: ProfilPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const rawRequestedUserId = Array.isArray(searchParams?.userId)
    ? searchParams?.userId[0]
    : searchParams?.userId;

  const result = await getUserProfileBySessionUser(session.user.id, rawRequestedUserId);

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'FORBIDDEN') {
      return (
        <ProfileSettingsView
          initialState={{
            kind: 'forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }
    return (
      <ProfileSettingsView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <ProfileSettingsView
      initialState={{
        kind: 'ready',
        profile: result.profile,
      }}
    />
  );
}
