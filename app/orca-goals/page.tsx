import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { OrcaGoalsView } from '@/modules/investment';
import { getOrcaGoalsWorkspaceBySession } from '@/modules/investment/server/orca-goals-service';

export const metadata: Metadata = {
  title: 'Orca Goals — Penetapan Tujuan Finansial | Orca Wealthtech',
  description:
    'Tetapkan target finansial pribadi beserta kategori, target nominal, tenggat waktu, simulasi setoran berkala, dan pantau progres pencapaiannya.',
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
 * Thin route PB-21: Orca Goals (/orca-goals).
 * Memverifikasi sesi JWT dan peran akun di server,
 * lalu mendelegasikan seluruh tampilan dan interaksi ke modules/investment.
 */
export default async function OrcaGoalsPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const auditMeta = await readRequestMetadata();
  const result = await getOrcaGoalsWorkspaceBySession(session.user, { auditMeta });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'ROLE_NOT_ALLOWED') {
      return (
        <OrcaGoalsView
          initialState={{
            kind: 'forbidden_role',
            sessionUser: session.user,
            message: result.message,
            reasonDetail: result.reasonDetail,
            actionHref: result.actionHref ?? '/dashboard/perusahaan',
            actionLabel: result.actionLabel ?? 'Kembali ke Dashboard Perusahaan',
          }}
        />
      );
    }

    if (result.code === 'INACTIVE_ACCOUNT') {
      return (
        <OrcaGoalsView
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
      <OrcaGoalsView
        initialState={{
          kind: 'unavailable',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <OrcaGoalsView
      initialState={{
        kind: 'ready',
        data: result.data,
        initialView: 'list',
      }}
    />
  );
}
