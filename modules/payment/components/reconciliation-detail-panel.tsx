'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Info,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  INCIDENT_STATUS_META,
  RECONCILIATION_COPY as C,
  RECONCILIATION_MATCH_META,
  RECONCILIATION_REVIEW_META,
  REFUND_STATUS_META,
} from '../constants/reconciliation';
import type {
  FailedTransactionIncidentItem,
  ReconciliationAccessMode,
  RefundProviderSimulationOutcome,
} from '../types/reconciliation';

interface ReconciliationDetailPanelProps {
  incident: FailedTransactionIncidentItem;
  accessMode: ReconciliationAccessMode;
  isRefreshingRefund: boolean;
  onOpenResolveModal: (incident: FailedTransactionIncidentItem) => void;
  onOpenRefundModal: (incident: FailedTransactionIncidentItem) => void;
  onRefreshRefundStatus: (
    refundRequestId: string,
    simulateOutcome?: RefundProviderSimulationOutcome
  ) => Promise<void>;
}

export function ReconciliationDetailPanel({
  incident,
  accessMode,
  isRefreshingRefund,
  onOpenResolveModal,
  onOpenRefundModal,
  onRefreshRefundStatus,
}: ReconciliationDetailPanelProps) {
  const statusMeta = INCIDENT_STATUS_META[incident.status];
  const refund = incident.latestRefundRequest;
  const rec = incident.latestReconciliationItem;
  const isClosedOrResolved =
    incident.status === 'RESOLVED' || incident.status === 'CLOSED';

  return (
    <Card className="p-5 sm:p-6">
      {/* Header Detail */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-orca-border-subtle pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
            Pemeriksaan &amp; Tindak Lanjut · {incident.ticketCode}
          </p>
          <h2 className="mt-1 font-heading text-lg font-bold text-orca-ink-heading">
            {incident.sourceTransactionLabel}
          </h2>
          <p className="mt-0.5 text-xs text-orca-ink-muted tabular-nums">
            Terjadi: {incident.occurredAtLabel}
            {incident.providerOrPartnerName
              ? ` · Sumber: ${incident.providerOrPartnerName}`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          {incident.isSimulated && (
            <Badge variant="info" size="sm">
              Mode Simulasi
            </Badge>
          )}
        </div>
      </div>

      {/* Rincian Kegagalan (AC-1) */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-4">
          <h3 className="font-heading text-sm font-semibold text-orca-ink-heading">
            Ringkasan Kegagalan
          </h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-orca-ink-muted">Kategori</dt>
              <dd className="text-right font-semibold text-orca-ink-heading">
                {incident.failureCategoryLabel}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-orca-ink-muted">Referensi Internal</dt>
              <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
                {incident.internalReference ?? 'Tidak tersedia'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-orca-ink-muted">Referensi Penyedia/Mitra</dt>
              <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
                {incident.externalReference ?? 'Belum tersedia'}
              </dd>
            </div>
            {incident.amountIdr != null && (
              <div className="flex justify-between gap-4">
                <dt className="text-orca-ink-muted">Nominal Transaksi</dt>
                <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
                  {formatRupiah(incident.amountIdr)}
                </dd>
              </div>
            )}
            {accessMode === 'operator' && incident.userFullName && (
              <div className="flex justify-between gap-4">
                <dt className="text-orca-ink-muted">Pengguna Terdampak</dt>
                <dd className="text-right font-semibold text-orca-ink-heading">
                  {incident.userFullName}
                </dd>
              </div>
            )}
          </dl>

          <div className="rounded-lg border border-orca-border-subtle bg-white p-3 text-xs text-orca-ink-body">
            <p className="font-semibold text-orca-ink-heading">Alasan Kegagalan:</p>
            <p className="mt-1">{incident.failureReasonSafe}</p>
            {incident.followUpAction && (
              <>
                <p className="mt-2 font-semibold text-orca-ink-heading">
                  Langkah Tindak Lanjut:
                </p>
                <p className="mt-1">{incident.followUpAction}</p>
              </>
            )}
          </div>
        </div>

        {/* Kartu Status Refund Terpisah dari Status Investasi (AC-2, wf35 Layar B–G) */}
        <div className="flex flex-col justify-between space-y-3 rounded-orca-input border border-orca-border-subtle bg-white p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-semibold text-orca-ink-heading">
                Status Permintaan Refund
              </h3>
              {refund ? (
                <Badge variant={REFUND_STATUS_META[refund.requestStatus].variant} size="sm">
                  {REFUND_STATUS_META[refund.requestStatus].label}
                </Badge>
              ) : (
                <Badge variant="muted" size="sm">
                  Belum Diajukan
                </Badge>
              )}
            </div>

            <p className="text-xs text-orca-ink-muted">{C.refundSeparatedNote}</p>

            {refund ? (
              <div className="space-y-2 rounded-lg border border-orca-border-subtle bg-orca-surface-canvas p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-orca-ink-muted">ID Permintaan</span>
                  <span className="font-semibold text-orca-ink-heading tabular-nums">
                    {refund.referenceCode}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-orca-ink-muted">Nominal Diajukan</span>
                  <span className="font-semibold text-orca-ink-heading tabular-nums">
                    {refund.requestedAmountIdr != null
                      ? formatRupiah(refund.requestedAmountIdr)
                      : '-'}
                  </span>
                </div>
                {refund.confirmedRefundAmountIdr != null && (
                  <div className="flex justify-between gap-2">
                    <span className="text-orca-ink-muted">Nominal Dikonfirmasi</span>
                    <span className="font-semibold text-orca-status-success tabular-nums">
                      {formatRupiah(refund.confirmedRefundAmountIdr)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-orca-ink-muted">Pembaruan Terakhir</span>
                  <span className="font-medium text-orca-ink-body tabular-nums">
                    {refund.updatedAtLabel}
                  </span>
                </div>

                {refund.requestStatus === 'PROCESSING' ||
                refund.requestStatus === 'SUBMITTED' ||
                refund.requestStatus === 'REQUESTED' ? (
                  <p className="mt-2 rounded-lg bg-orca-status-warning-bg p-2 text-orca-ink-body">
                    {C.refundProcessingNote}
                  </p>
                ) : refund.requestStatus === 'COMPLETED' ? (
                  <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-orca-status-success-bg p-2 font-medium text-orca-status-success">
                    <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
                    Refund dikonfirmasi oleh {refund.providerOrPartnerName ?? 'penyedia terkait'}.
                  </p>
                ) : refund.requestStatus === 'REJECTED' ? (
                  <p className="mt-2 rounded-lg bg-orca-status-error-bg p-2 text-orca-status-error">
                    Permintaan refund ditolak. {refund.rejectionReasonSafe ?? ''}{' '}
                    {C.refundRejectedNote}
                  </p>
                ) : null}
              </div>
            ) : !incident.refundEligible ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-orca-status-warning/40 bg-orca-status-warning-bg p-3 text-xs text-orca-ink-body"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-warning"
                  strokeWidth={2}
                />
                <span>
                  {C.refundNotEligiblePrefix} {incident.refundIneligibleReason ?? ''}
                </span>
              </div>
            ) : (
              <p className="text-xs text-orca-ink-body">
                {C.orcaRoleDisclaimer(incident.providerOrPartnerName ?? 'penyedia terkait')}
              </p>
            )}
          </div>

          {/* Tombol Aksi Refund */}
          <div className="flex flex-wrap gap-2 pt-2">
            {!refund && incident.refundEligible && accessMode === 'user' && (
              <Button
                variant="primary"
                onClick={() => onOpenRefundModal(incident)}
                className="w-full sm:w-auto"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>Ajukan Refund</span>
              </Button>
            )}

            {refund &&
              ['REQUESTED', 'SUBMITTED', 'PROCESSING', 'APPROVED'].includes(
                refund.requestStatus
              ) && (
                <>
                  <Button
                    variant="secondary"
                    onClick={() => onRefreshRefundStatus(refund.id, 'completed')}
                    isLoading={isRefreshingRefund}
                    loadingText="Memuat Status..."
                    className="w-full sm:w-auto"
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Muat Ulang Status (Konfirmasi)</span>
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => onRefreshRefundStatus(refund.id, 'rejected')}
                    disabled={isRefreshingRefund}
                    className="w-full sm:w-auto"
                  >
                    <span>Simulasi Ditolak</span>
                  </Button>
                </>
              )}
          </div>
        </div>
      </div>

      {/* Perbandingan Rekonsiliasi Orca vs Eksternal (AC-3 & AC-4, wf35 Desktop Panel) */}
      {rec && (
        <div className="mt-5 rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-sm font-bold text-orca-ink-heading">
                Perbandingan Data Rekonsiliasi · Batch {rec.batchCode}
              </h3>
              <p className="mt-0.5 text-xs text-orca-ink-muted">
                {C.originalSnapshotsNote}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant={RECONCILIATION_MATCH_META[rec.matchStatus].variant} size="sm">
                {RECONCILIATION_MATCH_META[rec.matchStatus].label}
              </Badge>
              <Badge variant={RECONCILIATION_REVIEW_META[rec.reviewStatus].variant} size="sm">
                {RECONCILIATION_REVIEW_META[rec.reviewStatus].label}
              </Badge>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-orca-border-subtle text-orca-ink-muted">
                  <th className="py-2 pr-4 font-semibold">Item Perbandingan</th>
                  <th className="py-2 pr-4 font-semibold">Data Orca</th>
                  <th className="py-2 font-semibold">Data Eksternal (Mitra/Penyedia)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-orca-border-subtle text-orca-ink-heading">
                <tr>
                  <td className="py-2.5 pr-4 text-orca-ink-muted">Referensi</td>
                  <td className="py-2.5 pr-4 font-semibold tabular-nums">
                    {rec.internalReference ?? 'Tidak ditemukan'}
                  </td>
                  <td className="py-2.5 font-semibold tabular-nums">
                    {rec.externalReference ?? 'Tidak tersedia'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-orca-ink-muted">Nominal</td>
                  <td className="py-2.5 pr-4 font-semibold tabular-nums">
                    {rec.internalAmountIdr != null
                      ? formatRupiah(rec.internalAmountIdr)
                      : 'Tidak tersedia'}
                  </td>
                  <td className="py-2.5 font-semibold tabular-nums">
                    {rec.externalAmountIdr != null
                      ? formatRupiah(rec.externalAmountIdr)
                      : 'Tidak tersedia'}
                  </td>
                </tr>
                {rec.amountDifferenceIdr != null && rec.amountDifferenceIdr !== 0 && (
                  <tr className="bg-orca-status-warning-bg/60">
                    <td className="py-2.5 pr-4 font-semibold text-orca-status-warning">
                      Selisih Nominal
                    </td>
                    <td colSpan={2} className="py-2.5 font-bold text-orca-status-error tabular-nums">
                      {formatRupiah(Math.abs(rec.amountDifferenceIdr))}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="py-2.5 pr-4 text-orca-ink-muted">Status</td>
                  <td className="py-2.5 pr-4 font-semibold">
                    {rec.internalStatus ?? '-'}
                  </td>
                  <td className="py-2.5 font-semibold">{rec.externalStatus ?? '-'}</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-orca-ink-muted">Waktu Transaksi</td>
                  <td className="py-2.5 pr-4 tabular-nums">
                    {rec.internalTimestampLabel ?? '-'}
                  </td>
                  <td className="py-2.5 tabular-nums">
                    {rec.externalTimestampLabel ?? '-'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-orca-ink-muted">Waktu Pengambilan</td>
                  <td colSpan={2} className="py-2.5 tabular-nums">
                    {rec.fetchedAtLabel}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {rec.discrepancySummary && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-orca-status-info/30 bg-orca-status-info-bg p-3 text-xs text-orca-ink-body">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-info" strokeWidth={2} />
              <span>{rec.discrepancySummary}</span>
            </div>
          )}

          {!rec.sourceOfTruthConfirmed && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-orca-ink-muted">
              <ShieldAlert className="h-4 w-4 shrink-0 text-orca-status-warning" strokeWidth={2} />
              {C.waitingSourceOfTruthNote}
            </p>
          )}
        </div>
      )}

      {/* Catatan Penyelesaian & Tombol Aksi Operator */}
      {(incident.resolutionNotes || accessMode === 'operator') && (
        <div className="mt-5 flex flex-col gap-4 border-t border-orca-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-orca-ink-body">
            {incident.resolutionNotes ? (
              <div>
                <p className="font-semibold text-orca-ink-heading">
                  Catatan Audit Pemeriksaan Terakhir:
                </p>
                <p className="mt-1">{incident.resolutionNotes}</p>
                {incident.resolvedByName && incident.resolvedAtLabel && (
                  <p className="mt-1 text-orca-ink-muted tabular-nums">
                    Diselesaikan oleh {incident.resolvedByName} · {incident.resolvedAtLabel}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-orca-ink-muted">
                Belum ada keputusan penyelesaian tercatat untuk tiket ini.
              </p>
            )}
          </div>

          {accessMode === 'operator' && (
            <Button
              variant={isClosedOrResolved ? 'secondary' : 'primary'}
              onClick={() => onOpenResolveModal(incident)}
              className="w-full shrink-0 sm:w-auto"
            >
              <ClipboardCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>
                {isClosedOrResolved
                  ? 'Perbarui Tindak Lanjut'
                  : 'Tindak Lanjut / Selesaikan'}
              </span>
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
