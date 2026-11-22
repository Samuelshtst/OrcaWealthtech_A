import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  LOGIN_NOTICE_REASONS,
  LoginPageView,
  type LoginNoticeReason,
} from '@/modules/auth';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { getCurrentSession } from '@/modules/auth/server/session';

export const metadata: Metadata = {
  title: 'Masuk ke Akun | Orca Wealthtech',
  description:
    'Masuk ke akun Orca Wealthtech untuk membuka dashboard Karyawan, Perusahaan, atau Customer Individu Anda.',
};

interface LoginRouteProps {
  searchParams?: { reason?: string | string[] };
}

function parseNoticeReason(raw: string | string[] | undefined): LoginNoticeReason | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  return (LOGIN_NOTICE_REASONS as readonly string[]).includes(value)
    ? (value as LoginNoticeReason)
    : null;
}

export default async function LoginPage({ searchParams }: LoginRouteProps) {
  const session = await getCurrentSession();
  if (session) {
    redirect(DASHBOARD_ROUTES[session.user.accountType].path);
  }

  return <LoginPageView initialNotice={parseNoticeReason(searchParams?.reason)} />;
}
