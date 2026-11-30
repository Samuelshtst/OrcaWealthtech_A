'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  formatNavPerUnit,
  formatPortfolioDateTime,
  formatPortfolioPercent,
  formatPortfolioUnits,
  formatSignedRupiah,
  PORTFOLIO_COPY as C,
} from '../constants/portfolio';
import { INVESTMENT_CATALOG_PATH } from '../constants/rdpu-catalog';
import type { PortfolioHoldingRow } from '../types/portfolio';

interface PortfolioHoldingsCardProps {
  holdings: PortfolioHoldingRow[];
}

function MissingValue() {
  return <span className="italic text-orca-ink-muted">{C.notAvailable}</span>;
}

export function PortfolioHoldingsCard({ holdings }: PortfolioHoldingsCardProps) {
  return (
    <Card className="p-4 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {C.holdingsCardTitle}
        </h2>
        <span className="text-xs text-orca-ink-muted tabular-nums">
          {holdings.length} produk RDPU
        </span>
      </div>

      {holdings.length === 0 ? (
        <p className="mt-4 rounded-xl bg-orca-surface-muted p-4 text-sm italic text-orca-ink-muted">
          {C.notAvailable}
        </p>
      ) : (
        <>
          {/* Header tabel Desktop */}
          <div className="mt-4 hidden min-h-[48px] grid-cols-[1.5fr_0.9fr_0.9fr_1fr_1.15fr_1fr] items-center gap-3 rounded-lg bg-orca-surface-muted px-3 text-xs font-semibold text-orca-ink-muted lg:grid">
            <span>{C.holdingsColProduct}</span>
            <span>{C.holdingsColUnits}</span>
            <span>{C.holdingsColNav}</span>
            <span>{C.holdingsColCost}</span>
            <span>{C.holdingsColValue}</span>
            <span className="text-right">{C.holdingsColUpdated}</span>
          </div>

          <div className="mt-2 divide-y divide-orca-border-subtle">
            {holdings.map((row) => {
              const gainPositive = (row.gainLossIdr ?? 0) > 0;
              const gainNegative = (row.gainLossIdr ?? 0) < 0;

              return (
                <div
                  key={row.key}
                  className="grid min-h-[48px] grid-cols-1 items-center gap-1.5 py-3.5 text-sm lg:grid-cols-[1.5fr_0.9fr_0.9fr_1fr_1.15fr_1fr] lg:gap-3 lg:px-3"
                >
                  {/* Produk */}
                  <div className="min-w-0">
                    {row.productSlug ? (
                      <Link
                        href={`${INVESTMENT_CATALOG_PATH}/${row.productSlug}`}
                        className="font-semibold text-orca-ink-heading underline-offset-4 transition-colors hover:text-orca-secondary hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                      >
                        {row.productName}
                      </Link>
                    ) : (
                      <p className="font-semibold text-orca-ink-heading">
                        {row.productName}
                      </p>
                    )}
                    <p className="mt-0.5 text-xs text-orca-ink-muted">
                      {row.assetCategory}
                      {row.allocationPercent != null && (
                        <span className="tabular-nums">
                          {' · '}
                          {formatPortfolioPercent(row.allocationPercent, {
                            includeSign: false,
                            decimals: 2,
                          })}
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Unit */}
                  <div className="tabular-nums text-orca-ink-body">
                    <span className="text-orca-ink-muted lg:hidden">Unit: </span>
                    {row.units != null ? formatPortfolioUnits(row.units) : <MissingValue />}
                  </div>

                  {/* NAB */}
                  <div className="tabular-nums text-orca-ink-body">
                    <span className="text-orca-ink-muted lg:hidden">NAB: </span>
                    {row.currentNavPerUnit != null ? (
                      <span>
                        {formatNavPerUnit(row.currentNavPerUnit)}
                        {row.isEstimatedSandboxValuation && (
                          <span className="block text-[11px] text-orca-ink-muted">
                            Ref. sandbox
                          </span>
                        )}
                      </span>
                    ) : (
                      <MissingValue />
                    )}
                  </div>

                  {/* Modal Disetor */}
                  <div className="tabular-nums text-orca-ink-body">
                    <span className="text-orca-ink-muted lg:hidden">Modal Disetor: </span>
                    {row.investedCostIdr != null ? (
                      formatRupiah(row.investedCostIdr)
                    ) : (
                      <MissingValue />
                    )}
                  </div>

                  {/* Nilai Pasar & Imbal Hasil */}
                  <div className="tabular-nums">
                    <span className="text-orca-ink-muted lg:hidden">Nilai Pasar: </span>
                    {row.marketValueIdr != null ? (
                      <span className="font-semibold text-orca-ink-heading">
                        {formatRupiah(row.marketValueIdr)}
                      </span>
                    ) : (
                      <MissingValue />
                    )}
                    {row.gainLossIdr != null && (
                      <p
                        className={`mt-0.5 text-xs font-medium tabular-nums ${
                          gainPositive
                            ? 'text-orca-status-success'
                            : gainNegative
                              ? 'text-orca-status-error'
                              : 'text-orca-ink-muted'
                        }`}
                      >
                        {formatSignedRupiah(row.gainLossIdr)}
                        {row.gainLossPercent != null && (
                          <>
                            {' ('}
                            {formatPortfolioPercent(row.gainLossPercent, {
                              includeSign: true,
                              decimals: 2,
                            })}
                            {')'}
                          </>
                        )}
                      </p>
                    )}
                  </div>

                  {/* Diperbarui */}
                  <div className="text-xs text-orca-ink-muted tabular-nums lg:text-right">
                    <span className="lg:hidden">Diperbarui: </span>
                    {row.updatedAt ? (
                      formatPortfolioDateTime(row.updatedAt)
                    ) : (
                      <MissingValue />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Card>
  );
}
