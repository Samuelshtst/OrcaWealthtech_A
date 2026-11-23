'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, AlertTriangle, Loader2, Lock, RefreshCw } from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { cn } from '@/shared/lib/utils';
import {
  COMPANY_DASHBOARD_COPY as C,
  COMPANY_DASHBOARD_PATH,
  COMPANY_PROFILE_PATH,
} from '../constants/company-dashboard';

/**
 * State Loading PB-11 sesuai wf11 & mo11 (skeleton #E2E8F0 + "Memuat dashboard perusahaan...").
 */
export function CompanyDashboardLoadingSkeleton() {
  return (
    <div>
      <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
        {C.pageTitle}
      </h1>
      <p className="mt-1 text-sm text-orca-ink-body">{C.pageSubtitle}</p>

      <p className="mt-3 flex items-center gap-2 text-sm text-orca-ink-muted" role="status">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{C.loadingText}</span>
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2" aria-busy="true">
        <div className="h-28 animate-pulse rounded-orca-card bg-orca-border-subtle sm:col-span-2" />
        <div className="h-32 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-32 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-48 animate-pulse rounded-orca-card bg-orca-border-subtle sm:col-span-2" />
      </div>
    </div>
  );
}

export type CompanyDashboardStatusScreenKind =
  | 'session_expired'
  | 'unauthorized_org'
  | 'cross_org_forbidden'
  | 'load_failed';

interface CompanyDashboardStatusScreenProps {
  kind: CompanyDashboardStatusScreenKind;
  message?: string;
  fallbackPath?: string;
  fallbackLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
}

/**
 * Layar status penuh PB-11 sesuai wf11 & mo11:
 * - AF-01: Sesi Berakhir -> Masuk
 * - AF-02: Akun belum terverifikasi / tidak berwenang -> Lihat Profil Saya (atau Dashboard peran)
 * - EF-03: Akses lintas organisasi -> Kembali ke Dashboard Saya
 * - Gangguan layanan penuh -> Coba Lagi
 */
export function CompanyDashboardStatusScreen({
  kind,
  message,
  fallbackPath,
  fallbackLabel,
  isRetrying = false,
  onRetry,
}: CompanyDashboardStatusScreenProps) {
  const config = {
    session_expired: {
      Icon: AlertTriangle,
      iconColor: 'text-orca-status-warning',
      bg: 'bg-orca-status-warning-bg',
      border: 'border-orca-status-warning',
      title: C.af01Title,
      defaultMessage: C.af01Message,
    },
    unauthorized_org: {
      Icon: Lock,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: C.af02Title,
      defaultMessage: C.af02Message,
    },
    cross_org_forbidden: {
      Icon: Lock,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: C.ef03Title,
      defaultMessage: C.ef03Message,
    },
    load_failed: {
      Icon: AlertCircle,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
      border: 'border-orca-status-error',
      title: C.loadFailedTitle,
      defaultMessage: C.loadFailedMessage,
    },
  }[kind];

  const { Icon, iconColor, bg, border, title, defaultMessage } = config;
  const primaryButtonClass =
    'mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto';
  const secondaryButtonClass =
    'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto';

  return (
    <section
      aria-labelledby="company-dashboard-status-title"
      className="mx-auto mt-6 max-w-[560px] rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 text-center shadow-orca-card"
    >
      <span className={cn('mx-auto grid h-12 w-12 place-items-center rounded-full', bg)}>
        <Icon className={cn('h-6 w-6', iconColor)} strokeWidth={2} aria-hidden="true" />
      </span>

      <h1
        id="company-dashboard-status-title"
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
          {C.af01Button}
        </Link>
      )}

      {kind === 'unauthorized_org' && (
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={COMPANY_PROFILE_PATH} className={cn(primaryButtonClass, 'mt-0')}>
            {C.af02Button}
          </Link>
          {fallbackPath && (
            <Link href={fallbackPath} className={secondaryButtonClass}>
              {fallbackLabel ? `Ke ${fallbackLabel}` : 'Kembali ke Dashboard'}
            </Link>
          )}
        </div>
      )}

      {kind === 'cross_org_forbidden' && (
        <Link href={COMPANY_DASHBOARD_PATH} className={primaryButtonClass}>
          {C.ef03Button}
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
          <span>{isRetrying ? C.loadingText : C.retryButton}</span>
        </button>
      )}
    </section>
  );
}
