'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  FileText,
  PackageOpen,
  Wallet,
} from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AccountType } from '@/modules/auth/types/register';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Modal } from '@/shared/components/ui/modal';
import { formatRupiah } from '@/shared/lib/format';
import {
  INVESTMENT_ORDER_COPY as C,
  PAYMENT_CHANNEL_CATEGORY_LABELS,
} from '../constants/investment-order';
import { INVESTOR_ACCOUNT_PATH } from '../constants/investor-account';
import { RDPU_RISK_LEVEL_META } from '../constants/rdpu-catalog';
import { validateOrderNominalAgainstProduct } from '../schemas/investment-order-schema';
import type {
  OrderableRdpuProduct,
  PaymentChannelOption,
} from '../types/investment-order';

interface InvestmentOrderProductStepProps {
  accountType: AccountType;
  products: OrderableRdpuProduct[];
  paymentChannels: PaymentChannelOption[];
  selectedProductId: string;
  nominalDigits: string;
  selectedChannelCode: string;
  onSelectProduct: (productId: string) => void;
  onChangeNominalDigits: (digits: string) => void;
  onSelectChannel: (channelCode: string) => void;
  onContinue: () => void;
  onOpenCancelModal: () => void;
}

/**
 * Langkah 1 PB-29 (Pilih Produk & Nominal + Preferensi Metode Pembayaran PB-30)
 * sesuai wf29 A/B & mo29 v1.
 */
