import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { TransactionHistoryView } from '@/modules/investment';
import { getTransactionHistoryWorkspaceBySession } from '@/modules/investment/server/transaction-history-service';

export const metadata: Metadata = {
  title: 'Status dan Riwayat Instruksi/Transaksi — Orca Stream | Orca Wealthtech',
  description:
    'Pantau status instruksi investasi berkala, pemrosesan payroll, dan konfirmasi transaksi partner berizin secara akurat.',
};

interface TransactionHistoryPageProps {
  searchParams?: {
    jenis?: string | string[];
    status?: string | string[];
    rentang?: string | string[];
    mulai?: string | string[];
    selesai?: string | string[];
    q?: string | string[];
    halaman?: string | string[];
    id?: string | string[];
  };
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route PB-19: Status dan Riwayat Instruksi/Transaksi (/orca-stream/riwayat).
 * Memverifikasi sesi JWT dan hak akses peserta program di server,
 * lalu mendelegasikan seluruh tampilan dan interaksi ke modules/investment.
 */
export default async function TransactionHistoryPage({
  searchParams,
}: TransactionHistoryPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const result = await getTransactionHistoryWorkspaceBySession(session.user, {
    recordType: readSingleParam(searchParams?.jenis),
    status: readSingleParam(searchParams?.status),
    dateRange: readSingleParam(searchParams?.rentang),
    startDate: readSingleParam(searchParams?.mulai),
    endDate: readSingleParam(searchParams?.selesai),
    query: readSingleParam(searchParams?.q),
    page: readSingleParam(searchParams?.halaman),
    selectedId: readSingleParam(searchParams?.id),
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'INACTIVE_ACCOUNT') {
      return (
        <TransactionHistoryView
          initialState={{
            kind: 'inactive_account',
            sessionUser: session.user,
            message: result.message,
            actionHref: result.actionHref ?? PROFILE_PATH,
            actionLabel: result.actionLabel ?? 'Lihat Profil Saya',
          }}
        />
      );
    }

    if (result.code === 'ROLE_NOT_ALLOWED' || result.code === 'FORBIDDEN_NOT_OWNER') {
      return (
        <TransactionHistoryView
          initialState={{
            kind: 'forbidden',
            sessionUser: session.user,
            message: result.message,
            reasonDetail: result.reasonDetail,
            actionHref: result.actionHref ?? PROFILE_PATH,
            actionLabel: result.actionLabel ?? 'Lihat Profil Saya',
          }}
        />
      );
    }

    return (
      <TransactionHistoryView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <TransactionHistoryView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
