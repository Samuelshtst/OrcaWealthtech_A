'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { NAV_LINKS } from '../constants/landing-data';
import { Button } from '@/shared/components/ui/button';

export function LandingHeader() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-orca-border-subtle bg-white/95 backdrop-blur transition-all">
      <div className="mx-auto flex min-h-[64px] max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <OrcaLogo />

        {/* Desktop Navigation Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi Utama">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="inline-flex min-h-[48px] items-center rounded-lg px-3.5 text-sm font-semibold text-orca-ink-body transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop & Mobile Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Tombol Masuk */}
          <Link href="/login">
            <Button variant="secondary" size="default" className="text-sm">
              Masuk
            </Button>
          </Link>

          {/* Tombol Daftar Gratis (Desktop / Tablet) */}
          <Link href="/register" className="hidden sm:inline-flex">
            <Button variant="primary" size="default" className="text-sm">
              Daftar Gratis
            </Button>
          </Link>

          {/* Mobile Hamburger Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-orca-btn border border-orca-border bg-white text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent lg:hidden"
            aria-label={isMobileMenuOpen ? 'Tutup Menu' : 'Buka Menu'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation Menu */}
      {isMobileMenuOpen && (
        <div className="border-t border-orca-border-subtle bg-white px-4 py-4 shadow-lg lg:hidden">
          <nav className="flex flex-col space-y-1" aria-label="Navigasi Mobile">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex min-h-[48px] items-center rounded-lg px-4 text-base font-semibold text-orca-ink-body transition-colors hover:bg-orca-surface-muted hover:text-orca-primary"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 flex flex-col space-y-2 pt-2 border-t border-orca-border-subtle sm:hidden">
            <Link href="/register" onClick={() => setIsMobileMenuOpen(false)} className="w-full">
              <Button variant="primary" size="default" className="w-full">
                Daftar Gratis
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