export function InvestmentOrderProductStep({
  accountType,
  products,
  paymentChannels,
  selectedProductId,
  nominalDigits,
  selectedChannelCode,
  onSelectProduct,
  onChangeNominalDigits,
  onSelectChannel,
  onContinue,
  onOpenCancelModal,
}: InvestmentOrderProductStepProps) {
  const [touched, setTouched] = React.useState(false);
  const [isRiskModalOpen, setIsRiskModalOpen] = React.useState(false);
  const [channelError, setChannelError] = React.useState<string | null>(null);

  const dashboardHref = DASHBOARD_ROUTES[accountType].path;
  const selectedProduct =
    products.find((p) => p.id === selectedProductId) ?? products[0] ?? null;

  if (products.length === 0) {
    return (
      <Card className="p-6 text-center lg:p-8">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-4">
          <PackageOpen className="h-12 w-12 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
          <h2 className="font-heading text-xl font-bold text-orca-ink-heading">
            {C.emptyProductsTitle}
          </h2>
          <p className="text-sm text-orca-ink-body">{C.emptyProductsBody}</p>
          <Link
            href={dashboardHref}
            className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[200px]"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </Card>
    );
  }

  const numericNominal = nominalDigits ? Number(nominalDigits) : null;
  const nominalError =
    touched && selectedProduct?.minAmountIdr
      ? validateOrderNominalAgainstProduct(numericNominal, {
          minAmountIdr: selectedProduct.minAmountIdr,
          maxAmountIdr: selectedProduct.maxAmountIdr,
          stepAmountIdr: selectedProduct.stepAmountIdr,
        })
      : null;

  const formattedNominal = nominalDigits
    ? Number(nominalDigits).toLocaleString('id-ID')
    : '';

  const hasUnavailableSelection = Boolean(selectedProduct && !selectedProduct.isOrderable);

  const handleNext = () => {
    setTouched(true);
    setChannelError(null);

    if (!selectedProduct || !selectedProduct.isOrderable || !selectedProduct.minAmountIdr) {
      return;
    }

    const err = validateOrderNominalAgainstProduct(numericNominal, {
      minAmountIdr: selectedProduct.minAmountIdr,
      maxAmountIdr: selectedProduct.maxAmountIdr,
      stepAmountIdr: selectedProduct.stepAmountIdr,
    });
    if (err) return;

    if (selectedChannelCode && numericNominal !== null) {
      const ch = paymentChannels.find((c) => c.code === selectedChannelCode);
      if (ch) {
        if (ch.minAmountIdr !== null && numericNominal < ch.minAmountIdr) {
          setChannelError(
            `Minimum untuk metode ${ch.name} adalah ${formatRupiah(ch.minAmountIdr)}.`
          );
          return;
        }
        if (ch.maxAmountIdr !== null && numericNominal > ch.maxAmountIdr) {
          setChannelError(
            `Maksimum untuk metode ${ch.name} adalah ${formatRupiah(ch.maxAmountIdr)}. Pilih Virtual Account untuk nominal lebih besar.`
          );
          return;
        }
      }
    }

    onContinue();
  };

  return (
    <>
      <Card className="p-5 lg:p-8">
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {C.step1Heading}
        </h2>
        <p className="mt-1 text-sm text-orca-ink-body">{C.step1Intro}</p>

        {hasUnavailableSelection && (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-heading sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
                strokeWidth={2}
                aria-hidden="true"
              />
              <p>{selectedProduct?.unavailableReason ?? C.productUnavailableBanner}</p>
            </div>
            {!selectedProduct?.hasActiveInvestorAccount && (
              <Link
                href={INVESTOR_ACCOUNT_PATH}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-orca-btn border border-orca-primary bg-white px-4 text-xs font-semibold text-orca-primary hover:bg-orca-surface-muted"
              >
                Aktifkan Akun Investor
              </Link>
            )}
          </div>
        )}

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Daftar Produk RDPU */}
          <div className="space-y-3 lg:col-span-7">
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-orca-ink-heading">
                {C.productLegend} <span className="text-orca-status-error">*</span>
              </legend>

              {products.map((product) => {
                const isSelected = product.id === selectedProduct?.id;
                const riskLabel = product.riskLevel
                  ? `Risiko ${RDPU_RISK_LEVEL_META[product.riskLevel].label}`
                  : 'Risiko pasar uang';
                const isDisabled = !product.isOrderable;

                return (
                  <label
                    key={product.id}
                    className={`flex min-h-[48px] items-start gap-3 rounded-orca-btn border-[1.5px] p-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
                      isDisabled
                        ? 'cursor-not-allowed border-orca-border-subtle bg-orca-surface-muted/80 text-orca-ink-muted'
                        : isSelected
                          ? 'cursor-pointer border-orca-accent bg-[#F0FDFA]'
                          : 'cursor-pointer border-orca-border bg-white hover:border-orca-secondary'
                    }`}
                  >
                    <input
                      type="radio"
                      name="order-rdpu-product"
                      value={product.id}
                      checked={isSelected}
                      disabled={isDisabled}
                      onChange={() => {
                        onSelectProduct(product.id);
                        setChannelError(null);
                      }}
                      className="mt-1 h-5 w-5 shrink-0 accent-orca-primary"
                    />
                    <span className="flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-orca-ink-heading">
                          {product.name}
                        </span>
                        {isDisabled && (
                          <Badge variant="muted" size="sm" className="normal-case tracking-normal">
                            Tidak tersedia
                          </Badge>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs text-orca-ink-body">
                        Reksa Dana Pasar Uang · {riskLabel} · {product.partnerName}
                      </span>
                      <span className="mt-1 block text-xs font-medium text-orca-ink-muted tabular-nums">
                        Min. pembelian{' '}
                        {product.minAmountIdr !== null
                          ? formatRupiah(product.minAmountIdr)
                          : 'Tidak tersedia'}
                        {product.managementFeeText ? ` · Biaya ${product.managementFeeText}` : ''}
                      </span>
                      {isDisabled && product.unavailableReason && (
                        <span className="mt-1 block text-xs text-orca-status-error">
                          {product.unavailableReason}
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            {selectedProduct && (
              <Button
                type="button"
                variant="secondary"
                leftIcon={<FileText className="h-4 w-4" strokeWidth={2} />}
                onClick={() => setIsRiskModalOpen(true)}
                className="w-full sm:w-auto"
              >
                {C.riskInfoButton}
              </Button>
            )}
          </div>

          {/* Kolom Kanan: Nominal, Metode Pembayaran PB-30 & Pratinjau Ringkasan */}
          <div className="space-y-5 lg:col-span-5">
            <div>
              <label
                htmlFor="order-nominal-input"
                className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
              >
                {C.nominalLabel} <span className="text-orca-status-error">*</span>
              </label>
              <div
                className={`flex min-h-[48px] items-center gap-2 rounded-orca-input border-[1.5px] bg-white px-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
                  nominalError ? 'border-orca-status-error' : 'border-orca-border'
                }`}
              >
                <span className="font-semibold text-orca-ink-muted">Rp</span>
                <input
                  id="order-nominal-input"
                  type="text"
                  inputMode="numeric"
                  placeholder={C.nominalPlaceholder}
                  value={formattedNominal}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                    onChangeNominalDigits(digits);
                    setChannelError(null);
                  }}
                  onBlur={() => setTouched(true)}
                  className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base font-semibold text-orca-ink-heading tabular-nums outline-none placeholder:font-normal placeholder:text-orca-ink-muted"
                />
              </div>

              {nominalError && (
                <p
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-orca-status-error"
                  role="alert"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{nominalError}</span>
                </p>
              )}

              {selectedProduct?.minAmountIdr && (
                <p className="mt-1.5 text-xs text-orca-ink-muted tabular-nums">
                  Min {formatRupiah(selectedProduct.minAmountIdr)} · maks{' '}
                  {formatRupiah(selectedProduct.maxAmountIdr)} · kelipatan{' '}
                  {formatRupiah(selectedProduct.stepAmountIdr)}
                </p>
              )}

              {/* Tombol nominal cepat (ergonomi sentuh 48px) */}
              {selectedProduct?.minAmountIdr && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {[100_000, 500_000, 1_000_000].map((preset) => {
                    if (preset < selectedProduct.minAmountIdr!) return null;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          onChangeNominalDigits(String(preset));
                          setTouched(true);
                          setChannelError(null);
                        }}
                        className="min-h-[48px] rounded-orca-input border border-orca-border bg-white px-3 text-xs font-semibold text-orca-primary tabular-nums transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                      >
                        {formatRupiah(preset)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Preferensi Kanal Pembayaran (PB-30) */}
            {paymentChannels.length > 0 && (
              <div>
                <label
                  htmlFor="order-payment-channel"
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-orca-ink-heading"
                >
                  <Wallet className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
                  <span>{C.paymentChannelLabel}</span>
                </label>
                <select
                  id="order-payment-channel"
                  value={selectedChannelCode}
                  onChange={(e) => {
                    onSelectChannel(e.target.value);
                    setChannelError(null);
                  }}
                  className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 text-sm font-medium text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-2 focus:ring-orca-accent/25"
                >
                  <option value="">Pilih nanti di halaman Pembayaran (PB-30)</option>
                  {paymentChannels.map((ch) => (
                    <option key={ch.code} value={ch.code}>
                      {ch.name} ({PAYMENT_CHANNEL_CATEGORY_LABELS[ch.channelCategory]})
                    </option>
                  ))}
                </select>
                {channelError && (
                  <p className="mt-1.5 text-xs font-medium text-orca-status-error" role="alert">
                    {channelError}
                  </p>
                )}
                <p className="mt-1.5 text-xs leading-5 text-orca-ink-muted">
                  {C.paymentChannelHelper}
                </p>
              </div>
            )}

            {/* Pratinjau Ringkasan Mini */}
            {selectedProduct && (
              <div className="rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-orca-ink-muted">
                  Ringkasan Singkat
                </p>
                <dl className="mt-2 divide-y divide-orca-border-subtle text-xs">
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-orca-ink-muted">Produk</dt>
                    <dd className="text-right font-semibold text-orca-ink-heading">
                      {selectedProduct.name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-orca-ink-muted">Nominal</dt>
                    <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
                      {numericNominal ? formatRupiah(numericNominal) : '-'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-2">
                    <dt className="text-orca-ink-muted">Akun investor</dt>
                    <dd className="text-right font-mono font-semibold text-orca-ink-heading tabular-nums">
                      {selectedProduct.maskedInvestorAccountLabel ?? 'Belum aktif'}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-[11px] text-orca-ink-muted">
                  Belum ada dana dipindahkan.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            variant="primary"
            disabled={hasUnavailableSelection}
            onClick={handleNext}
            className="w-full sm:w-auto sm:min-w-[200px]"
          >
            {C.continueButton}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onOpenCancelModal}
            className="w-full sm:w-auto"
          >
            {C.cancelOrderButton}
          </Button>
        </div>
      </Card>

      {/* Modal Risiko & Info Penting Produk (PB-15) */}
      <Modal
        isOpen={isRiskModalOpen && Boolean(selectedProduct)}
        onClose={() => setIsRiskModalOpen(false)}
        title={selectedProduct ? `Risiko & Info Penting — ${selectedProduct.name}` : 'Info Produk'}
        cancelText="Tutup"
      >
        {selectedProduct && (
          <div className="space-y-3 text-sm leading-6 text-orca-ink-body">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
                Manajer Investasi &amp; Kustodian
              </p>
              <p className="mt-1">
                MI: <strong className="text-orca-ink-heading">{selectedProduct.investmentManager ?? 'Tidak tersedia'}</strong>
                <br />
                Bank Kustodian: <strong className="text-orca-ink-heading">{selectedProduct.custodianBank ?? 'Tidak tersedia'}</strong>
              </p>
            </div>
            <div className="border-t border-orca-border-subtle pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
                Uraian Risiko
              </p>
              <p className="mt-1">
                {selectedProduct.riskDisclosure ??
                  'Investasi reksa dana memiliki risiko pasar, likuiditas, suku bunga, dan wanprestasi. Kinerja masa lalu tidak menjamin hasil di masa depan.'}
              </p>
            </div>
            <div className="border-t border-orca-border-subtle pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
                Ringkasan Prospektus &amp; Biaya
              </p>
              <p className="mt-1">
                {selectedProduct.prospectusSummary ?? 'Mengacu pada prospektus resmi mitra berizin.'}
              </p>
              <p className="mt-1 text-xs text-orca-ink-muted">
                Biaya pengelolaan: {selectedProduct.managementFeeText ?? 'Tidak tersedia'} ·
                Diperbarui: {selectedProduct.sourceUpdatedAtLabel}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
