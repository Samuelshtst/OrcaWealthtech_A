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
import { Button, Card } from '@/shared/components/ui';
import {
  HRIS_COPY as C,
  HRIS_INTEGRATION_PATH,
  HRIS_PROFILE_PATH,
} from '../constants/hris-integration';

/**
 * Skeleton loading pemuatan daftar koneksi & riwayat (wf14 & mo14).
 */
export function HrisIntegrationLoadingSkeleton() {
  return (
    <div aria-busy="true">
      <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
        {C.pageTitle}
      </h1>
      <p className="mt-3 flex items-center gap-2 text-sm text-orca-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{C.loadingText}</span>
      </p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[340px_1fr]">
        <div className="h-48 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-64 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
    </div>
  );
}

interface HrisStatusScreenProps {
  kind: 'session_expired' | 'unauthorized_role' | 'cross_org_forbidden' | 'load_failed';
  message?: string;
  fallbackPath?: string;
  fallbackLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
}

/**
 * Layar status penuh untuk AF-01 (Sesi Berakhir), AF-02 (Tanpa Kewenangan),
 * EF-02 (Akses Lintas Perusahaan), dan EF-01 (Gangguan Layanan).
 */
export function HrisStatusScreen({
  kind,
  message,
  fallbackPath,
  fallbackLabel,
  isRetrying = false,
  onRetry,
}: HrisStatusScreenProps) {
  if (kind === 'session_expired') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
          <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-3 font-heading text-[18px] font-semibold text-orca-ink-heading">
          {C.af01Title}
        </h1>
        <p
          role="alert"
          className="mt-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          {message || C.af01SessionExpired}
        </p>
        <div className="mt-6">
          <Link
            href={`${LOGIN_PATH}?reason=session_expired`}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            {C.af01Button}
          </Link>
        </div>
      </Card>
    );
  }

  if (kind === 'unauthorized_role') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
          <Lock className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-3 font-heading text-[18px] font-semibold text-orca-ink-heading">
          {C.af02Title}
        </h1>
        <p
          role="alert"
          className="mt-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          {message || C.af02NoPermission}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={HRIS_PROFILE_PATH}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            {C.af02Button}
          </Link>
          {fallbackPath && fallbackLabel && (
            <Link
              href={fallbackPath}
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
            >
              {fallbackLabel}
            </Link>
          )}
        </div>
      </Card>
    );
  }

  if (kind === 'cross_org_forbidden') {
    return (
      <Card className="mx-auto mt-6 max-w-[560px] text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
          <Lock className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-3 font-heading text-[18px] font-semibold text-orca-ink-heading">
          {C.ef02Title}
        </h1>
        <p
          role="alert"
          className="mt-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
        >
          {message || C.ef02CrossCompany}
        </p>
        <div className="mt-6">
          <Link
            href={HRIS_INTEGRATION_PATH}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            {C.ef02Button}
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
      <h1 className="mt-3 font-heading text-[18px] font-semibold text-orca-ink-heading">
        Integrasi Tidak Dapat Dimuat
      </h1>
      <p
        role="alert"
        className="mt-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-left text-sm leading-5 text-orca-ink-body"
      >
        {message || C.ef01ServiceUnavailable}
      </p>
      {onRetry && (
        <div className="mt-6">
          <Button
            type="button"
            variant="primary"
            isLoading={isRetrying}
            loadingText="Memuat Ulang..."
            leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
            onClick={onRetry}
            className="w-full sm:w-auto"
          >
            {C.retryButton}
          </Button>
        </div>
      )}
    </Card>
  );
}
