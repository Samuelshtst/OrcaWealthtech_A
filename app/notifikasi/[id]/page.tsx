import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import {
  NotificationShell,
  NotificationStatusPageCard,
} from '@/modules/notifications';
import {
  getUnreadNotificationCountBySession,
  openNotificationDetailBySession,
} from '@/modules/notifications/server';

export const metadata: Metadata = {
  title: 'Buka Detail Notifikasi | Orca Wealthtech',
  description: 'Validasi sesi dan hak akses detail notifikasi Orca Wealthtech.',
};

interface NotifikasiDetailPageProps {
  params: {
    id: string;
  };
}

async function readRequestAuditMeta(): Promise<{
  ipAddress: string | null;
  userAgent: string | null;
}> {
  try {
    const headerStore = await headers();
    const forwardedFor = headerStore.get('x-forwarded-for');
    const ipAddress =
      forwardedFor?.split(',')[0]?.trim() ||
      headerStore.get('x-real-ip')?.trim() ||
      null;
    const userAgent = headerStore.get('user-agent')?.trim() || null;
    return { ipAddress, userAgent };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/**
 * Thin route PB-24 pembuka detail notifikasi terverifikasi (/notifikasi/[id]).
 * Memvalidasi ulang sesi JWT (A1), kepemilikan notifikasi (A11), otorisasi peran &
 * organisasi (A9), serta ketersediaan entitas sumber (A8) sebelum redirect aman (AC-2).
 */
export default async function NotifikasiDetailPage({
  params,
}: NotifikasiDetailPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const auditMeta = await readRequestAuditMeta();
  const result = await openNotificationDetailBySession(
    session.user,
    params.id,
    auditMeta
  );

  if (result.ok) {
    redirect(result.redirectPath);
  }

  const unreadRes = await getUnreadNotificationCountBySession(session.user);
  const unreadCount = unreadRes.ok ? unreadRes.unreadCount : 0;

  const statusKind =
    result.code === 'NOT_OWNER'
      ? 'not_owner'
      : result.code === 'ACCESS_DENIED'
        ? 'access_denied'
        : 'detail_unavailable';

  return (
    <NotificationShell user={session.user} unreadCount={unreadCount}>
      <NotificationStatusPageCard kind={statusKind} message={result.message} />
    </NotificationShell>
  );
}
