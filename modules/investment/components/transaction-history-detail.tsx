'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
} from 'lucide-react';
import { Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  ORCA_STREAM_HISTORY_ACTION_LABELS,
  ORCA_STREAM_PATH,
} from '../constants/orca-stream';
import {
  formatHistoryDate,
  formatHistoryDateTime,
  formatSourceStatusCaption,
  INSTRUCTION_STATUS_META,
  PARTNER_TRANSACTION_STATUS_META,
  PAYROLL_STATUS_META,
  TRANSACTION_HISTORY_COPY as C,
} from '../constants/transaction-history';
import type { TransactionHistoryRecord } from '../types/transaction-history';
import { TransactionStatusBadge } from './transaction-status-badge';

interface TransactionHistoryDetailProps {
  record: TransactionHistoryRecord;
  onCloseMobile: () => void;
  onCloseDesktop: () => void;
}

function buildStatusCallout(record: TransactionHistoryRecord): {
  tone: 'success' | 'warning' | 'error' | 'info';
  title: string;
  body: string;
  guidance: string | null;
} {
  if (record.displayStatus === 'CONFIRMED' && record.isPartnerConfirmed) {
    const partnerLabel = record.partnerName ?? record.statusSourceLabel;
    return {
      tone: 'success',
      title: `Terkonfirmasi oleh ${partnerLabel}`,
      body:
        record.statusSummary ??
        'Status mengikuti konfirmasi resmi terakhir dari partner investasi berizin.',
      guidance: record.followUpGuidance,
    };
  }

  if (record.displayStatus === 'FAILED') {
    return {
      tone: 'error',
      title: 'Proses belum berhasil',
      body:
        record.statusSummary ??
        'Instruksi atau transaksi tidak dapat diselesaikan pada siklus ini.',
      guidance:
        record.followUpGuidance ??
        'Hubungi tim HR perusahaan Anda atau periksa pengaturan instruksi di Orca Stream.',
    };
  }

  if (record.displayStatus === 'DELAYED') {
    return {
      tone: 'warning',
      title: 'Proses sedang tertunda',
      body:
        record.statusSummary ??
        'Pemrosesan pada sistem payroll atau partner sedang mengalami penundaan.',
      guidance:
        record.followUpGuidance ??
        'Tunggu pembaruan berikutnya atau hubungi tim HR perusahaan Anda.',
    };
  }

  if (record.displayStatus === 'PENDING_PAYROLL') {
    return {
      tone: 'warning',
      title: 'Menunggu Pemrosesan Payroll',
      body:
        record.statusSummary ??
        'Instruksi Anda telah tercatat dan menunggu jadwal pemrosesan payroll perusahaan. Transaksi belum dinyatakan berhasil.',
      guidance: record.followUpGuidance,
    };
  }

  if (record.displayStatus === 'PROCESSING') {
    return {
      tone: 'info',
      title: 'Sedang Diproses — Belum Terkonfirmasi',
      body:
        record.statusSummary ??
        'Instruksi sedang diproses dan kami belum menerima konfirmasi akhir dari partner investasi.',
      guidance: record.followUpGuidance,
    };
  }

  // Default: UNCONFIRMED (AC-5 / AF-04)
  const updatedTime = formatHistoryDateTime(
    record.sourceUpdatedAt ?? record.lastReceivedAt ?? record.eventDate
  );
  return {
    tone: 'warning',
    title: 'Belum Terkonfirmasi',
    body:
      record.statusSummary ??
      `Kami belum menerima konfirmasi dari partner. Pembaruan terakhir ${updatedTime}.`,
    guidance: record.followUpGuidance,
  };
}

