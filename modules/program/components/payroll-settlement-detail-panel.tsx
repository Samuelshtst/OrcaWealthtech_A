'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  PAYROLL_COPY as C,
  PAYROLL_SETTLEMENT_CHECK_LABELS,
  PAYROLL_SETTLEMENT_DISPLAY_LABELS,
  resolveSettlementDisplayCategory,
} from '../constants/payroll-cycle';
import type { PayrollSettlementItem } from '../types/payroll-cycle';

interface PayrollSettlementDetailPanelProps {
  settlement: PayrollSettlementItem;
  canManage: boolean;
  isChecking: boolean;
  onCheckStatus: (settlementId: string) => void;
  onBack: () => void;
}

export function getSettlementBadgeMeta(item: PayrollSettlementItem): {
  category: 'RECEIVED' | 'PROCESSING' | 'NEEDS_REVIEW' | 'FAILED' | 'PENDING_INQUIRY';
  variant: 'success' | 'warning' | 'error' | 'info' | 'muted';
  label: string;
} {
  const category = resolveSettlementDisplayCategory(
    item.disbursementStatus,
    item.receiptConfirmationStatus
  );
  const label = PAYROLL_SETTLEMENT_DISPLAY_LABELS[category];
  switch (category) {
    case 'RECEIVED':
      return { category, variant: 'success', label };
    case 'PROCESSING':
      return { category, variant: 'info', label };
    case 'NEEDS_REVIEW':
    case 'PENDING_INQUIRY':
      return { category, variant: 'warning', label };
    case 'FAILED':
    default:
      return { category, variant: 'error', label };
  }
}

