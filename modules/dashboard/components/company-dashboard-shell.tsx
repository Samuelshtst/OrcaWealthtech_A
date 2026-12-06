'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Bell,
  Building2,
  CalendarClock,
  Landmark,
  LayoutDashboard,
  LogOut,
  PieChart,
  Plug,
  Scale,
  User,
  Users,
} from 'lucide-react';
import { LogoutConfirmModal } from '@/modules/auth/components/logout-button';
import { UserProfileMenu } from '@/modules/auth/components/user-profile-menu';
import { LOGOUT_COPY } from '@/modules/auth/constants/login';
import { ACCOUNT_TYPE_DISPLAY_LABELS } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { HeaderNotificationBell } from '@/shared/components/notifications/header-notification-bell';
import { cn } from '@/shared/lib/utils';
import {
  COMPANY_DASHBOARD_PATH,
  COMPANY_PROFILE_PATH,
} from '../constants/company-dashboard';
import { getUserInitials } from '../constants/employee-dashboard';
import { ORGANIZATION_SETTINGS_PATH } from '../constants/organization-management';

export type CompanyShellActiveNav =
  | 'dashboard'
  | 'organization'
  | 'participants'
  | 'orca_pod'
  | 'integrations'
  | 'payroll_cycle'
  | 'payroll_settlement'
  | 'reconciliation';

const COMPANY_PARTICIPANTS_PATH = '/peserta';
const COMPANY_ORCA_POD_PATH = '/orca-pod';
const COMPANY_INTEGRATIONS_PATH = '/integrasi';
const COMPANY_PAYROLL_CYCLE_PATH = '/payroll/siklus';
const COMPANY_PAYROLL_SETTLEMENT_PATH = '/payroll/penyelesaian-dana';
const COMPANY_RECONCILIATION_PATH = '/penanganan-transaksi';

interface CompanyDashboardShellProps {
  user: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
  activeNav?: CompanyShellActiveNav;
  children: React.ReactNode;
}

/**
 * Tata letak Pola B untuk area Perusahaan (PB-11 Dashboard Perusahaan & PB-12 Pengaturan Organisasi):
 * - Desktop (>=1024px): fixed left sidebar 240px (#0B192C) + konten utama maks 1000px
 * - Mobile (<1024px): sticky top header 64px + fixed bottom navigation bar 48px (3 menu sesuai wf12 & mo12)
 */
