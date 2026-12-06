import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { PayrollCycleView } from '@/modules/program';
import { getPayrollCycleWorkspaceBySession } from '@/modules/program/server/payroll-cycle-service';

export const metadata: Metadata = {
  title: 'Siklus Payroll Simulasi (PB-32) | Orca Wealthtech',
  description:
    'Agregasi instruksi investasi berkala aktif, validasi kontribusi peserta, dan eksekusi batch siklus payroll mode sandbox di Orca Wealthtech.',
};

interface PayrollSiklusPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Pemrosesan Siklus Investasi Payroll (PB-32: /payroll/siklus).
 * Khusus admin perusahaan aktif & petugas integrasi berwenang (`company_integration_accesses`).
 */
export default async function PayrollSiklusPage({
  searchParams,
}: PayrollSiklusPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const requestedCompanyId =
    readSingleParam(searchParams?.companyId) ??
    readSingleParam(searchParams?.orgId);
  const period = readSingleParam(searchParams?.period);

  const result = await getPayrollCycleWorkspaceBySession(session.user, {
    requestedCompanyId,
    period,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'FORBIDDEN_NO_PERMISSION') {
      return (
        <PayrollCycleView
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
        <PayrollCycleView
          initialState={{
            kind: 'cross_org_forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }
    return (
      <PayrollCycleView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <PayrollCycleView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
