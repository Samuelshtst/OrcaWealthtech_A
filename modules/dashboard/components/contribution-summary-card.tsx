'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { formatRupiah } from '@/shared/lib/format';
import {
  EMPLOYEE_DASHBOARD_COPY as C,
  formatWibDateTime,
} from '../constants/employee-dashboard';
import type { EmployeeContributionSummary } from '../types/employee-dashboard';

interface ContributionSummaryCardProps {
  contribution: EmployeeContributionSummary;
  isReloading: boolean;
  onReload: () => void;
  onExploreFirstSteps: () => void;
}

/**
 * Kartu Ringkasan Kontribusi PB-10 (AC-2, AC-3, AF-02, AF-03, AF-04) sesuai wf10 & mo10.
 * Seluruh nominal finansial memakai formatRupiah() dan .tabular-nums.
 */
export function ContributionSummaryCard({
  contribution,
  isReloading,
  onReload,
  onExploreFirstSteps,
}: ContributionSummaryCardProps) {
  let content: React.ReactNode;

  if (isReloading) {
    content = (
      <div
        aria-busy="true"
        aria-label="Memuat ringkasan kontribusi"
        className="h-32 animate-pulse rounded-orca-card bg-orca-border-subtle"
      />
    );
  } else if (contribution.status === 'unavailable') {
    content = (
      <div
        role="alert"
        className="rounded-orca-btn border-[1.5px] border-orca-status-error bg-orca-status-error-bg p-4 text-center"
      >
        <AlertCircle
          className="mx-auto h-6 w-6 text-orca-status-error"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="mt-2 text-sm text-orca-ink-body">
          {contribution.errorMessage ?? C.partialErrorMessage}
        </p>
        <button
          type="button"
          onClick={onReload}
          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
        >
          <RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span>{C.reloadCardButton}</span>
        </button>
      </div>
    );
  } else if (contribution.status === 'empty' || contribution.totalContribution === null) {
    content = (
      <div className="rounded-orca-btn border border-dashed border-orca-border p-4 text-center">
        <TrendingUp
          className="mx-auto h-6 w-6 text-orca-secondary"
          strokeWidth={2}
          aria-hidden="true"
        />
        <h3 className="mt-2 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          {C.emptyTitle}
        </h3>
        <p className="mt-1 text-sm text-orca-ink-body">{C.emptyDescription}</p>
        <button
          type="button"
          onClick={onExploreFirstSteps}
          className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
        >
          {C.emptyCtaLabel}
        </button>
      </div>
    );
  } else {
    const formattedUpdated = formatWibDateTime(contribution.updatedAt);

    content = (
      <div>
        <p className="text-xs text-orca-ink-muted">{C.totalContributionLabel}</p>
        <p className="mt-1 font-heading text-[28px] font-bold leading-9 tracking-[-0.015em] text-orca-ink-heading tabular-nums">
          {formatRupiah(contribution.totalContribution)}
        </p>

        {contribution.lastContribution !== null && (
          <p className="mt-3 text-sm">
            <span className="text-orca-ink-muted">{C.lastContributionLabel}</span>{' '}
            <strong className="font-semibold text-orca-ink-heading tabular-nums">
              {formatRupiah(contribution.lastContribution)}
            </strong>
          </p>
        )}

        <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-orca-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>
              {C.updatedPrefix} {formattedUpdated}
            </span>
          </span>
          {contribution.isStale && (
            <span className="inline-flex items-center gap-1 rounded-orca-pill bg-orca-status-warning-bg px-3 py-1 text-xs font-semibold text-orca-ink-body">
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-orca-status-warning"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{C.stalePillLabel}</span>
            </span>
          )}
        </p>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="contribution-summary-heading"
      className="rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card"
    >
      <h2
        id="contribution-summary-heading"
        className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
      >
        {C.contributionCardTitle}
      </h2>
      <div className="mt-4">{content}</div>
    </section>
  );
}