export function CompanyDashboardShell({
  user,
  activeNav = 'dashboard',
  children,
}: CompanyDashboardShellProps) {
  const [isLogoutOpen, setIsLogoutOpen] = React.useState(false);

  const initials = getUserInitials(user.fullName);
  const roleLabel = ACCOUNT_TYPE_DISPLAY_LABELS[user.accountType];

  const navLinkClass = (isActive: boolean) =>
    cn(
      'flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25',
      isActive
        ? 'border-orca-accent bg-white/10 text-white'
        : 'border-transparent text-orca-border hover:bg-white/10 hover:text-white focus-visible:border-orca-accent'
    );

  const bottomLinkClass = (isActive: boolean) =>
    cn(
      'flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25',
      isActive
        ? 'bg-orca-surface-muted/70 text-orca-primary'
        : 'text-orca-ink-muted hover:text-orca-primary'
    );

  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      {/* Sidebar Desktop (240px, #0B192C) */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between bg-orca-primary p-6 text-white lg:flex">
        <div>
          <OrcaLogo variant="dark" href={COMPANY_DASHBOARD_PATH} showBadge />
          <nav className="mt-8 grid gap-2" aria-label="Navigasi utama">
            <Link
              href={COMPANY_DASHBOARD_PATH}
              aria-current={activeNav === 'dashboard' ? 'page' : undefined}
              className={navLinkClass(activeNav === 'dashboard')}
            >
              <LayoutDashboard
                className={cn(
                  'h-5 w-5 shrink-0',
                  activeNav === 'dashboard' && 'text-orca-accent'
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Dashboard</span>
            </Link>
            <Link
              href={ORGANIZATION_SETTINGS_PATH}
              aria-current={activeNav === 'organization' ? 'page' : undefined}
              className={navLinkClass(activeNav === 'organization')}
            >
              <Building2
                className={cn(
                  'h-5 w-5 shrink-0',
                  activeNav === 'organization' && 'text-orca-accent'
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Organisasi</span>
            </Link>
            <Link
              href={COMPANY_PARTICIPANTS_PATH}
              aria-current={activeNav === 'participants' ? 'page' : undefined}
              className={navLinkClass(activeNav === 'participants')}
            >
              <Users
                className={cn(
                  'h-5 w-5 shrink-0',
                  activeNav === 'participants' && 'text-orca-accent'
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Peserta</span>
            </Link>
            <Link
              href={COMPANY_ORCA_POD_PATH}
              aria-current={activeNav === 'orca_pod' ? 'page' : undefined}
              className={navLinkClass(activeNav === 'orca_pod')}
            >
              <PieChart
                className={cn(
                  'h-5 w-5 shrink-0',
                  activeNav === 'orca_pod' && 'text-orca-accent'
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Orca Pod</span>
            </Link>
            <Link
              href={COMPANY_INTEGRATIONS_PATH}
              aria-current={activeNav === 'integrations' ? 'page' : undefined}
              className={navLinkClass(activeNav === 'integrations')}
            >
              <Plug
                className={cn(
                  'h-5 w-5 shrink-0',
                  activeNav === 'integrations' && 'text-orca-accent'
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Integrasi</span>
            </Link>
            <Link
              href={COMPANY_PAYROLL_CYCLE_PATH}
              aria-current={activeNav === 'payroll_cycle' ? 'page' : undefined}
              className={navLinkClass(activeNav === 'payroll_cycle')}
            >
              <CalendarClock
                className={cn(
                  'h-5 w-5 shrink-0',
                  activeNav === 'payroll_cycle' && 'text-orca-accent'
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Siklus Payroll</span>
            </Link>
            <Link
              href={COMPANY_PAYROLL_SETTLEMENT_PATH}
              aria-current={activeNav === 'payroll_settlement' ? 'page' : undefined}
              className={navLinkClass(activeNav === 'payroll_settlement')}
            >
              <Landmark
                className={cn(
                  'h-5 w-5 shrink-0',
                  activeNav === 'payroll_settlement' && 'text-orca-accent'
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Penyelesaian Dana</span>
            </Link>
            <Link
              href={COMPANY_RECONCILIATION_PATH}
              aria-current={activeNav === 'reconciliation' ? 'page' : undefined}
              className={navLinkClass(activeNav === 'reconciliation')}
            >
              <Scale
                className={cn(
                  'h-5 w-5 shrink-0',
                  activeNav === 'reconciliation' && 'text-orca-accent'
                )}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Rekonsiliasi</span>
            </Link>
            <Link href="/notifikasi" className={navLinkClass(false)}>
              <Bell className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Notifikasi</span>
            </Link>
            <Link href={COMPANY_PROFILE_PATH} className={navLinkClass(false)}>
              <User className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Profil Saya</span>
            </Link>
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-orca-secondary text-sm font-semibold text-white"
            >
              {initials}
            </span>
            <span className="min-w-0 leading-tight">
              <b className="block truncate text-sm font-semibold text-white">{user.fullName}</b>
              <span className="block truncate text-xs text-orca-border">{roleLabel}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsLogoutOpen(true)}
            className="flex min-h-[48px] w-full items-center gap-2.5 rounded-orca-btn px-3 text-left text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <LogOut
              className="h-5 w-5 shrink-0 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{LOGOUT_COPY.triggerLabel}</span>
          </button>
        </div>
      </aside>

      {/* Header Mobile (<1024px) */}
      <header className="sticky top-0 z-30 flex min-h-[64px] items-center justify-between gap-2 border-b border-orca-border-subtle bg-white px-4 lg:hidden">
        <OrcaLogo href={COMPANY_DASHBOARD_PATH} showBadge={false} />
        <div className="flex items-center gap-2">
          <HeaderNotificationBell />
          <UserProfileMenu user={user} />
        </div>
      </header>

      {/* Header Desktop (>=1024px) */}
      <header className="sticky top-0 z-30 hidden h-16 items-center justify-end gap-3 border-b border-orca-border-subtle bg-white px-8 lg:ml-60 lg:flex">
        <HeaderNotificationBell />
        <UserProfileMenu user={user} />
      </header>

      {/* Konten Utama */}
      <main className="pb-28 lg:ml-60 lg:pb-8">
        <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Navigasi Bawah Mobile (<1024px) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 border-t border-orca-border-subtle bg-white px-1.5 py-2 lg:hidden"
        aria-label="Navigasi bawah"
      >
        <Link
          href={COMPANY_DASHBOARD_PATH}
          aria-current={activeNav === 'dashboard' ? 'page' : undefined}
          className={bottomLinkClass(activeNav === 'dashboard')}
        >
          <LayoutDashboard
            className={cn(
              'h-5 w-5',
              activeNav === 'dashboard' && 'text-orca-secondary'
            )}
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="mt-0.5">Dashboard</span>
        </Link>
        <Link
          href={ORGANIZATION_SETTINGS_PATH}
          aria-current={activeNav === 'organization' ? 'page' : undefined}
          className={bottomLinkClass(activeNav === 'organization')}
        >
          <Building2
            className={cn(
              'h-5 w-5',
              activeNav === 'organization' && 'text-orca-secondary'
            )}
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="mt-0.5">Organisasi</span>
        </Link>
        <Link
          href={COMPANY_PARTICIPANTS_PATH}
          aria-current={activeNav === 'participants' ? 'page' : undefined}
          className={bottomLinkClass(activeNav === 'participants')}
        >
          <Users
            className={cn(
              'h-5 w-5',
              activeNav === 'participants' && 'text-orca-secondary'
            )}
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="mt-0.5">Peserta</span>
        </Link>
        <Link
          href={COMPANY_ORCA_POD_PATH}
          aria-current={activeNav === 'orca_pod' ? 'page' : undefined}
          className={bottomLinkClass(activeNav === 'orca_pod')}
        >
          <PieChart
            className={cn(
              'h-5 w-5',
              activeNav === 'orca_pod' && 'text-orca-secondary'
            )}
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="mt-0.5">Orca Pod</span>
        </Link>
        <Link
          href={COMPANY_INTEGRATIONS_PATH}
          aria-current={activeNav === 'integrations' ? 'page' : undefined}
          className={bottomLinkClass(activeNav === 'integrations')}
        >
          <Plug
            className={cn(
              'h-5 w-5',
              activeNav === 'integrations' && 'text-orca-secondary'
            )}
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="mt-0.5">Integrasi</span>
        </Link>
      </nav>

      <LogoutConfirmModal isOpen={isLogoutOpen} onClose={() => setIsLogoutOpen(false)} />
    </div>
  );
}
