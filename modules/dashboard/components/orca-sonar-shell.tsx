'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Bell,
  CalendarClock,
  FileCheck,
  LayoutDashboard,
  LogOut,
  PieChart,
  Radar,
  Receipt,
  Target,
  TrendingUp,
  User,
} from 'lucide-react';
import { LogoutConfirmModal } from '@/modules/auth/components/logout-button';
import { UserProfileMenu } from '@/modules/auth/components/user-profile-menu';
import { DASHBOARD_ROUTES, LOGOUT_COPY } from '@/modules/auth/constants/login';
import { ACCOUNT_TYPE_DISPLAY_LABELS, PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { HeaderNotificationBell } from '@/shared/components/notifications/header-notification-bell';
import { getUserInitials } from '../constants/employee-dashboard';
import { ORCA_SONAR_PATH } from '../constants/orca-sonar';

interface OrcaSonarShellProps {
  user: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
  children: React.ReactNode;
}

/**
 * Tata letak Pola B untuk PB-22 Orca Sonar sesuai wf22 & mo22:
 * - Desktop (>=1024px): fixed left sidebar 240px (#0B192C) dengan item Orca Sonar aktif,
 *   header breadcrumb "Orca Stream / Orca Sonar" + menu akun, konten utama maks 1200px.
 * - Mobile (<1024px): sticky top header 64px + fixed bottom navigation bar 48px.
 */
export function OrcaSonarShell({ user, children }: OrcaSonarShellProps) {
  const [isLogoutOpen, setIsLogoutOpen] = React.useState(false);

  const dashboardMeta = DASHBOARD_ROUTES[user.accountType];
  const roleLabel = ACCOUNT_TYPE_DISPLAY_LABELS[user.accountType];
  const initials = getUserInitials(user.fullName);
  const isEmployee = user.accountType === 'employee';
  const isInvestor = user.accountType === 'employee' || user.accountType === 'individual';

  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      {/* Sidebar Desktop (240px, #0B192C) */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between bg-orca-primary p-6 text-white lg:flex">
        <div>
          <OrcaLogo variant="dark" href={dashboardMeta.path} showBadge />
          <nav className="mt-8 grid gap-1.5" aria-label="Navigasi utama">
            <Link
              href={dashboardMeta.path}
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <LayoutDashboard className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            {isInvestor && (
              <Link
                href="/produk"
                className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                <TrendingUp className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Produk</span>
              </Link>
            )}
            {isEmployee && (
              <>
                <Link
                  href="/program/persetujuan"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <FileCheck className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Persetujuan</span>
                </Link>
                <Link
                  href="/orca-stream"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <CalendarClock className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Orca Stream</span>
                </Link>
              </>
            )}
            {isInvestor && (
              <>
                <Link
                  href="/orca-stream/portofolio"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <PieChart className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Portofolio</span>
                </Link>
                <Link
                  href="/orca-goals"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <Target className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Orca Goals</span>
                </Link>
                <Link
                  href={ORCA_SONAR_PATH}
                  aria-current="page"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-orca-accent bg-white/10 px-4 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <Radar
                    className="h-5 w-5 shrink-0 text-orca-accent"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>Orca Sonar</span>
                </Link>
                <Link
                  href="/orca-stream/riwayat"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <Receipt className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Riwayat</span>
                </Link>
              </>
            )}
            <Link
              href="/notifikasi"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Bell className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Notifikasi</span>
            </Link>
            <Link
              href={PROFILE_PATH}
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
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
        <OrcaLogo href={dashboardMeta.path} showBadge={false} />
        <div className="flex items-center gap-2">
          <HeaderNotificationBell />
          <UserProfileMenu user={user} />
        </div>
      </header>

      {/* Header Desktop (>=1024px) sesuai mo22 */}
      <header className="sticky top-0 z-30 hidden h-16 items-center justify-between border-b border-orca-border-subtle bg-white px-8 text-sm lg:ml-60 lg:flex">
        <p className="text-orca-ink-muted">
          <Link
            href={dashboardMeta.path}
            className="transition-colors hover:text-orca-secondary focus-visible:underline focus-visible:outline-none"
          >
            Dashboard
          </Link>
          <span className="mx-2">/</span>
          <span className="font-semibold text-orca-ink-heading">Orca Sonar</span>
        </p>
        <div className="flex items-center gap-3">
          <HeaderNotificationBell />
          <UserProfileMenu user={user} />
        </div>
      </header>

      {/* Konten Utama */}
      <main className="pb-28 lg:ml-60 lg:pb-10">
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Navigasi Bawah Mobile (<1024px) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-1 border-t border-orca-border-subtle bg-white px-2 py-2 lg:hidden"
        aria-label="Navigasi bawah"
      >
        <Link
          href={dashboardMeta.path}
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <LayoutDashboard className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Dashboard</span>
        </Link>
        <Link
          href={ORCA_SONAR_PATH}
          aria-current="page"
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn border-t-2 border-orca-accent bg-orca-surface-muted/70 text-[11px] font-semibold text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <Radar className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Sonar</span>
        </Link>
        <Link
          href="/orca-stream/portofolio"
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <PieChart className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Portofolio</span>
        </Link>
        <Link
          href="/orca-goals"
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <Target className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Goals</span>
        </Link>
      </nav>

      <LogoutConfirmModal isOpen={isLogoutOpen} onClose={() => setIsLogoutOpen(false)} />
    </div>
  );
}
