'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Ban,
  ChevronRight,
  ExternalLink,
  Info,
  PauseCircle,
  Pencil,
  PlayCircle,
  PlusCircle,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  formatOrcaStreamContribution,
  ORCA_STREAM_CONTRIBUTION_LABELS,
  ORCA_STREAM_FREQUENCY_LABELS,
  ORCA_STREAM_PATH,
  ORCA_STREAM_PROCESSING_STATUS_META,
  ORCA_STREAM_STATUS_META,
} from '../constants/orca-stream';
import {
  formatWibPeriodLabel,
  ORCA_STREAM_MANAGE_COPY as M,
} from '../constants/orca-stream-manage';
import {
  formatShortWibDate,
  formatWibDateTime,
  INVESTMENT_CATALOG_PATH,
} from '../constants/rdpu-catalog';
import type { OrcaStreamManageWorkspaceData } from '../types/orca-stream-manage';

interface OrcaStreamCurrentCardProps {
  workspace: OrcaStreamManageWorkspaceData;
  isBusy: boolean;
  onScrollToEdit: () => void;
  onOpenPauseModal: () => void;
  onOpenResumeModal: () => void;
  onOpenCancelModal: () => void;
  onScrollToHistory: () => void;
}

/**
 * Kartu Kiri PB-18: "Instruksi Saat Ini" sesuai wf18 & mo18.
 * Menampilkan status siklus hidup & pemrosesan terpisah, nominal/jadwal saat ini,
 * informasi cut-off periode berjalan, serta tombol aksi sesuai state transition.
 */
