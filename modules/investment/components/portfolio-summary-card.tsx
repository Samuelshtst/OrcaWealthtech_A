'use client';

import * as React from 'react';
import { Clock, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  formatPortfolioDateTime,
  formatPortfolioPercent,
  formatSignedRupiah,
  PORTFOLIO_COPY as C,
} from '../constants/portfolio';
import type { PortfolioWorkspaceData } from '../types/portfolio';

interface PortfolioSummaryCardProps {
  data: PortfolioWorkspaceData;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function PortfolioSummaryCard({
  data,
  isRefreshing,
  onRefresh,
}: PortfolioSummaryCardProps) {
  const { totals, availabilityStatus, sourceAsOf, receivedAt, sourceLabel, summaryCaption } = data;
  const isStale = availabilityStatus === 'STALE_SNAPSHOT';
  const gainLossIdr = totals?.totalGainLossIdr ?? 0;
  const isPositive = gainLossIdr > 0;
  const isNegative = gainLossIdr < 0;

  return (
    <Card className="flex h-full flex-col justify-between p-4 lg:p-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
            {C.totalCardTitle}
          </h2>
          {isStale && (
            <Badge
              variant="warning"
              className="gap-1 whitespace-nowrap normal-case tracking-normal text-orca-ink-heading"
            >
              <Clock className="h-3.5 w-3.5 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />
              {C.staleBadgeLabel}
            </Badge>
          )}
        </div>

        <p className="mt-2 font-heading text-[32px] font-bold leading-10 tracking-tight text-orca-ink-heading tabular-nums">
          {totals ? formatRupiah(totals.totalMarketValueIdr) : C.notAvailable}
        </p>

        <p className="mt-1 text-xs text-orca-ink-muted">{summaryCaption}</p>

        {/* Ringkasan Modal Disetor & Estimasi Imbal Hasil */}
        {totals && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-3.5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-orca-ink-muted">
                {C.investedCostLabel}
              </p>
              <p className="mt-1 text-base font-semibold text-orca-ink-heading tabular-nums">
                {formatRupiah(totals.totalInvestedCostIdr)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-orca-ink-muted">
                {C.gainLossLabel}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {isPositive && (
                  <TrendingUp
                    className="h-4 w-4 shrink-0 text-orca-status-success"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                {isNegative && (
                  <TrendingDown
                    className="h-4 w-4 shrink-0 text-orca-status-error"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`text-base font-semibold tabular-nums ${
                    isPositive
                      ? 'text-orca-status-success'
                      : isNegative
                        ? 'text-orca-status-error'
                        : 'text-orca-ink-heading'
                  }`}
                >
                  {formatSignedRupiah(totals.totalGainLossIdr)}
                </span>
                <span
                  className={`inline-flex items-center rounded-orca-pill px-2 py-0.5 text-xs font-semibold tabular-nums ${
                    isPositive
                      ? 'bg-orca-status-success-bg text-orca-status-success'
                      : isNegative
                        ? 'bg-orca-status-error-bg text-orca-status-error'
                        : 'bg-orca-surface-muted text-orca-ink-muted'
                  }`}
                >
                  {formatPortfolioPercent(totals.totalGainLossPercent, {
                    includeSign: true,
                    decimals: 2,
                  })}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Metadata Waktu Pembaruan & Sumber (AC-2, EF-04) */}
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-orca-ink-muted">{C.dataPerLabel}</dt>
          <dd className="text-right text-orca-ink-heading tabular-nums">
            {sourceAsOf ? (
              formatPortfolioDateTime(sourceAsOf)
            ) : (
              <span className="italic text-orca-ink-muted">{C.notAvailable}</span>
            )}
          </dd>

          <dt className="text-orca-ink-muted">{C.receivedAtLabel}</dt>
          <dd className="text-right text-orca-ink-heading tabular-nums">
            {formatPortfolioDateTime(receivedAt)}
          </dd>

          <dt className="text-orca-ink-muted">{C.sourceLabel}</dt>
          <dd className="text-right font-medium text-orca-ink-heading">{sourceLabel}</dd>

          {totals && totals.confirmedTransactionCount > 0 && (
            <>
              <dt className="text-orca-ink-muted">{C.confirmedTxCountLabel}</dt>
              <dd className="text-right text-orca-ink-heading tabular-nums">
                {totals.confirmedTransactionCount} transaksi ({totals.productCount} produk)
              </dd>
            </>
          )}
        </dl>
      </div>

      {/* Tombol Muat Ulang untuk Desktop (sesuai wf20 & mo20) */}
      <div className="mt-5 hidden lg:block">
        <Button
          type="button"
          variant="secondary"
          isLoading={isRefreshing}
          loadingText={C.refreshingButton}
          leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          onClick={onRefresh}
        >
          {C.refreshButton}
        </Button>
      </div>
    </Card>
  );
}
