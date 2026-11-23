import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  COMPANY_DASHBOARD_COPY,
  CompanyDashboardView,
  hasForbiddenIndividualDataRequest,
} from '@/modules/dashboard';
import { getCompanyDashboardBySession } from '@/modules/dashboard/server/company-dashboard-service';

export const metadata: Metadata = {
  title: 'Dashboard Perusahaan | Orca Wealthtech',
  description:
    'Pantau operasional program dan ringkasan partisipasi karyawan secara agregat dengan perlindungan privasi.',
};

interface PerusahaanDashboardPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Dashboard Perusahaan (PB-11: /dashboard/perusahaan).
 * Memverifikasi sesi JWT di server, membatasi akses khusus peran `company_admin`
 * yang terverifikasi, mencegah akses lintas organisasi (EF-03) dan data investasi
 * individu (EF-02), lalu mendelegasikan tampilan penuh ke modules/dashboard.
 */
export default async function PerusahaanDashboardPage({
  searchParams,
}: PerusahaanDashboardPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  // AF-02: Pastikan hanya akun ber-role admin perusahaan (`company_admin`) yang dapat mengakses.
  if (session.user.accountType !== 'company_admin') {
    const fallback = DASHBOARD_ROUTES[session.user.accountType];
    return (
      <CompanyDashboardView
        initialState={{
          kind: 'unauthorized_org',
          sessionUser: session.user,
          message: COMPANY_DASHBOARD_COPY.af02Message,
          fallbackPath: fallback.path,
          fallbackLabel: fallback.label,
        }}
      />
    );
  }

  const requestedCompanyId =
    readSingleParam(searchParams?.companyId) ?? readSingleParam(searchParams?.orgId);
  const attemptedIndividualAccess = hasForbiddenIndividualDataRequest(searchParams);

  const result = await getCompanyDashboardBySession(session.user, {
    requestedCompanyId,
    attemptedIndividualAccess,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'UNAUTHORIZED_ORG') {
      return (
        <CompanyDashboardView
          initialState={{
            kind: 'unauthorized_org',
            sessionUser: session.user,
            message: result.message,
            fallbackPath: result.fallbackPath,
            fallbackLabel: result.fallbackLabel,
          }}
        />
      );
    }
    if (result.code === 'FORBIDDEN_CROSS_ORG') {
      return (
        <CompanyDashboardView
          initialState={{
            kind: 'cross_org_forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }

    return (
      <CompanyDashboardView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <CompanyDashboardView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
