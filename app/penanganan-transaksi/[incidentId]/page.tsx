import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { ReconciliationView } from '@/modules/payment';
import { getReconciliationWorkspaceBySession } from '@/modules/payment/server/reconciliation-service';

export const metadata: Metadata = {
  title: 'Detail Penanganan Transaksi (PB-35) | Orca Wealthtech',
  description:
    'Rincian transaksi bermasalah, status permintaan refund, dan pemeriksaan rekonsiliasi di Orca Wealthtech.',
};

interface IncidentDetailPageProps {
  params: { incidentId: string };
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Detail Insiden Transaksi (PB-35: /penanganan-transaksi/[incidentId]).
 * Terproteksi sesi JWT dengan validasi kepemilikan / kewenangan organisasi server-side.
 */
export default async function IncidentDetailPage({
  params,
  searchParams,
}: IncidentDetailPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const requestedCompanyId =
    readSingleParam(searchParams?.companyId) ??
    readSingleParam(searchParams?.orgId);

  const result = await getReconciliationWorkspaceBySession(session.user, {
    requestedCompanyId,
    focusedIncidentId: decodeURIComponent(params.incidentId),
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (
      result.code === 'FORBIDDEN_ACCESS' ||
      result.code === 'FORBIDDEN_ORG_SCOPE' ||
      result.code === 'INCIDENT_NOT_FOUND'
    ) {
      return (
        <ReconciliationView
          initialState={{
            kind: 'forbidden',
            sessionUser: session.user,
            title:
              result.code === 'INCIDENT_NOT_FOUND'
                ? 'Transaksi Tidak Ditemukan'
                : 'Akses Dibatasi',
            message: result.message,
            fallbackPath: result.fallbackPath,
            fallbackLabel: result.fallbackLabel,
          }}
        />
      );
    }
    return (
      <ReconciliationView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <ReconciliationView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
