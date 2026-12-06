import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { PAYROLL_CYCLE_PATH, PayrollCycleView } from '@/modules/program';
import { getPayrollCycleWorkspaceBySession } from '@/modules/program/server/payroll-cycle-service';

export const metadata: Metadata = {
  title: 'Siklus Payroll Simulasi (PB-32) | Orca Wealthtech',
  description:
    'Perlindungan batas kewenangan organisasi untuk pemrosesan siklus investasi payroll Orca Wealthtech.',
};

interface PayrollSiklusByCompanyProps {
  params: { companyId: string };
}

export default async function PayrollSiklusByCompanyPage({
  params,
}: PayrollSiklusByCompanyProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const result = await getPayrollCycleWorkspaceBySession(session.user, {
    requestedCompanyId: params.companyId,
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

  if (result.data.organizations.length <= 1) {
    redirect(PAYROLL_CYCLE_PATH);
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
