'use client';

import * as React from 'react';
import Link from 'next/link';
import { CalendarClock, PieChart, Target } from 'lucide-react';
import { Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import { ORCA_STREAM_PATH } from '../constants/orca-stream';
import { PORTFOLIO_PATH } from '../constants/portfolio';
import type { GoalsAggregateSummary, GoalsReferenceContext } from '../types/orca-goals';
import { OrcaGoalsProgressBar } from './orca-goals-progress-bar';

interface OrcaGoalsSummaryStripProps {
  summary: GoalsAggregateSummary;
  referenceContext: GoalsReferenceContext;
  isEmployee: boolean;
}

export function OrcaGoalsSummaryStrip({
  summary,
  referenceContext,
  isEmployee,
}: OrcaGoalsSummaryStripProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {/* Total Target & Progres Gabungan */}
      <Card className="p-4 lg:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
            Total Target Aktif ({summary.activeGoalCount})
          </span>
          <Target className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
        </div>
        <p className="mt-1.5 font-heading text-xl font-bold text-orca-ink-heading tabular-nums">
          {formatRupiah(summary.totalTargetAmountIdr)}
        </p>
        <div className="mt-3">
          <OrcaGoalsProgressBar
            percent={summary.overallProgressPercent}
            label="Progres gabungan"
            size="sm"
          />
        </div>
        <p className="mt-2 text-xs text-orca-ink-muted tabular-nums">
          Tercatat {formatRupiah(summary.totalTrackedAmountIdr)}
        </p>
      </Card>

      {/* Referensi Portofolio PB-20 */}
      <Card className="p-4 lg:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
            Referensi Portofolio RDPU
          </span>
          <PieChart className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
        </div>
        <p className="mt-1.5 font-heading text-xl font-bold text-orca-ink-heading tabular-nums">
          {formatRupiah(referenceContext.portfolioMarketValueIdr)}
        </p>
        <p className="mt-2 text-xs text-orca-ink-body">
          {referenceContext.hasPortfolioData
            ? `Dialokasikan proporsional lintas tujuan aktif dari ${referenceContext.portfolioSourceLabel}.`
            : 'Belum ada unit RDPU terkonfirmasi. Anda tetap dapat mencatat dana awal manual.'}
        </p>
        <Link
          href={PORTFOLIO_PATH}
          className="mt-2 inline-flex min-h-[48px] items-center text-xs font-semibold text-orca-secondary underline underline-offset-4 transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          Lihat Ringkasan Portofolio
        </Link>
      </Card>

      {/* Simulasi Setoran & Instruksi Aktif */}
      <Card className="p-4 lg:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
            Simulasi Setoran / Bulan
          </span>
          <CalendarClock
            className="h-4 w-4 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
        </div>
        <p className="mt-1.5 font-heading text-xl font-bold text-orca-ink-heading tabular-nums">
          {formatRupiah(summary.totalRecommendedMonthlyDepositIdr)}
        </p>
        {isEmployee ? (
          <>
            <p className="mt-2 text-xs text-orca-ink-body tabular-nums">
              {referenceContext.activeInstructionCount > 0
                ? `Instruksi Orca Stream aktif: ${formatRupiah(referenceContext.activeMonthlyContributionIdr)}/bln (${referenceContext.activeInstructionCount} instruksi).`
                : 'Belum ada instruksi berkala Orca Stream aktif.'}
            </p>
            <Link
              href={ORCA_STREAM_PATH}
              className="mt-2 inline-flex min-h-[48px] items-center text-xs font-semibold text-orca-secondary underline underline-offset-4 transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              Kelola Orca Stream
            </Link>
          </>
        ) : (
          <p className="mt-2 text-xs text-orca-ink-body">
            Estimasi linear gabungan seluruh tujuan aktif tanpa asumsi imbal hasil investasi.
          </p>
        )}
      </Card>
    </div>
  );
}
