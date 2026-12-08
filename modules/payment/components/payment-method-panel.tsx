'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Info,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import {
  checkPaymentStatusAction,
  createPaymentInstructionAction,
} from '../actions/bank-account-action';
import {
  buildOrderProcessingDetailPath,
  PAYMENT_CHANNEL_CATEGORY_LABELS,
  PAYMENT_TX_STATUS_META,
  PB30_COPY as C,
} from '../constants/bank-account';
import type {
  BankAccountHandoffOrder,
  PaymentChannelCategory,
  PaymentChannelSummary,
  PaymentSimulationOutcome,
} from '../types/bank-account';

interface PaymentMethodPanelProps {
  orders: BankAccountHandoffOrder[];
  initialOrder: BankAccountHandoffOrder | null;
  channels: PaymentChannelSummary[];
  onOrderUpdated: (updated: BankAccountHandoffOrder, notice: string) => void;
}

function getChannelIcon(category: PaymentChannelCategory) {
  switch (category) {
    case 'QRIS':
      return <QrCode className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />;
    case 'EWALLET':
      return <Wallet className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />;
    default:
      return (
        <Building2 className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
      );
  }
}

/**
 * Tab Pembayaran PB-30 sesuai wf30:
 * Memilih kanal pembayaran aktif (Virtual Account, QRIS, E-Wallet) untuk order PB-29,
 * membuat referensi & instruksi pembayaran, menyalin nomor VA/kode, serta memeriksa/mensimulasikan
 * konfirmasi pembayaran sebelum diteruskan ke PB-31.
 */
