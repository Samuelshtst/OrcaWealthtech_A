'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { ORCA_STREAM_COPY as C } from '../constants/orca-stream';

export type OrcaStreamBannerTone = 'info' | 'warning' | 'error' | 'success';

interface OrcaStreamAlertBannerProps {
  tone: OrcaStreamBannerTone;
  message: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  isActionLoading?: boolean;
  className?: string;
}

const BANNER_STYLES: Record<
  OrcaStreamBannerTone,
  { container: string; iconColor: string; role: 'alert' | 'status' }
> = {
  info: {
    container: 'border-orca-status-info bg-orca-status-info-bg text-orca-ink-heading',
    iconColor: 'text-orca-status-info',
    role: 'status',
  },
  warning: {
    container: 'border-orca-status-warning bg-orca-status-warning-bg text-orca-ink-heading',
    iconColor: 'text-orca-status-warning',
    role: 'status',
  },
  error: {
    container: 'border-orca-status-error bg-orca-status-error-bg text-orca-ink-heading',
    iconColor: 'text-orca-status-error',
    role: 'alert',
  },
  success: {
    container: 'border-orca-status-success bg-orca-status-success-bg text-orca-ink-heading',
    iconColor: 'text-orca-status-success',
    role: 'status',
  },
};

export function OrcaStreamAlertBanner({
  tone,
  message,
  actionLabel,
  actionHref,
  onAction,
  isActionLoading = false,
  className = '',
}: OrcaStreamAlertBannerProps) {
  const style = BANNER_STYLES[tone];

  return (
    <div
      role={style.role}
      className={`flex items-start gap-3 rounded-orca-card border p-4 text-sm leading-5 ${style.container} ${className}`}
    >
      {tone === 'error' ? (
        <AlertCircle
          className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`}
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : tone === 'warning' ? (
        <AlertTriangle
          className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`}
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : tone === 'success' ? (
        <CheckCircle2
          className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`}
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : (
        <Info
          className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`}
          strokeWidth={2}
          aria-hidden="true"
        />
      )}

      <div className="min-w-0 flex-1">
        <p>{message}</p>
        {actionLabel && actionHref && (
          <div className="mt-3">
            <Link
              href={actionHref}
              className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              {actionLabel}
            </Link>
          </div>
        )}
        {actionLabel && !actionHref && onAction && (
          <div className="mt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onAction}
              isLoading={isActionLoading}
              loadingText="Memproses..."
              className="w-full sm:w-auto"
            >
              {actionLabel}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Skeleton pemuatan halaman Orca Stream sesuai wf.17 & mo.17. */
export function OrcaStreamSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <div>
        <h1 className="font-heading text-2xl font-bold leading-8 tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
          {C.pageTitle}
        </h1>
        <p className="mt-2 flex items-center gap-2 text-sm text-orca-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
          <span>{C.loadingText}</span>
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="space-y-4">
          <div className="h-5 w-1/3 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 animate-pulse rounded-lg bg-orca-border-subtle" />
        </Card>
        <Card className="space-y-4">
          <div className="h-5 w-1/2 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-12 animate-pulse rounded-lg bg-orca-border-subtle" />
        </Card>
      </div>
    </div>
  );
}

export type OrcaStreamStatusScreenKind =
  | 'session_expired'
  | 'inactive_account'
  | 'role_not_allowed'
  | 'load_failed';

interface OrcaStreamStatusScreenProps {
  kind: OrcaStreamStatusScreenKind;
  message?: string;
  reasonDetail?: string;
  actionHref?: string;
  actionLabel?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function OrcaStreamStatusScreen({
  kind,
  message,
  reasonDetail,
  actionHref,
  actionLabel,
  onRetry,
  isRetrying = false,
}: OrcaStreamStatusScreenProps) {
  if (kind === 'session_expired' || kind === 'inactive_account') {
    const isInactive = kind === 'inactive_account';
    return (
      <Card className="mx-auto mt-6 max-w-[520px] py-10 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
          <Lock className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
          {isInactive ? 'Akun Belum Aktif' : C.af01Title}
        </h1>
        <p role="alert" className="mt-2 text-sm text-orca-ink-body">
          {message ?? C.af01Message}
        </p>
        <Link
          href={isInactive ? (actionHref ?? PROFILE_PATH) : `${LOGIN_PATH}?reason=session_expired`}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40"
        >
          {isInactive ? (actionLabel ?? 'Lihat Profil Saya') : C.af01Button}
        </Link>
      </Card>
    );
  }

  if (kind === 'role_not_allowed') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] py-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
          <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
          Akses Khusus Karyawan Peserta Program
        </h1>
        <div
          role="alert"
          className="mt-3 space-y-2 rounded-xl border border-orca-status-warning bg-orca-status-warning-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          <p className="font-semibold text-orca-ink-heading">
            {message ?? 'Akses Orca Stream hanya untuk karyawan peserta program.'}
          </p>
          {reasonDetail && <p>{reasonDetail}</p>}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href={actionHref ?? PROFILE_PATH}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40"
          >
            {actionLabel ?? 'Lihat Profil Saya'}
          </Link>
          <Link
            href={DASHBOARD_ROUTES.employee.path}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40"
          >
            Kembali
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="mx-auto mt-6 max-w-[520px] py-8 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
        <AlertCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
        Gagal Memuat Pengaturan Orca Stream
      </h1>
      <p role="alert" className="mt-2 text-sm text-orca-ink-body">
        {message ?? C.ef02Banner}
      </p>
      {onRetry && (
        <Button
          type="button"
          variant="primary"
          onClick={onRetry}
          isLoading={isRetrying}
          loadingText="Memuat ulang..."
          leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
          className="mt-6 w-full"
        >
          {C.ef02RetryButton}
        </Button>
      )}
    </Card>
  );
}
