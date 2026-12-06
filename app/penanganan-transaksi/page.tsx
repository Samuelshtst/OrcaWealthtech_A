import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { ReconciliationView } from '@/modules/payment';
import { getReconciliationWorkspaceBySession } from '@/modules/payment/server/reconciliation-service';

export const metadata: Metadata = {
  title: 'Penanganan Transaksi Gagal & Rekonsiliasi (PB-35) | Orca Wealthtech',
  description:
    'Pantau transaksi gagal, kelola permintaan pembatalan/refund terpisah dari status investasi, dan jalankan rekonsiliasi transaksi di Orca Wealthtech.',
};

interface ReconciliationPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Penanganan Transaksi Gagal & Rekonsiliasi (PB-35: /penanganan-transaksi).
 * Terproteksi sesi JWT; memisahkan ruang lingkup pengguna vs admin operasional secara server-side.
 */
export default async function ReconciliationPage({
  searchParams,
}: ReconciliationPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const requestedCompanyId =
    readSingleParam(searchParams?.companyId) ??
    readSingleParam(searchParams?.orgId);
  const focusedIncidentId = readSingleParam(searchParams?.incidentId);

  const result = await getReconciliationWorkspaceBySession(session.user, {
    requestedCompanyId,
    focusedIncidentId,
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
            title: 'Akses Dibatasi',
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
