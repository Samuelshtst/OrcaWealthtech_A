'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  History,
  Info,
  Landmark,
  PieChart,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { PORTFOLIO_PATH } from '@/modules/investment/constants/portfolio';
import { TRANSACTION_HISTORY_PATH } from '@/modules/investment/constants/transaction-history';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import {
  PB34_COPY as C,
  REDEMPTION_BADGE_META,
  REDEMPTION_STEPS,
} from '../constants/redemption';
import type {
  RedemptionOrderItem,
  RedemptionSimulationActionType,
} from '../types/redemption';

interface RedemptionStatusPanelProps {
  redemption: RedemptionOrderItem;
  busyAction: RedemptionSimulationActionType | null;
  feedback: { tone: 'success' | 'info' | 'warning' | 'error'; text: string } | null;
  onSimulateAction: (action: RedemptionSimulationActionType) => void;
  onStartNewRedemption: () => void;
}

function formatUnits(value: number | null): string {
  if (value == null) return '—';
  return `${value.toLocaleString('id-ID', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  })} unit`;
}

/**
 * Layar Status Penjualan Kembali PB-34 sesuai wf34 Bagian D & mo34.
 * Menampilkan ID Permintaan, rekening tujuan yang terikat (snapshot), tahapan 4 langkah,
 * serta aksi Periksa Status & Simulasi Penyelesaian Pencairan Dana.
 */
