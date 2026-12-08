'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  FlaskConical,
  History,
  Inbox,
  Info,
  PieChart,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { InvestmentShell } from '@/modules/investment/components/investment-shell';
import { PORTFOLIO_PATH } from '@/modules/investment/constants/portfolio';
import { TRANSACTION_HISTORY_PATH } from '@/modules/investment/constants/transaction-history';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import { processOrderPaymentAndSettlementAction } from '../actions/order-processing-action';
import {
  buildOrderProcessingDetailPath,
  PAYMENT_ACCOUNT_PATH,
} from '../constants/bank-account';
import {
  ORDER_PROCESSING_BADGE_META,
  ORDER_PROCESSING_STEPS,
  PB31_COPY as C,
} from '../constants/order-processing';
import type {
  OrderProcessingInitialState,
  OrderProcessingItem,
  OrderProcessingWorkspaceData,
  OrderSettlementActionType,
} from '../types/order-processing';

interface OrderProcessingViewProps {
  initialState: OrderProcessingInitialState;
}

function formatUnitsId(units: number): string {
  return units.toLocaleString('id-ID', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  });
}

function formatNavId(nav: number): string {
  return `Rp ${nav.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Antarmuka PB-31 (/pesanan/status & /pesanan/status/[orderId]) sesuai wf31 & mo31:
 * - Kartu detail order dengan badge status terstandar, nominal, sumber, dan Ref. Mitra
 * - Grid 2 kolom: Tahapan Pemrosesan (4 langkah) + Alokasi Unit (dari mitra)
 * - Panel simulasi pemrosesan & settlement mitra (diterima -> diproses -> settled/allocated)
 * - Kartu Ringkasan Dashboard (hanya investasi terkonfirmasi + disclaimer non-jaminan)
 */
export function OrderProcessingView({ initialState }: OrderProcessingViewProps) {
  const readyData = initialState.kind === 'ready' ? initialState.data : null;

  const [workspace, setWorkspace] = React.useState<OrderProcessingWorkspaceData | null>(readyData);
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(
    readyData?.focusedOrder?.id ?? readyData?.orders[0]?.id ?? null
  );
  const [busyAction, setBusyAction] = React.useState<OrderSettlementActionType | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: 'success' | 'info' | 'warning' | 'error';
    text: string;
  } | null>(null);

  if (initialState.kind === 'admin_aggregate_only') {
    const dash = DASHBOARD_ROUTES[initialState.sessionUser.accountType].path;
    return (
      <InvestmentShell user={initialState.sessionUser} activeNav="pesanan-status">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-surface-muted text-orca-secondary">
            <Users className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
            {C.adminAggregateTitle}
          </h1>
          <p className="mt-2 text-sm text-orca-ink-body">{initialState.message}</p>
          <Link
            href={dash}
            className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            Kembali ke Dashboard
          </Link>
        </Card>
      </InvestmentShell>
    );
  }

  if (initialState.kind === 'forbidden') {
    const dash = DASHBOARD_ROUTES[initialState.sessionUser.accountType].path;
    return (
      <InvestmentShell user={initialState.sessionUser} activeNav="pesanan-status">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
            <ShieldAlert className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
            {C.forbiddenTitle}
          </h1>
          <p className="mt-2 text-sm text-orca-ink-body">{initialState.message}</p>
          <Link
            href={dash}
            className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            Kembali ke Dashboard
          </Link>
        </Card>
      </InvestmentShell>
    );
  }

  if (initialState.kind === 'load_failed' || !workspace) {
    const fallbackUser =
      initialState.kind === 'load_failed'
        ? initialState.sessionUser
        : initialState.data.sessionUser;
    return (
      <InvestmentShell user={fallbackUser} activeNav="pesanan-status">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <AlertCircle
              className="h-12 w-12 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-xl font-bold text-orca-ink-heading">
              Status Pesanan Belum Dapat Dimuat
            </h1>
            <p className="text-sm text-orca-ink-body">
              {initialState.kind === 'load_failed'
                ? initialState.message
                : 'Terjadi kendala saat memuat data pemrosesan pesanan.'}
            </p>
            <Button
              type="button"
              variant="primary"
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
              onClick={() => window.location.reload()}
              className="mt-2"
            >
              Coba Lagi
            </Button>
          </div>
        </Card>
      </InvestmentShell>
    );
  }

  const activeOrder: OrderProcessingItem | null =
    (selectedOrderId ? workspace.orders.find((o) => o.id === selectedOrderId) : null) ??
    workspace.focusedOrder ??
    workspace.orders[0] ??
    null;

  const handleAction = async (
    action: OrderSettlementActionType,
    options?: { confirmPaymentIfPending?: boolean }
  ) => {
    if (!activeOrder || busyAction) return;
    setBusyAction(action);
    setFeedback(null);
    try {
      const res = await processOrderPaymentAndSettlementAction({
        orderId: activeOrder.id,
        action,
        confirmPaymentIfPending: options?.confirmPaymentIfPending ?? true,
      });
      if (!res.ok) {
        setFeedback({ tone: 'error', text: res.message });
        return;
      }
      setWorkspace(res.workspace);
      setSelectedOrderId(res.order.id);
      setFeedback({
        tone:
          action === 'SETTLE_ALLOCATE'
            ? 'success'
            : action === 'REJECT_BY_PARTNER'
              ? 'error'
              : action === 'PARTNER_TIMEOUT' || action === 'INVALID_ALLOCATION'
                ? 'warning'
                : 'info',
        text: res.message,
      });
    } catch {
      setFeedback({
        tone: 'error',
        text: 'Pemrosesan pesanan belum dapat diselesaikan saat ini. Silakan coba lagi.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const badgeMeta = activeOrder ? ORDER_PROCESSING_BADGE_META[activeOrder.badgeKey] : null;
  const isSettled = activeOrder?.badgeKey === 'confirmed';
  const isFinalTerminal =
    isSettled ||
    activeOrder?.orderStatus === 'CANCELED' ||
    activeOrder?.orderStatus === 'EXPIRED';

  return (
    <InvestmentShell user={workspace.sessionUser} activeNav="pesanan-status">
      <div className="mx-auto max-w-[920px] space-y-5">
        {/* Header */}
        <div>
          <Link
            href="/pesan-investasi"
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-lg text-sm font-semibold text-orca-secondary transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Pesanan Saya</span>
          </Link>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
        </div>

        {/* Banner Mode Simulasi */}
        <div
          role="status"
          className="flex items-start gap-3 rounded-orca-btn border border-orca-status-info/40 bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
        >
          <FlaskConical
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.simulationBanner}</p>
        </div>

        {/* Empty State */}
        {!activeOrder ? (
          <Card className="p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-surface-muted text-orca-secondary">
              <Inbox className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-heading text-lg font-semibold text-orca-ink-heading">
              {C.emptyTitle}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-orca-ink-body">
              {C.emptyDescription}
            </p>
            <Link
              href="/pesan-investasi"
              className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              Buat Pesanan Investasi
            </Link>
          </Card>
        ) : (
          <>
            {/* Daftar Pilihan Pesanan jika user memiliki lebih dari 1 pesanan */}
            {workspace.orders.length > 1 && (
              <Card className="p-4">
                <label
                  htmlFor="pb31-order-picker"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-orca-ink-muted"
                >
                  Pilih Pesanan Investasi ({workspace.orders.length})
                </label>
                <select
                  id="pb31-order-picker"
                  value={activeOrder.id}
                  onChange={(e) => {
                    setSelectedOrderId(e.target.value);
                    setFeedback(null);
                  }}
                  className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
                >
                  {workspace.orders.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.referenceCode} · {item.productName} ({formatRupiah(item.orderAmountIdr)})
                      — {ORDER_PROCESSING_BADGE_META[item.badgeKey].label}
                    </option>
                  ))}
                </select>
              </Card>
            )}

            {/* Banner Status Order / Feedback Aksi */}
            {(() => {
              const tone = feedback?.tone ?? activeOrder.bannerTone;
              const text = feedback?.text ?? activeOrder.bannerMessage;
              const styleByTone = {
                success: 'border-orca-status-success bg-orca-status-success-bg',
                info: 'border-orca-status-info/40 bg-orca-status-info-bg',
                warning: 'border-orca-status-warning/50 bg-orca-status-warning-bg',
                error: 'border-orca-status-error bg-orca-status-error-bg',
              }[tone];

              return (
                <div
                  role="alert"
                  className={`flex items-start gap-3 rounded-orca-btn border p-4 text-sm text-orca-ink-heading ${styleByTone}`}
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
                  <p className="flex-1">{text}</p>
                </div>
              );
            })()}

            {/* Kartu Ringkasan Order (wf31 & mo31) */}
            <Card className="p-5 lg:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                    Order #{activeOrder.referenceCode}
                  </h2>
                  <p className="text-sm text-orca-ink-body">
                    {activeOrder.productName} · {activeOrder.partnerName}
                  </p>
                </div>
                {badgeMeta && (
                  <Badge
                    variant={badgeMeta.variant}
                    className="gap-1.5 normal-case tracking-normal"
                  >
                    {isSettled ? (
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{badgeMeta.label}</span>
                  </Badge>
                )}
              </div>

              <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-orca-ink-muted">Nominal</dt>
                  <dd className="font-semibold text-orca-ink-heading tabular-nums">
                    {formatRupiah(activeOrder.orderAmountIdr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-orca-ink-muted">Sumber</dt>
                  <dd className="font-semibold text-orca-ink-heading">
                    {activeOrder.sourceLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-orca-ink-muted">Akun Investor</dt>
                  <dd className="font-mono font-semibold text-orca-ink-heading tabular-nums">
                    {activeOrder.maskedInvestorAccountLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-orca-ink-muted">Ref. Mitra</dt>
                  <dd className="font-mono font-semibold text-orca-ink-heading tabular-nums">
                    {activeOrder.partnerAllocationRef ?? activeOrder.externalOrderRef ?? '—'}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-xs text-orca-ink-muted tabular-nums">
                Diperbarui {activeOrder.updatedAtLabel}
              </p>
            </Card>

            {/* Grid 2 Kolom: Tahapan Pemrosesan & Alokasi Unit (wf31 & mo31) */}
            <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
              {/* Tahapan Pemrosesan 4 Langkah */}
              <Card className="p-5 lg:p-6">
                <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                  Tahapan Pemrosesan
                </h2>
                <ol className="mt-4">
                  {ORDER_PROCESSING_STEPS.map((step, idx) => {
                    const isDone = idx < activeOrder.completedStageCount;
                    const isCurrent = idx === activeOrder.completedStageCount;
                    const isWarnOrErr = isCurrent && activeOrder.stageWarningTone !== null;

                    return (
                      <li key={step.title} className="flex gap-3">
                        <span className="flex flex-col items-center">
                          {isDone ? (
                            <CheckCircle2
                              className="h-5 w-5 text-orca-status-success"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          ) : isWarnOrErr ? (
                            activeOrder.stageWarningTone === 'error' ? (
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
                          {idx < ORDER_PROCESSING_STEPS.length - 1 && (
                            <span
                              className={`my-1 w-px flex-1 min-h-[20px] ${
                                isDone ? 'bg-orca-status-success' : 'bg-orca-border-subtle'
                              }`}
                            />
                          )}
                        </span>
                        <div className={idx < ORDER_PROCESSING_STEPS.length - 1 ? 'pb-4' : ''}>
                          <p
                            className={`text-sm font-semibold ${
                              isDone || isCurrent ? 'text-orca-ink-heading' : 'text-orca-ink-muted'
                            }`}
                          >
                            {step.title}
                          </p>
                          <p className="text-xs text-orca-ink-muted">{step.description}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </Card>

              {/* Kartu Alokasi Unit (dari mitra) */}
              <Card className="p-5 lg:p-6">
                <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                  {isSettled ? 'Alokasi Unit (dari mitra)' : 'Alokasi Unit'}
                </h2>

                {isSettled && activeOrder.allocatedUnits !== null ? (
                  <>
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-orca-ink-muted">Jumlah Unit</dt>
                        <dd className="font-semibold text-orca-status-success tabular-nums">
                          {formatUnitsId(activeOrder.allocatedUnits)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-orca-ink-muted">NAB/Unit</dt>
                        <dd className="font-semibold text-orca-ink-heading tabular-nums">
                          {activeOrder.navPerUnit !== null
                            ? formatNavId(activeOrder.navPerUnit)
                            : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-orca-ink-muted">Tanggal Transaksi</dt>
                        <dd className="font-semibold text-orca-ink-heading tabular-nums">
                          {activeOrder.partnerTransactionDateLabel ?? activeOrder.navDateLabel ?? '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-orca-ink-muted">Ref. Mitra</dt>
                        <dd className="font-mono font-semibold text-orca-ink-heading tabular-nums">
                          {activeOrder.partnerAllocationRef ?? activeOrder.externalOrderRef ?? '—'}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                      <Link
                        href={TRANSACTION_HISTORY_PATH}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                      >
                        <History className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        <span>Lihat Riwayat</span>
                      </Link>
                      <Link
                        href={PORTFOLIO_PATH}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                      >
                        <PieChart className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        <span>Lihat Portofolio</span>
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-sm text-orca-ink-body">{C.notAllocatedText}</p>
                    <p className="mt-2 flex items-start gap-2 text-xs text-orca-ink-muted">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{C.allocationRuleNote}</span>
                    </p>

                    {!isFinalTerminal && (
                      <div className="mt-5 space-y-3 border-t border-orca-border-subtle pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-orca-status-info">
                          Aksi Pemrosesan & Simulasi Settlement Mitra
                        </p>
                        <div className="flex flex-col gap-2.5">
                          <Button
                            type="button"
                            variant="primary"
                            isLoading={busyAction === 'SETTLE_ALLOCATE'}
                            loadingText="Memproses Settlement & Alokasi Unit..."
                            disabled={Boolean(busyAction)}
                            leftIcon={<CheckCircle2 className="h-4 w-4" strokeWidth={2} />}
                            onClick={() =>
                              handleAction('SETTLE_ALLOCATE', { confirmPaymentIfPending: true })
                            }
                            className="w-full"
                          >
                            Simulasikan Konfirmasi Settlement & Alokasi Unit
                          </Button>

                          <div className="grid gap-2 sm:grid-cols-2">
                            <Button
                              type="button"
                              variant="secondary"
                              isLoading={busyAction === 'MARK_PROCESSING'}
                              disabled={Boolean(busyAction)}
                              onClick={() =>
                                handleAction('MARK_PROCESSING', { confirmPaymentIfPending: true })
                              }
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
                              onClick={() => handleAction('CHECK_STATUS')}
                            >
                              Periksa Status
                            </Button>
                          </div>

                          {activeOrder.orderStatus === 'PENDING_PAYMENT' && (
                            <Link
                              href={`${PAYMENT_ACCOUNT_PATH}?orderId=${encodeURIComponent(activeOrder.id)}&tab=payment`}
                              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-secondary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                            >
                              Buka Halaman Pembayaran (PB-30)
                            </Link>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </Card>
            </div>

            {/* Kartu Ringkasan Dashboard (wf31 & mo31) */}
            <Card className="p-5 lg:p-6">
              <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                Ringkasan Dashboard
              </h2>
              <p className="mt-2 font-heading text-lg font-bold text-orca-ink-heading tabular-nums">
                {workspace.confirmedInvestmentCount} transaksi terkonfirmasi
              </p>
              {workspace.lastPortfolioSyncLabel && (
                <p className="text-xs text-orca-ink-muted tabular-nums">
                  Diperbarui {workspace.lastPortfolioSyncLabel}
                </p>
              )}
              <p className="mt-2 text-sm text-orca-ink-body">
                {C.dashboardNote}{' '}
                {!isSettled && 'Pesanan ini belum dihitung dalam nilai portofolio aktif Anda.'}
              </p>
              <p className="mt-3 flex items-center gap-2 text-xs text-orca-ink-muted">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-orca-secondary"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{C.nonGuaranteeDisclaimer}</span>
              </p>
            </Card>

            {/* Tautan permanen pesanan */}
            {workspace.orders.length > 0 && (
              <div className="text-xs text-orca-ink-muted">
                Tautan detail pesanan:{' '}
                <Link
                  href={buildOrderProcessingDetailPath(activeOrder.id)}
                  className="font-semibold text-orca-secondary underline underline-offset-4"
                >
                  {buildOrderProcessingDetailPath(activeOrder.id)}
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </InvestmentShell>
  );
}