export function TransactionHistoryDetail({
  record,
  onCloseMobile,
  onCloseDesktop,
}: TransactionHistoryDetailProps) {
  const instructionMeta =
    INSTRUCTION_STATUS_META[record.instructionStatus ?? 'NOT_AVAILABLE'];
  const payrollMeta = PAYROLL_STATUS_META[record.payrollStatus];
  const partnerMeta =
    PARTNER_TRANSACTION_STATUS_META[record.partnerTransactionStatus];

  const nominal = record.confirmedAmountIdr ?? record.requestedAmountIdr;
  const updatedAtIso =
    record.sourceUpdatedAt ?? record.lastReceivedAt ?? record.eventDate;
  const callout = buildStatusCallout(record);

  const calloutStyles = {
    success:
      'border-orca-status-success bg-orca-status-success-bg text-orca-ink-body',
    warning:
      'border-orca-status-warning bg-orca-status-warning-bg text-orca-ink-body',
    error:
      'border-orca-status-error bg-orca-status-error-bg text-orca-ink-body',
    info: 'border-orca-status-info bg-orca-status-info-bg text-orca-ink-body',
  }[callout.tone];

  const CalloutIcon = {
    success: CheckCircle2,
    warning: AlertTriangle,
    error: AlertCircle,
    info: Info,
  }[callout.tone];

  const calloutIconColor = {
    success: 'text-orca-status-success',
    warning: 'text-orca-status-warning',
    error: 'text-orca-status-error',
    info: 'text-orca-status-info',
  }[callout.tone];

  return (
    <Card className="mt-4 lg:mt-6">
      {/* Header Detail */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-orca-border-subtle pb-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={onCloseMobile}
            leftIcon={<ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
            className="lg:hidden"
          >
            Riwayat
          </Button>
          <div>
            <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
              Detail Riwayat · {formatHistoryDate(record.eventDate)}
            </h2>
            <p className="text-xs text-orca-ink-muted tabular-nums">
              Ref: {record.referenceCode}
              {record.externalTransactionRef
                ? ` · Ref Partner: ${record.externalTransactionRef}`
                : ''}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={onCloseDesktop}
          className="hidden lg:inline-flex"
        >
          {C.closeDetail}
        </Button>
      </div>

      {/* Konten 2 Kolom sesuai wf19 & mo19 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Kolom Kiri: Ringkasan, 3 Status Terpisah, dan Penjelasan/Tindak Lanjut */}
        <div className="space-y-5">
          <div>
            <h3 className="mb-3 font-heading text-base font-semibold text-orca-ink-heading">
              {C.summaryHeading}
            </h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
              <dt className="text-orca-ink-muted">Tanggal</dt>
              <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
                {formatHistoryDate(record.eventDate)}
              </dd>

              <dt className="text-orca-ink-muted">Produk</dt>
              <dd className="text-right font-medium text-orca-ink-heading">
                {record.productName ?? (
                  <span className="italic text-orca-ink-muted">{C.notAvailable}</span>
                )}
              </dd>

              <dt className="text-orca-ink-muted">Nominal</dt>
              <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
                {nominal != null ? (
                  formatRupiah(nominal)
                ) : (
                  <span className="italic text-orca-ink-muted">{C.notAvailable}</span>
                )}
              </dd>

              {record.unitCount != null && (
                <>
                  <dt className="text-orca-ink-muted">Unit Penyertaan</dt>
                  <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
                    {record.unitCount.toLocaleString('id-ID', {
                      maximumFractionDigits: 4,
                    })}{' '}
                    unit
                  </dd>
                </>
              )}

              {record.navPerUnit != null && (
                <>
                  <dt className="text-orca-ink-muted">NAB / Unit</dt>
                  <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
                    {formatRupiah(record.navPerUnit, true)}
                  </dd>
                </>
              )}

              <dt className="text-orca-ink-muted">Sumber Status</dt>
              <dd className="text-right font-medium text-orca-ink-heading">
                {record.statusSourceLabel}
              </dd>

              <dt className="text-orca-ink-muted">Waktu Sumber</dt>
              <dd className="text-right text-orca-ink-body tabular-nums">
                {formatHistoryDateTime(record.sourceUpdatedAt)}
              </dd>

              <dt className="text-orca-ink-muted">Diterima Orca</dt>
              <dd className="text-right text-orca-ink-body tabular-nums">
                {formatHistoryDateTime(record.lastReceivedAt)}
              </dd>
            </dl>

            <p className="mt-3 text-xs text-orca-ink-muted">
              {formatSourceStatusCaption(record.statusSourceLabel, updatedAtIso)}
            </p>
          </div>

          {/* Pemisahan 3 Status Wajib (us19 & wf19) */}
          <div className="space-y-2.5 border-t border-orca-border-subtle pt-4 text-sm">
            <h3 className="font-heading text-sm font-semibold text-orca-ink-heading">
              {C.statusBreakdownHeading}
            </h3>
            <div className="flex items-center justify-between gap-2">
              <span className="text-orca-ink-body">Status Instruksi</span>
              <TransactionStatusBadge
                label={instructionMeta.label}
                tone={instructionMeta.tone}
                size="sm"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-orca-ink-body">Status Payroll</span>
              <TransactionStatusBadge
                label={payrollMeta.label}
                tone={payrollMeta.tone}
                size="sm"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-orca-ink-body">Status Transaksi Partner</span>
              <TransactionStatusBadge
                label={partnerMeta.label}
                tone={partnerMeta.tone}
                size="sm"
              />
            </div>
          </div>

          {/* EF-03: Event respons tidak valid/dikarantina */}
          {record.hasQuarantinedEvent && (
            <div
              role="alert"
              className="flex gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-3.5 text-sm text-orca-ink-body"
            >
              <AlertTriangle
                className="h-5 w-5 shrink-0 text-orca-status-warning"
                strokeWidth={2}
                aria-hidden="true"
              />
              <p>{C.ef03QuarantineNotice}</p>
            </div>
          )}

          {/* Kartu Penjelasan & Langkah Tindak Lanjut (AF-04, AF-05, AF-06, AC-5) */}
          <div
            role="status"
            className={`flex gap-3 rounded-orca-btn border p-4 text-sm ${calloutStyles}`}
          >
            <CalloutIcon
              className={`h-5 w-5 shrink-0 ${calloutIconColor}`}
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold text-orca-ink-heading">{callout.title}</p>
              <p>{callout.body}</p>
              {callout.guidance && (
                <p className="pt-1 font-medium text-orca-ink-heading">
                  Langkah berikutnya: {callout.guidance}
                </p>
              )}
            </div>
          </div>

          {/* Tautan ke Detail Instruksi PB-18 jika tertaut */}
          {record.instructionId && !record.isUnmatchedInstruction && (
            <div className="pt-1">
              <Link
                href={`${ORCA_STREAM_PATH}/instruksi/${encodeURIComponent(record.instructionId)}`}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                <span>
                  Lihat Pengaturan Instruksi ({record.instructionReferenceCode})
                </span>
                <ExternalLink className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        {/* Kolom Kanan: Kronologi Event Status (Append-Only) & Riwayat Perubahan PB-18 */}
        <div className="space-y-6">
          <div>
            <h3 className="font-heading text-base font-semibold text-orca-ink-heading">
              {C.chronologyHeading}
            </h3>
            <p className="mt-0.5 text-xs text-orca-ink-muted">
              {C.ef04ChronologyCaption}
            </p>

            {record.events.length === 0 ? (
              <div className="mt-4 flex items-center gap-2 rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-4 text-sm text-orca-ink-muted">
                <Clock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Belum ada catatan kronologi event dari sumber.</span>
              </div>
            ) : (
              <ol className="ml-2 mt-4 space-y-4 border-l-2 border-orca-border-subtle">
                {record.events.map((ev, index) => (
                  <li key={ev.id} className="relative pl-5 text-sm">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[7px] top-1.5 h-3 w-3 rounded-full ${
                        index === 0
                          ? 'bg-orca-accent ring-4 ring-orca-accent/20'
                          : 'border-2 border-orca-border bg-white'
                      }`}
                    />
                    <p className="font-semibold text-orca-ink-heading">
                      {ev.safeMessage}
                    </p>
                    <p className="mt-0.5 text-xs text-orca-ink-muted tabular-nums">
                      {formatHistoryDateTime(ev.sourceUpdatedAt ?? ev.receivedAt)} ·{' '}
                      {ev.eventSourceLabel}
                      {ev.responseCode ? ` (${ev.responseCode})` : ''}
                    </p>
                    {ev.followUpGuidance && (
                      <p className="mt-1 text-xs text-orca-ink-body">
                        {ev.followUpGuidance}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Riwayat Perubahan Instruksi PB-18 jika tersedia */}
          {record.instructionHistories.length > 0 && (
            <div className="border-t border-orca-border-subtle pt-4">
              <h3 className="font-heading text-sm font-semibold text-orca-ink-heading">
                {C.instructionHistoryHeading}
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                {record.instructionHistories.slice(0, 4).map((hist) => (
                  <li
                    key={hist.id}
                    className="rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-orca-ink-heading">
                        {ORCA_STREAM_HISTORY_ACTION_LABELS[hist.actionType]} (v
                        {hist.versionNumber})
                      </span>
                      <span className="text-orca-ink-muted tabular-nums">
                        {formatHistoryDate(hist.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-orca-ink-muted tabular-nums">
                      Ref: {hist.changeRequestRef} · Efektif{' '}
                      {formatHistoryDate(hist.effectiveDate)}
                    </p>
                    {hist.reason && (
                      <p className="mt-1 text-orca-ink-body">Alasan: {hist.reason}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Tombol Kembali Mobile */}
          <div className="pt-2 lg:hidden">
            <Button
              type="button"
              variant="secondary"
              onClick={onCloseMobile}
              className="w-full"
            >
              {C.backToHistory}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
