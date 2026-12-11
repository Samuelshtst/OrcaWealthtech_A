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
            <OrcaLogo variant="dark" href="/" />
          </div>

          {/* Tautan Navigasi Footer Touch 48px */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 md:justify-end">
            <Link
              href="/#tentang"
              className="inline-flex min-h-[48px] items-center rounded-lg px-3 text-sm font-semibold text-orca-border transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              Tentang
            </Link>
            <Link
              href="/#layanan"
              className="inline-flex min-h-[48px] items-center rounded-lg px-3 text-sm font-semibold text-orca-border transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              Layanan
            </Link>
            <Link
              href="/faq"
              className="inline-flex min-h-[48px] items-center rounded-lg px-3 text-sm font-semibold text-orca-border transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              FAQ
            </Link>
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

          {/* Hak Cipta & Tautan Legal */}
          <div className="md:col-span-2 flex flex-col gap-2 border-t border-white/10 pt-4 text-xs text-orca-ink-muted sm:flex-row sm:items-center sm:justify-between">
            <p>
              &copy; {new Date().getFullYear()} Orca Wealthtech. Seluruh hak cipta dilindungi undang-undang.
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link
                href="/kebijakan-privasi"
                className="inline-flex min-h-[48px] items-center rounded-lg px-2 text-xs font-medium text-orca-border/80 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
              >
                Kebijakan Privasi
              </Link>
              <span aria-hidden="true" className="text-white/25">
                &middot;
              </span>
              <Link
                href="/syarat-ketentuan"
                className="inline-flex min-h-[48px] items-center rounded-lg px-2 text-xs font-medium text-orca-border/80 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
              >
                Syarat &amp; Ketentuan
              </Link>
              <span aria-hidden="true" className="text-white/25">
                &middot;
              </span>
              <Link
                href="/faq"
                className="inline-flex min-h-[48px] items-center rounded-lg px-2 text-xs font-medium text-orca-border/80 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
              >
                FAQ Brand
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
