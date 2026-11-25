import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { getCurrentSession } from '@/modules/auth/server/session';
import { ORCA_STREAM_PATH, OrcaStreamManageView } from '@/modules/investment';
import { getOrcaStreamInstructionDetailBySession } from '@/modules/investment/server/orca-stream-manage-service';

export const metadata: Metadata = {
  title: 'Kelola Instruksi Investasi — Orca Stream | Orca Wealthtech',
  description:
    'Ubah nominal atau jadwal, nonaktifkan sementara, aktifkan kembali, atau batalkan instruksi investasi berkala Orca Stream Anda.',
};

interface OrcaStreamInstructionManagePageProps {
  params: {
    id: string;
  };
}

/**
 * Thin route PB-18: Perubahan, Penonaktifan, dan Pembatalan Instruksi (/orca-stream/instruksi/[id]).
 * Memverifikasi sesi JWT dan kepemilikan instruksi di server, lalu mendelegasikan tampilan ke modules/investment.
 */
export default async function OrcaStreamInstructionManagePage({
  params,
}: OrcaStreamInstructionManagePageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect(`${LOGIN_PATH}?reason=auth_required`);
  }

  const instructionId = decodeURIComponent(params.id ?? '');
  const result = await getOrcaStreamInstructionDetailBySession(session.user, instructionId);

  if (!result.ok) {
    if (result.code === 'UNAUTHENTICATED') {
      redirect(`${LOGIN_PATH}?reason=session_expired`);
    }

    if (result.code === 'INACTIVE_ACCOUNT') {
      return (
        <OrcaStreamManageView
          instructionId={instructionId}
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

    if (result.code === 'FORBIDDEN_NOT_OWNER' || result.code === 'ROLE_NOT_ALLOWED') {
      return (
        <OrcaStreamManageView
          instructionId={instructionId}
          initialState={{
            kind: 'forbidden',
            sessionUser: session.user,
            message: result.message,
            reasonDetail: result.reasonDetail,
            actionHref: result.actionHref ?? ORCA_STREAM_PATH,
            actionLabel: result.actionLabel ?? 'Kembali ke Orca Stream',
          }}
        />
      );
    }

    if (result.code === 'NOT_FOUND') {
      return (
        <OrcaStreamManageView
          instructionId={instructionId}
          initialState={{
            kind: 'not_found',
            sessionUser: session.user,
            message: result.message,
          }}
        />
      );
    }

    return (
      <OrcaStreamManageView
        instructionId={instructionId}
        initialState={{
          kind: 'load_failed',
          sessionUser: session.user,
          message: result.message,
        }}
      />
    );
  }

  return (
    <OrcaStreamManageView
      instructionId={instructionId}
      initialState={{
        kind: 'ready',
        data: result.data,
      }}
    />
  );
}