export function PaymentMethodPanel({
  orders,
  initialOrder,
  channels,
  onOrderUpdated,
}: PaymentMethodPanelProps) {
  const [selectedOrderId, setSelectedOrderId] = React.useState<string>(
    initialOrder?.id ?? orders[0]?.id ?? ''
  );

  const activeOrder =
    orders.find((o) => o.id === selectedOrderId) ?? initialOrder ?? orders[0] ?? null;

  const [selectedChannelCode, setSelectedChannelCode] = React.useState<string>(() => {
    const preferred = activeOrder?.preferredPaymentChannelCode;
    if (preferred && channels.some((c) => c.code === preferred)) {
      return preferred;
    }
    return channels[0]?.code ?? '';
  });

  const [isCreating, setIsCreating] = React.useState(false);
  const [isChecking, setIsChecking] = React.useState(false);
  const [errorBanner, setErrorBanner] = React.useState<string | null>(null);
  const [infoBanner, setInfoBanner] = React.useState<string | null>(null);
  const [copiedCode, setCopiedCode] = React.useState(false);

  React.useEffect(() => {
    if (!activeOrder) return;
    if (
      activeOrder.preferredPaymentChannelCode &&
      channels.some((c) => c.code === activeOrder.preferredPaymentChannelCode)
    ) {
      setSelectedChannelCode(activeOrder.preferredPaymentChannelCode);
    }
  }, [activeOrder, channels]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code.replace(/\s+/g, ''));
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setInfoBanner(`Salin kode pembayaran secara manual: ${code}`);
    }
  };

  const handleCreateInstruction = async (simulateProviderError = false) => {
    if (!activeOrder || !selectedChannelCode || isCreating) return;
    setErrorBanner(null);
    setInfoBanner(null);
    setIsCreating(true);
    try {
      const res = await createPaymentInstructionAction({
        orderId: activeOrder.id,
        paymentChannelCode: selectedChannelCode,
        simulateProviderError,
      });
      if (!res.ok) {
        setErrorBanner(res.message);
        return;
      }
      setInfoBanner(res.message);
      onOrderUpdated(res.order, res.message);
    } catch {
      setErrorBanner(
        'Instruksi pembayaran gagal dibuat dan belum ada pembayaran tercatat. Silakan Coba Lagi.'
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleCheckStatus = async (outcome?: PaymentSimulationOutcome) => {
    const latestPay = activeOrder?.latestPayment;
    if (!latestPay || isChecking) return;
    setErrorBanner(null);
    setInfoBanner(null);
    setIsChecking(true);
    try {
      const res = await checkPaymentStatusAction({
        paymentTransactionId: latestPay.id,
        simulatedOutcome: outcome,
      });
      if (!res.ok) {
        setErrorBanner(res.message);
        return;
      }
      if (res.payment.status === 'FAILED' || res.payment.status === 'EXPIRED') {
        setErrorBanner(res.message);
      } else {
        setInfoBanner(res.message);
      }
      onOrderUpdated(res.order, res.message);
    } catch {
      setErrorBanner('Status pembayaran belum dapat diperiksa saat ini. Silakan Coba Lagi.');
    } finally {
      setIsChecking(false);
    }
  };

  if (!activeOrder) {
    return (
      <Card className="p-6 text-center lg:p-8">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-surface-muted text-orca-secondary">
          <CreditCard className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-lg font-semibold text-orca-ink-heading">
          Belum Ada Pesanan Menunggu Pembayaran
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-orca-ink-body">
          {C.noPendingOrdersMessage}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/pesan-investasi"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <span>Buat Pesanan Investasi</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </Link>
          <Link
            href="/pesanan/status"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <span>Lihat Status Pemrosesan</span>
          </Link>
        </div>
      </Card>
    );
  }

  const latestPayment = activeOrder.latestPayment;
  const paymentMeta = latestPayment ? PAYMENT_TX_STATUS_META[latestPayment.status] : null;
  const isWaitingPayment = activeOrder.orderStatus === 'PENDING_PAYMENT';
  const isPaymentConfirmed =
    latestPayment?.status === 'CONFIRMED' ||
    activeOrder.fundingStatus === 'FUNDED' ||
    activeOrder.orderStatus === 'FUNDING_CONFIRMED' ||
    activeOrder.orderStatus === 'PROCESSING' ||
    activeOrder.orderStatus === 'COMPLETED';
  const canCreateNewInstruction =
    isWaitingPayment &&
    (!latestPayment ||
      latestPayment.status === 'EXPIRED' ||
      latestPayment.status === 'FAILED' ||
      latestPayment.status === 'CANCELED');

  return (
    <div className="space-y-5">
      {/* Selector Order jika pengguna memiliki lebih dari 1 order aktif */}
      {orders.length > 1 && (
        <Card className="p-4">
          <label
            htmlFor="pb30-order-select"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-orca-ink-muted"
          >
            Pilih Pesanan Investasi
          </label>
          <select
            id="pb30-order-select"
            value={activeOrder.id}
            onChange={(e) => {
              setSelectedOrderId(e.target.value);
              setErrorBanner(null);
              setInfoBanner(null);
            }}
            className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
          >
            {orders.map((order) => (
              <option key={order.id} value={order.id}>
                {order.referenceCode} · {order.productName} ({formatRupiah(order.orderAmountIdr)})
              </option>
            ))}
          </select>
        </Card>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{errorBanner}</p>
        </div>
      )}

      {infoBanner && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
        >
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{infoBanner}</p>
        </div>
      )}

      {/* Kartu Detail Order */}
      <Card className="p-5 lg:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orca-ink-muted">
              Detail Order Pembelian
            </p>
            <h2 className="mt-1 font-heading text-lg font-bold text-orca-ink-heading">
              Order #{activeOrder.referenceCode}
            </h2>
            <p className="text-sm text-orca-ink-body">
              {activeOrder.productName} · {activeOrder.partnerName}
            </p>
          </div>
          <Badge
            variant={
              isPaymentConfirmed
                ? 'success'
                : paymentMeta
                  ? paymentMeta.badgeVariant
                  : 'warning'
            }
            className="gap-1.5 normal-case tracking-normal"
          >
            {isPaymentConfirmed ? (
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            )}
            <span>
              {isPaymentConfirmed
                ? 'Pembayaran Terkonfirmasi'
                : paymentMeta?.label ?? 'Menunggu Pembayaran'}
            </span>
          </Badge>
        </div>

        <dl className="mt-4 grid gap-4 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-orca-ink-muted">Nominal</dt>
            <dd className="mt-0.5 font-heading text-base font-bold text-orca-ink-heading tabular-nums">
              {formatRupiah(activeOrder.orderAmountIdr)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-orca-ink-muted">Status Pesanan</dt>
            <dd className="mt-0.5 font-semibold text-orca-ink-heading">
              {activeOrder.orderStatus === 'COMPLETED'
                ? 'Investasi Terkonfirmasi'
                : activeOrder.orderStatus === 'PROCESSING'
                  ? 'Diproses Mitra'
                  : activeOrder.orderStatus === 'FUNDING_CONFIRMED'
                    ? 'Siap Diproses Mitra (PB-31)'
                    : 'Menunggu Pembayaran'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-orca-ink-muted">Dibuat</dt>
            <dd className="mt-0.5 font-medium text-orca-ink-heading tabular-nums">
              {activeOrder.createdAtLabel}
            </dd>
          </div>
        </dl>

        {!isWaitingPayment && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-orca-btn border border-orca-status-success bg-orca-status-success-bg p-4 text-sm text-orca-ink-heading">
            <p className="flex-1">
              {activeOrder.orderStatus === 'COMPLETED'
                ? 'Pembayaran dan alokasi unit untuk pesanan ini telah selesai.'
                : C.paymentConfirmedNotice}
            </p>
            <Link
              href={buildOrderProcessingDetailPath(activeOrder.id)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <span>Lanjut ke Status Pemrosesan (PB-31)</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        )}
      </Card>

      {/* Pilihan Kanal Pembayaran Aktif (wf30 Bagian A) */}
      {isWaitingPayment && (
        <Card className="p-5 lg:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                Pilih Kanal Pembayaran
              </h2>
              <p className="mt-0.5 text-sm text-orca-ink-body">
                Metode pembayaran pembelian tidak harus sama dengan rekening bank utama pencairan.
              </p>
            </div>
          </div>

          {channels.length === 0 ? (
            <div className="mt-4 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-muted p-6 text-center text-sm text-orca-ink-body">
              <p>{C.noChannelsMessage}</p>
              <Button
                type="button"
                variant="secondary"
                className="mt-3"
                onClick={() => window.location.reload()}
              >
                Muat Ulang
              </Button>
            </div>
          ) : (
            <>
              <div
                role="radiogroup"
                aria-label="Kanal pembayaran aktif"
                className="mt-4 grid gap-3 sm:grid-cols-2"
              >
                {channels.map((ch) => {
                  const isSelected = selectedChannelCode === ch.code;
                  const outOfRange =
                    (ch.minAmountIdr !== null && activeOrder.orderAmountIdr < ch.minAmountIdr) ||
                    (ch.maxAmountIdr !== null && activeOrder.orderAmountIdr > ch.maxAmountIdr);

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isCreating || outOfRange}
                      onClick={() => {
                        setSelectedChannelCode(ch.code);
                        setErrorBanner(null);
                      }}
                      className={`flex min-h-[72px] w-full items-start gap-3 rounded-orca-btn border-[1.5px] p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60 ${
                        isSelected
                          ? 'border-orca-accent bg-orca-surface-canvas ring-2 ring-orca-accent/30'
                          : 'border-orca-border bg-white hover:border-orca-primary'
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
                          isSelected ? 'border-orca-secondary' : 'border-orca-border'
                        }`}
                      >
                        {isSelected && (
                          <span className="h-2.5 w-2.5 rounded-full bg-orca-secondary" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {getChannelIcon(ch.channelCategory)}
                          <span className="font-semibold text-orca-ink-heading">{ch.name}</span>
                        </div>
                        <p className="mt-1 text-xs text-orca-ink-muted">
                          {PAYMENT_CHANNEL_CATEGORY_LABELS[ch.channelCategory]} · {ch.providerName}
                        </p>
                        <p className="mt-1 text-xs text-orca-ink-muted tabular-nums">
                          {ch.feeInfoText ?? 'Biaya sesuai penyedia'}
                          {ch.maxAmountIdr
                            ? ` · Maks. ${formatRupiah(ch.maxAmountIdr)}`
                            : ''}
                        </p>
                        {outOfRange && (
                          <p className="mt-1 text-xs font-medium text-orca-status-error">
                            Nominal pesanan di luar batas kanal ini.
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-xs text-orca-ink-muted">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-orca-secondary"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{C.nonCustodialNote}</span>
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="primary"
                    isLoading={isCreating}
                    loadingText="Membuat instruksi..."
                    disabled={!selectedChannelCode}
                    onClick={() => handleCreateInstruction(false)}
                    className="w-full sm:w-auto"
                  >
                    {canCreateNewInstruction && latestPayment
                      ? 'Buat Instruksi Baru'
                      : latestPayment
                        ? 'Ganti Kanal & Buat Instruksi'
                        : 'Lanjutkan'}
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Kartu Instruksi & Status Pembayaran (wf30 Bagian B) */}
      {latestPayment && (
        <Card className="p-5 lg:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
              Instruksi Pembayaran
            </h2>
            {paymentMeta && (
              <Badge
                variant={paymentMeta.badgeVariant}
                className="gap-1.5 normal-case tracking-normal"
              >
                {latestPayment.status === 'CONFIRMED' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                )}
                <span>{paymentMeta.label}</span>
              </Badge>
            )}
          </div>

          <dl className="mt-4 grid gap-4 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-orca-ink-muted">Referensi Pembayaran</dt>
              <dd className="mt-0.5 font-mono font-semibold text-orca-ink-heading tabular-nums">
                {latestPayment.referenceCode}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">Kanal Pembayaran</dt>
              <dd className="mt-0.5 font-semibold text-orca-ink-heading">
                {latestPayment.channelName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">Total Nominal</dt>
              <dd className="mt-0.5 font-heading text-base font-bold text-orca-ink-heading tabular-nums">
                {formatRupiah(latestPayment.totalPayableAmountIdr)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-orca-ink-muted">
                {latestPayment.confirmedAtLabel ? 'Dikonfirmasi pada' : 'Batas Waktu'}
              </dt>
              <dd className="mt-0.5 font-medium text-orca-ink-heading tabular-nums">
                {latestPayment.confirmedAtLabel ?? latestPayment.expiresAtLabel ?? '—'}
              </dd>
            </div>
            {latestPayment.paymentCodeDisplay && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-orca-ink-muted">
                  Nomor VA / Kode Pembayaran (Simulasi)
                </dt>
                <dd className="mt-1 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-orca-border bg-white px-4 py-2.5">
                  <span className="font-mono text-base font-bold tracking-wider text-orca-ink-heading tabular-nums">
                    {latestPayment.paymentCodeDisplay}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    leftIcon={
                      copiedCode ? (
                        <Check className="h-4 w-4 text-orca-status-success" strokeWidth={2} />
                      ) : (
                        <Copy className="h-4 w-4" strokeWidth={2} />
                      )
                    }
                    onClick={() => handleCopyCode(latestPayment.paymentCodeDisplay ?? '')}
                  >
                    {copiedCode ? 'Tersalin' : 'Salin Nomor'}
                  </Button>
                </dd>
              </div>
            )}
          </dl>

          {latestPayment.instructions.length > 0 && latestPayment.status !== 'CONFIRMED' && (
            <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-orca-ink-body">
              {latestPayment.instructions.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          )}

          {latestPayment.safeErrorSummary && (
            <p className="mt-4 rounded-lg border border-orca-status-warning bg-orca-status-warning-bg p-3 text-sm text-orca-ink-heading">
              {latestPayment.safeErrorSummary}
            </p>
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {latestPayment.status !== 'CONFIRMED' ? (
              <>
                <Button
                  type="button"
                  variant="primary"
                  isLoading={isChecking}
                  loadingText="Memeriksa Status..."
                  leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
                  onClick={() => handleCheckStatus('CONFIRMED')}
                  className="w-full sm:w-auto"
                >
                  Periksa & Simulasikan Konfirmasi Pembayaran
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isChecking}
                  onClick={() => handleCheckStatus('UNCONFIRMED_TIMEOUT')}
                  className="w-full sm:w-auto"
                >
                  Simulasi Timeout
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isChecking}
                  onClick={() => handleCheckStatus('EXPIRED')}
                  className="w-full sm:w-auto"
                >
                  Simulasi Kedaluwarsa
                </Button>
              </>
            ) : (
              <Link
                href={buildOrderProcessingDetailPath(activeOrder.id)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
              >
                <span>Proses & Konfirmasi Investasi (PB-31)</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </Link>
            )}
          </div>

          <p className="mt-4 text-xs text-orca-ink-muted">
            Status berhasil hanya setelah konfirmasi resmi penyedia. Dana tidak ditampung Orca.
          </p>
        </Card>
      )}
    </div>
  );
}
