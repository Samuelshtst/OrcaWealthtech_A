'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronDown, IdCard, Landmark, Lock, LogOut, ShieldCheck, User } from 'lucide-react';
import { getAccountTypeOption } from '../constants/account-types';
import { KYC_VERIFY_PATH } from '../constants/kyc';
import { LOGOUT_COPY } from '../constants/login';
import { PROFILE_PATH } from '../constants/profile';
import { ACTIVITY_PATH, SECURITY_PATH } from '../constants/security';
import type { AuthSessionUser } from '../types/login';
import { LogoutConfirmModal } from './logout-button';

interface UserProfileMenuProps {
  user: Pick<AuthSessionUser, 'fullName' | 'email' | 'accountType'>;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Menu profil header dashboard (wf3-logout.md Layar 1) dengan item terbawah "Keluar Akun"
 * yang membuka dialog konfirmasi PB-03.
 */
export function UserProfileMenu({ user }: UserProfileMenuProps) {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const initials = getInitials(user.fullName);
  const roleLabel = getAccountTypeOption(user.accountType).label;

  React.useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleOpenLogout = () => {
    setIsMenuOpen(false);
    setIsLogoutOpen(true);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        aria-label={`Menu profil ${user.fullName}`}
        className="inline-flex min-h-[48px] items-center gap-2.5 rounded-orca-btn border border-orca-border-subtle bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-orca-surface-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent sm:px-3"
      >
        <span
          aria-hidden="true"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orca-primary font-heading text-xs font-bold text-white"
        >
          {initials}
        </span>
        <span className="hidden max-w-[160px] truncate text-sm font-semibold text-orca-ink-heading sm:block">
          {user.fullName}
        </span>
        <ChevronDown
          className="hidden h-4 w-4 text-orca-ink-muted sm:block"
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {isMenuOpen && (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-orca-card border border-orca-border-subtle bg-white p-2 shadow-orca-modal"
        >
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-orca-ink-heading">{user.fullName}</p>
            <p className="mt-0.5 truncate text-xs text-orca-ink-muted">{user.email}</p>
            <span className="mt-2 inline-flex rounded-orca-pill bg-orca-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-orca-secondary">
              {roleLabel}
            </span>
          </div>

          <div className="my-1 border-t border-orca-border-subtle" role="separator" />

          <Link
            href={PROFILE_PATH}
            role="menuitem"
            onClick={() => setIsMenuOpen(false)}
            className="flex min-h-[48px] w-full items-center gap-2.5 rounded-orca-input px-3 text-left text-sm font-semibold text-orca-ink-heading transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
          >
            <User className="h-5 w-5 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            <span>Profil Saya</span>
          </Link>

          {user.accountType !== 'company_admin' && (
            <>
              <Link
                href={KYC_VERIFY_PATH}
                role="menuitem"
                onClick={() => setIsMenuOpen(false)}
                className="flex min-h-[48px] w-full items-center gap-2.5 rounded-orca-input px-3 text-left text-sm font-semibold text-orca-ink-heading transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
              >
                <IdCard className="h-5 w-5 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
                <span>Verifikasi KYC</span>
              </Link>
              <Link
                href="/akun-investor"
                role="menuitem"
                onClick={() => setIsMenuOpen(false)}
                className="flex min-h-[48px] w-full items-center gap-2.5 rounded-orca-input px-3 text-left text-sm font-semibold text-orca-ink-heading transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
              >
                <Landmark className="h-5 w-5 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
                <span>Akun Investor</span>
              </Link>
            </>
          )}

          <Link
            href={SECURITY_PATH}
            role="menuitem"
            onClick={() => setIsMenuOpen(false)}
            className="flex min-h-[48px] w-full items-center gap-2.5 rounded-orca-input px-3 text-left text-sm font-semibold text-orca-ink-heading transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
          >
            <Lock className="h-5 w-5 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            <span>Keamanan &amp; Privasi</span>
          </Link>

          <Link
            href={ACTIVITY_PATH}
            role="menuitem"
            onClick={() => setIsMenuOpen(false)}
            className="flex min-h-[48px] w-full items-center gap-2.5 rounded-orca-input px-3 text-left text-sm font-semibold text-orca-ink-heading transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
          >
            <ShieldCheck className="h-5 w-5 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            <span>Aktivitas Akun</span>
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={handleOpenLogout}
            className="flex min-h-[48px] w-full items-center gap-2.5 rounded-orca-input px-3 text-left text-sm font-semibold text-orca-status-error transition-colors hover:bg-orca-status-error-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
          >
            <LogOut className="h-5 w-5 shrink-0 text-orca-status-error" strokeWidth={2} aria-hidden="true" />
            <span>{LOGOUT_COPY.triggerLabel}</span>
          </button>
        </div>
      )}

      <LogoutConfirmModal isOpen={isLogoutOpen} onClose={() => setIsLogoutOpen(false)} />
    </div>
  );
}
