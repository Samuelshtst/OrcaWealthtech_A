import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  EMPLOYEE_DASHBOARD_COPY,
  EMPLOYEE_DASHBOARD_PATH,
  EmployeeDashboardView,
} from '@/modules/dashboard';

export const metadata: Metadata = {
  title: 'Dashboard Karyawan | Orca Wealthtech',
  description: 'Perlindungan privasi akses Dashboard Karyawan Orca Wealthtech.',
};

interface KaryawanDashboardByUserIdProps {
  params: {
    userId: string;
  };
}

/**
 * Thin route pelindung akses lintas pengguna berbasis path (EF-03 / AC-4).
 * Tidak pernah mengambil data target apabila userId tidak sesuai dengan sesi aktif.
 */
export default async function KaryawanDashboardByUserIdPage({
  params,
}: KaryawanDashboardByUserIdProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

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

  if (params.userId === session.user.id) {
    redirect(EMPLOYEE_DASHBOARD_PATH);
  }

  return (
    <EmployeeDashboardView
      initialState={{
        kind: 'forbidden',
        sessionUser: session.user,
        message: EMPLOYEE_DASHBOARD_COPY.ef03Message,
      }}
    />
  );
}