export function OrcaStreamCurrentCard({
  workspace,
  isBusy,
  onScrollToEdit,
  onOpenPauseModal,
  onOpenResumeModal,
  onOpenCancelModal,
  onScrollToHistory,
}: OrcaStreamCurrentCardProps) {
  const { instruction, capabilities, currentCutoffSchedule } = workspace;
  const statusMeta = ORCA_STREAM_STATUS_META[instruction.status];
  const processingMeta = ORCA_STREAM_PROCESSING_STATUS_META[instruction.processingStatus];

  const contributionDisplay = formatOrcaStreamContribution(
    instruction.contributionType,
    instruction.contributionAmountIdr,
    instruction.contributionPercentageBps
  );

  const scheduleDisplay =
    instruction.scheduleFrequency === 'MONTHLY'
      ? `Setiap tanggal ${instruction.scheduleDayOfMonth} (Bulanan)`
      : `Dua mingguan (tanggal ${instruction.scheduleDayOfMonth})`;

  const lastUpdatedLabel =
    instruction.version > 1
      ? `Versi ${instruction.version} • Diubah ${formatShortWibDate(instruction.updatedAt)}`
      : `Versi 1 • Dibuat ${formatShortWibDate(instruction.createdAt)}`;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {M.currentCardTitle}
        </h2>
        <span className="font-mono text-xs font-semibold text-orca-ink-muted tabular-nums">
          #{instruction.referenceCode}
        </span>
      </div>

      {/* Status Siklus Hidup & Status Pemrosesan Terpisah */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusMeta.tone} size="sm">
          Status: {statusMeta.label}
        </Badge>
        <Badge variant={processingMeta.tone} size="sm">
          Pemrosesan: {processingMeta.label}
        </Badge>
      </div>

      {/* Detail Instruksi */}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 border-y border-orca-border-subtle py-4 text-sm">
        <dt className="text-orca-ink-muted">Produk RDPU</dt>
        <dd className="text-right font-semibold text-orca-ink-heading">
          {instruction.productSlug ? (
            <Link
              href={`${INVESTMENT_CATALOG_PATH}/${instruction.productSlug}`}
              className="inline-flex items-center justify-end gap-1 text-orca-secondary hover:underline"
            >
              <span>{instruction.productName}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            </Link>
          ) : (
            instruction.productName
          )}
        </dd>

        <dt className="text-orca-ink-muted">Metode</dt>
        <dd className="text-right text-orca-ink-heading">
          {ORCA_STREAM_CONTRIBUTION_LABELS[instruction.contributionType]}
        </dd>

        <dt className="text-orca-ink-muted">Kontribusi</dt>
        <dd className="text-right font-heading text-base font-bold text-orca-ink-heading tabular-nums">
          {contributionDisplay}
        </dd>

        <dt className="text-orca-ink-muted">Jadwal</dt>
        <dd className="text-right text-orca-ink-heading tabular-nums">{scheduleDisplay}</dd>

        <dt className="text-orca-ink-muted">Frekuensi</dt>
        <dd className="text-right text-orca-ink-heading">
          {ORCA_STREAM_FREQUENCY_LABELS[instruction.scheduleFrequency]}
        </dd>

        <dt className="text-orca-ink-muted">
          {instruction.status === 'ACTIVE'
            ? 'Berlaku mulai'
            : instruction.status === 'PAUSED'
              ? 'Berhenti mulai'
              : 'Dibatalkan mulai'}
        </dt>
        <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
          {formatShortWibDate(instruction.effectiveDate)} ({formatWibPeriodLabel(instruction.effectiveDate)})
        </dd>

        <dt className="text-orca-ink-muted">Versi</dt>
        <dd className="text-right text-orca-ink-heading tabular-nums">{lastUpdatedLabel}</dd>

        <dt className="text-orca-ink-muted">Pemroses</dt>
        <dd className="text-right text-xs text-orca-ink-body">
          {instruction.payrollProcessorName} → {instruction.investmentProcessorName}
        </dd>
      </dl>

      {/* Info Jeda / Pembatalan bila ada */}
      {instruction.status === 'PAUSED' && instruction.pausedAt && (
        <div className="rounded-xl border border-orca-status-warning bg-orca-status-warning-bg p-3 text-xs leading-5 text-orca-ink-heading">
          <p className="font-semibold tabular-nums">
            Dinonaktifkan sementara pada {formatWibDateTime(instruction.pausedAt)}
          </p>
          {instruction.statusReason && (
            <p className="mt-1 text-orca-ink-body">Alasan: {instruction.statusReason}</p>
          )}
        </div>
      )}

      {instruction.status === 'CANCELED' && instruction.canceledAt && (
        <div className="rounded-xl border border-orca-status-error bg-orca-status-error-bg p-3 text-xs leading-5 text-orca-ink-heading">
          <p className="font-semibold tabular-nums">
            Dibatalkan permanen pada {formatWibDateTime(instruction.canceledAt)}
          </p>
          {instruction.statusReason && (
            <p className="mt-1 text-orca-ink-body">Alasan: {instruction.statusReason}</p>
          )}
        </div>
      )}

      {/* Info Batas Pengajuan Periode Ini */}
      {instruction.status !== 'CANCELED' && (
        <p className="flex items-start gap-2 rounded-xl bg-orca-status-info-bg p-3 text-xs leading-5 text-orca-ink-body">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="tabular-nums">
            Batas pengajuan periode ini:{' '}
            <strong className="font-semibold text-orca-ink-heading">
              {formatShortWibDate(currentCutoffSchedule.currentPeriodCutoffDateIso)}
            </strong>
            .{' '}
            {currentCutoffSchedule.isCurrentPeriodPastCutoff
              ? `Pengajuan saat ini dijadwalkan efektif pada ${currentCutoffSchedule.effectivePeriodLabel}.`
              : `Pengajuan sebelum batas tersebut berlaku untuk ${currentCutoffSchedule.effectivePeriodLabel}.`}
          </span>
        </p>
      )}

      {/* Tombol Aksi Sesuai Status Siklus Hidup */}
      <div className="grid gap-3 pt-1">
        {instruction.status === 'ACTIVE' && (
          <>
            <div className="lg:hidden">
              <Button
                type="button"
                variant="primary"
                onClick={onScrollToEdit}
                disabled={isBusy || !capabilities.canUpdate}
                leftIcon={<Pencil className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
                className="w-full"
              >
                {M.editButtonLabel}
              </Button>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={onOpenPauseModal}
              disabled={isBusy || !capabilities.canPause}
              leftIcon={<PauseCircle className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
              className="w-full"
            >
              {M.pauseButtonLabel}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={onOpenCancelModal}
              disabled={isBusy || !capabilities.canCancel}
              leftIcon={
                <Ban
                  className="h-5 w-5 text-orca-status-error"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              }
              className="w-full border-orca-status-error/40 text-orca-status-error hover:border-orca-status-error hover:bg-orca-status-error-bg"
            >
              {M.cancelPermanentButtonLabel}
            </Button>
          </>
        )}

        {instruction.status === 'PAUSED' && (
          <>
            <Button
              type="button"
              variant="primary"
              onClick={onOpenResumeModal}
              disabled={isBusy || !capabilities.canResume}
              leftIcon={<PlayCircle className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
              className="w-full"
            >
              {M.resumeButtonLabel}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={onOpenCancelModal}
              disabled={isBusy || !capabilities.canCancel}
              leftIcon={
                <Ban
                  className="h-5 w-5 text-orca-status-error"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              }
              className="w-full border-orca-status-error/40 text-orca-status-error hover:border-orca-status-error hover:bg-orca-status-error-bg"
            >
              {M.cancelPermanentButtonLabel}
            </Button>
          </>
        )}

        {instruction.status === 'CANCELED' && (
          <Link
            href={ORCA_STREAM_PATH}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40"
          >
            <PlusCircle className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            <span>Buat Instruksi Baru di Orca Stream</span>
          </Link>
        )}

        <Button
          type="button"
          variant="secondary"
          onClick={onScrollToHistory}
          rightIcon={<ChevronRight className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="w-full"
        >
          {M.viewHistoryButtonLabel}
        </Button>
      </div>
    </Card>
  );
}
