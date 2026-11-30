'use client';

import * as React from 'react';
import { ChevronRight, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  formatGoalProgressPercent,
  formatGoalTargetDate,
  getGoalCategoryMeta,
  GOAL_STATUS_LABELS,
  ORCA_GOALS_COPY as C,
} from '../constants/orca-goals';
import type { FinancialGoalItem } from '../types/orca-goals';
import { OrcaGoalsProgressBar } from './orca-goals-progress-bar';

interface OrcaGoalsListProps {
  goals: FinancialGoalItem[];
  selectedGoalId?: string | null;
  disabled?: boolean;
  onSelectDetail: (goal: FinancialGoalItem) => void;
  onEdit: (goal: FinancialGoalItem) => void;
  onRequestDelete: (goal: FinancialGoalItem) => void;
  onCreateFirst: () => void;
}

export function OrcaGoalsList({
  goals,
  selectedGoalId,
  disabled = false,
  onSelectDetail,
  onEdit,
  onRequestDelete,
  onCreateFirst,
}: OrcaGoalsListProps) {
  if (goals.length === 0) {
    return (
      <Card className="flex flex-col items-center py-10 text-center">
        <Target
          className="h-12 w-12 text-orca-secondary"
          strokeWidth={2}
          aria-hidden="true"
        />
        <h2 className="mt-3 font-heading text-2xl font-bold text-orca-ink-heading">
          {C.emptyTitle}
        </h2>
        <p className="mt-2 max-w-sm text-sm text-orca-ink-body">
          {C.emptyDescription}
        </p>
        <div className="mt-5 w-full max-w-[320px]">
          <Button
            type="button"
            variant="primary"
            disabled={disabled}
            leftIcon={<Plus className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
            onClick={onCreateFirst}
            className="w-full"
          >
            {C.createFirstButton}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <section
      aria-label={C.listSectionTitle}
      className="lg:overflow-hidden lg:rounded-orca-card lg:border lg:border-orca-border-subtle lg:bg-white lg:shadow-orca-card"
    >
      {/* Judul daftar Desktop (wf21 & mo21) */}
      <div className="hidden items-center justify-between px-6 pb-3 pt-6 lg:flex">
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {C.listSectionTitle}
        </h2>
        <span className="text-xs font-medium text-orca-ink-muted tabular-nums">
          {goals.length} tujuan tersimpan
        </span>
      </div>

      {/* Header Tabel Desktop */}
      <div className="hidden min-h-[48px] items-center border-y border-orca-border-subtle bg-orca-surface-muted px-6 text-xs font-semibold text-orca-ink-muted lg:grid lg:grid-cols-[1.5fr_1.35fr_1fr_190px] lg:gap-4">
        <span>Nama Tujuan</span>
        <span>Target Nominal &amp; Progres</span>
        <span>Target Waktu</span>
        <span>Aksi</span>
      </div>

      {/* Baris Desktop & Kartu Mobile */}
      <div className="flex flex-col gap-3 lg:gap-0">
        {goals.map((goal) => {
          const categoryMeta = getGoalCategoryMeta(goal.category);
          const statusMeta = GOAL_STATUS_LABELS[goal.status];
          const isSelected = selectedGoalId === goal.id;

          return (
            <article
              key={goal.id}
              className={`rounded-orca-card border bg-white p-4 shadow-orca-card transition-colors lg:grid lg:grid-cols-[1.5fr_1.35fr_1fr_190px] lg:items-center lg:gap-4 lg:rounded-none lg:border-0 lg:border-t lg:border-orca-border-subtle lg:px-6 lg:py-3.5 lg:shadow-none ${
                isSelected
                  ? 'border-orca-accent bg-orca-status-info-bg/40 lg:bg-orca-status-info-bg/40'
                  : 'border-orca-border-subtle hover:lg:bg-orca-surface-canvas/70'
              }`}
            >
              {/* Kolom 1: Nama Tujuan & Kategori */}
              <div className="min-w-0">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectDetail(goal)}
                  className="inline-flex min-h-[48px] w-full flex-col items-start justify-center rounded-lg text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 lg:min-h-[44px]"
                >
                  <span className="font-heading text-base font-semibold text-orca-ink-heading hover:text-orca-secondary">
                    {goal.name}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge variant={categoryMeta.badgeVariant} size="sm">
                      {categoryMeta.shortLabel}
                    </Badge>
                    {goal.status !== 'ACTIVE' && (
                      <Badge variant={statusMeta.variant} size="sm">
                        {statusMeta.label}
                      </Badge>
                    )}
                  </span>
                </button>
              </div>

              {/* Kolom 2: Target Nominal & Progress Bar */}
              <div className="mt-2 space-y-1.5 lg:mt-0">
                <div className="flex items-baseline justify-between gap-2 text-sm tabular-nums">
                  <span className="text-orca-ink-muted lg:hidden">Target</span>
                  <span className="font-semibold text-orca-ink-heading">
                    {formatRupiah(goal.targetAmountIdr)}
                  </span>
                  <span className="hidden text-xs font-semibold text-orca-secondary lg:inline">
                    {formatGoalProgressPercent(goal.progress.progressPercent)}
                  </span>
                </div>
                <OrcaGoalsProgressBar
                  percent={goal.progress.progressPercent}
                  label={`Progres ${goal.name}`}
                  size="sm"
                  showLabel={false}
                />
                <div className="flex items-center justify-between gap-2 text-xs text-orca-ink-muted tabular-nums">
                  <span>Tercatat {formatRupiah(goal.progress.totalTrackedAmountIdr)}</span>
                  <span className="font-semibold text-orca-secondary lg:hidden">
                    {formatGoalProgressPercent(goal.progress.progressPercent)}
                  </span>
                </div>
              </div>

              {/* Kolom 3: Target Waktu & Estimasi Setoran Bulanan */}
              <div className="mt-2 space-y-0.5 text-sm tabular-nums lg:mt-0">
                <p className="text-orca-ink-heading">
                  <span className="text-orca-ink-muted lg:hidden">Target waktu </span>
                  {formatGoalTargetDate(goal.targetDate)}
                </p>
                <p className="text-xs text-orca-ink-muted">
                  {goal.progress.isTargetReached
                    ? 'Target terpenuhi'
                    : goal.simulation.isPastDue
                      ? 'Tenggat terlewati'
                      : `~${formatRupiah(goal.simulation.recommendedMonthlyDepositIdr)}/bln`}
                </p>
              </div>

              {/* Kolom 4: Aksi (Mobile: Lihat Detail >, Desktop: Ubah & Hapus) */}
              <div className="mt-3 flex flex-wrap items-center gap-2 lg:mt-0">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={disabled}
                  onClick={() => onSelectDetail(goal)}
                  rightIcon={
                    <ChevronRight className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  }
                  className="w-full sm:w-auto lg:hidden"
                >
                  {C.viewDetailButton}
                </Button>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onEdit(goal)}
                  aria-label={`Ubah ${goal.name}`}
                  className="hidden min-h-[48px] items-center justify-center gap-1.5 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60 lg:inline-flex"
                >
                  <Pencil className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>{C.editButton}</span>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRequestDelete(goal)}
                  aria-label={`Hapus ${goal.name}`}
                  className="hidden min-h-[48px] items-center justify-center gap-1.5 rounded-orca-btn border-[1.5px] border-orca-status-error bg-white px-4 text-sm font-semibold text-orca-status-error transition-colors hover:bg-orca-status-error-bg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60 lg:inline-flex"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>{C.deleteButton}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
