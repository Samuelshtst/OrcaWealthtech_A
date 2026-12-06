import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { PAYROLL_SETTLEMENT_PATH, PayrollSettlementView } from '@/modules/program';
import { getPayrollSettlementWorkspaceBySession } from '@/modules/program/server/payroll-settlement-service';

export const metadata: Metadata = {
  title: 'Penyelesaian Dana Payroll (PB-33) | Orca Wealthtech',
  description:
    'Perlindungan batas kewenangan organisasi untuk penyaluran dan penyelesaian dana payroll Orca Wealthtech.',
};

interface PayrollSettlementByCompanyProps {
  params: { companyId: string };
}

export default async function PayrollSettlementByCompanyPage({
  params,
}: PayrollSettlementByCompanyProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const result = await getPayrollSettlementWorkspaceBySession(session.user, {
    requestedCompanyId: params.companyId,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'FORBIDDEN_NO_PERMISSION') {
      return (
        <PayrollSettlementView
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
        <PayrollSettlementView
          initialState={{
            kind: 'cross_org_forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }
    return (
      <PayrollSettlementView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  if (result.data.organizations.length <= 1) {
    redirect(PAYROLL_SETTLEMENT_PATH);
  }

  return (
    <PayrollSettlementView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
