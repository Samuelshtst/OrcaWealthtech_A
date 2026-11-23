import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  EMPLOYEE_DASHBOARD_COPY,
  EmployeeDashboardView,
} from '@/modules/dashboard';
import { getEmployeeDashboardBySession } from '@/modules/dashboard/server/employee-dashboard-service';

export const metadata: Metadata = {
  title: 'Dashboard Karyawan | Orca Wealthtech',
  description:
    'Pantau status keanggotaan program perusahaan, ringkasan kontribusi, dan pintasan fitur finansial Anda.',
};

interface KaryawanDashboardPageProps {
  searchParams?: {
    userId?: string | string[];
    employeeId?: string | string[];
  };
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Dashboard Karyawan (PB-10: /dashboard/karyawan).
 * Memverifikasi sesi JWT di server, memastikan peran hanya `employee`,
 * mencegah akses data karyawan lain, lalu mendelegasikan tampilan ke modules/dashboard.
 */
export default async function KaryawanDashboardPage({
  searchParams,
}: KaryawanDashboardPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  // EF-02: Pastikan hanya user ber-role karyawan (accountType === 'employee') yang dapat mengakses data.
  if (session.user.accountType !== 'employee') {
    const target = DASHBOARD_ROUTES[session.user.accountType];
    return (
      <EmployeeDashboardView
        initialState={{
          kind: 'role_mismatch',
          sessionUser: session.user,
          redirectPath: target.path,
          targetLabel: target.label,
          message: EMPLOYEE_DASHBOARD_COPY.ef02Message,
        }}
      />
    );
  }

  const requestedUserId =
    readSingleParam(searchParams?.userId) ?? readSingleParam(searchParams?.employeeId);

  const result = await getEmployeeDashboardBySession(session.user, {
    requestedUserId,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'ROLE_MISMATCH') {
      return (
        <EmployeeDashboardView
          initialState={{
            kind: 'role_mismatch',
            sessionUser: session.user,
            redirectPath: result.redirectPath,
            targetLabel: result.targetLabel,
            message: result.message,
          }}
        />
      );
    }
    if (result.code === 'FORBIDDEN') {
      return (
        <EmployeeDashboardView
          initialState={{
            kind: 'forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }

    return (
      <EmployeeDashboardView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <EmployeeDashboardView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
