'use client';

import * as React from 'react';
import { Lock } from 'lucide-react';
import { Badge, Card } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import { ORCA_POD_COPY as C } from '../constants/orca-pod';
import type { OrcaPodCohortBreakdown } from '../types/orca-pod';

interface OrcaPodCohortChartProps {
  breakdown: OrcaPodCohortBreakdown;
  hasLoadError?: boolean;
}

function formatRate(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Kartu "Partisipasi per Kelompok" PB-23 sesuai wf23 & mo23.
 * Mendukung state normal, penggabungan kelompok kecil ("Kelompok Lainnya" berikon Lock),
 * penyembunyian kelompok kecil (A3), dan penyamaran kombinasi filter berisiko (A4).
 */
export function OrcaPodCohortChart({
  breakdown,
  hasLoadError = false,
}: OrcaPodCohortChartProps) {
  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          {C.cohortChartTitle}
        </h2>
      </div>

      {hasLoadError ? (
        <p className="py-6 text-center text-sm text-orca-ink-muted">{C.chartLoadError}</p>
      ) : breakdown.status === 'masked_by_filter_risk' ? (
        <div className="py-8 text-center">
          <Lock
            className="mx-auto h-6 w-6 text-orca-ink-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="mt-2 text-sm font-semibold text-orca-ink-heading">
            {C.cohortMaskedTitle}
          </p>
          <p className="mt-1 text-xs text-orca-ink-muted">{C.cohortMaskedDescription}</p>
        </div>
      ) : breakdown.status === 'empty' ? (
        <p className="py-6 text-center text-sm text-orca-ink-muted">{C.cohortChartEmpty}</p>
      ) : breakdown.status === 'suppressed_all' ? (
        <div className="rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4">
          <div className="flex items-start gap-2.5 text-sm text-orca-ink-body">
            <Lock
              className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{C.cohortSuppressedAllNote}</p>
          </div>
        </div>
      ) : (
        <>
          <div className="divide-y divide-orca-border-subtle">
            {breakdown.rows.map((row) => {
              if (row.isHiddenForPrivacy || row.participationRatePct === null) {
                return (
                  <div
                    key={row.id}
                    className="-mx-2 flex min-h-[48px] items-center gap-3 rounded-orca-input bg-orca-status-warning-bg px-2 py-2"
                  >
                    <span className="flex w-32 shrink-0 items-center gap-1.5 text-sm font-semibold text-orca-ink-heading sm:w-48">
                      <Lock
                        className="h-4 w-4 shrink-0 text-orca-status-warning"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span className="truncate">{row.label}</span>
                    </span>
                    <div
                      className="h-3 flex-1 rounded-full bg-orca-border-subtle"
                      aria-hidden="true"
                    />
                    <span className="shrink-0 text-right text-xs font-medium text-orca-ink-muted">
                      {C.cohortHiddenLabel}
                    </span>
                  </div>
                );
              }

              const barWidth = Math.max(4, Math.min(100, row.participationRatePct));

              return (
                <div key={row.id} className="flex min-h-[48px] items-center gap-3 py-2">
                  <span className="flex w-32 shrink-0 items-center gap-1.5 text-sm font-semibold text-orca-ink-heading sm:w-48">
                    {row.isMergedGroup && (
                      <Lock
                        className="h-4 w-4 shrink-0 text-orca-ink-muted"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{row.label}</span>
                  </span>

                  <div
                    className="h-3 flex-1 overflow-hidden rounded-full bg-orca-surface-muted"
                    role="progressbar"
                    aria-label={`${row.label}: ${formatRate(row.participationRatePct)}%`}
                    aria-valuenow={Math.round(row.participationRatePct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={cn(
                        'h-3 rounded-full transition-all duration-300',
                        row.isMergedGroup ? 'bg-orca-accent' : 'bg-orca-secondary'
                      )}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="w-12 text-right text-sm font-semibold text-orca-ink-heading tabular-nums">
                      {formatRate(row.participationRatePct)}%
                    </span>
                    {row.isMergedGroup && (
                      <Badge
                        variant="muted"
                        size="sm"
                        className="hidden normal-case tracking-normal sm:inline-flex"
                      >
                        {C.cohortMergedBadge}
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-3 flex items-start gap-2 text-xs text-orca-ink-muted">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{C.cohortPrivacyFootnote}</span>
          </p>
        </>
      )}
    </Card>
  );
}
