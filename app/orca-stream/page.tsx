import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { OrcaStreamView } from '@/modules/investment';
import { getOrcaStreamWorkspaceBySession } from '@/modules/investment/server/orca-stream-service';

export const metadata: Metadata = {
  title: 'Orca Stream — Atur Investasi Berkala | Orca Wealthtech',
  description:
    'Atur nominal atau persentase kontribusi, pilih produk RDPU, lalu tentukan jadwal investasi berkala Anda melalui Orca Stream.',
};

interface OrcaStreamPageProps {
  searchParams?: {
    produk?: string | string[];
  };
}

function readSingleParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Thin route Pengaturan Instruksi Investasi Berkala / Orca Stream (PB-17: /orca-stream).
 * Memverifikasi sesi JWT dan kelayakan khusus karyawan peserta program di server,
 * lalu mendelegasikan seluruh tampilan dan interaksi ke modules/investment.
 */
export default async function OrcaStreamPage({ searchParams }: OrcaStreamPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const preselectedProductSlug = readSingleParam(searchParams?.produk) ?? null;
  const result = await getOrcaStreamWorkspaceBySession(session.user, {
    preselectedProductSlug,
  });

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'INACTIVE_ACCOUNT') {
      return (
        <OrcaStreamView
          preselectedProductSlug={preselectedProductSlug}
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

    if (result.code === 'ROLE_NOT_ALLOWED') {
      return (
        <OrcaStreamView
          preselectedProductSlug={preselectedProductSlug}
          initialState={{
            kind: 'role_not_allowed',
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
      <OrcaStreamView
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
    <OrcaStreamView
      preselectedProductSlug={preselectedProductSlug}
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
