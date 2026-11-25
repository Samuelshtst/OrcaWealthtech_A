'use client';

import * as React from 'react';
import { Clock, History } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import {
  ORCA_STREAM_HISTORY_ACTION_LABELS,
  ORCA_STREAM_PROCESSING_STATUS_META,
  ORCA_STREAM_STATUS_META,
} from '../constants/orca-stream';
import {
  ORCA_STREAM_MANAGE_COPY as M,
  REQUEST_STATUS_LABELS,
} from '../constants/orca-stream-manage';
import { formatShortWibDate, formatWibDateTime } from '../constants/rdpu-catalog';
import type { InstructionProcessingStatus } from '../types/orca-stream';
import type { OrcaStreamInstructionHistoryDetail } from '../types/orca-stream-manage';

interface OrcaStreamHistoryTimelineProps {
  histories: OrcaStreamInstructionHistoryDetail[];
  referenceCode: string;
  processingStatus: InstructionProcessingStatus;
}

/**
 * Panel kronologis Riwayat Perubahan Instruksi PB-18.
 * Menampilkan seluruh aksi (CREATED, UPDATED, PAUSED, RESUMED, CANCELED) lengkap dengan
 * versi, transisi status, status permintaan terpisah, periode efektif, alasan, & timestamp WIB.
 */
export function OrcaStreamHistoryTimeline({
  histories,
  referenceCode,
  processingStatus,
}: OrcaStreamHistoryTimelineProps) {
  const processingMeta = ORCA_STREAM_PROCESSING_STATUS_META[processingStatus];

  return (
    <section
      id="riwayat-perubahan-instruksi"
      aria-labelledby="riwayat-instruksi-heading"
      className="mt-6"
    >
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orca-border-subtle pb-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            <h2
              id="riwayat-instruksi-heading"
              className="font-heading text-lg font-semibold text-orca-ink-heading"
            >
              {M.historySectionTitle}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={processingMeta.tone} size="sm">
              Proses: {processingMeta.label}
            </Badge>
            <span className="text-xs font-medium text-orca-ink-muted tabular-nums">
              {histories.length} catatan • #{referenceCode}
            </span>
          </div>
        </div>

        {histories.length === 0 ? (
          <p className="py-4 text-center text-sm text-orca-ink-muted">
            Belum ada catatan riwayat perubahan untuk instruksi ini.
          </p>
        ) : (
          <ol className="space-y-3">
            {histories.map((entry) => {
              const newStatusMeta = ORCA_STREAM_STATUS_META[entry.newStatus];
              const prevStatusMeta = entry.previousStatus
                ? ORCA_STREAM_STATUS_META[entry.previousStatus]
                : null;
              const reqStatusMeta = REQUEST_STATUS_LABELS[entry.requestStatus];

              return (
                <li
                  key={entry.id}
                  className="rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-4 text-sm"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-sm font-bold text-orca-ink-heading">
                          {ORCA_STREAM_HISTORY_ACTION_LABELS[entry.actionType]}
                        </span>
                        <Badge variant="muted" size="sm">
                          Versi {entry.versionNumber}
                        </Badge>
                        <Badge variant={newStatusMeta.tone} size="sm">
                          {prevStatusMeta && entry.previousStatus !== entry.newStatus
                            ? `${prevStatusMeta.label} → ${newStatusMeta.label}`
                            : newStatusMeta.label}
                        </Badge>
                        <Badge variant={reqStatusMeta.tone} size="sm">
                          {reqStatusMeta.label}
                        </Badge>
                      </div>

                      <p className="text-xs leading-5 text-orca-ink-body">{entry.summary}</p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-orca-ink-muted tabular-nums">
                        <span className="font-mono">Ref: {entry.changeRequestRef}</span>
                        <span>Efektif: {formatShortWibDate(entry.effectiveDate)}</span>
                        {entry.cutoffDate && (
                          <span>Cut-off: {formatShortWibDate(entry.cutoffDate)}</span>
                        )}
                        {entry.actorName && <span>Oleh: {entry.actorName}</span>}
                      </div>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-orca-ink-muted tabular-nums">
                      <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>{formatWibDateTime(entry.createdAt)}</span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </section>
  );
}
