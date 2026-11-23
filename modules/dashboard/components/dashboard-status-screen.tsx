'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { cn } from '@/shared/lib/utils';
import {
  EMPLOYEE_DASHBOARD_COPY as C,
  EMPLOYEE_DASHBOARD_PATH,
} from '../constants/employee-dashboard';

interface DashboardLoadingSkeletonProps {
  firstName?: string;
}

/**
 * State Loading PB-10 sesuai wf10 & mo10 (skeleton #E2E8F0 + "Memuat dashboard Anda...").
 */
export function DashboardLoadingSkeleton({ firstName }: DashboardLoadingSkeletonProps) {
  return (
    <div>
      <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
        {C.pageTitle}
      </h1>
      <p className="mt-1 text-sm text-orca-ink-body">
        {firstName
          ? `${C.greetingPrefix} ${firstName}. ${C.greetingSuffix}`
          : C.greetingSuffix}
      </p>

      <p className="mt-3 flex items-center gap-2 text-sm text-orca-ink-muted" role="status">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{C.loadingText}</span>
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-2" aria-busy="true">
        <div className="h-48 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-48 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3" aria-hidden="true">
        <div className="h-20 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-20 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-20 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
    </div>
  );
}

export type DashboardStatusScreenKind =
  | 'session_expired'
  | 'role_mismatch'
  | 'forbidden'
  | 'load_failed';

interface DashboardStatusScreenProps {
  kind: DashboardStatusScreenKind;
  message?: string;
  redirectPath?: string;
  targetLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
}

/**
 * Layar status penuh untuk EF-01 (Sesi Berakhir), EF-02 (Peran Bukan Karyawan),
 * EF-03 (Akses Ditolak), dan EF-04 (Gangguan Layanan) sesuai wf10 & mo10.
 */
export function DashboardStatusScreen({
  kind,
  message,
  redirectPath,
  targetLabel,
  isRetrying = false,
  onRetry,
}: DashboardStatusScreenProps) {
  const config = {
    session_expired: {
      Icon: AlertTriangle,
      iconColor: 'text-orca-status-warning',
      bg: 'bg-orca-status-warning-bg',
      border: 'border-orca-status-warning',
      title: C.ef01Title,
      defaultMessage: C.ef01Message,
    },
    role_mismatch: {
      Icon: AlertTriangle,
      iconColor: 'text-orca-status-warning',
      bg: 'bg-orca-status-warning-bg',
      border: 'border-orca-status-warning',
      title: C.ef02Title,
      defaultMessage: C.ef02Message,
    },
    forbidden: {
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
      title: C.ef04Title,
      defaultMessage: C.ef04Message,
    },
  }[kind];

  const { Icon, iconColor, bg, border, title, defaultMessage } = config;
  const primaryButtonClass =
    'mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto';

  return (
    <section
      aria-labelledby="dashboard-status-title"
      className="mx-auto mt-6 max-w-[560px] rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 text-center shadow-orca-card"
    >
      <span
        className={cn(
          'mx-auto grid h-12 w-12 place-items-center rounded-full',
          bg
        )}
      >
        <Icon className={cn('h-6 w-6', iconColor)} strokeWidth={2} aria-hidden="true" />
      </span>

      <h1
        id="dashboard-status-title"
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
          {C.ef01Button}
        </Link>
      )}

      {kind === 'role_mismatch' && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <Link href={redirectPath ?? '/'} className={cn(primaryButtonClass, 'mt-0')}>
            {C.ef02Button}
          </Link>
          {targetLabel && (
            <p className="text-xs text-orca-ink-muted">Tujuan: {targetLabel}</p>
          )}
        </div>
      )}

      {kind === 'forbidden' && (
        <Link href={EMPLOYEE_DASHBOARD_PATH} className={primaryButtonClass}>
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
          <span>{isRetrying ? C.loadingText : C.ef04Button}</span>
        </button>
      )}
    </section>
  );
}
