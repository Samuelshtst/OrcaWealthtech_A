import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { ActivityAuditView } from '@/modules/auth';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { activityLogQuerySchema } from '@/modules/auth/schemas/security-schema';
import { listActivityLogsBySession } from '@/modules/auth/server/audit-log-service';
import { getCurrentSession } from '@/modules/auth/server/session';

export const metadata: Metadata = {
  title: 'Aktivitas Akun | Orca Wealthtech',
  description:
    'Lihat riwayat aktivitas penting dan audit keamanan akun Orca Wealthtech sesuai hak akses Anda.',
};

interface AktivitasPageProps {
  searchParams?: {
    tab?: string | string[];
    type?: string | string[];
    period?: string | string[];
    page?: string | string[];
  };
}

function firstParam(val?: string | string[]): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export default async function AktivitasPage({ searchParams }: AktivitasPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const query = activityLogQuerySchema.parse({
    tab: firstParam(searchParams?.tab),
    type: firstParam(searchParams?.type),
    period: firstParam(searchParams?.period),
    page: firstParam(searchParams?.page),
  });

  const headerStore = headers();
  const forwarded = headerStore.get('x-forwarded-for')?.split(',')[0]?.trim();
  const meta = {
    ipAddress: forwarded || headerStore.get('x-real-ip')?.trim() || null,
    userAgent: headerStore.get('user-agent')?.trim() || null,
  };

  const result = await listActivityLogsBySession(session, query, meta);

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }
    if (result.code === 'FORBIDDEN') {
      return (
        <ActivityAuditView
          initialState={{
            kind: 'forbidden',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }
    return (
      <ActivityAuditView
        initialState={{
          kind: 'error',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <ActivityAuditView
      initialState={{
        kind: 'ready',
        sessionUser: session.user,
        data: result.data,
      }}
    />
  );
}
