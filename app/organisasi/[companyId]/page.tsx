import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  ORGANIZATION_COPY,
  ORGANIZATION_SETTINGS_PATH,
  OrganizationSettingsView,
} from '@/modules/dashboard';
import { getOrganizationSettingsBySession } from '@/modules/dashboard/server/organization-management-service';

export const metadata: Metadata = {
  title: 'Pengaturan Organisasi | Orca Wealthtech',
  description: 'Perlindungan batas kewenangan Pengaturan Organisasi Orca Wealthtech.',
};

interface OrganisasiByCompanyIdPageProps {
  params: {
    companyId: string;
  };
}

/**
 * Thin route pelindung akses lintas organisasi berbasis path (AF-03 / AC-1).
 */
export default async function OrganisasiByCompanyIdPage({
  params,
}: OrganisasiByCompanyIdPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  if (session.user.accountType !== 'company_admin') {
    const fallback = DASHBOARD_ROUTES[session.user.accountType];
    return (
      <OrganizationSettingsView
        initialState={{
          kind: 'non_admin',
          sessionUser: session.user,
          message: ORGANIZATION_COPY.af02NonAdminForbidden,
          fallbackPath: fallback.path,
          fallbackLabel: fallback.label,
        }}
      />
    );
  }

  const result = await getOrganizationSettingsBySession(session.user, {
    requestedCompanyId: params.companyId,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'FORBIDDEN_NON_ADMIN') {
      return (
        <OrganizationSettingsView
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
        <OrganizationSettingsView
          initialState={{
            kind: 'cross_org_forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }
    return (
      <OrganizationSettingsView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  if (result.data.organizations.length <= 1) {
    redirect(ORGANIZATION_SETTINGS_PATH);
  }

  return (
    <OrganizationSettingsView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
