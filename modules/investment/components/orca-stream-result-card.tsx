'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, Info, PlusCircle, SlidersHorizontal } from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  formatOrcaStreamContribution,
  ORCA_STREAM_CONTRIBUTION_LABELS,
  ORCA_STREAM_COPY as C,
  ORCA_STREAM_FREQUENCY_LABELS,
  ORCA_STREAM_PROCESSING_STATUS_META,
  ORCA_STREAM_STATUS_META,
} from '../constants/orca-stream';
import { buildOrcaStreamManagePath } from '../constants/orca-stream-manage';
import { formatShortWibDate } from '../constants/rdpu-catalog';
import type { OrcaStreamInstructionRecord } from '../types/orca-stream';

interface OrcaStreamResultCardProps {
  instruction: OrcaStreamInstructionRecord;
  onCreateAnother: () => void;
}

/**
 * Layar hasil penyimpanan instruksi Orca Stream sesuai wf.17 & mo.17:
 * - Sukses normal: ikon CheckCircle2, referensi ORS-..., badge "Menunggu Diproses"
 * - EF-04 integrasi belum siap: ikon Clock, badge "Belum Terkonfirmasi" + teks jujur
 */
export function OrcaStreamResultCard({
  instruction,
  onCreateAnother,
}: OrcaStreamResultCardProps) {
  const isUnconfirmed = instruction.processingStatus === 'UNCONFIRMED_INTEGRATION';
  const processingMeta = ORCA_STREAM_PROCESSING_STATUS_META[instruction.processingStatus];
  const lifecycleMeta = ORCA_STREAM_STATUS_META[instruction.status];
  const valueDisplay = formatOrcaStreamContribution(
    instruction.contributionType,
    instruction.contributionAmountIdr,
    instruction.contributionPercentageBps
  );

  return (
    <Card className="mx-auto max-w-[560px] py-8 text-center">
      <div
        className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${
          isUnconfirmed
            ? 'bg-orca-status-warning-bg text-orca-status-warning'
            : 'bg-orca-status-success-bg text-orca-status-success'
        }`}
      >
        {isUnconfirmed ? (
          <Clock className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
        )}
      </div>

      <h2 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
        {isUnconfirmed ? C.ef04ResultTitle : C.successTitle}
      </h2>

      <p className="mt-2 text-sm leading-5 text-orca-ink-body">
        {isUnconfirmed
          ? C.ef04ResultBody
          : `Instruksi tersimpan dengan referensi ${instruction.referenceCode}.`}
      </p>

      <div className="mt-4 flex flex-col items-center gap-2">
        <span className="text-xs text-orca-ink-muted">
          Referensi:{' '}
          <strong className="font-semibold text-orca-ink-heading tabular-nums">
            {instruction.referenceCode}
          </strong>
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant={processingMeta.tone}>{processingMeta.label}</Badge>
          <Badge variant={lifecycleMeta.tone}>Instruksi: {lifecycleMeta.label}</Badge>
        </div>
      </div>

      {/* Ringkasan Instruksi Tersimpan */}
      <dl className="mt-6 rounded-xl border border-orca-border-subtle bg-orca-surface-canvas px-4 py-3 text-left text-sm">
        <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-2.5">
          <dt className="text-orca-ink-muted">Metode</dt>
          <dd className="text-right font-semibold text-orca-ink-heading">
            {ORCA_STREAM_CONTRIBUTION_LABELS[instruction.contributionType]}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-2.5">
          <dt className="text-orca-ink-muted">Nilai</dt>
          <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
            {valueDisplay}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-2.5">
          <dt className="text-orca-ink-muted">Produk RDPU</dt>
          <dd className="text-right font-semibold text-orca-ink-heading">
            {instruction.productName}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-2.5">
          <dt className="text-orca-ink-muted">Frekuensi</dt>
          <dd className="text-right font-semibold text-orca-ink-heading">
            {ORCA_STREAM_FREQUENCY_LABELS[instruction.scheduleFrequency]}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-2.5">
          <dt className="text-orca-ink-muted">Tanggal efektif</dt>
          <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
            {formatShortWibDate(instruction.effectiveDate)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-2.5">
          <dt className="text-orca-ink-muted">Batas pengajuan (cut-off)</dt>
          <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
            {formatShortWibDate(instruction.cutoffDate)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-orca-status-info-bg p-3 text-left text-xs leading-5 text-orca-ink-body">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-info" strokeWidth={2} aria-hidden="true" />
        <p>{C.roleSeparationNote}</p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link
          href={buildOrcaStreamManagePath(instruction.id)}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40 sm:col-span-2"
        >
          <SlidersHorizontal className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Kelola Instruksi Ini</span>
        </Link>
        <Link
          href={DASHBOARD_ROUTES.employee.path}
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40"
        >
          {C.backToDashboardButton}
        </Link>
        <Button
          type="button"
          variant="secondary"
          onClick={onCreateAnother}
          leftIcon={<PlusCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
          className="w-full"
        >
          Atur Instruksi Lain
        </Button>
      </div>
    </Card>
  );
}
