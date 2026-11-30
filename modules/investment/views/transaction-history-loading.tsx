import * as React from 'react';
import { TRANSACTION_HISTORY_COPY as C } from '../constants/transaction-history';

/**
 * Skeleton loading state PB-19 sesuai wf19-status-dan-riwayat-instruksi-transaksi.md (#E2E8F0).
 */
export function TransactionHistoryLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-6 sm:px-6 lg:ml-60 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1000px] space-y-5">
        <div className="space-y-2">
          <div className="h-4 w-44 animate-pulse rounded bg-orca-border-subtle" />
          <div className="h-8 w-64 animate-pulse rounded bg-orca-border-subtle" />
          <div className="h-4 w-56 animate-pulse rounded bg-orca-border-subtle" />
        </div>

        <div className="h-12 w-full animate-pulse rounded-orca-btn bg-orca-border-subtle" />

        <div className="rounded-orca-card border border-orca-border-subtle bg-white p-4 shadow-orca-card">
          <div className="space-y-3">
            <div className="h-12 w-full animate-pulse rounded-orca-input bg-orca-border-subtle" />
            <div className="h-14 w-full animate-pulse rounded-orca-card bg-orca-border-subtle" />
            <div className="h-14 w-full animate-pulse rounded-orca-card bg-orca-border-subtle" />
            <div className="h-14 w-full animate-pulse rounded-orca-card bg-orca-border-subtle" />
            <div className="h-14 w-full animate-pulse rounded-orca-card bg-orca-border-subtle" />
          </div>
          <p className="mt-4 text-sm text-orca-ink-muted">{C.loadingText}</p>
        </div>

        <div className="rounded-orca-card border border-orca-border-subtle bg-white p-6 shadow-orca-card">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <div className="h-6 w-48 animate-pulse rounded bg-orca-border-subtle" />
              <div className="h-24 w-full animate-pulse rounded-orca-input bg-orca-border-subtle" />
              <div className="h-20 w-full animate-pulse rounded-orca-input bg-orca-border-subtle" />
            </div>
            <div className="space-y-3">
              <div className="h-6 w-40 animate-pulse rounded bg-orca-border-subtle" />
              <div className="h-16 w-full animate-pulse rounded-orca-input bg-orca-border-subtle" />
              <div className="h-16 w-full animate-pulse rounded-orca-input bg-orca-border-subtle" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
