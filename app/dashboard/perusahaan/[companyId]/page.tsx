import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  COMPANY_DASHBOARD_COPY,
  COMPANY_DASHBOARD_PATH,
  CompanyDashboardView,
  hasForbiddenIndividualDataRequest,
} from '@/modules/dashboard';
import { getCompanyDashboardBySession } from '@/modules/dashboard/server/company-dashboard-service';

export const metadata: Metadata = {
  title: 'Dashboard Perusahaan | Orca Wealthtech',
  description: 'Perlindungan batas kewenangan organisasi Dashboard Perusahaan Orca Wealthtech.',
};

interface PerusahaanDashboardByCompanyIdProps {
  params: {
    companyId: string;
  };
  searchParams?: Record<string, string | string[] | undefined>;
}

/**
 * Thin route pelindung akses lintas organisasi berbasis path (EF-03 / AC-1).
 * Server memvalidasi kewenangan admin atas `params.companyId` secara independen
 * dan menolak akses ke organisasi lain tanpa pernah mengembalikan data organisasi target.
 */
export default async function PerusahaanDashboardByCompanyIdPage({
  params,
  searchParams,
}: PerusahaanDashboardByCompanyIdProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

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

  const attemptedIndividualAccess = hasForbiddenIndividualDataRequest(searchParams);
  const result = await getCompanyDashboardBySession(session.user, {
    requestedCompanyId: params.companyId,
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

  if (!attemptedIndividualAccess) {
    redirect(COMPANY_DASHBOARD_PATH);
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
