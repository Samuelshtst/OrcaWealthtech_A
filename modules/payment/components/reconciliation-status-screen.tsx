'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { Button, Card } from '@/shared/components/ui';
import { RECONCILIATION_COPY as C } from '../constants/reconciliation';

interface StatusScreenProps {
  kind: 'session_expired' | 'forbidden' | 'load_failed';
  title?: string;
  message: string;
  fallbackPath?: string;
  fallbackLabel?: string;
  onRetry?: () => void;
}

export function ReconciliationStatusScreen({
  kind,
  title,
  message,
  fallbackPath,
  fallbackLabel,
  onRetry,
}: StatusScreenProps) {
  const icon =
    kind === 'session_expired' ? (
      <Lock className="h-10 w-10 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
    ) : kind === 'forbidden' ? (
      <ShieldAlert className="h-10 w-10 text-orca-status-error" strokeWidth={2} aria-hidden="true" />
    ) : (
      <AlertCircle className="h-10 w-10 text-orca-status-error" strokeWidth={2} aria-hidden="true" />
    );

  const heading =
    title ??
    (kind === 'session_expired'
      ? 'Sesi Anda Berakhir'
      : kind === 'forbidden'
        ? 'Akses Dibatasi'
        : 'Gagal Memuat Data');

  return (
    <Card className="mx-auto max-w-xl p-8 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orca-surface-muted">
        {icon}
      </div>
      <h2 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
        {heading}
      </h2>
      <p className="mt-2 text-sm text-orca-ink-body">{message}</p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {kind === 'session_expired' ? (
          <Link href={`${LOGIN_PATH}?reason=session_expired`}>
            <Button variant="primary">Masuk</Button>
          </Link>
        ) : kind === 'load_failed' && onRetry ? (
          <Button variant="primary" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Coba Lagi</span>
          </Button>
        ) : fallbackPath ? (
          <Link href={fallbackPath}>
            <Button variant="primary">{fallbackLabel ?? 'Kembali ke Dashboard'}</Button>
          </Link>
        ) : null}
      </div>
    </Card>
  );
}

interface EmptyStateProps {
  mode: 'user' | 'operator';
  onSimulate?: () => void;
  isSimulating?: boolean;
}

export function ReconciliationEmptyState({
  mode,
  onSimulate,
  isSimulating = false,
}: EmptyStateProps) {
  return (
    <Card className="p-8 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orca-status-success-bg text-orca-status-success">
        <CheckCircle2 className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-heading text-lg font-bold text-orca-ink-heading">
        {mode === 'user' ? C.emptyUserTitle : C.emptyOperatorTitle}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-orca-ink-muted">
        {mode === 'user' ? C.emptyUserDescription : C.emptyOperatorDescription}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {mode === 'user' && (
          <Link href="/orca-stream/riwayat">
            <Button variant="secondary">{C.emptyUserCta}</Button>
          </Link>
        )}
        {onSimulate && (
          <Button
            variant="primary"
            onClick={onSimulate}
            isLoading={isSimulating}
            loadingText="Membuat Simulasi..."
          >
            Simulasikan Transaksi Bermasalah
          </Button>
        )}
      </div>
    </Card>
  );
}

export function ReconciliationWorkspaceSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label={C.loadingData}>
      <div className="space-y-2">
        <div className="h-7 w-64 animate-pulse rounded-lg bg-[#E2E8F0]" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-lg bg-[#E2E8F0]" />
      </div>
      <div className="h-14 w-full animate-pulse rounded-orca-card bg-[#E2E8F0]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-orca-card bg-[#E2E8F0]"
          />
        ))}
      </div>
      <div className="h-64 w-full animate-pulse rounded-orca-card bg-[#E2E8F0]" />
      <p className="text-center text-sm text-orca-ink-muted">{C.loadingData}</p>
    </div>
  );
}