export function RedemptionStatusPanel({
  redemption,
  busyAction,
  feedback,
  onSimulateAction,
  onStartNewRedemption,
}: RedemptionStatusPanelProps) {
  const badgeMeta = REDEMPTION_BADGE_META[redemption.badgeKey];
  const isCompleted = redemption.badgeKey === 'settled_disbursed';
  const isRejected = redemption.badgeKey === 'rejected';
  const canProcess = !isCompleted && !isRejected;

  const tone = feedback?.tone ?? redemption.bannerTone;
  const bannerText = feedback?.text ?? redemption.bannerMessage;
  const bannerClasses = {
    success: 'border-orca-status-success bg-orca-status-success-bg',
    info: 'border-orca-status-info/40 bg-orca-status-info-bg',
    warning: 'border-orca-status-warning/50 bg-orca-status-warning-bg',
    error: 'border-orca-status-error bg-orca-status-error-bg',
  }[tone];

  return (
    <div className="space-y-5">
      {/* Banner status utama */}
      <div
        role="alert"
        className={`flex items-start gap-3 rounded-orca-btn border p-4 text-sm text-orca-ink-heading ${bannerClasses}`}
      >
        {tone === 'success' ? (
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : tone === 'error' ? (
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : tone === 'warning' ? (
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
        ) : (
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
        )}
        <p className="flex-1">{bannerText}</p>
      </div>

      {/* Info J: Rekening utama diganti setelah redemption dibuat */}
      {redemption.primaryBankChangedSinceSubmission && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-orca-btn border border-orca-status-info/40 bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
        >
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.primaryChangedBanner}</p>
        </div>
      )}

      {/* Kartu Detail Permintaan Penjualan Kembali */}
      <Card className="p-5 lg:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
              Permintaan Penjualan Kembali
            </h2>
            <p className="text-sm text-orca-ink-body">
              {redemption.productName} · {redemption.partnerName}
            </p>
          </div>
          <Badge variant={badgeMeta.variant} className="gap-1.5 normal-case tracking-normal">
            {isCompleted ? (
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            )}
            <span>{badgeMeta.label}</span>
          </Badge>
        </div>

        <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-orca-ink-muted">ID Permintaan</dt>
            <dd className="font-mono font-semibold text-orca-ink-heading tabular-nums">
              {redemption.referenceCode}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-orca-ink-muted">Jumlah Unit</dt>
            <dd className="font-semibold text-orca-ink-heading tabular-nums">
              {formatUnits(redemption.settledUnits ?? redemption.requestedUnits)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-orca-ink-muted">Ref. Mitra</dt>
            <dd className="font-mono font-semibold text-orca-ink-heading tabular-nums">
              {redemption.partnerPayoutRef ?? redemption.externalRedemptionRef ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-orca-ink-muted">Diperbarui</dt>
            <dd className="font-medium text-orca-ink-heading tabular-nums">
              {redemption.disbursedAtLabel ?? redemption.updatedAtLabel}
            </dd>
          </div>
          {isCompleted && redemption.netPayoutAmountIdr !== null ? (
            <>
              <div>
                <dt className="text-xs text-orca-ink-muted">Nilai Pencairan Dikonfirmasi</dt>
                <dd className="font-heading text-base font-bold text-orca-status-success tabular-nums">
                  {formatRupiah(redemption.netPayoutAmountIdr)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-orca-ink-muted">NAB/Unit Penyelesaian</dt>
                <dd className="font-semibold text-orca-ink-heading tabular-nums">
                  {redemption.navPerUnit != null
                    ? `Rp ${redemption.navPerUnit.toLocaleString('id-ID', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`
                    : '—'}
                </dd>
              </div>
            </>
          ) : (
            redemption.indicativeAmountIdr !== null && (
              <div>
                <dt className="text-xs text-orca-ink-muted">Nilai Indikatif</dt>
                <dd className="font-semibold text-orca-ink-heading tabular-nums">
                  {formatRupiah(redemption.indicativeAmountIdr)}
                </dd>
              </div>
            )
          )}
        </dl>

        {/* Aksi Pemantauan & Simulasi Penyelesaian Pencairan Dana */}
        <div className="mt-5 flex flex-col gap-3 border-t border-orca-border-subtle pt-4 sm:flex-row sm:flex-wrap">
          {canProcess ? (
            <>
              <Button
                type="button"
                variant="primary"
                isLoading={busyAction === 'SETTLE_AND_DISBURSE'}
                loadingText="Memproses Pencairan..."
                disabled={Boolean(busyAction)}
                leftIcon={<CheckCircle2 className="h-4 w-4" strokeWidth={2} />}
                onClick={() => onSimulateAction('SETTLE_AND_DISBURSE')}
                className="w-full sm:w-auto"
              >
                Simulasikan Penyelesaian & Pencairan Dana
              </Button>
              <Button
                type="button"
                variant="secondary"
                isLoading={busyAction === 'MARK_PROCESSING'}
                disabled={Boolean(busyAction)}
                onClick={() => onSimulateAction('MARK_PROCESSING')}
                className="w-full sm:w-auto"
              >
                Tandai Diproses Mitra
              </Button>
              <Button
                type="button"
                variant="secondary"
                isLoading={busyAction === 'CHECK_STATUS'}
                loadingText="Memeriksa..."
                disabled={Boolean(busyAction)}
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
                onClick={() => onSimulateAction('CHECK_STATUS')}
                className="w-full sm:w-auto"
              >
                Periksa Status
              </Button>
            </>
          ) : (
            <>
              <Link
                href={PORTFOLIO_PATH}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                <PieChart className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>Lihat Portofolio</span>
              </Link>
              <Link
                href={TRANSACTION_HISTORY_PATH}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                <History className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>Lihat Riwayat</span>
              </Link>
              <Button
                type="button"
                variant="secondary"
                leftIcon={<Plus className="h-4 w-4" strokeWidth={2} />}
                onClick={onStartNewRedemption}
              >
                Ajukan Penjualan Lainnya
              </Button>
            </>
          )}
        </div>
      </Card>

      {/* Grid 2 Kolom: Tahapan Penjualan Kembali & Rekening Tujuan (terikat) */}
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card className="p-5 lg:p-6">
          <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
            Tahapan Penjualan Kembali
          </h2>
          <ol className="mt-4">
            {REDEMPTION_STEPS.map((label, idx) => {
              const isDone = idx < redemption.completedStageCount;
              const isCurrent = idx === redemption.completedStageCount;
              const isBad = isCurrent && redemption.stageWarningTone !== null;

              return (
                <li key={label} className="flex gap-3">
                  <span className="flex flex-col items-center">
                    {isDone ? (
                      <CheckCircle2
                        className="h-5 w-5 text-orca-status-success"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    ) : isBad ? (
                      redemption.stageWarningTone === 'error' ? (
                        <AlertCircle
                          className="h-5 w-5 text-orca-status-error"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="h-5 w-5 text-orca-status-warning"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      )
                    ) : isCurrent ? (
                      <CircleDot
                        className="h-5 w-5 text-orca-secondary"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="h-5 w-5 text-orca-border"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                    {idx < REDEMPTION_STEPS.length - 1 && (
                      <span
                        className={`my-1 w-px flex-1 min-h-[18px] ${
                          isDone ? 'bg-orca-status-success' : 'bg-orca-border-subtle'
                        }`}
                      />
                    )}
                  </span>
                  <p
                    className={`${idx < REDEMPTION_STEPS.length - 1 ? 'pb-4' : ''} text-sm font-semibold ${
                      isDone || isCurrent ? 'text-orca-ink-heading' : 'text-orca-ink-muted'
                    }`}
                  >
                    {label}
                  </p>
                </li>
              );
            })}
          </ol>
        </Card>

        <div className="space-y-4">
          <Card className="p-5 lg:p-6">
            <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
              Rekening Tujuan (terikat)
            </h2>
            <div className="mt-4 flex items-center gap-3">
              <Landmark
                className="h-6 w-6 shrink-0 text-orca-secondary"
                strokeWidth={2}
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-orca-ink-heading">
                  {redemption.destinationBankName}
                </p>
                <p className="text-sm text-orca-ink-body tabular-nums">
                  {redemption.destinationAccountMasked} · a.n. {redemption.destinationHolderName}
                </p>
              </div>
            </div>
          </Card>

          <p className="flex items-start gap-2 text-xs text-orca-ink-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{C.payoutPendingNote}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
