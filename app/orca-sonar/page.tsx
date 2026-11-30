import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { OrcaSonarView } from '@/modules/dashboard';
import { getOrcaSonarWorkspaceBySession } from '@/modules/dashboard/server/orca-sonar-service';

export const metadata: Metadata = {
  title: 'Orca Sonar — Edukasi dan Pengingat Perilaku | Orca Wealthtech',
  description:
    'Pelajari materi edukasi finansial netral, tips literasi risiko RDPU, serta kelola preferensi pengingat perilaku Anda.',
};

async function readRequestMetadata(): Promise<{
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
 * Thin route PB-22: Orca Sonar (/orca-sonar).
 * Memverifikasi sesi JWT dan hak akses peran (employee / individual) di server,
 * lalu mendelegasikan tampilan penuh ke modules/dashboard.
 */
export default async function OrcaSonarPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const auditMeta = await readRequestMetadata();
  const result = await getOrcaSonarWorkspaceBySession(session.user, { auditMeta });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'ROLE_NOT_ALLOWED') {
      return (
        <OrcaSonarView
          initialState={{
            kind: 'role_not_allowed',
            sessionUser: session.user,
            message: result.message,
            actionHref: result.actionHref ?? '/dashboard/perusahaan',
            actionLabel: result.actionLabel ?? 'Kembali ke Dashboard Perusahaan',
          }}
        />
      );
    }

    if (result.code === 'INACTIVE_ACCOUNT') {
      return (
        <OrcaSonarView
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

    return (
      <OrcaSonarView
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <OrcaSonarView
      initialState={{
        kind: 'ready',
        data: result.data,
        initialView: 'list',
      }}
    />
  );
}
