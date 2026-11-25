'use client';

import * as React from 'react';
import Link from 'next/link';
import { CalendarClock, ChevronDown, ChevronUp, ExternalLink, History, SlidersHorizontal } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import {
  formatOrcaStreamContribution,
  ORCA_STREAM_CONTRIBUTION_LABELS,
  ORCA_STREAM_COPY as C,
  ORCA_STREAM_FREQUENCY_LABELS,
  ORCA_STREAM_HISTORY_ACTION_LABELS,
  ORCA_STREAM_PROCESSING_STATUS_META,
  ORCA_STREAM_STATUS_META,
} from '../constants/orca-stream';
import { buildOrcaStreamManagePath } from '../constants/orca-stream-manage';
import {
  formatShortWibDate,
  formatWibDateTime,
  INVESTMENT_CATALOG_PATH,
} from '../constants/rdpu-catalog';
import type { OrcaStreamInstructionRecord } from '../types/orca-stream';

interface OrcaStreamInstructionListProps {
  instructions: OrcaStreamInstructionRecord[];
}

/**
 * Daftar instruksi berkala Orca Stream yang sudah tersimpan milik karyawan
 * lengkap dengan log riwayat perubahan (`InvestmentInstructionHistory`) yang siap untuk PB-18.
 */
export function OrcaStreamInstructionList({ instructions }: OrcaStreamInstructionListProps) {
  const [expandedId, setExpandedId] = React.useState<string | null>(
    instructions[0]?.id ?? null
  );

  return (
    <section aria-labelledby="orca-stream-list-heading" className="mt-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="orca-stream-list-heading"
          className="font-heading text-lg font-semibold text-orca-ink-heading"
        >
          {C.savedListHeading}
        </h2>
        <span className="text-xs font-medium text-orca-ink-muted tabular-nums">
          {instructions.length} instruksi tersimpan
        </span>
      </div>

      {instructions.length === 0 ? (
        <Card variant="muted" className="text-center">
          <CalendarClock
            className="mx-auto h-6 w-6 text-orca-ink-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="mt-2 text-sm text-orca-ink-body">{C.savedListEmpty}</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {instructions.map((item) => {
            const statusMeta = ORCA_STREAM_STATUS_META[item.status];
            const processingMeta = ORCA_STREAM_PROCESSING_STATUS_META[item.processingStatus];
            const valueText = formatOrcaStreamContribution(
              item.contributionType,
              item.contributionAmountIdr,
              item.contributionPercentageBps
            );
            const isExpanded = expandedId === item.id;

            return (
              <Card key={item.id} className="space-y-4 p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-orca-border-subtle pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-base font-bold text-orca-ink-heading tabular-nums">
                        {item.referenceCode}
                      </span>
                      <Badge variant={statusMeta.tone} size="sm">
                        {statusMeta.label}
                      </Badge>
                      <Badge variant={processingMeta.tone} size="sm">
                        {processingMeta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-orca-ink-muted tabular-nums">
                      Dibuat {formatWibDateTime(item.createdAt)} • Versi {item.version} • Ketentuan v
                      {item.termsVersion}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-heading text-lg font-bold text-orca-ink-heading tabular-nums">
                      {valueText}
                    </p>
                    <p className="text-xs text-orca-ink-muted">
                      {ORCA_STREAM_CONTRIBUTION_LABELS[item.contributionType]} •{' '}
                      {ORCA_STREAM_FREQUENCY_LABELS[item.scheduleFrequency]}
                    </p>
                  </div>
                </div>

                <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-xs text-orca-ink-muted">Produk RDPU</dt>
                    <dd className="mt-0.5 font-semibold text-orca-ink-heading">
                      {item.productSlug ? (
                        <Link
                          href={`${INVESTMENT_CATALOG_PATH}/${item.productSlug}`}
                          className="inline-flex items-center gap-1 text-orca-secondary hover:underline"
                        >
                          <span>{item.productName}</span>
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        </Link>
                      ) : (
                        item.productName
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-orca-ink-muted">Tanggal Efektif</dt>
                    <dd className="mt-0.5 font-semibold text-orca-ink-heading tabular-nums">
                      {formatShortWibDate(item.effectiveDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-orca-ink-muted">Batas Cut-off</dt>
                    <dd className="mt-0.5 font-semibold text-orca-ink-heading tabular-nums">
                      {formatShortWibDate(item.cutoffDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-orca-ink-muted">Pemroses Payroll / Mitra</dt>
                    <dd className="mt-0.5 text-xs font-medium text-orca-ink-body">
                      {item.payrollProcessorName} → {item.investmentProcessorName}
                    </dd>
                  </div>
                </dl>

                {/* Riwayat Perubahan Instruksi & Tautan Kelola PB-18 */}
                <div className="flex flex-col gap-2 border-t border-orca-border-subtle pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    aria-expanded={isExpanded}
                    className="flex min-h-[48px] flex-1 items-center justify-between rounded-orca-input px-3 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                  >
                    <span className="inline-flex items-center gap-2">
                      <History className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
                      <span>
                        {C.historyHeading} ({item.histories.length})
                      </span>
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>
                  <Link
                    href={buildOrcaStreamManagePath(item.id)}
                    className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                  >
                    <SlidersHorizontal className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Kelola Instruksi</span>
                  </Link>
                </div>

                {isExpanded && (
                  <ol className="space-y-2 rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-3">
                    {item.histories.length === 0 ? (
                      <li className="text-xs text-orca-ink-muted">
                        Belum ada catatan riwayat perubahan.
                      </li>
                    ) : (
                      item.histories.map((entry) => {
                        const entryStatusMeta = ORCA_STREAM_STATUS_META[entry.newStatus];
                        return (
                          <li
                            key={entry.id}
                            className="flex flex-col gap-1 border-b border-orca-border-subtle pb-2 text-xs last:border-b-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                          >
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-orca-ink-heading">
                                  {ORCA_STREAM_HISTORY_ACTION_LABELS[entry.actionType]}
                                </span>
                                <Badge variant={entryStatusMeta.tone} size="sm">
                                  {entryStatusMeta.label}
                                </Badge>
                                <span className="font-mono text-[11px] text-orca-ink-muted tabular-nums">
                                  {entry.changeRequestRef}
                                </span>
                              </div>
                              <p className="text-orca-ink-body">{entry.summary}</p>
                            </div>
                            <span className="shrink-0 text-[11px] text-orca-ink-muted tabular-nums">
                              {formatWibDateTime(entry.createdAt)}
                            </span>
                          </li>
                        );
                      })
                    )}
                  </ol>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
