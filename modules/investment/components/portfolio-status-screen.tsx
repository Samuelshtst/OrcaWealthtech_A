'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  CloudOff,
  Lock,
  PieChart,
  Receipt,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { Button, Card } from '@/shared/components/ui';
import { ORCA_STREAM_PATH } from '../constants/orca-stream';
import { PORTFOLIO_COPY as C } from '../constants/portfolio';
import { INVESTMENT_CATALOG_PATH } from '../constants/rdpu-catalog';
import { TRANSACTION_HISTORY_PATH } from '../constants/transaction-history';

export type PortfolioStatusScreenVariant =
  | 'empty'
  | 'forbidden'
  | 'access_not_validated'
  | 'inactive_account'
  | 'owner_mismatch'
  | 'unavailable'
  | 'stale_expired';

interface PortfolioStatusScreenProps {
  variant: PortfolioStatusScreenVariant;
  message?: string;
  reasonDetail?: string;
  actionHref?: string;
  actionLabel?: string;
  pendingTransactionCount?: number;
  isEmployee?: boolean;
  hasActiveInstruction?: boolean;
  isRetrying?: boolean;
  onRetry?: () => void;
}

export function PortfolioStatusScreen({
  variant,
  message,
  reasonDetail,
  actionHref,
  actionLabel,
  pendingTransactionCount = 0,
  isEmployee = false,
  hasActiveInstruction = false,
  isRetrying = false,
  onRetry,
}: PortfolioStatusScreenProps) {
  if (variant === 'empty') {
    return (
      <Card className="flex flex-col items-center px-6 py-10 text-center lg:p-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-orca-surface-muted text-orca-secondary">
          <PieChart className="h-9 w-9" strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-2xl font-bold tracking-tight text-orca-ink-heading">
          {C.emptyTitle}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-orca-ink-body">
          {C.emptyDescription}
        </p>

        {pendingTransactionCount > 0 && (
          <div
            role="status"
            className="mt-4 max-w-lg rounded-xl border border-orca-status-info/40 bg-orca-status-info-bg px-4 py-3 text-left text-sm text-orca-ink-body"
          >
            <p className="font-semibold text-orca-ink-heading tabular-nums">
              {pendingTransactionCount} transaksi masih dalam proses pada Riwayat
            </p>
            <p className="mt-1 text-xs leading-5 text-orca-ink-body">
              {C.emptyPendingHintPrefix}
            </p>
          </div>
        )}

        <div className="mt-6 flex w-full max-w-md flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href={INVESTMENT_CATALOG_PATH}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <TrendingUp className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            <span>{C.viewProductsCta}</span>
          </Link>

          <Link
            href={TRANSACTION_HISTORY_PATH}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 py-3 text-base font-semibold text-orca-primary transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <Receipt className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            <span>{C.viewHistoryCta}</span>
          </Link>
        </div>

        {isEmployee && !hasActiveInstruction && (
          <Link
            href={ORCA_STREAM_PATH}
            className="mt-3 inline-flex min-h-[48px] items-center justify-center px-4 text-sm font-semibold text-orca-secondary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            {C.setupStreamCta}
          </Link>
        )}
      </Card>
    );
  }

  const configByVariant: Record<
    Exclude<PortfolioStatusScreenVariant, 'empty'>,
    {
      icon: React.ReactNode;
      iconBg: string;
      title: string;
      defaultMessage: string;
      showRetry: boolean;
    }
  > = {
    forbidden: {
      icon: <ShieldAlert className="h-9 w-9 text-orca-status-error" strokeWidth={2} aria-hidden="true" />,
      iconBg: 'bg-orca-status-error-bg',
      title: C.ef06Title,
      defaultMessage: C.ef06Message,
      showRetry: false,
    },
    owner_mismatch: {
      icon: <ShieldAlert className="h-9 w-9 text-orca-status-error" strokeWidth={2} aria-hidden="true" />,
      iconBg: 'bg-orca-status-error-bg',
      title: C.ef03Title,
      defaultMessage: C.ef03Message,
      showRetry: false,
    },
    access_not_validated: {
      icon: <Lock className="h-9 w-9 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />,
      iconBg: 'bg-orca-status-warning-bg',
      title: C.noAccessTitle,
      defaultMessage: C.noAccessMessage,
      showRetry: false,
    },
    inactive_account: {
      icon: <Lock className="h-9 w-9 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />,
      iconBg: 'bg-orca-status-warning-bg',
      title: C.inactiveAccountTitle,
      defaultMessage: C.inactiveAccountMessage,
      showRetry: false,
    },
    unavailable: {
      icon: <CloudOff className="h-9 w-9 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />,
      iconBg: 'bg-orca-status-warning-bg',
      title: C.af04Title,
      defaultMessage: C.af04Message,
      showRetry: true,
    },
    stale_expired: {
      icon: <CloudOff className="h-9 w-9 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />,
      iconBg: 'bg-orca-status-warning-bg',
      title: C.af04Title,
      defaultMessage: C.af05ExpiredMessage,
      showRetry: true,
    },
  };

  const cfg = configByVariant[variant];

  return (
    <Card className="flex flex-col items-center px-6 py-10 text-center lg:p-12">
      <div className={`flex h-16 w-16 items-center justify-center rounded-full ${cfg.iconBg}`}>
        {cfg.icon}
      </div>
      <h2 className="mt-4 font-heading text-2xl font-bold tracking-tight text-orca-ink-heading">
        {cfg.title}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-orca-ink-body">
        {message || cfg.defaultMessage}
      </p>
      {reasonDetail && (
        <p className="mt-2 max-w-md text-xs leading-5 text-orca-ink-muted">
          {reasonDetail}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {cfg.showRetry && onRetry && (
          <Button
            type="button"
            variant="primary"
            isLoading={isRetrying}
            loadingText={C.refreshingButton}
            leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
            onClick={onRetry}
          >
            {C.retryButton}
          </Button>
        )}

        {actionHref && actionLabel && (
          <Link
            href={actionHref}
            className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-6 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            {actionLabel}
          </Link>
        )}
      </div>
    </Card>
  );
}
