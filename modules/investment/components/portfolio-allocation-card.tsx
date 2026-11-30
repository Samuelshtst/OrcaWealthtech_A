'use client';

import * as React from 'react';
import { Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  formatPortfolioPercent,
  PORTFOLIO_COPY as C,
} from '../constants/portfolio';
import type { PortfolioAllocationItem } from '../types/portfolio';

interface PortfolioAllocationCardProps {
  allocations: PortfolioAllocationItem[];
  sourceLabel: string;
}

export function PortfolioAllocationCard({
  allocations,
  sourceLabel,
}: PortfolioAllocationCardProps) {
  return (
    <Card className="flex h-full flex-col justify-between p-4 lg:p-6">
      <div>
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {C.allocationCardTitle}
        </h2>

        {allocations.length === 0 ? (
          <p className="mt-4 rounded-xl bg-orca-surface-muted p-4 text-sm italic text-orca-ink-muted">
            {C.notAvailable}
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {allocations.map((item) => {
              const barWidth = Math.min(100, Math.max(0, item.allocationPercent));
              return (
                <li key={item.key}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium text-orca-ink-heading">
                      {item.label}
                    </span>
                    <span className="shrink-0 font-semibold text-orca-ink-heading tabular-nums">
                      {formatPortfolioPercent(item.allocationPercent, {
                        includeSign: false,
                        decimals: 2,
                      })}
                    </span>
                  </div>
                  <div
                    className="mt-1.5 h-2.5 w-full overflow-hidden rounded-orca-pill bg-orca-border-subtle"
                    role="progressbar"
                    aria-label={`Alokasi ${item.label}`}
                    aria-valuenow={item.allocationPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-orca-pill transition-all duration-300 ${item.colorClass}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-orca-ink-muted tabular-nums">
                    <span>Nilai pasar: {formatRupiah(item.marketValueIdr)}</span>
                    <span>Modal: {formatRupiah(item.investedCostIdr)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {allocations.length > 0 && (
        <p className="mt-5 text-xs text-orca-ink-muted">
          {C.allocationCaptionPrefix} {sourceLabel}.
        </p>
      )}
    </Card>
  );
}
