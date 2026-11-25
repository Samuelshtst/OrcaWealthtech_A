'use client';

import * as React from 'react';
import Link from 'next/link';
import { CalendarClock, FileCheck, LayoutDashboard, LogOut, TrendingUp, User } from 'lucide-react';
import { LogoutConfirmModal } from '@/modules/auth/components/logout-button';
import { UserProfileMenu } from '@/modules/auth/components/user-profile-menu';
import { DASHBOARD_ROUTES, LOGOUT_COPY } from '@/modules/auth/constants/login';
import { ACCOUNT_TYPE_DISPLAY_LABELS, PROFILE_PATH } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { ORCA_STREAM_PATH } from '../constants/orca-stream';
import { PROGRAM_CONSENT_PATH } from '../constants/program-consent';
import { INVESTMENT_CATALOG_PATH } from '../constants/rdpu-catalog';

interface InvestmentShellProps {
  user: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
  activeNav?: 'produk' | 'program' | 'orca-stream';
  children: React.ReactNode;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Tata letak Pola B untuk PB-15 sesuai wf15-informasi-produk-rdpu.md & mo15-informasi-produk-rdpu.html:
 * - Desktop (>=1024px): fixed left sidebar 240px (#0B192C) + area konten utama maks 1000px
 * - Mobile (<1024px): sticky top header 64px + fixed bottom navigation bar 3 item (48px)
 */
export function InvestmentShell({
  user,
  activeNav = 'produk',
  children,
}: InvestmentShellProps) {
  const [isLogoutOpen, setIsLogoutOpen] = React.useState(false);

  const dashboardMeta = DASHBOARD_ROUTES[user.accountType];
  const roleLabel = ACCOUNT_TYPE_DISPLAY_LABELS[user.accountType];
  const initials = getInitials(user.fullName);
  const isEmployee = user.accountType === 'employee';
  const isProdukActive = activeNav === 'produk';
  const isProgramActive = activeNav === 'program';
  const isOrcaStreamActive = activeNav === 'orca-stream';

  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      {/* Sidebar Desktop (240px, #0B192C) */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between bg-orca-primary p-6 text-white lg:flex">
        <div>
          <OrcaLogo variant="dark" href={dashboardMeta.path} showBadge />
          <nav className="mt-8 grid gap-2" aria-label="Navigasi utama">
            <Link
              href={dashboardMeta.path}
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <LayoutDashboard className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <Link
              href={INVESTMENT_CATALOG_PATH}
              aria-current={isProdukActive ? 'page' : undefined}
              className={`flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                isProdukActive
                  ? 'border-orca-accent bg-white/10 text-white'
                  : 'border-transparent text-orca-border hover:bg-white/10 hover:text-white focus-visible:border-orca-accent'
              }`}
            >
              <TrendingUp
                className={`h-5 w-5 shrink-0 ${isProdukActive ? 'text-orca-accent' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Produk</span>
            </Link>
            {isEmployee && (
              <>
                <Link
                  href={PROGRAM_CONSENT_PATH}
                  aria-current={isProgramActive ? 'page' : undefined}
                  className={`flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                    isProgramActive
                      ? 'border-orca-accent bg-white/10 text-white'
                      : 'border-transparent text-orca-border hover:bg-white/10 hover:text-white focus-visible:border-orca-accent'
                  }`}
                >
                  <FileCheck
                    className={`h-5 w-5 shrink-0 ${isProgramActive ? 'text-orca-accent' : ''}`}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>Persetujuan</span>
                </Link>
                <Link
                  href={ORCA_STREAM_PATH}
                  aria-current={isOrcaStreamActive ? 'page' : undefined}
                  className={`flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                    isOrcaStreamActive
                      ? 'border-orca-accent bg-white/10 text-white'
                      : 'border-transparent text-orca-border hover:bg-white/10 hover:text-white focus-visible:border-orca-accent'
                  }`}
                >
                  <CalendarClock
                    className={`h-5 w-5 shrink-0 ${isOrcaStreamActive ? 'text-orca-accent' : ''}`}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>Orca Stream</span>
                </Link>
              </>
            )}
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
      <header className="sticky top-0 z-30 flex min-h-[64px] items-center justify-between border-b border-orca-border-subtle bg-white px-4 lg:hidden">
        <OrcaLogo href={dashboardMeta.path} showBadge={false} />
        <UserProfileMenu user={user} />
      </header>

      {/* Konten Utama */}
      <main className="pb-28 lg:ml-60 lg:pb-10">
        <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Navigasi Bawah Mobile (<1024px) */}
      <nav
        className={`fixed inset-x-0 bottom-0 z-30 grid gap-1 border-t border-orca-border-subtle bg-white px-2 py-2 lg:hidden ${
          isEmployee ? 'grid-cols-5' : 'grid-cols-3'
        }`}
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
          href={INVESTMENT_CATALOG_PATH}
          aria-current={isProdukActive ? 'page' : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
            isProdukActive
              ? 'bg-orca-surface-muted/70 text-orca-primary'
              : 'text-orca-ink-muted hover:text-orca-primary'
          }`}
        >
          <TrendingUp
            className={`h-5 w-5 ${isProdukActive ? 'text-orca-secondary' : ''}`}
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="mt-0.5">Produk</span>
        </Link>
        {isEmployee && (
          <>
            <Link
              href={PROGRAM_CONSENT_PATH}
              aria-current={isProgramActive ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                isProgramActive
                  ? 'bg-orca-surface-muted/70 text-orca-primary'
                  : 'text-orca-ink-muted hover:text-orca-primary'
              }`}
            >
              <FileCheck
                className={`h-5 w-5 ${isProgramActive ? 'text-orca-secondary' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="mt-0.5">Program</span>
            </Link>
            <Link
              href={ORCA_STREAM_PATH}
              aria-current={isOrcaStreamActive ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                isOrcaStreamActive
                  ? 'bg-orca-surface-muted/70 text-orca-primary'
                  : 'text-orca-ink-muted hover:text-orca-primary'
              }`}
            >
              <CalendarClock
                className={`h-5 w-5 ${isOrcaStreamActive ? 'text-orca-secondary' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="mt-0.5">Stream</span>
            </Link>
          </>
        )}
        <Link
          href={PROFILE_PATH}
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <User className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Profil</span>
        </Link>
      </nav>

      <LogoutConfirmModal isOpen={isLogoutOpen} onClose={() => setIsLogoutOpen(false)} />
    </div>
  );
}
