import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { PROGRAM_CONSENT_COPY, ProgramConsentView } from '@/modules/investment';
import { getProgramConsentWorkspaceBySession } from '@/modules/investment/server/program-consent-service';

export const metadata: Metadata = {
  title: 'Persetujuan Program Investasi | Orca Wealthtech',
  description:
    'Tinjau informasi program, pilih produk RDPU dan kontribusi berkala payroll, lalu berikan persetujuan eksplisit Anda.',
};

interface ProgramPersetujuanPageProps {
  searchParams?: {
    produk?: string | string[];
  };
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Persetujuan Eksplisit Program Investasi (PB-16: /program/persetujuan).
 * Memverifikasi sesi JWT dan kelayakan khusus karyawan peserta program di server,
 * lalu mendelegasikan tampilan penuh ke modules/investment.
 */
export default async function ProgramPersetujuanPage({
  searchParams,
}: ProgramPersetujuanPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const preselectedProductSlug = readSingleParam(searchParams?.produk) ?? null;
  const result = await getProgramConsentWorkspaceBySession(session.user, {
    preselectedProductSlug,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'INACTIVE_ACCOUNT') {
      return (
        <ProgramConsentView
          preselectedProductSlug={preselectedProductSlug}
          initialState={{
            kind: 'inactive_account',
            sessionUser: session.user,
            message: result.message,
            actionHref: result.actionHref ?? PROFILE_PATH,
            actionLabel: result.actionLabel ?? PROGRAM_CONSENT_COPY.af01InactiveButton,
          }}
        />
      );
    }

    if (result.code === 'NOT_ELIGIBLE') {
      return (
        <ProgramConsentView
          preselectedProductSlug={preselectedProductSlug}
          initialState={{
            kind: 'not_eligible',
            sessionUser: session.user,
            message: result.message,
            reasonDetail: result.reasonDetail,
            actionHref: result.actionHref ?? PROFILE_PATH,
            actionLabel: result.actionLabel ?? PROGRAM_CONSENT_COPY.af02ButtonProfile,
          }}
        />
      );
    }

    if (result.code === 'NO_TERMS') {
      return (
        <ProgramConsentView
          preselectedProductSlug={preselectedProductSlug}
          initialState={{
            kind: 'no_terms',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }

    return (
      <ProgramConsentView
        preselectedProductSlug={preselectedProductSlug}
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <ProgramConsentView
      preselectedProductSlug={preselectedProductSlug}
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
