'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  Lock,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { INVESTMENT_CATALOG_PATH, RDPU_COPY as C } from '../constants/rdpu-catalog';

export type RdpuStatusScreenKind = 'session_expired' | 'no_access' | 'not_found' | 'load_failed';

interface RdpuStatusScreenProps {
  kind: RdpuStatusScreenKind;
  message?: string;
  actionHref?: string;
  actionLabel?: string;
  isRetrying?: boolean;
  onRetry?: () => void;
}

/**
 * Layar state penuh PB-15 sesuai wf15 & mo15:
 * - AF-01: Sesi Berakhir
 * - AF-02: Layanan Tidak Tersedia (Akses Ditolak)
 * - AF-04: Produk Tidak Tersedia
 * - EF-01: Katalog Gagal Dimuat
 */
export function RdpuStatusScreen({
  kind,
  message,
  actionHref,
  actionLabel,
  isRetrying = false,
  onRetry,
}: RdpuStatusScreenProps) {
  const configs: Record<
    RdpuStatusScreenKind,
    {
      title: string;
      defaultMessage: string;
      iconBg: string;
      iconColor: string;
      boxClass: string;
      Icon: typeof AlertCircle;
      defaultHref: string;
      defaultLabel: string;
    }
  > = {
    session_expired: {
      title: C.af01Title,
      defaultMessage: C.af01Message,
      iconBg: 'bg-orca-status-warning-bg',
      iconColor: 'text-orca-status-warning',
      boxClass: 'border-orca-status-warning bg-orca-status-warning-bg',
      Icon: AlertTriangle,
      defaultHref: `${LOGIN_PATH}?reason=session_expired`,
      defaultLabel: C.af01Button,
    },
    no_access: {
      title: C.af02Title,
      defaultMessage: C.af02Message,
      iconBg: 'bg-orca-status-error-bg',
      iconColor: 'text-orca-status-error',
      boxClass: 'border-orca-status-error bg-orca-status-error-bg',
      Icon: Lock,
      defaultHref: PROFILE_PATH,
      defaultLabel: C.af02Button,
    },
    not_found: {
      title: C.af04Title,
      defaultMessage: C.af04Message,
      iconBg: 'bg-orca-status-error-bg',
      iconColor: 'text-orca-status-error',
      boxClass: 'border-orca-status-error bg-orca-status-error-bg',
      Icon: AlertCircle,
      defaultHref: INVESTMENT_CATALOG_PATH,
      defaultLabel: C.backToCatalog,
    },
    load_failed: {
      title: C.catalogFailTitle,
      defaultMessage: C.ef01Banner,
      iconBg: 'bg-orca-status-error-bg',
      iconColor: 'text-orca-status-error',
      boxClass: 'border-orca-status-error bg-orca-status-error-bg',
      Icon: AlertCircle,
      defaultHref: INVESTMENT_CATALOG_PATH,
      defaultLabel: C.retryButton,
    },
  };

  const config = configs[kind];
  const Icon = config.Icon;
  const resolvedHref = actionHref ?? config.defaultHref;
  const resolvedLabel = actionLabel ?? config.defaultLabel;

  return (
    <Card className="mx-auto mt-6 max-w-[560px] text-center">
      <span
        className={`mx-auto grid h-12 w-12 place-items-center rounded-full ${config.iconBg}`}
        aria-hidden="true"
      >
        <Icon className={`h-6 w-6 ${config.iconColor}`} strokeWidth={2} />
      </span>
      <h1 className="mt-3 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
        {config.title}
      </h1>
      <p
        role="alert"
        className={`mt-3 rounded-xl border p-4 text-left text-sm leading-5 text-orca-ink-body ${config.boxClass}`}
      >
        {message ?? config.defaultMessage}
      </p>

      <div className="mt-6 flex justify-center">
        {kind === 'load_failed' && onRetry ? (
          <Button
            type="button"
            variant="primary"
            onClick={onRetry}
            isLoading={isRetrying}
            loadingText="Memuat ulang..."
            leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
            className="w-full sm:w-auto"
          >
            {resolvedLabel}
          </Button>
        ) : (
          <Link
            href={resolvedHref}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            {resolvedLabel}
          </Link>
        )}
      </div>
    </Card>
  );
}

/** Empty state katalog (AF-03) dan hasil filter kosong. */
export function RdpuEmptyState({
  isFiltered,
  isFailed = false,
  onResetFilter,
}: {
  isFiltered: boolean;
  isFailed?: boolean;
  onResetFilter?: () => void;
}) {
  return (
    <div className="rounded-orca-card border border-dashed border-orca-border bg-white p-8 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-surface-muted">
        {isFailed ? (
          <AlertCircle className="h-6 w-6 text-orca-status-error" strokeWidth={2} aria-hidden="true" />
        ) : (
          <TrendingUp className="h-6 w-6 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
        )}
      </span>
      <h3 className="mt-3 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
        {isFailed ? C.catalogFailTitle : isFiltered ? C.filteredEmptyTitle : C.emptyTitle}
      </h3>
      <p className="mx-auto mt-1 max-w-md text-sm leading-5 text-orca-ink-body">
        {isFailed ? C.catalogFailBody : isFiltered ? C.filteredEmptyMessage : C.emptyMessage}
      </p>
      {isFiltered && onResetFilter && (
        <div className="mt-5 flex justify-center">
          <Button type="button" variant="secondary" onClick={onResetFilter}>
            {C.resetFilterButton}
          </Button>
        </div>
      )}
    </div>
  );
}

/** Skeleton loader katalog PB-15 sesuai mo15 (#E2E8F0). */
export function RdpuCatalogSkeleton() {
  return (
    <div>
      <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
        {C.pageTitle}
      </h1>
      <p className="mt-2 flex items-center gap-2 text-sm text-orca-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
        <span>{C.loadingText}</span>
      </p>
      <div className="mt-4 h-16 animate-pulse rounded-orca-card bg-orca-border-subtle" aria-hidden="true" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2" aria-busy="true">
        <div className="h-64 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-64 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-64 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-64 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
    </div>
  );
}
