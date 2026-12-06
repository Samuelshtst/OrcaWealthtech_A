import type { Metadata } from 'next';
import { OtpVerificationView } from '@/modules/auth';
import { OTP_COPY } from '@/modules/auth/constants/otp';
import { getOtpContextFromCookie } from '@/modules/auth/server/otp-context';
import { getOtpWorkspaceForUser } from '@/modules/auth/server/otp-service';
import type { OtpPageInitialState } from '@/modules/auth/types/otp';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verifikasi OTP Registrasi | Orca Wealthtech',
  description:
    'Verifikasi kepemilikan email atau nomor ponsel Anda menggunakan kode OTP 6 digit untuk mengaktifkan akun Orca Wealthtech.',
};

interface VerifikasiOtpPageProps {
  searchParams?: {
    reason?: string;
  };
}

/** Rute tipis PB-26 (/verifikasi-otp): delegasi penuh ke modul modules/auth/. */
export default async function VerifikasiOtpPage({ searchParams }: VerifikasiOtpPageProps) {
  const ctx = await getOtpContextFromCookie();
  const unverifiedWarning = searchParams?.reason === 'unverified';

  let initialState: OtpPageInitialState;
  if (!ctx) {
    initialState = {
      kind: 'invalid_session',
      message: OTP_COPY.a8InvalidSessionMessage,
    };
  } else {
    initialState = await getOtpWorkspaceForUser(ctx.userId, {
      unverifiedWarning,
      purpose: ctx.purpose,
    });
  }

  return <OtpVerificationView initialState={initialState} />;
}
