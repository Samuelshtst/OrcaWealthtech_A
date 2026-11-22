import React from 'react';
import Link from 'next/link';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';

export function LandingFooter() {
  return (
    <footer className="border-t border-white/10 bg-orca-primary text-orca-border">
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 md:items-center">
          {/* Logo Putih */}
          <div className="flex items-center">
            <OrcaLogo variant="dark" />
          </div>

          {/* Tautan Navigasi Footer Touch 48px */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 md:justify-end">
            <a
              href="#tentang"
              className="inline-flex min-h-[48px] items-center rounded-lg px-3 text-sm font-semibold text-orca-border transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              Tentang
            </a>
            <a
              href="#layanan"
              className="inline-flex min-h-[48px] items-center rounded-lg px-3 text-sm font-semibold text-orca-border transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              Layanan
            </a>
            <a
              href="#faq"
              className="inline-flex min-h-[48px] items-center rounded-lg px-3 text-sm font-semibold text-orca-border transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              FAQ
            </a>
            <Link
              href="/login"
              className="inline-flex min-h-[48px] items-center rounded-lg px-3 text-sm font-semibold text-orca-border transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[48px] items-center rounded-lg px-3 text-sm font-semibold text-orca-border transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              Daftar Gratis
            </Link>
          </div>

          {/* Hak Cipta */}
          <div className="md:col-span-2 pt-4 border-t border-white/10 text-xs text-orca-ink-muted">
            &copy; {new Date().getFullYear()} Orca Wealthtech. Seluruh hak cipta dilindungi undang-undang.
          </div>
        </div>
      </div>
    </footer>
  );
}
