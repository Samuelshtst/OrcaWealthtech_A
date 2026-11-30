import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SecuritySettingsView } from '@/modules/auth';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { ACTIVITY_PAGE_SIZE } from '@/modules/auth/constants/security';
import { listActivityLogsBySession } from '@/modules/auth/server/audit-log-service';
import { getSecurityOverviewBySession } from '@/modules/auth/server/security-service';
import { getCurrentSession } from '@/modules/auth/server/session';

export const metadata: Metadata = {
  title: 'Keamanan & Privasi | Orca Wealthtech',
  description:
    'Perbarui kata sandi, kelola preferensi privasi dan berbagi data agregat, serta tinjau aktivitas akun Orca Wealthtech Anda.',
};

export default async function KeamananPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const headerStore = headers();
  const forwarded = headerStore.get('x-forwarded-for')?.split(',')[0]?.trim();
  const meta = {
    ipAddress: forwarded || headerStore.get('x-real-ip')?.trim() || null,
    userAgent: headerStore.get('user-agent')?.trim() || null,
  };

  const defaultQuery = {
    tab: 'me' as const,
    type: 'all' as const,
    period: '30' as const,
    page: 1,
  };

  const [overview, activityResult] = await Promise.all([
    getSecurityOverviewBySession(session),
    listActivityLogsBySession(session, defaultQuery, meta),
  ]);

  const initialActivity = activityResult.ok
    ? activityResult.data
    : {
        query: defaultQuery,
        items: [],
        total: 0,
        pageSize: ACTIVITY_PAGE_SIZE,
        hasMasked: false,
        partiallyFiltered: false,
        canViewSystemAudit: false,
      };

  return <SecuritySettingsView overview={overview} initialActivity={initialActivity} />;
}
