'use client';

import * as React from 'react';
import { Lock, Target } from 'lucide-react';
import { Badge, Card } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import { ORCA_POD_COPY as C } from '../constants/orca-pod';
import type { OrcaPodGoalsDistributionAggregate } from '../types/orca-pod';

interface OrcaPodGoalsDistributionCardProps {
  goalsDistribution: OrcaPodGoalsDistributionAggregate;
  filterRiskBlocked?: boolean;
  hasLoadError?: boolean;
}

function formatPct(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Kartu "Distribusi Pencapaian Orca Goals (Agregat)" tingkat organisasi.
 * Hanya menyajikan persentase agregat sebaran progres dan kategori tanpa nominal, nama tujuan pribadi, atau saldo.
 */
export function OrcaPodGoalsDistributionCard({
  goalsDistribution,
  filterRiskBlocked = false,
  hasLoadError = false,
}: OrcaPodGoalsDistributionCardProps) {
  return (
    <Card className="p-4 sm:p-6">
      <div className="flex items-start gap-2.5">
        <Target
          className="mt-0.5 h-5 w-5 shrink-0 text-orca-secondary"
          strokeWidth={2}
          aria-hidden="true"
        />
        <div>
          <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
            {C.goalsCardTitle}
          </h2>
          <p className="mt-1 text-sm text-orca-ink-body">{C.goalsCardSubtitle}</p>
        </div>
      </div>

      {hasLoadError ? (
        <p className="py-6 text-center text-sm text-orca-ink-muted">{C.chartLoadError}</p>
      ) : filterRiskBlocked ? (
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
      ) : goalsDistribution.status === 'empty' ? (
        <p className="mt-4 rounded-orca-btn bg-orca-surface-muted p-4 text-sm text-orca-ink-muted">
          {C.goalsEmpty}
        </p>
      ) : goalsDistribution.status === 'insufficient_cohort' ||
        goalsDistribution.status === 'unavailable' ? (
        <div className="mt-4 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4">
          <div className="flex items-start gap-2.5 text-sm text-orca-ink-body">
            <Lock
              className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{C.goalsInsufficientCohort}</p>
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {/* 3 Ringkasan Agregat Orca Goals */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4">
              <p className="text-xs font-semibold text-orca-ink-muted">
                {C.goalsAdoptionLabel}
              </p>
              <p className="mt-1.5 font-heading text-2xl font-bold text-orca-ink-heading tabular-nums">
                {goalsDistribution.goalAdoptionRatePct !== null
                  ? `${formatPct(goalsDistribution.goalAdoptionRatePct)}%`
                  : '—'}
              </p>
              <p className="mt-0.5 text-xs text-orca-ink-muted">
                dari peserta aktif organisasi
              </p>
            </div>

            <div className="rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4">
              <p className="text-xs font-semibold text-orca-ink-muted">
                {C.goalsAverageProgressLabel}
              </p>
              <p className="mt-1.5 font-heading text-2xl font-bold text-orca-ink-heading tabular-nums">
                {goalsDistribution.averageProgressPct !== null
                  ? `${formatPct(goalsDistribution.averageProgressPct)}%`
                  : '—'}
              </p>
              <p className="mt-0.5 text-xs text-orca-ink-muted">
                agregat seluruh tujuan aktif
              </p>
            </div>

            <div className="rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4">
              <p className="text-xs font-semibold text-orca-ink-muted">
                {C.goalsCompletedShareLabel}
              </p>
              <p className="mt-1.5 font-heading text-2xl font-bold text-orca-status-success tabular-nums">
                {goalsDistribution.completedGoalSharePct !== null
                  ? `${formatPct(goalsDistribution.completedGoalSharePct)}%`
                  : '—'}
              </p>
              <p className="mt-0.5 text-xs text-orca-ink-muted">
                proporsi tujuan tercapai
              </p>
            </div>
          </div>

          {/* Sebaran Rentang Pencapaian */}
          <div>
            <h3 className="text-sm font-semibold text-orca-ink-heading">
              {C.goalsBucketsHeading}
            </h3>
            <div className="mt-2 divide-y divide-orca-border-subtle">
              {goalsDistribution.buckets.map((bucket) => {
                if (bucket.isHiddenForPrivacy || bucket.sharePct === null) {
                  return (
                    <div
                      key={bucket.key}
                      className="-mx-2 flex min-h-[48px] items-center gap-3 rounded-orca-input bg-orca-status-warning-bg px-2 py-2"
                    >
                      <span className="flex w-44 shrink-0 items-center gap-1.5 text-sm font-medium text-orca-ink-heading sm:w-52">
                        <Lock
                          className="h-4 w-4 shrink-0 text-orca-status-warning"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                        <span className="truncate">{bucket.label}</span>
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

                const barWidth = bucket.sharePct > 0 ? Math.max(4, Math.min(100, bucket.sharePct)) : 0;

                return (
                  <div key={bucket.key} className="flex min-h-[48px] items-center gap-3 py-2">
                    <span className="w-44 shrink-0 text-sm font-medium text-orca-ink-heading sm:w-52">
                      {bucket.label}
                    </span>
                    <div
                      className="h-3 flex-1 overflow-hidden rounded-full bg-orca-surface-muted"
                      role="progressbar"
                      aria-label={`${bucket.label}: ${formatPct(bucket.sharePct)}%`}
                      aria-valuenow={Math.round(bucket.sharePct)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className={cn(
                          'h-3 rounded-full transition-all duration-300',
                          bucket.key === '100'
                            ? 'bg-orca-status-success'
                            : 'bg-orca-secondary'
                        )}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <span className="w-12 shrink-0 text-right text-sm font-semibold text-orca-ink-heading tabular-nums">
                      {formatPct(bucket.sharePct)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Distribusi Kategori Tujuan Utama (Agregat) */}
          {goalsDistribution.categories.length > 0 && (
            <div className="border-t border-orca-border-subtle pt-4">
              <h3 className="text-sm font-semibold text-orca-ink-heading">
                {C.goalsCategoriesHeading}
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {goalsDistribution.categories.map((cat) => (
                  <Badge
                    key={cat.categoryKey}
                    variant={cat.isMergedGroup ? 'muted' : 'info'}
                    className="gap-1.5 normal-case tracking-normal py-1.5 px-3 text-xs"
                  >
                    {cat.isMergedGroup && (
                      <Lock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{cat.label}</span>
                    <span className="font-semibold tabular-nums">
                      {formatPct(cat.sharePct)}%
                    </span>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <p className="flex items-start gap-2 text-xs text-orca-ink-muted">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{C.goalsPrivacyFootnote}</span>
          </p>
        </div>
      )}
    </Card>
  );
}
