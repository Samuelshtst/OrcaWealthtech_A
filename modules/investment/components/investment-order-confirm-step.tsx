'use client';

import * as React from 'react';
import { AlertCircle, Info } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import { INVESTMENT_ORDER_COPY as C } from '../constants/investment-order';
import type {
  OrderableRdpuProduct,
  PaymentChannelOption,
} from '../types/investment-order';

interface InvestmentOrderConfirmStepProps {
  product: OrderableRdpuProduct;
  orderAmountIdr: number;
  selectedChannel: PaymentChannelOption | null;
  sonarNoCount: number;
  purchaseTermsAccepted: boolean;
  isSubmitting: boolean;
  serverError: string | null;
  termsError: string | null;
  onChangePurchaseTerms: (accepted: boolean) => void;
  onConfirm: () => Promise<void>;
  onEdit: () => void;
  onOpenCancelModal: () => void;
}

/**
 * Langkah 3 PB-29 (Ringkasan Pesanan, Persetujuan Syarat Pembelian, dan Konfirmasi Akhir)
 * sesuai wf29 E & mo29 v3.
 */
export function InvestmentOrderConfirmStep({
  product,
  orderAmountIdr,
  selectedChannel,
  sonarNoCount,
  purchaseTermsAccepted,
  isSubmitting,
  serverError,
  termsError,
  onChangePurchaseTerms,
  onConfirm,
  onEdit,
  onOpenCancelModal,
}: InvestmentOrderConfirmStepProps) {
  return (
    <Card className="p-5 lg:p-8">
      <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
        {C.step3Heading}
      </h2>

      {serverError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{serverError}</p>
        </div>
      )}

      <dl className="mt-4 divide-y divide-orca-border-subtle rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas px-4 text-sm">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Produk</dt>
          <dd className="text-right font-semibold text-orca-ink-heading">{product.name}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Nominal</dt>
          <dd className="text-right font-heading text-base font-bold text-orca-ink-heading tabular-nums">
            {formatRupiah(orderAmountIdr)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Akun investor</dt>
          <dd className="text-right font-mono font-semibold text-orca-ink-heading tabular-nums">
            {product.maskedInvestorAccountLabel ?? '-'}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Mitra</dt>
          <dd className="text-right font-semibold text-orca-ink-heading">{product.partnerName}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Metode pembayaran (PB-30)</dt>
          <dd className="text-right font-medium text-orca-ink-heading">
            {selectedChannel ? selectedChannel.name : 'Dipilih di halaman Pembayaran'}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-orca-ink-muted">Refleksi Orca Sonar</dt>
          <dd className="text-right font-medium text-orca-ink-heading">
            {sonarNoCount > 0
              ? `Selesai (${sonarNoCount} catatan pengingat dibaca)`
              : 'Selesai (3/3 Iya)'}
          </dd>
        </div>
      </dl>

      {/* AC-9: Penegasan pesanan belum berarti investasi berhasil */}
      <div
        role="note"
        className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
      >
        <Info
          className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p>{C.notSettledInfoBanner}</p>
      </div>

      {/* Persetujuan Syarat Pembelian Produk (wajib Zod) */}
      <div className="mt-4">
        <label
          className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-btn border-[1.5px] p-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
            termsError
              ? 'border-orca-status-error bg-orca-status-error-bg/40'
              : purchaseTermsAccepted
                ? 'border-orca-accent bg-[#F0FDFA]'
                : 'border-orca-border bg-white'
          }`}
        >
          <input
            type="checkbox"
            checked={purchaseTermsAccepted}
            disabled={isSubmitting}
            onChange={(e) => onChangePurchaseTerms(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-orca-primary"
          />
          <span className="text-sm leading-6 text-orca-ink-body">{C.purchaseTermsLabel}</span>
        </label>
        {termsError && (
          <p
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-orca-status-error"
            role="alert"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{termsError}</span>
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="primary"
          isLoading={isSubmitting}
          loadingText={C.confirmingOrderButton}
          onClick={onConfirm}
          className="w-full sm:w-auto sm:min-w-[220px]"
        >
          {C.confirmOrderButton}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onEdit}
          className="w-full sm:w-auto"
        >
          {C.editOrderButton}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onOpenCancelModal}
          className="w-full sm:w-auto"
        >
          {C.cancelOrderButton}
        </Button>
      </div>
    </Card>
  );
}
