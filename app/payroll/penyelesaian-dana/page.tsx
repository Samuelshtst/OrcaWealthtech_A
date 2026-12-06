import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { PayrollSettlementView } from '@/modules/program';
import { getPayrollSettlementWorkspaceBySession } from '@/modules/program/server/payroll-settlement-service';

export const metadata: Metadata = {
  title: 'Penyelesaian Dana Payroll (PB-33) | Orca Wealthtech',
  description:
    'Penyaluran dana batch payroll ke mitra investasi, konfirmasi penerimaan dana, alokasi unit portofolio, dan bukti penyelesaian di Orca Wealthtech.',
};

interface PayrollSettlementPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Penyaluran dan Penyelesaian Dana Payroll (PB-33: /payroll/penyelesaian-dana).
 * Khusus admin perusahaan aktif & petugas integrasi berwenang (`company_integration_accesses`).
 */
export default async function PayrollSettlementPage({
  searchParams,
}: PayrollSettlementPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const requestedCompanyId =
    readSingleParam(searchParams?.companyId) ??
    readSingleParam(searchParams?.orgId);
  const batchId = readSingleParam(searchParams?.batchId);

  const result = await getPayrollSettlementWorkspaceBySession(session.user, {
    requestedCompanyId,
    batchId,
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

  return (
    <PayrollSettlementView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
