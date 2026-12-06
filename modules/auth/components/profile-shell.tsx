'use client';

import * as React from 'react';
import Link from 'next/link';
import { Bell, Building2, CalendarClock, FileCheck, IdCard, LayoutDashboard, Lock, PieChart, Plug, Radar, ShieldCheck, Target, TrendingUp, User, Users } from 'lucide-react';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { HeaderNotificationBell } from '@/shared/components/notifications/header-notification-bell';
import { KYC_VERIFY_PATH } from '../constants/kyc';
import { DASHBOARD_ROUTES } from '../constants/login';
import { ACCOUNT_TYPE_DISPLAY_LABELS, PROFILE_PATH } from '../constants/profile';
import { ACTIVITY_PATH, SECURITY_PATH } from '../constants/security';
import type { AuthSessionUser } from '../types/login';
import { UserProfileMenu } from './user-profile-menu';

export type ProfileShellNav = 'profile' | 'security' | 'activity' | 'kyc';

const NAV_IDLE_CLASS =
  'flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25';
const NAV_ACTIVE_CLASS =
  'flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-orca-accent bg-white/10 px-4 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25';

interface ProfileShellProps {
  user: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
  children: React.ReactNode;
  /** Menu sidebar yang aktif (default: Profil Saya). */
  activeNav?: ProfileShellNav;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Tata letak Pola B untuk PB-09 sesuai wf9-profil-dan-pengaturan-akun.md & mo9-profil-dan-pengaturan-akun.html:
 * - Desktop: fixed left sidebar 240px (#0B192C) + konten utama maks 960px
 * - Mobile: sticky header 64px + bottom navigation bar 48px
 */
export function ProfileShell({ user, children, activeNav = 'profile' }: ProfileShellProps) {
  const dashboardMeta = DASHBOARD_ROUTES[user.accountType];
  const roleLabel = ACCOUNT_TYPE_DISPLAY_LABELS[user.accountType];
  const initials = getInitials(user.fullName);

  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      {/* Sidebar Desktop (240px, #0B192C) */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between bg-orca-primary p-6 text-white lg:flex">
        <div>
          <OrcaLogo variant="dark" href={dashboardMeta.path} showBadge />
          <nav className="mt-8 space-y-2" aria-label="Navigasi utama">
            <Link
              href={dashboardMeta.path}
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <LayoutDashboard className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            {user.accountType === 'company_admin' && (
              <>
                <Link
                  href="/organisasi"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <Building2 className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Organisasi</span>
                </Link>
                <Link
                  href="/peserta"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <Users className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Peserta</span>
                </Link>
                <Link
                  href="/orca-pod"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <PieChart className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Orca Pod</span>
                </Link>
                <Link
                  href="/integrasi"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <Plug className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Integrasi</span>
                </Link>
              </>
            )}
            {user.accountType !== 'company_admin' && (
              <>
                <Link
                  href="/produk"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <TrendingUp className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Produk</span>
                </Link>
                <Link
                  href="/orca-stream/portofolio"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <PieChart className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Portofolio</span>
                </Link>
                <Link
                  href="/orca-goals"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <Target className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Orca Goals</span>
                </Link>
                <Link
                  href="/orca-sonar"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <Radar className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Orca Sonar</span>
                </Link>
              </>
            )}
            {user.accountType === 'employee' && (
              <>
                <Link
                  href="/program/persetujuan"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <FileCheck className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Persetujuan</span>
                </Link>
                <Link
                  href="/orca-stream"
                  className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <CalendarClock className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Orca Stream</span>
                </Link>
              </>
            )}
            <Link
              href="/notifikasi"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-4 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Bell className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Notifikasi</span>
            </Link>
            <Link
              href={PROFILE_PATH}
              aria-current={activeNav === 'profile' ? 'page' : undefined}
              className={activeNav === 'profile' ? NAV_ACTIVE_CLASS : NAV_IDLE_CLASS}
            >
              <User
                className={`h-5 w-5 shrink-0 ${activeNav === 'profile' ? 'text-orca-accent' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Profil Saya</span>
            </Link>
            {user.accountType !== 'company_admin' && (
              <Link
                href={KYC_VERIFY_PATH}
                aria-current={activeNav === 'kyc' ? 'page' : undefined}
                className={activeNav === 'kyc' ? NAV_ACTIVE_CLASS : NAV_IDLE_CLASS}
              >
                <IdCard
                  className={`h-5 w-5 shrink-0 ${activeNav === 'kyc' ? 'text-orca-accent' : ''}`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>Verifikasi KYC</span>
              </Link>
            )}
            <Link
              href={SECURITY_PATH}
              aria-current={activeNav === 'security' ? 'page' : undefined}
              className={activeNav === 'security' ? NAV_ACTIVE_CLASS : NAV_IDLE_CLASS}
            >
              <Lock
                className={`h-5 w-5 shrink-0 ${activeNav === 'security' ? 'text-orca-accent' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Keamanan &amp; Privasi</span>
            </Link>
            <Link
              href={ACTIVITY_PATH}
              aria-current={activeNav === 'activity' ? 'page' : undefined}
              className={activeNav === 'activity' ? NAV_ACTIVE_CLASS : NAV_IDLE_CLASS}
            >
              <ShieldCheck
                className={`h-5 w-5 shrink-0 ${activeNav === 'activity' ? 'text-orca-accent' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Aktivitas</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3 border-t border-white/10 pt-4">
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
      </aside>

      {/* Header Mobile (<1024px) */}
      <header className="sticky top-0 z-30 flex min-h-[64px] items-center justify-between gap-2 border-b border-orca-border-subtle bg-white px-4 lg:hidden">
        <OrcaLogo href={dashboardMeta.path} showBadge={false} />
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
      <main className="pb-24 lg:ml-60 lg:pb-10">
        <div className="mx-auto max-w-[960px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Navigasi Bawah Mobile (<1024px) */}
      <nav
        className={`fixed inset-x-0 bottom-0 z-30 grid gap-1 border-t border-orca-border-subtle bg-white px-1.5 py-2 lg:hidden ${
          user.accountType === 'company_admin' || user.accountType === 'employee'
            ? 'grid-cols-5'
            : 'grid-cols-3'
        }`}
        aria-label="Navigasi bawah"
      >
        <Link
          href={dashboardMeta.path}
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-xs font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <LayoutDashboard className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Dashboard</span>
        </Link>
        {user.accountType !== 'company_admin' && (
          <Link
            href="/produk"
            className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-xs font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <TrendingUp className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            <span className="mt-0.5">Produk</span>
          </Link>
        )}
        {user.accountType === 'employee' && (
          <>
            <Link
              href="/program/persetujuan"
              className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <FileCheck className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              <span className="mt-0.5">Program</span>
            </Link>
            <Link
              href="/orca-stream"
              className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <CalendarClock className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              <span className="mt-0.5">Stream</span>
            </Link>
          </>
        )}
        {user.accountType === 'company_admin' && (
          <>
            <Link
              href="/organisasi"
              className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-xs font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Building2 className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              <span className="mt-0.5">Organisasi</span>
            </Link>
            <Link
              href="/peserta"
              className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-xs font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Users className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              <span className="mt-0.5">Peserta</span>
            </Link>
            <Link
              href="/orca-pod"
              className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-xs font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <PieChart className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              <span className="mt-0.5">Orca Pod</span>
            </Link>
          </>
        )}
        <Link
          href={PROFILE_PATH}
          aria-current="page"
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn bg-orca-surface-muted/70 text-xs font-semibold text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <User className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Profil</span>
        </Link>
      </nav>
    </div>
  );
}
