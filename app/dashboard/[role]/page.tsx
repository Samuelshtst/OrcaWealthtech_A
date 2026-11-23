import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { DashboardPreviewView } from '@/modules/auth';
import {
  DASHBOARD_ROUTES,
  getAccountTypeByDashboardSlug,
} from '@/modules/auth/constants/login';
import { requireSession } from '@/modules/auth/server/session';

export const metadata: Metadata = {
  title: 'Dashboard | Orca Wealthtech',
  description: 'Area privat pengguna Orca Wealthtech.',
};

interface DashboardRouteProps {
  params: { role: string };
}

export default async function RoleDashboardPage({ params }: DashboardRouteProps) {
  // Kompatibilitas mundur: tautan lama diarahkan ke rute resmi PB-10 & PB-11.
  if (params.role === 'employee') {
    redirect(DASHBOARD_ROUTES.employee.path);
  }
  if (params.role === 'company') {
    redirect(DASHBOARD_ROUTES.company_admin.path);
  }

  const expectedRole = getAccountTypeByDashboardSlug(params.role);
  if (!expectedRole) {
    notFound();
  }

  const session = await requireSession([expectedRole]);
  return <DashboardPreviewView user={session.user} />;
}
