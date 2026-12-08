'use client';

import * as React from 'react';
import Link from 'next/link';
import { Banknote, Bell, CalendarClock, ClipboardCheck, CreditCard, FileCheck, IdCard, Landmark, LayoutDashboard, LogOut, PieChart, Radar, Scale, ShoppingBag, Target, TrendingUp, User } from 'lucide-react';
import { LogoutConfirmModal } from '@/modules/auth/components/logout-button';
import { UserProfileMenu } from '@/modules/auth/components/user-profile-menu';
import { LOGOUT_COPY } from '@/modules/auth/constants/login';
import { ACCOUNT_TYPE_DISPLAY_LABELS } from '@/modules/auth/constants/profile';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { HeaderNotificationBell } from '@/shared/components/notifications/header-notification-bell';
import {
  EMPLOYEE_DASHBOARD_PATH,
  EMPLOYEE_PROFILE_PATH,
  getUserInitials,
} from '../constants/employee-dashboard';

interface EmployeeDashboardShellProps {
  user: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
  children: React.ReactNode;
}

/**
 * Tata letak Pola B Dashboard Karyawan (PB-10) sesuai wf10 & mo10:
 * - Desktop (>=1024px): fixed left sidebar 240px (#0B192C) + konten utama maks 960px
 * - Mobile (<1024px): sticky top header 64px + fixed bottom navigation bar 48px
 */
export function EmployeeDashboardShell({ user, children }: EmployeeDashboardShellProps) {
  const [isLogoutOpen, setIsLogoutOpen] = React.useState(false);

  const initials = getUserInitials(user.fullName);
  const roleLabel = ACCOUNT_TYPE_DISPLAY_LABELS[user.accountType];

  return (
    <div className="min-h-screen bg-orca-surface-canvas text-orca-ink-body">
      {/* Sidebar Desktop (240px, #0B192C) */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between bg-orca-primary p-6 text-white lg:flex">
        <div>
          <OrcaLogo variant="dark" href={EMPLOYEE_DASHBOARD_PATH} showBadge />
          <nav className="mt-8 grid gap-2" aria-label="Navigasi utama">
            <Link
              href={EMPLOYEE_DASHBOARD_PATH}
              aria-current="page"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-orca-accent bg-white/10 px-4 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <LayoutDashboard
                className="h-5 w-5 shrink-0 text-orca-accent"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Dashboard</span>
            </Link>
            <Link
              href="/produk"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <TrendingUp className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Produk</span>
            </Link>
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
              href="/orca-sonar"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Radar className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Orca Sonar</span>
            </Link>
            <Link
              href="/notifikasi"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Bell className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Notifikasi</span>
            </Link>
            <Link
              href="/verifikasi-kyc"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <IdCard className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Verifikasi KYC</span>
            </Link>
            <Link
              href="/akun-investor"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Landmark className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Akun Investor</span>
            </Link>
            <Link
              href="/pesan-investasi"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <ShoppingBag className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Beli Reksa Dana</span>
            </Link>
            <Link
              href="/pembayaran-rekening"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <CreditCard className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Pembayaran & Rekening</span>
            </Link>
            <Link
              href="/pesanan/status"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <ClipboardCheck className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Status Pesanan</span>
            </Link>
            <Link
              href="/portofolio/penjualan-kembali"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Banknote className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Penjualan Kembali</span>
            </Link>
            <Link
              href="/penanganan-transaksi"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-transparent px-4 text-sm font-semibold text-orca-border transition-colors hover:bg-white/10 hover:text-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Scale className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Transaksi Bermasalah</span>
            </Link>
            <Link
              href={EMPLOYEE_PROFILE_PATH}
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
        <OrcaLogo href={EMPLOYEE_DASHBOARD_PATH} showBadge={false} />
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
        <div className="mx-auto max-w-[960px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Navigasi Bawah Mobile (<1024px) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 border-t border-orca-border-subtle bg-white px-2 py-2 lg:hidden"
        aria-label="Navigasi bawah"
      >
        <Link
          href={EMPLOYEE_DASHBOARD_PATH}
          aria-current="page"
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn bg-orca-surface-muted/70 text-[11px] font-semibold text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <LayoutDashboard
            className="h-5 w-5 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="mt-0.5">Dashboard</span>
        </Link>
        <Link
          href="/produk"
          className="flex min-h-[48px] flex-col items-center justify-center rounded-orca-btn text-[11px] font-semibold text-orca-ink-muted transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          <TrendingUp className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="mt-0.5">Produk</span>
        </Link>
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
        <Link
          href={EMPLOYEE_PROFILE_PATH}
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
