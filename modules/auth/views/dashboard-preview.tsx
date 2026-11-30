import * as React from 'react';
import Link from 'next/link';
import { Bell, ShieldCheck, TrendingUp, User } from 'lucide-react';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { HeaderNotificationBell } from '@/shared/components/notifications/header-notification-bell';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import { getAccountTypeOption } from '../constants/account-types';
import { DASHBOARD_ROUTES } from '../constants/login';
import { PROFILE_PATH } from '../constants/profile';
import { LogoutButton } from '../components/logout-button';
import { UserProfileMenu } from '../components/user-profile-menu';
import type { AuthSessionUser } from '../types/login';

interface DashboardPreviewViewProps {
  user: AuthSessionUser;
}

/**
 * Area privat dasar sesuai Pola B (wf3-logout.md) untuk verifikasi end-to-end
 * redirect berbasis peran (PB-02) dan alur Logout + proteksi sesi (PB-03).
 */
export function DashboardPreviewView({ user }: DashboardPreviewViewProps) {
  const roleOption = getAccountTypeOption(user.accountType);
  const dashboardMeta = DASHBOARD_ROUTES[user.accountType];

  return (
    <div className="min-h-screen bg-orca-surface-canvas lg:flex">
      {/* Sidebar Desktop (240px, #0B192C) */}
      <aside className="hidden w-[240px] shrink-0 flex-col justify-between bg-orca-primary p-6 text-white lg:flex">
        <div>
          <OrcaLogo variant="dark" href={dashboardMeta.path} />
          <nav className="mt-8 space-y-2" aria-label="Menu Dashboard">
            <div className="flex min-h-[48px] items-center gap-3 rounded-orca-btn border-2 border-orca-accent bg-white/10 px-3 text-sm font-semibold text-white">
              <roleOption.icon className="h-5 w-5 text-orca-accent" strokeWidth={2} aria-hidden="true" />
              <span>Ringkasan</span>
            </div>
            {user.accountType !== 'company_admin' && (
              <Link
                href="/produk"
                className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                <TrendingUp className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                <span>Produk</span>
              </Link>
            )}
            <Link
              href="/notifikasi"
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <Bell className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              <span>Notifikasi</span>
            </Link>
            <Link
              href={PROFILE_PATH}
              className="flex min-h-[48px] items-center gap-3 rounded-orca-btn px-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <User className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              <span>Profil Saya</span>
            </Link>
          </nav>
        </div>

        <p className="text-xs text-white/60">© 2026 Orca Wealthtech</p>
      </aside>

      {/* Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-orca-border-subtle bg-white">
          <div className="mx-auto flex min-h-[64px] max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="lg:hidden">
                <OrcaLogo href={dashboardMeta.path} showBadge={false} />
              </div>
              <h1 className="hidden font-heading text-lg font-bold text-orca-ink-heading lg:block">
                {dashboardMeta.label}
              </h1>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <HeaderNotificationBell />
              <UserProfileMenu user={user} />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mb-6 lg:hidden">
            <h1 className="font-heading text-2xl font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading">
              {dashboardMeta.label}
            </h1>
          </div>

          <Card className="max-w-2xl space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm text-orca-ink-muted">Selamat datang kembali,</p>
                <h2 className="mt-1 font-heading text-xl font-bold text-orca-ink-heading">
                  {user.fullName}
                </h2>
                <p className="mt-1 text-sm text-orca-ink-body">{user.email}</p>
              </div>
              <Badge variant="success">Aktif</Badge>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-orca-status-info/30 bg-orca-status-info-bg p-4 text-sm text-orca-ink-body">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                strokeWidth={2}
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-orca-ink-heading">
                  Sesi autentikasi Anda aktif ({roleOption.label})
                </p>
                <p className="mt-1">
                  Halaman ini dilindungi validasi sesi JWT &amp; database di sisi server. Gunakan
                  menu profil di kanan atas atau tombol di bawah untuk mengakhiri sesi Anda.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-orca-border-subtle pt-4">
              <span className="text-xs text-orca-ink-muted">
                Peran tersimpan: <strong className="text-orca-ink-heading">{user.accountType}</strong>
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {user.accountType !== 'company_admin' && (
                  <Link
                    href="/produk"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
                  >
                    <TrendingUp className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Lihat Produk RDPU</span>
                  </Link>
                )}
                <Link
                  href={PROFILE_PATH}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
                >
                  <User className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Profil Saya</span>
                </Link>
                <LogoutButton />
              </div>
            </div>
          </Card>
        </main>
      </div>
    </div>
  );
}