export function PayrollSettlementDetailPanel({
  settlement,
  canManage,
  isChecking,
  onCheckStatus,
  onBack,
}: PayrollSettlementDetailPanelProps) {
  const badgeMeta = getSettlementBadgeMeta(settlement);
  const isReceived = badgeMeta.category === 'RECEIVED';
  const isCheckable =
    canManage &&
    (badgeMeta.category === 'PROCESSING' ||
      badgeMeta.category === 'PENDING_INQUIRY');

  const bannerTone = isReceived
    ? 'success'
    : badgeMeta.category === 'PROCESSING'
      ? 'info'
      : badgeMeta.category === 'PENDING_INQUIRY'
        ? 'warning'
        : 'error';

  const bannerMessage =
    settlement.discrepancyReasonSafe ||
    settlement.failureReasonSafe ||
    (isReceived
      ? C.settlementReceivedNote
      : badgeMeta.category === 'PROCESSING'
        ? C.settlementProcessingNote
        : badgeMeta.category === 'PENDING_INQUIRY'
          ? C.settlementTimeoutNote
          : badgeMeta.category === 'FAILED'
            ? C.settlementFailedNote
            : C.settlementMismatchNote);

  return (
    <div className="space-y-4">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-orca-btn px-2 text-sm font-semibold text-orca-secondary hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/30"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Penyelesaian Dana</span>
        </button>
        <h2 className="font-heading text-2xl font-bold text-orca-ink-heading">
          {settlement.employeeName}
        </h2>
        <p className="mt-0.5 text-sm text-orca-ink-muted">
          {settlement.productName} · {settlement.partnerName}
        </p>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {/* Kartu 1: Validasi Konfirmasi (4 indikator sesuai wf33 & mo33) */}
        <Card>
          <h3 className="font-heading text-lg font-semibold text-orca-ink-heading">
            Validasi Konfirmasi
          </h3>
          <ul className="mt-4 space-y-3 text-sm">
            {PAYROLL_SETTLEMENT_CHECK_LABELS.map(({ key, label }) => {
              const state = settlement.validationChecks[key];
              return (
                <li
                  key={key}
                  className={`flex items-center gap-3 font-semibold ${
                    state === 'pending' ? 'text-orca-ink-muted' : 'text-orca-ink-heading'
                  }`}
                >
                  {state === 'ok' ? (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-orca-status-success"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  ) : state === 'error' ? (
                    <XCircle
                      className="h-5 w-5 shrink-0 text-orca-status-error"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-5 w-5 shrink-0 text-orca-border"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  )}
                  <span>{label}</span>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 space-y-1 border-t border-orca-border-subtle pt-3 text-xs text-orca-ink-muted">
            <p>
              Status Penyaluran:{' '}
              <strong className="text-orca-ink-body">{settlement.disbursementStatus}</strong>
            </p>
            <p>
              Respons Mitra:{' '}
              <strong className="text-orca-ink-body">
                {settlement.rawPartnerStatus ?? settlement.partnerResponseStatus}
              </strong>
            </p>
          </div>
        </Card>

        {/* Kartu 2: Detail Penyelesaian & Bukti Alokasi (wf33 & mo33) */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-heading text-lg font-semibold text-orca-ink-heading">
              Detail Penyelesaian
            </h3>
            <Badge variant={badgeMeta.variant}>{badgeMeta.label}</Badge>
          </div>

          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-orca-ink-muted">Periode</dt>
              <dd className="font-semibold text-orca-ink-heading">
                {settlement.payrollPeriodLabel}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">Nominal Disalurkan</dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {formatRupiah(settlement.expectedAmountIdr)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">Diterima Mitra</dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {settlement.receivedAmountIdr != null
                  ? formatRupiah(settlement.receivedAmountIdr)
                  : '—'}
              </dd>
            </div>
            {settlement.amountDiscrepancyIdr != null &&
            settlement.amountDiscrepancyIdr > 0 ? (
              <div>
                <dt className="text-xs text-orca-ink-muted">Selisih</dt>
                <dd className="font-semibold text-orca-status-error tabular-nums">
                  {formatRupiah(settlement.amountDiscrepancyIdr)}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs text-orca-ink-muted">Referensi Penyelesaian</dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {settlement.referenceCode}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">Ref. Mitra</dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {settlement.externalSettlementRef ?? '—'}
              </dd>
            </div>
            {settlement.allocatedUnits != null ? (
              <div>
                <dt className="text-xs text-orca-ink-muted">Unit Dialokasikan (PB-20)</dt>
                <dd className="font-semibold text-orca-status-success tabular-nums">
                  {settlement.allocatedUnits.toLocaleString('id-ID', {
                    minimumFractionDigits: 4,
                    maximumFractionDigits: 4,
                  })}{' '}
                  unit
                </dd>
              </div>
            ) : null}
            {settlement.navPerUnit != null ? (
              <div>
                <dt className="text-xs text-orca-ink-muted">NAB / Unit</dt>
                <dd className="font-semibold text-orca-ink-heading tabular-nums">
                  {formatRupiah(settlement.navPerUnit, true)}
                </dd>
              </div>
            ) : null}
            {settlement.investmentTransactionRef ? (
              <div>
                <dt className="text-xs text-orca-ink-muted">Ref. Transaksi PB-19</dt>
                <dd className="font-semibold text-orca-ink-heading tabular-nums">
                  {settlement.investmentTransactionRef}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs text-orca-ink-muted">Diperbarui</dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {settlement.updatedAtLabel}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-3">
            {isCheckable ? (
              <Button
                variant="primary"
                onClick={() => onCheckStatus(settlement.id)}
                isLoading={isChecking}
              >
                <RefreshCw className="mr-2 h-4 w-4" strokeWidth={2} aria-hidden="true" />
                {isChecking ? C.settlementCheckingButton : C.settlementCheckButton}
              </Button>
            ) : null}
            <Button variant="secondary" onClick={onBack}>
              Kembali ke Daftar
            </Button>
          </div>
        </Card>
      </div>

      {/* Banner status bawah (wf33 B & mo33) */}
      <div
        role="alert"
        className={`flex items-start gap-3 rounded-xl border p-4 text-sm text-orca-ink-heading ${
          bannerTone === 'success'
            ? 'border-orca-status-success/40 bg-orca-status-success-bg'
            : bannerTone === 'info'
              ? 'border-orca-status-info/40 bg-orca-status-info-bg'
              : bannerTone === 'warning'
                ? 'border-orca-status-warning/40 bg-orca-status-warning-bg'
                : 'border-orca-status-error/40 bg-orca-status-error-bg'
        }`}
      >
        {bannerTone === 'success' ? (
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : bannerTone === 'info' ? (
          <Clock
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : bannerTone === 'warning' ? (
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : (
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
        )}
        <p>{bannerMessage}</p>
      </div>
    </div>
  );
}
