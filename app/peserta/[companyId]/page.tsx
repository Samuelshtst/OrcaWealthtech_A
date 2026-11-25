import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  PARTICIPANT_COPY,
  PARTICIPANTS_PATH,
  ParticipantManagementView,
} from '@/modules/program';
import { getParticipantManagementBySession } from '@/modules/program/server/participant-management-service';

export const metadata: Metadata = {
  title: 'Undangan dan Peserta | Orca Wealthtech',
  description:
    'Perlindungan batas kewenangan organisasi untuk Undangan dan Peserta Orca Wealthtech.',
};

interface PesertaByCompanyIdPageProps {
  params: {
    companyId: string;
  };
}

/**
 * Thin route pelindung akses lintas organisasi berbasis path (PB-13 EF-02).
 */
export default async function PesertaByCompanyIdPage({
  params,
}: PesertaByCompanyIdPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  if (session.user.accountType !== 'company_admin') {
    const fallback = DASHBOARD_ROUTES[session.user.accountType];
    return (
      <ParticipantManagementView
        initialState={{
          kind: 'non_admin',
          sessionUser: session.user,
          message: PARTICIPANT_COPY.af02NonAdminForbidden,
          fallbackPath: fallback.path,
          fallbackLabel: fallback.label,
        }}
      />
    );
  }

  const result = await getParticipantManagementBySession(session.user, {
    requestedCompanyId: params.companyId,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'FORBIDDEN_NON_ADMIN') {
      return (
        <ParticipantManagementView
          initialState={{
            kind: 'non_admin',
            sessionUser: session.user,
            message: result.message,
            fallbackPath: result.fallbackPath,
            fallbackLabel: result.fallbackLabel,
          }}
        />
      );
    }
    if (result.code === 'FORBIDDEN_ORG_SCOPE') {
      return (
        <ParticipantManagementView
          initialState={{
            kind: 'cross_org_forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }
    return (
      <ParticipantManagementView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  if (result.data.organizations.length <= 1) {
    redirect(PARTICIPANTS_PATH);
  }

  return (
    <ParticipantManagementView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
