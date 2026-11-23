'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, AlertTriangle, Loader2, Lock, RefreshCw } from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { cn } from '@/shared/lib/utils';
import { COMPANY_PROFILE_PATH } from '../constants/company-dashboard';
import {
  ORGANIZATION_COPY as C,
  ORGANIZATION_SETTINGS_PATH,
} from '../constants/organization-management';

/**
 * State Loading PB-12 sesuai wf12 & mo12 (skeleton #E2E8F0 + "Memuat data organisasi...").
 */
export function OrganizationLoadingSkeleton() {
  return (
    <div>
      <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
        {C.pageTitle}
      </h1>
      <p className="mt-3 flex items-center gap-2 text-sm text-orca-ink-muted" role="status">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{C.loadingText}</span>
      </p>

      <div className="mt-6 grid gap-4" aria-busy="true">
        <div className="h-64 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-40 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
    </div>
  );
}

export type OrganizationStatusScreenKind =
  | 'session_expired'
  | 'non_admin'
  | 'cross_org_forbidden'
  | 'invitation_expired'
  | 'invitation_invalid'
  | 'load_failed';

interface OrganizationStatusScreenProps {
  kind: OrganizationStatusScreenKind;
  message?: string;
  fallbackPath?: string;
  fallbackLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
}

/**
 * Layar status penuh PB-12 sesuai wf12 & mo12:
 * - AF-01: Sesi Berakhir -> Masuk
 * - AF-02: Bukan Admin Aktif -> Lihat Profil Saya (+ dashboard peran opsional)
 * - AF-03: Tanpa Kewenangan Organisasi -> Kembali ke Organisasi Saya
 * - EF-03: Undangan Kedaluwarsa -> Kembali
 * - EF-01: Gagal muat layanan -> Coba Lagi
 */
export function OrganizationStatusScreen({
  kind,
  message,
  fallbackPath,
  fallbackLabel,
  isRetrying = false,
  onRetry,
}: OrganizationStatusScreenProps) {
  const config = {
    session_expired: {
      Icon: AlertTriangle,
      iconColor: 'text-orca-status-warning',
      bg: 'bg-orca-status-warning-bg',
      border: 'border-orca-status-warning',
      title: 'Sesi Berakhir',
      defaultMessage: C.af01SessionExpired,
    },
    non_admin: {
      Icon: Lock,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: 'Akses Ditolak',
      defaultMessage: C.af02NonAdminForbidden,
    },
    cross_org_forbidden: {
      Icon: Lock,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: 'Akses Ditolak',
      defaultMessage: C.af03CrossOrgForbidden,
    },
    invitation_expired: {
      Icon: AlertCircle,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: 'Undangan Kedaluwarsa',
      defaultMessage: C.ef03InvitationExpired,
    },
    invitation_invalid: {
      Icon: AlertCircle,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: 'Undangan Tidak Tersedia',
      defaultMessage: C.invitationNotFound,
    },
    load_failed: {
      Icon: AlertCircle,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: 'Data Organisasi Tidak Dapat Dimuat',
      defaultMessage: C.ef01ServiceError,
    },
  }[kind];

  const { Icon, iconColor, bg, border, title, defaultMessage } = config;
  const primaryButtonClass =
    'mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto';
  const secondaryButtonClass =
    'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto';

  return (
    <section
      aria-labelledby="org-status-title"
      className="mx-auto mt-6 max-w-[560px] rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 text-center shadow-orca-card"
    >
      <span className={cn('mx-auto grid h-12 w-12 place-items-center rounded-full', bg)}>
        <Icon className={cn('h-6 w-6', iconColor)} strokeWidth={2} aria-hidden="true" />
      </span>

      <h1
        id="org-status-title"
        className="mt-3 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
      >
        {title}
      </h1>

      <p
        role="alert"
        className={cn(
          'mt-3 rounded-orca-btn border p-4 text-left text-sm leading-5 text-orca-ink-body',
          border,
          bg
        )}
      >
        {message ?? defaultMessage}
      </p>

      {kind === 'session_expired' && (
        <Link href={`${LOGIN_PATH}?reason=session_expired`} className={primaryButtonClass}>
          Masuk
        </Link>
      )}

      {kind === 'non_admin' && (
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={COMPANY_PROFILE_PATH} className={cn(primaryButtonClass, 'mt-0')}>
            Lihat Profil Saya
          </Link>
          {fallbackPath && (
            <Link href={fallbackPath} className={secondaryButtonClass}>
              {fallbackLabel ? `Ke ${fallbackLabel}` : 'Kembali ke Dashboard'}
            </Link>
          )}
        </div>
      )}

      {kind === 'cross_org_forbidden' && (
        <Link href={ORGANIZATION_SETTINGS_PATH} className={primaryButtonClass}>
          Kembali ke Organisasi Saya
        </Link>
      )}

      {(kind === 'invitation_expired' || kind === 'invitation_invalid') && (
        <Link href={fallbackPath ?? ORGANIZATION_SETTINGS_PATH} className={primaryButtonClass}>
          Kembali
        </Link>
      )}

      {kind === 'load_failed' && (
        <button
          type="button"
          disabled={isRetrying}
          onClick={onRetry}
          className={primaryButtonClass}
        >
          {isRetrying ? (
            <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} aria-hidden="true" />
          ) : (
            <RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          )}
          <span>{isRetrying ? C.loadingText : 'Coba Lagi'}</span>
        </button>
      )}
    </section>
  );
}
