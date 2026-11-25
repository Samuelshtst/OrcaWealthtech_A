import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { HRIS_INTEGRATION_PATH, HrisIntegrationView } from '@/modules/program';
import { getHrisIntegrationsBySession } from '@/modules/program/server/hris-integration-service';

export const metadata: Metadata = {
  title: 'Integrasi HRIS/Payroll (Mode Sandbox) | Orca Wealthtech',
  description:
    'Perlindungan batas kewenangan perusahaan untuk Integrasi HRIS/Payroll Mode Sandbox Orca Wealthtech.',
};

interface IntegrasiByCompanyIdPageProps {
  params: {
    companyId: string;
  };
}

/**
 * Thin route pelindung akses lintas perusahaan berbasis path (PB-14 EF-02).
 */
export default async function IntegrasiByCompanyIdPage({
  params,
}: IntegrasiByCompanyIdPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const result = await getHrisIntegrationsBySession(session.user, {
    requestedCompanyId: params.companyId,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'FORBIDDEN_NO_PERMISSION') {
      return (
        <HrisIntegrationView
          initialState={{
            kind: 'unauthorized_role',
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
        <HrisIntegrationView
          initialState={{
            kind: 'cross_org_forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }
    return (
      <HrisIntegrationView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  if (result.data.organizations.length <= 1) {
    redirect(HRIS_INTEGRATION_PATH);
  }

  return (
    <HrisIntegrationView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
