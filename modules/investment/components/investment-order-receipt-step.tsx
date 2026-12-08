'use client';

import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FlaskConical,
  PieChart,
  Plus,
  Receipt,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import { isPrototypeModeEnabled } from '@/shared/lib/prototype-mode';
import {
  INVESTMENT_ORDER_COPY as C,
  INVESTMENT_ORDER_STATUS_META,
} from '../constants/investment-order';
import { PORTFOLIO_PATH } from '../constants/portfolio';
import { TRANSACTION_HISTORY_PATH } from '../constants/transaction-history';
import type { InvestmentOrderSummary } from '../types/investment-order';

interface InvestmentOrderReceiptStepProps {
  order: InvestmentOrderSummary;
  onCreateAnother: () => void;
  onSimulateSettlement?: (orderId: string) => Promise<void> | void;
  isSimulatingSettlement?: boolean;
  settlementError?: string | null;
}

/**
 * Langkah 4 PB-29 & Detail Order PB-31 (/pesan-investasi/[orderId]):
 * - Menampilkan ringkasan status pesanan, alokasi unit (bila sudah COMPLETED),
 * - Pada Mode Bypass Prototipe, menyediakan tombol Simulasi Konfirmasi Pembayaran & Settlement
 *   agar penguji dapat menyelesaikan pesanan secara mandiri hingga unit masuk ke portofolio.
 */
export function InvestmentOrderReceiptStep({
  order,
  onCreateAnother,
  onSimulateSettlement,
  isSimulatingSettlement = false,
  settlementError = null,
}: InvestmentOrderReceiptStepProps) {
  const statusMeta = INVESTMENT_ORDER_STATUS_META[order.orderStatus];
  const isCompleted = order.orderStatus === 'COMPLETED';
  const canSimulateSettlement =
    isPrototypeModeEnabled() &&
    !isCompleted &&
    order.orderStatus !== 'CANCELED' &&
    order.orderStatus !== 'EXPIRED' &&
    order.orderStatus !== 'REJECTED' &&
    Boolean(onSimulateSettlement);

  return (
    <Card className="p-5 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {isCompleted ? 'Pesanan Selesai & Unit Teralokasi' : C.step4Heading}
        </h2>
        <Badge variant={statusMeta.badgeVariant} className="gap-1.5 normal-case tracking-normal">
          {isCompleted ? (
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          )}
          <span>{statusMeta.badgeLabel}</span>
        </Badge>
      </div>

      <dl className="mt-4 divide-y divide-orca-border-subtle rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas px-4 text-sm">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">ID pesanan</dt>
          <dd className="text-right font-mono font-semibold text-orca-ink-heading tabular-nums">
            {order.referenceCode}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Produk</dt>
          <dd className="text-right font-semibold text-orca-ink-heading">{order.productName}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Nominal</dt>
          <dd className="text-right font-heading text-base font-bold text-orca-ink-heading tabular-nums">
            {formatRupiah(order.orderAmountIdr)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Akun investor</dt>
          <dd className="text-right font-mono font-medium text-orca-ink-heading tabular-nums">
            {order.maskedInvestorAccountLabel}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Mitra</dt>
          <dd className="text-right font-medium text-orca-ink-heading">{order.partnerName}</dd>
        </div>
        {order.preferredPaymentChannelName && (
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-orca-ink-muted">Metode pembayaran</dt>
            <dd className="text-right font-medium text-orca-ink-heading">
              {order.preferredPaymentChannelName}
            </dd>
          </div>
        )}
        {isCompleted && order.allocatedUnits !== null && (
          <>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-orca-ink-muted">Unit teralokasi</dt>
              <dd className="text-right font-semibold text-orca-status-success tabular-nums">
                {order.allocatedUnits.toLocaleString('id-ID', {
                  minimumFractionDigits: 4,
                  maximumFractionDigits: 4,
                })}{' '}
                unit
              </dd>
            </div>
            {order.navPerUnit !== null && (
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-orca-ink-muted">NAB per unit</dt>
                <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
                  {formatRupiah(order.navPerUnit)}
                </dd>
              </div>
            )}
            {order.allocatedAtLabel && (
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-orca-ink-muted">Waktu settlement</dt>
                <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
                  {order.allocatedAtLabel}
                </dd>
              </div>
            )}
          </>
        )}
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Dibuat</dt>
          <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
            {order.createdAtLabel}
          </dd>
        </div>
      </dl>

      {isCompleted ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-success bg-orca-status-success-bg p-4 text-sm text-orca-ink-heading"
        >
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>
            Pembayaran telah terkonfirmasi dan unit produk RDPU telah masuk ke portofolio investasi
            Anda.
          </p>
        </div>
      ) : (
        <p className="mt-4 text-sm text-orca-ink-body">{C.step4NotInvestedNote}</p>
      )}

      {settlementError && (
        <div
          role="alert"
          className="mt-4 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
        >
          {settlementError}
        </div>
      )}

      {canSimulateSettlement && (
        <div className="mt-5 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4">
          <div className="flex items-start gap-3">
            <FlaskConical
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="text-sm font-semibold text-orca-ink-heading">
                Simulasi Settlement Order (Mode Prototipe)
              </p>
              <p className="mt-1 text-xs text-orca-ink-body">
                Selesaikan konfirmasi pembayaran, alokasi unit RDPU, dan sinkronisasi portofolio
                secara langsung untuk menguji alur investasi end-to-end.
              </p>
              <Button
                type="button"
                variant="primary"
                className="mt-3 w-full sm:w-auto"
                isLoading={isSimulatingSettlement}
                loadingText="Memproses Settlement..."
                leftIcon={<CheckCircle2 className="h-4 w-4" strokeWidth={2} />}
                onClick={() => onSimulateSettlement?.(order.id)}
              >
                Simulasi Konfirmasi Pembayaran & Settlement
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {isCompleted ? (
          <>
            <Link
              href={PORTFOLIO_PATH}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[200px]"
            >
              <PieChart className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Lihat Portofolio</span>
            </Link>
            <Link
              href={TRANSACTION_HISTORY_PATH}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
            >
              <Receipt className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Riwayat Transaksi</span>
            </Link>
          </>
        ) : (
          <>
            <Link
              href={order.paymentHandoffUrl}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[230px]"
            >
              <span>{C.proceedToPaymentButton}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link
              href={`/pesanan/status/${encodeURIComponent(order.id)}`}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
            >
              <span>Status Pemrosesan (PB-31)</span>
            </Link>
          </>
        )}
        <Button
          type="button"
          variant="secondary"
          leftIcon={<Plus className="h-4 w-4" strokeWidth={2} />}
          onClick={onCreateAnother}
          className="w-full sm:w-auto"
        >
          {C.createAnotherOrderButton}
        </Button>
      </div>
    </Card>
  );
}
