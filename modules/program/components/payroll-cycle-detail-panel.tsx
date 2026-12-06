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
  PAYROLL_CONTRIBUTION_STATUS_LABELS,
  PAYROLL_COPY as C,
  PAYROLL_VALIDATION_CHECK_LABELS,
} from '../constants/payroll-cycle';
import type {
  PayrollContributionStatus,
  PayrollCycleContributionItem,
} from '../types/payroll-cycle';

interface PayrollCycleDetailPanelProps {
  contribution: PayrollCycleContributionItem;
  canManage: boolean;
  isRevalidating: boolean;
  onRevalidate: (contributionId: string) => void;
  onBack: () => void;
}

export function getContributionBadgeMeta(status: PayrollContributionStatus): {
  variant: 'success' | 'warning' | 'error' | 'info' | 'muted';
  label: string;
} {
  switch (status) {
    case 'CONTRIBUTION_CONFIRMED':
      return { variant: 'success', label: PAYROLL_CONTRIBUTION_STATUS_LABELS[status] };
    case 'NEEDS_REVIEW':
      return { variant: 'warning', label: PAYROLL_CONTRIBUTION_STATUS_LABELS[status] };
    case 'PENDING_SANDBOX_CONFIRMATION':
    case 'SCHEDULED':
      return { variant: 'warning', label: PAYROLL_CONTRIBUTION_STATUS_LABELS[status] };
    case 'PROCESSING':
      return { variant: 'info', label: PAYROLL_CONTRIBUTION_STATUS_LABELS[status] };
    case 'FAILED':
    default:
      return { variant: 'error', label: PAYROLL_CONTRIBUTION_STATUS_LABELS[status] };
  }
}

export function PayrollCycleDetailPanel({
  contribution,
  canManage,
  isRevalidating,
  onRevalidate,
  onBack,
}: PayrollCycleDetailPanelProps) {
  const badgeMeta = getContributionBadgeMeta(contribution.contributionStatus);
  const isConfirmed = contribution.contributionStatus === 'CONTRIBUTION_CONFIRMED';
  const isPending =
    contribution.contributionStatus === 'PENDING_SANDBOX_CONFIRMATION' ||
    contribution.contributionStatus === 'PROCESSING' ||
    contribution.contributionStatus === 'SCHEDULED';
  const canRevalidate = canManage && !isConfirmed;

  return (
    <div className="space-y-4">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-orca-btn px-2 text-sm font-semibold text-orca-secondary hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/30"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Siklus Payroll</span>
        </button>
        <h2 className="font-heading text-2xl font-bold text-orca-ink-heading">
          {contribution.employeeName}
        </h2>
        <p className="mt-0.5 text-sm text-orca-ink-muted">
          {[contribution.employeeNumber, contribution.department]
            .filter(Boolean)
            .join(' · ') || 'Peserta Program Investasi Karyawan'}
        </p>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {/* Kartu 1: Validasi Data (5 indikator sesuai wf32 & mo32) */}
        <Card>
          <h3 className="font-heading text-lg font-semibold text-orca-ink-heading">
            Validasi Data
          </h3>
          <ul className="mt-4 space-y-3 text-sm">
            {PAYROLL_VALIDATION_CHECK_LABELS.map(({ key, label }) => {
              const state = contribution.validationChecks[key];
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
          {contribution.rawSandboxStatus ? (
            <p className="mt-4 border-t border-orca-border-subtle pt-3 text-xs text-orca-ink-muted">
              Status Sandbox: <span className="font-semibold text-orca-ink-body">{contribution.rawSandboxStatus}</span>
            </p>
          ) : null}
        </Card>

        {/* Kartu 2: Detail Kontribusi (sesuai wf32 & mo32) */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-heading text-lg font-semibold text-orca-ink-heading">
              Detail Kontribusi
            </h3>
            <Badge variant={badgeMeta.variant}>{badgeMeta.label}</Badge>
          </div>

          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-orca-ink-muted">Periode</dt>
              <dd className="font-semibold text-orca-ink-heading">
                {contribution.payrollPeriodLabel}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">Instruksi</dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {formatRupiah(contribution.expectedAmountIdr)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">
                {contribution.validationStatus === 'AMOUNT_MISMATCH'
                  ? 'Diterima'
                  : 'Hasil Pemotongan'}
              </dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {contribution.deductedAmountIdr != null
                  ? formatRupiah(contribution.deductedAmountIdr)
                  : '—'}
              </dd>
            </div>
            {contribution.amountDiscrepancyIdr != null &&
            contribution.amountDiscrepancyIdr > 0 ? (
              <div>
                <dt className="text-xs text-orca-ink-muted">Selisih</dt>
                <dd className="font-semibold text-orca-status-error tabular-nums">
                  {formatRupiah(contribution.amountDiscrepancyIdr)}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs text-orca-ink-muted">Referensi Kontribusi</dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {contribution.referenceCode}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">Ref. Instruksi</dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {contribution.instructionReferenceCode} (v{contribution.instructionVersion})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">Produk RDPU</dt>
              <dd className="font-semibold text-orca-ink-heading">
                {contribution.productName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">Diproses</dt>
              <dd className="font-semibold text-orca-ink-heading tabular-nums">
                {contribution.processedAtLabel ?? '—'}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-3">
            {canRevalidate ? (
              <Button
                variant="primary"
                onClick={() => onRevalidate(contribution.id)}
                isLoading={isRevalidating}
              >
                <RefreshCw className="mr-2 h-4 w-4" strokeWidth={2} aria-hidden="true" />
                {C.cycleRevalidateButton}
              </Button>
            ) : null}
            <Button variant="secondary" onClick={onBack}>
              Kembali ke Daftar
            </Button>
          </div>
        </Card>
      </div>

      {/* Banner status bawahan (wf32 B & mo32) */}
      <div
        role="alert"
        className={`flex items-start gap-3 rounded-xl border p-4 text-sm text-orca-ink-heading ${
          isConfirmed
            ? 'border-orca-status-success/40 bg-orca-status-success-bg'
            : isPending
              ? 'border-orca-status-warning/40 bg-orca-status-warning-bg'
              : 'border-orca-status-error/40 bg-orca-status-error-bg'
        }`}
      >
        {isConfirmed ? (
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : isPending ? (
          <Clock
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : contribution.contributionStatus === 'NEEDS_REVIEW' ? (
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
        <p>
          {contribution.failureReasonSafe
            ? contribution.failureReasonSafe
            : isConfirmed
              ? C.cycleConfirmedNote
              : isPending
                ? C.cyclePendingNote
                : C.cycleRejectedNote}
        </p>
      </div>
    </div>
  );
}
