'use client';

import Link from 'next/link';
import { ArrowRight, Clock, Plus } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import {
  INVESTMENT_ORDER_COPY as C,
  INVESTMENT_ORDER_STATUS_META,
} from '../constants/investment-order';
import type { InvestmentOrderSummary } from '../types/investment-order';

interface InvestmentOrderReceiptStepProps {
  order: InvestmentOrderSummary;
  onCreateAnother: () => void;
}

/**
 * Langkah 4 PB-29 (Pesanan Dibuat — Status Menunggu Pembayaran & Handoff PB-30)
 * sesuai us29 AC-3/AC-5/AC-9, wf29 F, & mo29 v4.
 */
export function InvestmentOrderReceiptStep({
  order,
  onCreateAnother,
}: InvestmentOrderReceiptStepProps) {
  const statusMeta = INVESTMENT_ORDER_STATUS_META[order.orderStatus];

  return (
    <Card className="p-5 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {C.step4Heading}
        </h2>
        <Badge variant={statusMeta.badgeVariant} className="gap-1.5 normal-case tracking-normal">
          <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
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
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Dibuat</dt>
          <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
            {order.createdAtLabel}
          </dd>
        </div>
      </dl>

      <p className="mt-4 text-sm text-orca-ink-body">{C.step4NotInvestedNote}</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          href={order.paymentHandoffUrl}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[230px]"
        >
          <span>{C.proceedToPaymentButton}</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </Link>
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
