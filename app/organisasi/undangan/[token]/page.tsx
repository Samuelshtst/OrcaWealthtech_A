import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { OrganizationInvitationAcceptView } from '@/modules/dashboard';
import { inspectCompanyAdminInvitationByToken } from '@/modules/dashboard/server/organization-management-service';

export const metadata: Metadata = {
  title: 'Undangan Admin Perusahaan | Orca Wealthtech',
  description: 'Terima undangan kewenangan admin perusahaan di Orca Wealthtech.',
};

interface OrganisasiInvitationPageProps {
  params: {
    token: string;
  };
}

/**
 * Thin route penerimaan undangan admin perusahaan (`/organisasi/undangan/[token]`).
 * Memvalidasi sesi aktif dan status/masa berlaku undangan (EF-03) di server.
 */
export default async function OrganisasiInvitationPage({
  params,
}: OrganisasiInvitationPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const inspection = await inspectCompanyAdminInvitationByToken(
    session.user,
    params.token
  );

  return (
    <OrganizationInvitationAcceptView
      sessionUser={session.user}
      token={params.token}
      inspection={inspection}
    />
  );
}
