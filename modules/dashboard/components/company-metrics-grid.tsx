'use client';

import * as React from 'react';
import { Loader2, RefreshCw, Users } from 'lucide-react';
import { COMPANY_DASHBOARD_COPY as C } from '../constants/company-dashboard';
import type { CompanyParticipationMetrics } from '../types/company-dashboard';

interface CompanyMetricsGridProps {
  metrics: CompanyParticipationMetrics;
  isReloading: boolean;
  onReload: () => void;
}

/**
 * Kartu Metrik Partisipasi Agregat (AC-2) dan Empty State jujur (AF-04) sesuai wf11 & mo11.
 * Seluruh angka menggunakan `.tabular-nums` dan hanya menampilkan jumlah agregat tanpa data individu.
 */
export function CompanyMetricsGrid({
  metrics,
  isReloading,
  onReload,
}: CompanyMetricsGridProps) {
  if (metrics.isEmpty) {
    return (
      <section
        aria-labelledby="company-metrics-empty-heading"
        className="rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 text-center shadow-orca-card sm:col-span-2"
      >
        <Users
          className="mx-auto h-6 w-6 text-orca-secondary"
          strokeWidth={2}
          aria-hidden="true"
        />
        <h2
          id="company-metrics-empty-heading"
          className="mt-2 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
        >
          {C.emptyTitle}
        </h2>
        <p className="mt-1 text-sm text-orca-ink-body">{C.emptyDescription}</p>
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            disabled={isReloading}
            onClick={onReload}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
          >
            {isReloading ? (
              <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} aria-hidden="true" />
            ) : (
              <RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            )}
            <span>{C.reloadButton}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <>
      <section
        aria-labelledby="metric-active-participants"
        className="rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card"
      >
        <h2
          id="metric-active-participants"
          className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
        >
          {C.activeParticipantsTitle}
        </h2>
        <p className="mt-3 font-heading text-[28px] font-bold leading-9 tracking-[-0.015em] text-orca-ink-heading tabular-nums">
          {metrics.activeParticipants.toLocaleString('id-ID')}{' '}
          <span className="font-sans text-base font-normal text-orca-ink-muted">
            {C.participantUnit}
          </span>
        </p>
        <p className="mt-1 text-xs text-orca-ink-muted">{C.aggregateSubtitle}</p>
      </section>

      <section
        aria-labelledby="metric-pending-participants"
        className="rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card"
      >
        <h2
          id="metric-pending-participants"
          className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
        >
          {C.pendingVerificationTitle}
        </h2>
        <p className="mt-3 font-heading text-[28px] font-bold leading-9 tracking-[-0.015em] text-orca-ink-heading tabular-nums">
          {metrics.pendingVerificationParticipants.toLocaleString('id-ID')}{' '}
          <span className="font-sans text-base font-normal text-orca-ink-muted">
            {C.participantUnit}
          </span>
        </p>
        <p className="mt-1 text-xs text-orca-ink-muted">{C.aggregateSubtitle}</p>
      </section>
    </>
  );
}
