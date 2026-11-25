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
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { PROGRAM_CONSENT_COPY as C } from '../constants/program-consent';

export type ProgramConsentBannerTone = 'info' | 'warning' | 'error' | 'success';

interface ProgramConsentAlertBannerProps {
  tone: ProgramConsentBannerTone;
  message: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
}

const BANNER_STYLES: Record<
  ProgramConsentBannerTone,
  { container: string; iconColor: string; role: 'alert' | 'status' }
> = {
  info: {
    container: 'border-orca-status-info bg-orca-status-info-bg text-orca-ink-body',
    iconColor: 'text-orca-status-info',
    role: 'status',
  },
  warning: {
    container: 'border-orca-status-warning bg-orca-status-warning-bg text-orca-ink-body',
    iconColor: 'text-orca-status-warning',
    role: 'status',
  },
  error: {
    container: 'border-orca-status-error bg-orca-status-error-bg text-orca-ink-body',
    iconColor: 'text-orca-status-error',
    role: 'alert',
  },
  success: {
    container: 'border-orca-status-success bg-orca-status-success-bg text-orca-ink-body',
    iconColor: 'text-orca-status-success',
    role: 'status',
  },
};

export function ProgramConsentAlertBanner({
  tone,
  message,
  onRetry,
  isRetrying = false,
  className = '',
}: ProgramConsentAlertBannerProps) {
  const style = BANNER_STYLES[tone];

  return (
    <div
      role={style.role}
      className={`mt-4 flex items-start gap-3 rounded-xl border p-4 text-sm leading-5 ${style.container} ${className}`}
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
        {onRetry && (
          <div className="mt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              isLoading={isRetrying}
              loadingText="Mencoba lagi..."
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
              className="w-full sm:w-auto"
            >
              {C.retryButtonText}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Skeleton pemuatan informasi program sesuai wf16 & mo16. */
export function ProgramConsentSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
        {C.pageTitle}
      </h1>
      <p className="mt-3 flex items-center gap-2 text-sm text-orca-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{C.loadingText}</span>
      </p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="h-56 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-56 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-32 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-32 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
    </div>
  );
}

export type ProgramConsentStatusScreenKind =
  | 'session_expired'
  | 'inactive_account'
  | 'not_eligible'
  | 'no_terms'
  | 'load_failed';

interface ProgramConsentStatusScreenProps {
  kind: ProgramConsentStatusScreenKind;
  message?: string;
  reasonDetail?: string;
  actionHref?: string;
  actionLabel?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}

/**
 * Layar status penuh untuk skenario AF-01 (sesi/akun), AF-02 (tidak memenuhi syarat),
 * EF-01 (dokumen ketentuan belum tersedia), dan gagal muat layanan.
 */
export function ProgramConsentStatusScreen({
  kind,
  message,
  reasonDetail,
  actionHref,
  actionLabel,
  onRetry,
  isRetrying = false,
}: ProgramConsentStatusScreenProps) {
  if (kind === 'session_expired') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
          <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-3 font-heading text-[20px] font-semibold leading-7 text-orca-ink-heading">
          {C.af01SessionTitle}
        </h1>
        <p
          role="alert"
          className="mt-3 rounded-xl border border-orca-status-warning bg-orca-status-warning-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          {message ?? C.af01SessionMessage}
        </p>
        <Link
          href={`${LOGIN_PATH}?reason=session_expired`}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          {C.af01SessionButton}
        </Link>
      </Card>
    );
  }

  if (kind === 'inactive_account') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
          <Lock className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-3 font-heading text-[20px] font-semibold leading-7 text-orca-ink-heading">
          {C.af01InactiveTitle}
        </h1>
        <p
          role="alert"
          className="mt-3 rounded-xl border border-orca-status-error bg-orca-status-error-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          {message ?? C.af01InactiveMessage}
        </p>
        <Link
          href={actionHref ?? PROFILE_PATH}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          {actionLabel ?? C.af01InactiveButton}
        </Link>
      </Card>
    );
  }

  if (kind === 'not_eligible') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
          <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-3 font-heading text-[20px] font-semibold leading-7 text-orca-ink-heading">
          {C.af02Title}
        </h1>
        <div
          role="alert"
          className="mt-3 space-y-2 rounded-xl border border-orca-status-warning bg-orca-status-warning-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          <p className="font-medium text-orca-ink-heading">{message ?? C.af02Message}</p>
          {reasonDetail && <p>{reasonDetail}</p>}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href={actionHref ?? PROFILE_PATH}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            {actionLabel ?? C.af02ButtonProfile}
          </Link>
          <Link
            href={DASHBOARD_ROUTES.employee.path}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            {C.ef01BackButton}
          </Link>
        </div>
      </Card>
    );
  }

  if (kind === 'no_terms') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
          <AlertCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-3 font-heading text-[20px] font-semibold leading-7 text-orca-ink-heading">
          {C.ef01Title}
        </h1>
        <p
          role="alert"
          className="mt-3 rounded-xl border border-orca-status-error bg-orca-status-error-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          {message ?? C.ef01Message}
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {onRetry && (
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              isLoading={isRetrying}
              loadingText="Memuat ulang..."
              className="w-full"
            >
              {C.retryButtonText}
            </Button>
          )}
          <Link
            href={DASHBOARD_ROUTES.employee.path}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            {C.ef01BackButton}
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="mx-auto mt-6 max-w-[560px] text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
        <AlertCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
      </span>
      <h1 className="mt-3 font-heading text-[20px] font-semibold leading-7 text-orca-ink-heading">
        Gagal Memuat Halaman Persetujuan
      </h1>
      <p
        role="alert"
        className="mt-3 rounded-xl border border-orca-status-error bg-orca-status-error-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
      >
        {message ?? C.ef03Banner}
      </p>
      {onRetry && (
        <Button
          type="button"
          variant="primary"
          onClick={onRetry}
          isLoading={isRetrying}
          loadingText="Memuat ulang..."
          className="mt-6 w-full"
        >
          {C.retryButtonText}
        </Button>
      )}
    </Card>
  );
}
