import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { ORCA_GOALS_PATH, OrcaGoalsView } from '@/modules/investment';
import { getFinancialGoalDetailBySession } from '@/modules/investment/server/orca-goals-service';

export const metadata: Metadata = {
  title: 'Detail Tujuan — Orca Goals | Orca Wealthtech',
  description:
    'Tinjau detail target finansial, progres terhadap portofolio, dan simulasi setoran berkala Anda.',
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

interface OrcaGoalDetailPageProps {
  params: { id: string };
}

/**
 * Thin route PB-21: Detail Tujuan Finansial (/orca-goals/[id]).
 * Memverifikasi sesi JWT dan kepemilikan tujuan (AC-4 / A6) di sisi server.
 */
export default async function OrcaGoalDetailPage({
  params,
}: OrcaGoalDetailPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const auditMeta = await readRequestMetadata();
  const result = await getFinancialGoalDetailBySession(session.user, params.id, {
    auditMeta,
  });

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

    if (result.code === 'FORBIDDEN_OWNER') {
      return (
        <OrcaGoalsView
          initialState={{
            kind: 'forbidden_owner',
            sessionUser: session.user,
            message: result.message,
            actionHref: result.actionHref ?? ORCA_GOALS_PATH,
            actionLabel: result.actionLabel ?? 'Kembali ke Orca Goals',
          }}
        />
      );
    }

    if (result.code === 'NOT_FOUND') {
      return (
        <OrcaGoalsView
          initialState={{
            kind: 'not_found',
            sessionUser: session.user,
            message: result.message,
            actionHref: result.actionHref ?? ORCA_GOALS_PATH,
            actionLabel: result.actionLabel ?? 'Kembali ke Orca Goals',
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
        data: result.workspace,
        initialView: 'detail',
      }}
    />
  );
}
