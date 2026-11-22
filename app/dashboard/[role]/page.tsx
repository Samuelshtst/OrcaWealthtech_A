import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DashboardPreviewView } from '@/modules/auth';
import { getAccountTypeByDashboardSlug } from '@/modules/auth/constants/login';
import { requireSession } from '@/modules/auth/server/session';

export const metadata: Metadata = {
  title: 'Dashboard | Orca Wealthtech',
  description: 'Area privat pengguna Orca Wealthtech.',
};

interface DashboardRouteProps {
  params: { role: string };
}

export default async function RoleDashboardPage({ params }: DashboardRouteProps) {
  const expectedRole = getAccountTypeByDashboardSlug(params.role);
  if (!expectedRole) {
    notFound();
  }

  const session = await requireSession([expectedRole]);
  return <DashboardPreviewView user={session.user} />;
}
