'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarClock,
  Info,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  formatGoalProgressPercent,
  formatGoalTargetDate,
  getGoalCategoryMeta,
  GOAL_PACE_STATUS_META,
  GOAL_STATUS_LABELS,
  ORCA_GOALS_COPY as C,
} from '../constants/orca-goals';
import { ORCA_STREAM_PATH } from '../constants/orca-stream';
import type { FinancialGoalItem, GoalsReferenceContext } from '../types/orca-goals';
import { OrcaGoalsProgressBar } from './orca-goals-progress-bar';

interface OrcaGoalsDetailProps {
  goal: FinancialGoalItem;
  referenceContext: GoalsReferenceContext;
  isEmployee: boolean;
  disabled?: boolean;
  onBack: () => void;
  onEdit: (goal: FinancialGoalItem) => void;
  onRequestDelete: (goal: FinancialGoalItem) => void;
}

export function OrcaGoalsDetail({
  goal,
  referenceContext,
  isEmployee,
  disabled = false,
  onBack,
  onEdit,
  onRequestDelete,
}: OrcaGoalsDetailProps) {
  const categoryMeta = getGoalCategoryMeta(goal.category);
  const statusMeta = GOAL_STATUS_LABELS[goal.status];
  const paceMeta = GOAL_PACE_STATUS_META[goal.simulation.paceStatus];

  return (
    <Card className="p-4 lg:p-6">
      {/* Header Detail (wf21 & mo21) */}
      <div className="flex flex-wrap items-center gap-3 pb-4">
        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          leftIcon={<ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          onClick={onBack}
          className="w-auto"
        >
          {C.backToGoals}
        </Button>
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {C.detailTitle}
        </h2>
      </div>

      {/* Nama, Kategori, & Status */}
      <div className="border-t border-orca-border-subtle pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={categoryMeta.badgeVariant}>{categoryMeta.label}</Badge>
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          <Badge variant={paceMeta.variant}>{paceMeta.label}</Badge>
        </div>
        <h3 className="mt-2 font-heading text-xl font-bold text-orca-ink-heading">
          {goal.name}
        </h3>
        {goal.notes && (
          <p className="mt-1.5 text-sm text-orca-ink-body">{goal.notes}</p>
        )}
      </div>

      {/* Progress Bar & Rincian Target */}
      <div className="mt-5 rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-4">
        <OrcaGoalsProgressBar
          percent={goal.progress.progressPercent}
          label="Progres pencapaian target"
          size="md"
        />

        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm tabular-nums">
          <dt className="text-orca-ink-muted">Target nominal</dt>
          <dd className="text-right font-semibold text-orca-ink-heading">
            {formatRupiah(goal.targetAmountIdr)}
          </dd>

          <dt className="text-orca-ink-muted">Referensi porsi portofolio RDPU</dt>
          <dd className="text-right text-orca-ink-heading">
            {formatRupiah(goal.progress.portfolioReferenceShareIdr)}
          </dd>

          <dt className="text-orca-ink-muted">Dana tercatat manual</dt>
          <dd className="text-right text-orca-ink-heading">
            {formatRupiah(goal.progress.manualCurrentAmountIdr)}
          </dd>

          <dt className="border-t border-orca-border-subtle pt-2 font-medium text-orca-ink-heading">
            Total progres tercatat
          </dt>
          <dd className="border-t border-orca-border-subtle pt-2 text-right font-semibold text-orca-secondary">
            {formatRupiah(goal.progress.totalTrackedAmountIdr)} (
            {formatGoalProgressPercent(goal.progress.rawProgressPercent)})
          </dd>

          <dt className="text-orca-ink-muted">Sisa menuju target</dt>
          <dd className="text-right font-semibold text-orca-ink-heading">
            {formatRupiah(goal.progress.remainingAmountIdr)}
          </dd>

          <dt className="text-orca-ink-muted">Target waktu</dt>
          <dd className="text-right text-orca-ink-heading">
            {formatGoalTargetDate(goal.targetDate)}
          </dd>

          <dt className="text-orca-ink-muted">Sisa jangka waktu</dt>
          <dd className="text-right text-orca-ink-heading">
            {goal.simulation.isPastDue
              ? 'Tenggat waktu telah terlewati'
              : `${goal.simulation.remainingMonths} bulan (${goal.simulation.remainingDays} hari)`}
          </dd>
        </dl>
      </div>

      {/* Kartu Simulasi Rekomendasi Setoran Berkala */}
      <div className="mt-4 rounded-xl border border-orca-border-subtle bg-white p-4">
        <div className="flex items-center gap-2">
          <CalendarClock
            className="h-5 w-5 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <h4 className="font-heading text-base font-semibold text-orca-ink-heading">
            Simulasi Rekomendasi Setoran Berkala
          </h4>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-orca-surface-muted/70 p-3">
            <p className="text-xs font-medium text-orca-ink-muted">
              Estimasi setoran bulanan
            </p>
            <p className="mt-1 font-heading text-lg font-bold text-orca-ink-heading tabular-nums">
              {formatRupiah(goal.simulation.recommendedMonthlyDepositIdr)}
              <span className="text-xs font-normal text-orca-ink-muted"> /bulan</span>
            </p>
          </div>
          <div className="rounded-lg bg-orca-surface-muted/70 p-3">
            <p className="text-xs font-medium text-orca-ink-muted">
              Estimasi setoran dua mingguan
            </p>
            <p className="mt-1 font-heading text-lg font-bold text-orca-ink-heading tabular-nums">
              {formatRupiah(goal.simulation.recommendedBiweeklyDepositIdr)}
              <span className="text-xs font-normal text-orca-ink-muted"> /2 minggu</span>
            </p>
          </div>
        </div>

        {isEmployee && (
          <div className="mt-3 rounded-lg border border-orca-border-subtle bg-orca-surface-canvas p-3 text-xs text-orca-ink-body">
            {referenceContext.activeInstructionCount > 0 ? (
              <div className="space-y-1">
                <p className="tabular-nums">
                  Instruksi berkala Orca Stream Anda saat ini:{' '}
                  <strong className="text-orca-ink-heading">
                    {formatRupiah(referenceContext.activeMonthlyContributionIdr)}/bulan
                  </strong>
                  {goal.simulation.instructionCoveragePercent !== null && (
                    <span>
                      {' '}
                      (setara {goal.simulation.instructionCoveragePercent}% dari simulasi setoran
                      tujuan ini).
                    </span>
                  )}
                </p>
                {goal.simulation.monthlyGapIdr > 0 && (
                  <p className="text-orca-ink-muted tabular-nums">
                    Selisih simulasi bulanan: {formatRupiah(goal.simulation.monthlyGapIdr)}/bulan.
                  </p>
                )}
              </div>
            ) : (
              <p>
                Anda belum memiliki instruksi berkala Orca Stream aktif. Pengaturan setoran
                berkala hanya dibuat secara terpisah melalui menu{' '}
                <Link
                  href={ORCA_STREAM_PATH}
                  className="font-semibold text-orca-secondary underline underline-offset-4 hover:text-orca-primary"
                >
                  Orca Stream
                </Link>
                .
              </p>
            )}
          </div>
        )}

        <p className="mt-3 text-xs text-orca-ink-muted">{C.simulationDisclaimer}</p>
      </div>

      {/* Disclaimer AC-5 Mobile (wf21 & mo21) */}
      <div
        role="note"
        className="mt-4 flex items-start gap-3 rounded-xl border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-body lg:hidden"
      >
        <Info
          className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p>{C.disclaimerDetail}</p>
      </div>

      {/* Tombol Aksi Ubah & Hapus */}
      <div className="mt-5 grid gap-3 sm:flex">
        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          leftIcon={<Pencil className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          onClick={() => onEdit(goal)}
          className="w-full sm:w-auto"
        >
          {C.editGoalButton}
        </Button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRequestDelete(goal)}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-status-error bg-white px-5 py-3 text-base font-semibold text-orca-status-error transition-colors hover:bg-orca-status-error-bg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <Trash2 className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span>{C.deleteGoalButton}</span>
        </button>
      </div>
    </Card>
  );
}
