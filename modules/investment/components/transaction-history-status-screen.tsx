'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, Lock, ShieldAlert } from 'lucide-react';
import { Button, Card } from '@/shared/components/ui';
import { TRANSACTION_HISTORY_COPY as C } from '../constants/transaction-history';

interface TransactionHistoryStatusScreenProps {
  variant: 'inactive_account' | 'forbidden' | 'load_failed';
  title?: string;
  message: string;
  reasonDetail?: string;
  actionHref?: string;
  actionLabel?: string;
  onRetry?: () => void;
}

export function TransactionHistoryStatusScreen({
  variant,
  title,
  message,
  reasonDetail,
  actionHref,
  actionLabel,
  onRetry,
}: TransactionHistoryStatusScreenProps) {
  const meta = {
    inactive_account: {
      icon: Lock,
      color: 'text-orca-secondary',
      defaultTitle: 'Akun Belum Aktif',
    },
    forbidden: {
      icon: ShieldAlert,
      color: 'text-orca-status-error',
      defaultTitle: C.af07Title,
    },
    load_failed: {
      icon: AlertCircle,
      color: 'text-orca-status-error',
      defaultTitle: C.ef06Title,
    },
  }[variant];

  const Icon = meta.icon;

  return (
    <Card className="mx-auto max-w-xl p-8 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-orca-surface-muted">
        <Icon className={`h-8 w-8 ${meta.color}`} strokeWidth={2} aria-hidden="true" />
      </div>
      <h1 className="font-heading text-2xl font-bold text-orca-ink-heading">
        {title ?? meta.defaultTitle}
      </h1>
      <p className="mt-2 text-sm text-orca-ink-body">{message}</p>
      {reasonDetail && (
        <p className="mt-2 text-xs text-orca-ink-muted">{reasonDetail}</p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <Button type="button" variant="primary" onClick={onRetry}>
            {C.retryButton}
          </Button>
        )}
        {actionHref && actionLabel && (
          <Link
            href={actionHref}
            className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            {actionLabel}
          </Link>
        )}
      </div>
    </Card>
  );
}
