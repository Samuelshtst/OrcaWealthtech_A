import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { PARTICIPANT_COPY, ParticipantManagementView } from '@/modules/program';
import { getParticipantManagementBySession } from '@/modules/program/server/participant-management-service';

export const metadata: Metadata = {
  title: 'Undangan dan Peserta | Orca Wealthtech',
  description:
    'Kelola undangan karyawan dan pantau status peserta program manfaat perusahaan di Orca Wealthtech.',
};

interface PesertaPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Undangan dan Peserta Karyawan (PB-13: /peserta).
 * Memverifikasi sesi JWT (AF-01), membatasi akses khusus admin perusahaan aktif (AF-02),
 * memeriksa cakupan organisasi (EF-02), dan mendelegasikan tampilan penuh ke modules/program.
 */
export default async function PesertaPage({ searchParams }: PesertaPageProps) {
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

  const requestedCompanyId =
    readSingleParam(searchParams?.companyId) ?? readSingleParam(searchParams?.orgId);

  const result = await getParticipantManagementBySession(session.user, {
    requestedCompanyId,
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

  return (
    <ParticipantManagementView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
