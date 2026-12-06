'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { Button, Card } from '@/shared/components/ui';
import { PAYROLL_COPY as C } from '../constants/payroll-cycle';

interface PayrollStatusScreenProps {
  variant: 'unauthorized_role' | 'cross_org_forbidden' | 'load_failed' | 'session_expired';
  message: string;
  fallbackPath?: string;
  fallbackLabel?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function PayrollStatusScreen({
  variant,
  message,
  fallbackPath = '/dashboard/perusahaan',
  fallbackLabel = 'Kembali ke Dashboard',
  onRetry,
  isRetrying = false,
}: PayrollStatusScreenProps) {
  const isError = variant === 'load_failed';
  const title =
    variant === 'session_expired'
      ? 'Sesi Anda telah berakhir'
      : variant === 'load_failed'
        ? 'Gagal memuat data payroll'
        : 'Akses dibatasi';

  return (
    <Card className="mx-auto max-w-xl text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-surface-muted text-orca-secondary">
        {isError ? (
          <AlertCircle className="h-7 w-7 text-orca-status-error" strokeWidth={2} aria-hidden="true" />
        ) : (
          <ShieldAlert className="h-7 w-7 text-orca-primary" strokeWidth={2} aria-hidden="true" />
        )}
      </div>
      <h1 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
        {title}
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-orca-ink-body">{message}</p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {variant === 'session_expired' ? (
          <Link href={`${LOGIN_PATH}?reason=session_expired`}>
            <Button variant="primary">Masuk</Button>
          </Link>
        ) : variant === 'load_failed' && onRetry ? (
          <Button variant="primary" onClick={onRetry} isLoading={isRetrying}>
            <RefreshCw className="mr-2 h-4 w-4" strokeWidth={2} aria-hidden="true" />
            {C.cycleReloadButton}
          </Button>
        ) : (
          <Link href={fallbackPath}>
            <Button variant="primary">{fallbackLabel}</Button>
          </Link>
        )}
      </div>
    </Card>
  );
}

export function PayrollWorkspaceSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Memuat data payroll...">
      <div className="h-14 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-24 animate-pulse rounded-orca-card bg-orca-border-subtle" />
        <div className="h-24 animate-pulse rounded-orca-card bg-orca-border-subtle" />
      </div>
      <div className="h-64 animate-pulse rounded-orca-card bg-orca-border-subtle" />
    </div>
  );
}
