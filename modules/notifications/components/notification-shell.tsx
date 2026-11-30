'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Bell,
  Building2,
  CalendarClock,
  FileCheck,
  LayoutDashboard,
  LogOut,
  PieChart,
  Plug,
  Radar,
  Receipt,
  Target,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import { LogoutConfirmModal } from '@/modules/auth/components/logout-button';
import { UserProfileMenu } from '@/modules/auth/components/user-profile-menu';
import { DASHBOARD_ROUTES, LOGOUT_COPY } from '@/modules/auth/constants/login';
import { ACCOUNT_TYPE_DISPLAY_LABELS, PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { HeaderNotificationBell } from '@/shared/components/notifications/header-notification-bell';
import { NOTIFICATIONS_PATH } from '../constants/notification';

interface NotificationShellProps {
  user: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
  unreadCount?: number;
  children: React.ReactNode;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Tata letak Pola B Pusat Pemberitahuan PB-24 sesuai wf24 & mo24:
 * - Desktop (>=1024px): fixed left sidebar 240px (#0B192C) dengan item Notifikasi aktif,
 *   sticky top header (lonceng + menu akun), dan area konten utama maks 1200px.
 * - Mobile (<1024px): sticky top header 64px + fixed bottom navigation bar 48px (Home, Notifikasi, Profil, Keluar).
 */
export function NotificationShell({
  user,
  unreadCount = 0,
  children,
}: NotificationShellProps) {
  const [isLogoutOpen, setIsLogoutOpen] = React.useState(false);

  const dashboardMeta = DASHBOARD_ROUTES[user.accountType];
  const roleLabel = ACCOUNT_TYPE_DISPLAY_LABELS[user.accountType];
  const initials = getInitials(user.fullName);
  const isCompanyAdmin = user.accountType === 'company_admin';
  const isEmployee = user.accountType === 'employee';
  const isInvestor = user.accountType === 'employee' || user.accountType === 'individual';

  const inactiveNavClass =
    'flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25';

  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      {/* Sidebar Desktop (240px, #0B192C) */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between bg-orca-primary p-6 text-white lg:flex">
        <div className="overflow-y-auto">
          <OrcaLogo variant="dark" href={dashboardMeta.path} showBadge />
          <nav className="mt-8 grid gap-1.5" aria-label="Navigasi utama">
            <Link href={dashboardMeta.path} className={inactiveNavClass}>
              <LayoutDashboard className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Dashboard</span>
            </Link>

            <Link
              href={NOTIFICATIONS_PATH}
              aria-current="page"
              className="flex min-h-[48px] items-center justify-between gap-2 rounded-orca-btn border-2 border-orca-accent bg-white/10 px-4 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <span className="flex items-center gap-3">
                <Bell
                  className="h-5 w-5 shrink-0 text-orca-accent"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>Notifikasi</span>
              </span>
              {unreadCount > 0 && (
                <span className="tabular-nums rounded-orca-pill bg-orca-accent px-2 py-0.5 text-[11px] font-bold text-orca-primary">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            {isCompanyAdmin && (
              <>
                <Link href="/organisasi" className={inactiveNavClass}>
                  <Building2 className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Organisasi</span>
                </Link>
                <Link href="/peserta" className={inactiveNavClass}>
                  <Users className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Peserta</span>
                </Link>
                <Link href="/orca-pod" className={inactiveNavClass}>
                  <PieChart className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Orca Pod</span>
                </Link>
                <Link href="/integrasi" className={inactiveNavClass}>
                  <Plug className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Integrasi</span>
                </Link>
              </>
            )}

            {isInvestor && (
              <>
                <Link href="/produk" className={inactiveNavClass}>
                  <TrendingUp className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Produk</span>
                </Link>
                {isEmployee && (
                  <>
                    <Link href="/program/persetujuan" className={inactiveNavClass}>
                      <FileCheck className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>Persetujuan</span>
                    </Link>
                    <Link href="/orca-stream" className={inactiveNavClass}>
                      <CalendarClock
                        className="h-5 w-5 shrink-0"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>Orca Stream</span>
                    </Link>
                  </>
                )}
                <Link href="/orca-stream/portofolio" className={inactiveNavClass}>
                  <PieChart className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Portofolio</span>
                </Link>
                <Link href="/orca-goals" className={inactiveNavClass}>
                  <Target className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Orca Goals</span>
                </Link>
                <Link href="/orca-sonar" className={inactiveNavClass}>
                  <Radar className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Orca Sonar</span>
                </Link>
                <Link href="/orca-stream/riwayat" className={inactiveNavClass}>
                  <Receipt className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Riwayat</span>
                </Link>
              </>
            )}

            <Link href={PROFILE_PATH} className={inactiveNavClass}>
              <User className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Profil Akun</span>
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
        <OrcaLogo href={dashboardMeta.path} showBadge={false} />
        <div className="flex items-center gap-2">
          <HeaderNotificationBell initialUnreadCount={unreadCount} />
          <UserProfileMenu user={user} />
        </div>
      </header>

      {/* Header Desktop (>=1024px) sesuai wf24 & mo24 */}
      <header className="sticky top-0 z-30 hidden h-16 items-center justify-between border-b border-orca-border-subtle bg-white px-8 text-sm lg:ml-60 lg:flex">
        <p className="text-orca-ink-muted">
          <Link
            href={dashboardMeta.path}
            className="transition-colors hover:text-orca-secondary focus-visible:underline focus-visible:outline-none"
          >
            Dashboard
          </Link>
          <span className="mx-2">/</span>
          <span className="font-semibold text-orca-ink-heading">Pusat Pemberitahuan</span>
        </p>
        <div className="flex items-center gap-3">
          <HeaderNotificationBell initialUnreadCount={unreadCount} />
          <UserProfileMenu user={user} />
        </div>
      </header>

      {/* Konten Utama */}
      <main className="pb-28 lg:ml-60 lg:pb-10">
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Navigasi Bawah Mobile (<1024px) sesuai wf24 & mo24 */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-1 border-t border-orca-border-subtle bg-white px-2 py-2 lg:hidden"
        aria-label="Navigasi bawah"
      >
        <Link
          href={dashboardMeta.path}
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-xs font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <LayoutDashboard className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Dashboard</span>
        </Link>

        <Link
          href={NOTIFICATIONS_PATH}
          aria-current="page"
          className="relative flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn border-t-2 border-orca-accent bg-orca-surface-muted/70 text-xs font-semibold text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <span className="relative">
            <Bell className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full bg-orca-accent"
              />
            )}
          </span>
          <span className="mt-0.5">Notifikasi</span>
        </Link>

        <Link
          href={PROFILE_PATH}
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-xs font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <User className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Profil</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsLogoutOpen(true)}
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-xs font-semibold text-orca-status-error transition-colors hover:bg-orca-status-error-bg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <LogOut className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Keluar</span>
        </button>
      </nav>

      <LogoutConfirmModal isOpen={isLogoutOpen} onClose={() => setIsLogoutOpen(false)} />
    </div>
  );
}
