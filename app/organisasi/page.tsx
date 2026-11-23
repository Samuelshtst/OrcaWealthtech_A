import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { ORGANIZATION_COPY, OrganizationSettingsView } from '@/modules/dashboard';
import { getOrganizationSettingsBySession } from '@/modules/dashboard/server/organization-management-service';

export const metadata: Metadata = {
  title: 'Pengaturan Organisasi | Orca Wealthtech',
  description:
    'Kelola profil organisasi dan tetapkan admin perusahaan yang berwenang di Orca Wealthtech.',
};

interface OrganisasiPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Pengaturan Organisasi (PB-12: /organisasi).
 * Memverifikasi sesi JWT, membatasi akses khusus admin perusahaan aktif (AF-02),
 * memeriksa cakupan organisasi (AF-03), dan mendelegasikan tampilan penuh ke modules/dashboard.
 */
export default async function OrganisasiPage({ searchParams }: OrganisasiPageProps) {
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

  const requestedCompanyId =
    readSingleParam(searchParams?.companyId) ?? readSingleParam(searchParams?.orgId);

  const result = await getOrganizationSettingsBySession(session.user, {
    requestedCompanyId,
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

  return (
    <OrganizationSettingsView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
