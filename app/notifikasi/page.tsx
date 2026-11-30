import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  getNotificationsQuerySchema,
  NotificationCenterView,
} from '@/modules/notifications';
import { getNotificationCenterWorkspaceBySession } from '@/modules/notifications/server';

export const metadata: Metadata = {
  title: 'Pusat Pemberitahuan | Orca Wealthtech',
  description:
    'Pantau perubahan penting akun, undangan, instruksi Orca Stream, transaksi, dan aktivitas keamanan sesuai peran Anda.',
};

interface NotifikasiPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route PB-24: Pusat Pemberitahuan (/notifikasi).
 * Memverifikasi sesi JWT di sisi server (A1), lalu mendelegasikan tampilan ke modules/notifications.
 */
export default async function NotifikasiPage({ searchParams }: NotifikasiPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const parsedQuery = getNotificationsQuerySchema.safeParse({
    readFilter: readSingleParam(searchParams?.tab) ?? readSingleParam(searchParams?.readFilter),
    category: readSingleParam(searchParams?.kategori) ?? readSingleParam(searchParams?.category),
  });

  const result = await getNotificationCenterWorkspaceBySession(
    session.user,
    parsedQuery.success ? parsedQuery.data : {}
  );

  if (!result.ok) {
    return (
      <NotificationCenterView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <NotificationCenterView
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
