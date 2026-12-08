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
  FlaskConical,
  Landmark,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { InvestmentShell } from '@/modules/investment/components/investment-shell';
import { PORTFOLIO_PATH } from '@/modules/investment/constants/portfolio';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import {
  createRedemptionOrderAction,
  processRedemptionStatusAction,
} from '../actions/redemption-action';
import { PAYMENT_ACCOUNT_PATH } from '../constants/bank-account';
import {
  PB34_COPY as C,
  REDEMPTION_BADGE_META,
} from '../constants/redemption';
import { RedemptionSonarStep } from '../components/redemption-sonar-step';
import { RedemptionStatusPanel } from '../components/redemption-status-panel';
import type {
  RedeemableHoldingPosition,
  RedemptionMode,
  RedemptionOrderItem,
  RedemptionSimulationActionType,
  RedemptionWorkspaceData,
  RedemptionWorkspaceInitialState,
} from '../types/redemption';

interface RedemptionViewProps {
  initialState: RedemptionWorkspaceInitialState;
}

type StepScreen = 'ajukan' | 'sonar' | 'konfirmasi' | 'status';

function parseDecimalInput(raw: string): number {
  const cleaned = raw.trim().replace(/\./g, '').replace(',', '.');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function formatUnits4(val: number): string {
  return val.toLocaleString('id-ID', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  });
}

function StepIndicator({ currentIndex }: { currentIndex: 0 | 1 | 2 }) {
  const steps = ['Ajukan', 'Refleksi', 'Konfirmasi'];
  return (
    <ol className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
      {steps.map((label, idx) => {
        const isDone = idx < currentIndex;
        const isCurrent = idx === currentIndex;
        return (
          <li
            key={label}
            className={`inline-flex items-center gap-1.5 ${
              isDone || isCurrent ? 'text-orca-ink-heading' : 'text-orca-ink-muted'
            }`}
          >
            {isDone ? (
              <CheckCircle2
                className="h-4 w-4 text-orca-status-success"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : isCurrent ? (
              <CircleDot
                className="h-4 w-4 text-orca-secondary"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <Circle className="h-4 w-4 text-orca-border" strokeWidth={2} aria-hidden="true" />
            )}
            <span>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Antarmuka lengkap PB-34 (/portofolio/penjualan-kembali) sesuai wf34 & mo34:
 * - Alur 3 langkah: Ajukan (posisi unit & rekening tujuan) -> Refleksi (3 pertanyaan Orca Sonar)
 *   -> Konfirmasi Final (ringkasan & rekening terikat)
 * - Layar Status Penjualan Kembali + riwayat permintaan redemption
 */
export function RedemptionView({ initialState }: RedemptionViewProps) {
  const readyData = initialState.kind === 'ready' ? initialState.data : null;

  const [workspace, setWorkspace] = React.useState<RedemptionWorkspaceData | null>(readyData);
  const [screen, setScreen] = React.useState<StepScreen>(() =>
    readyData?.focusedRedemption ? 'status' : 'ajukan'
  );
  const [activeRedemptionId, setActiveRedemptionId] = React.useState<string | null>(
    readyData?.focusedRedemption?.id ?? null
  );

  const [selectedProductId, setSelectedProductId] = React.useState<string>(
    readyData?.preselectedProductId ?? readyData?.holdings[0]?.productId ?? ''
  );
  const [inputMode, setInputMode] = React.useState<'BY_UNITS' | 'BY_AMOUNT'>('BY_UNITS');
  const [sellAllFlag, setSellAllFlag] = React.useState(false);
  const [amountInput, setAmountInput] = React.useState('');
  const [fieldError, setFieldError] = React.useState<string | null>(null);

  const [sonarAnswers, setSonarAnswers] = React.useState<
    [boolean | null, boolean | null, boolean | null]
  >([null, null, null]);
  const [showSonarError, setShowSonarError] = React.useState(false);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const [busyStatusAction, setBusyStatusAction] =
    React.useState<RedemptionSimulationActionType | null>(null);
  const [statusFeedback, setStatusFeedback] = React.useState<{
    tone: 'success' | 'info' | 'warning' | 'error';
    text: string;
  } | null>(null);

  if (initialState.kind === 'role_not_allowed' || initialState.kind === 'forbidden') {
    const dash = DASHBOARD_ROUTES[initialState.sessionUser.accountType].path;
    return (
      <InvestmentShell user={initialState.sessionUser} activeNav="penjualan-kembali">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-status-error-bg text-orca-status-error">
            <ShieldAlert className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-bold text-orca-ink-heading">
            {initialState.kind === 'forbidden' ? 'Akses Ditolak' : 'Fitur Khusus Pemilik Unit'}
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
      <InvestmentShell user={fallbackUser} activeNav="penjualan-kembali">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <AlertCircle
              className="h-12 w-12 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-xl font-bold text-orca-ink-heading">
              Data Belum Dapat Dimuat
            </h1>
            <p className="text-sm text-orca-ink-body">
              {initialState.kind === 'load_failed'
                ? initialState.message
                : 'Terjadi kendala saat memuat data penjualan kembali.'}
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

  const selectedHolding: RedeemableHoldingPosition | null =
    workspace.holdings.find((h) => h.productId === selectedProductId) ??
    workspace.holdings[0] ??
    null;

  const activeRedemption: RedemptionOrderItem | null =
    (activeRedemptionId
      ? workspace.redemptions.find((r) => r.id === activeRedemptionId)
      : null) ??
    workspace.focusedRedemption ??
    null;

  const hasAvailableUnits = Boolean(selectedHolding && selectedHolding.availableUnits > 0.00005);
  const bankReady = workspace.bankDestination.eligibility === 'READY';

  const handleSelectSellAll = () => {
    if (!selectedHolding) return;
    setInputMode('BY_UNITS');
    setSellAllFlag(true);
    setAmountInput(selectedHolding.availableUnits.toFixed(4).replace('.', ','));
    setFieldError(null);
  };

  const computeValidatedRequest = (): {
    mode: RedemptionMode;
    units: number;
    indicativeIdr: number;
  } | null => {
    if (!selectedHolding) return null;

    if (sellAllFlag) {
      return {
        mode: 'ALL_UNITS',
        units: selectedHolding.availableUnits,
        indicativeIdr: selectedHolding.indicativeValueIdr,
      };
    }

    const numeric = parseDecimalInput(amountInput);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setFieldError(
        inputMode === 'BY_UNITS'
          ? `Masukkan jumlah unit yang valid (min. ${selectedHolding.minRedemptionUnits} unit).`
          : 'Masukkan nominal Rupiah yang valid.'
      );
      return null;
    }

    if (inputMode === 'BY_UNITS') {
      const isSellingAll = Math.abs(numeric - selectedHolding.availableUnits) < 0.0001;
      if (numeric > selectedHolding.availableUnits + 0.00005) {
        setFieldError(
          `Jumlah melebihi unit tersedia (${formatUnits4(selectedHolding.availableUnits)} unit). Perbaiki jumlah Anda.`
        );
        return null;
      }
      if (!isSellingAll && numeric < selectedHolding.minRedemptionUnits) {
        setFieldError(
          `Jumlah di bawah batas minimum ${selectedHolding.minRedemptionUnits} unit. Perbaiki jumlah Anda.`
        );
        return null;
      }
      return {
        mode: isSellingAll ? 'ALL_UNITS' : 'BY_UNITS',
        units: Number(numeric.toFixed(4)),
        indicativeIdr: Math.round(numeric * selectedHolding.navPerUnit),
      };
    }

    const minAmt = Math.round(selectedHolding.minRedemptionUnits * selectedHolding.navPerUnit);
    if (numeric > selectedHolding.indicativeValueIdr + 1) {
      setFieldError(
        `Nominal melebihi nilai indikatif unit tersedia (${formatRupiah(selectedHolding.indicativeValueIdr)}).`
      );
      return null;
    }
    if (numeric < minAmt) {
      setFieldError(`Nominal di bawah batas minimum pencairan (${formatRupiah(minAmt)}).`);
      return null;
    }

    return {
      mode: 'BY_AMOUNT',
      units: Number((numeric / selectedHolding.navPerUnit).toFixed(4)),
      indicativeIdr: Math.round(numeric),
    };
  };

  const handleProceedToSonar = () => {
    if (!bankReady || !hasAvailableUnits) return;
    const valid = computeValidatedRequest();
    if (!valid) return;
    setFieldError(null);
    setShowSonarError(false);
    setScreen('sonar');
  };

  const handleProceedToConfirm = () => {
    if (sonarAnswers.some((a) => a === null)) {
      setShowSonarError(true);
      return;
    }
    setShowSonarError(false);
    setSubmitError(null);
    setScreen('konfirmasi');
  };

  const handleConfirmSubmit = async () => {
    if (!selectedHolding || isSubmitting) return;
    const valid = computeValidatedRequest();
    if (!valid) {
      setScreen('ajukan');
      return;
    }
    if (sonarAnswers.some((a) => a === null)) {
      setScreen('sonar');
      setShowSonarError(true);
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const hasNo = sonarAnswers.some((a) => a === false);
      const res = await createRedemptionOrderAction({
        productId: selectedHolding.productId,
        redemptionMode: valid.mode,
        requestedUnits: valid.mode === 'BY_UNITS' ? valid.units : undefined,
        requestedAmount: valid.mode === 'BY_AMOUNT' ? valid.indicativeIdr : undefined,
        sonarReflection: {
          q1Answer: Boolean(sonarAnswers[0]),
          q2Answer: Boolean(sonarAnswers[1]),
          q3Answer: Boolean(sonarAnswers[2]),
          reminderAcknowledged: hasNo,
        },
      });

      if (!res.ok) {
        setSubmitError(res.message);
        return;
      }

      setWorkspace(res.workspace);
      setActiveRedemptionId(res.redemption.id);
      setStatusFeedback({ tone: 'success', text: res.message });
      setAmountInput('');
      setSellAllFlag(false);
      setSonarAnswers([null, null, null]);
      setScreen('status');
    } catch {
      setSubmitError('Permintaan penjualan kembali belum dapat dikirim saat ini. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulateStatusAction = async (action: RedemptionSimulationActionType) => {
    if (!activeRedemption || busyStatusAction) return;
    setBusyStatusAction(action);
    setStatusFeedback(null);
    try {
      const res = await processRedemptionStatusAction({
        redemptionId: activeRedemption.id,
        action,
      });
      if (!res.ok) {
        setStatusFeedback({ tone: 'error', text: res.message });
        return;
      }
      setWorkspace(res.workspace);
      setActiveRedemptionId(res.redemption.id);
      setStatusFeedback({
        tone:
          action === 'SETTLE_AND_DISBURSE'
            ? 'success'
            : action === 'REJECT_BY_PARTNER' || action === 'MISMATCH_REVIEW'
              ? 'error'
              : action === 'PARTNER_TIMEOUT'
                ? 'warning'
                : 'info',
        text: res.message,
      });
    } catch {
      setStatusFeedback({
        tone: 'error',
        text: 'Status penjualan kembali belum dapat diperbarui saat ini.',
      });
    } finally {
      setBusyStatusAction(null);
    }
  };

  const previewReq = selectedHolding ? computeValidatedSummary(selectedHolding, sellAllFlag, inputMode, amountInput) : null;

  return (
    <InvestmentShell user={workspace.sessionUser} activeNav="penjualan-kembali">
      <div className="mx-auto max-w-[920px] space-y-5">
        {/* Header */}
        <div>
          <Link
            href={PORTFOLIO_PATH}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-lg text-sm font-semibold text-orca-secondary transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Portofolio</span>
          </Link>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {screen === 'status' ? C.statusPageTitle : C.pageTitle}
          </h1>
          {screen === 'ajukan' && (
            <p className="mt-1 text-sm text-orca-ink-body">{C.pageSubtitle}</p>
          )}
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

        {/* LAYAR STATUS PENJUALAN KEMBALI */}
        {screen === 'status' && activeRedemption ? (
          <RedemptionStatusPanel
            redemption={activeRedemption}
            busyAction={busyStatusAction}
            feedback={statusFeedback}
            onSimulateAction={handleSimulateStatusAction}
            onStartNewRedemption={() => {
              setScreen('ajukan');
              setStatusFeedback(null);
              setFieldError(null);
            }}
          />
        ) : !hasAvailableUnits ? (
          /* STATE A: Tidak memiliki unit tersedia untuk dijual kembali */
          <Card className="p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orca-surface-muted text-orca-secondary">
              <Wallet className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-heading text-lg font-semibold text-orca-ink-heading">
              {C.emptyUnitsTitle}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-orca-ink-body">
              {C.emptyUnitsDescription}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href={PORTFOLIO_PATH}
                className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                Lihat Portofolio
              </Link>
              <Link
                href="/pesan-investasi"
                className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                Beli Produk RDPU
              </Link>
            </div>
          </Card>
        ) : screen === 'ajukan' && selectedHolding ? (
          /* LANGKAH 1: AJUKAN PENJUALAN KEMBALI (wf34 Bagian A) */
          <div className="space-y-5">
            <StepIndicator currentIndex={0} />

            {/* Banner C / D: Rekening Bank Utama belum ada atau tidak cocok */}
            {!bankReady && (
              <div
                role="alert"
                className={`flex items-start gap-3 rounded-orca-btn border p-4 text-sm text-orca-ink-heading ${
                  workspace.bankDestination.eligibility === 'MISMATCH_OR_UNVERIFIED'
                    ? 'border-orca-status-error bg-orca-status-error-bg'
                    : 'border-orca-status-warning bg-orca-status-warning-bg'
                }`}
              >
                <AlertTriangle
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    workspace.bankDestination.eligibility === 'MISMATCH_OR_UNVERIFIED'
                      ? 'text-orca-status-error'
                      : 'text-orca-status-warning'
                  }`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div className="flex-1">
                  <p>{workspace.bankDestination.statusMessage}</p>
                  <Link
                    href={`${PAYMENT_ACCOUNT_PATH}?tab=bank`}
                    className="mt-3 inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                  >
                    {workspace.bankDestination.eligibility === 'MISMATCH_OR_UNVERIFIED'
                      ? 'Selesaikan Verifikasi Rekening'
                      : 'Daftarkan Rekening'}
                  </Link>
                </div>
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
              {/* Kolom Kiri: Posisi Unit RDPU + Input Jumlah */}
              <div className="space-y-5">
                <Card className="p-5 lg:p-6">
                  <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                    Posisi Unit RDPU
                  </h2>

                  {workspace.holdings.length > 1 && (
                    <div className="mt-3">
                      <label
                        htmlFor="pb34-product-select"
                        className="mb-1 block text-xs font-semibold text-orca-ink-muted"
                      >
                        Produk RDPU
                      </label>
                      <select
                        id="pb34-product-select"
                        value={selectedHolding.productId}
                        onChange={(e) => {
                          setSelectedProductId(e.target.value);
                          setAmountInput('');
                          setSellAllFlag(false);
                          setFieldError(null);
                        }}
                        className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3.5 text-sm font-semibold text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
                      >
                        {workspace.holdings.map((h) => (
                          <option key={h.productId} value={h.productId}>
                            {h.productName} ({formatUnits4(h.availableUnits)} unit)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <p className="mt-2 text-sm font-semibold text-orca-ink-heading">
                    {selectedHolding.productName}
                  </p>
                  <p className="text-xs text-orca-ink-muted">{selectedHolding.partnerName}</p>

                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-orca-ink-muted">Unit tersedia</dt>
                      <dd className="font-semibold text-orca-ink-heading tabular-nums">
                        {formatUnits4(selectedHolding.availableUnits)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-orca-ink-muted">Nilai indikatif</dt>
                      <dd className="font-semibold text-orca-ink-heading tabular-nums">
                        {formatRupiah(selectedHolding.indicativeValueIdr)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-orca-ink-muted">Ketentuan</dt>
                      <dd className="font-medium text-orca-ink-heading">
                        Min. {selectedHolding.minRedemptionUnits} unit · {selectedHolding.cutoffLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-orca-ink-muted">Diperbarui</dt>
                      <dd className="font-medium text-orca-ink-heading tabular-nums">
                        {selectedHolding.sourceUpdatedAtLabel}
                      </dd>
                    </div>
                  </dl>
                  {selectedHolding.lockedUnits > 0 && (
                    <p className="mt-3 text-xs text-orca-status-warning tabular-nums">
                      Catatan: {formatUnits4(selectedHolding.lockedUnits)} unit sedang dalam proses
                      penjualan kembali lainnya dan tidak dihitung dalam unit tersedia.
                    </p>
                  )}
                </Card>

                <Card className="p-5 lg:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                      Jumlah Penjualan
                    </h2>
                    <button
                      type="button"
                      onClick={handleSelectSellAll}
                      className="inline-flex min-h-[48px] items-center rounded-lg px-2 text-xs font-semibold text-orca-secondary underline underline-offset-4 hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                    >
                      Jual Semua Unit
                    </button>
                  </div>

                  {/* Tab Jumlah Unit vs Nominal */}
                  <div
                    role="tablist"
                    className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-orca-surface-muted p-1"
                  >
                    {[
                      { key: 'BY_UNITS' as const, label: 'Jumlah Unit' },
                      { key: 'BY_AMOUNT' as const, label: 'Nominal' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={inputMode === tab.key}
                        onClick={() => {
                          setInputMode(tab.key);
                          setSellAllFlag(false);
                          setAmountInput('');
                          setFieldError(null);
                        }}
                        className={`min-h-[48px] rounded-lg border-b-[3px] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                          inputMode === tab.key
                            ? 'border-orca-accent bg-white text-orca-ink-heading'
                            : 'border-transparent text-orca-ink-muted'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <label
                    htmlFor="pb34-amount-input"
                    className="mt-4 mb-1.5 block text-sm font-semibold text-orca-ink-heading"
                  >
                    {inputMode === 'BY_UNITS' ? 'Jumlah Unit' : 'Nominal (Rp)'}{' '}
                    <span className="text-orca-status-error">*</span>
                  </label>
                  <div
                    className={`flex min-h-[48px] items-center rounded-orca-input border-[1.5px] bg-white px-4 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
                      fieldError ? 'border-orca-status-error' : 'border-orca-border'
                    }`}
                  >
                    <input
                      id="pb34-amount-input"
                      inputMode="decimal"
                      value={amountInput}
                      onChange={(e) => {
                        setAmountInput(e.target.value);
                        setSellAllFlag(false);
                        setFieldError(null);
                      }}
                      placeholder={
                        inputMode === 'BY_UNITS' ? 'Contoh: 100,0000' : 'Contoh: 100000'
                      }
                      className="min-h-[48px] w-full bg-transparent text-sm font-medium text-orca-ink-heading outline-none placeholder:text-orca-ink-muted tabular-nums"
                    />
                    <span className="text-sm font-semibold text-orca-ink-muted">
                      {inputMode === 'BY_UNITS' ? 'unit' : 'Rp'}
                    </span>
                  </div>

                  {fieldError ? (
                    <p
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-orca-status-error"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{fieldError}</span>
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-orca-ink-muted tabular-nums">
                      Tersedia {formatUnits4(selectedHolding.availableUnits)} unit (≈{' '}
                      {formatRupiah(selectedHolding.indicativeValueIdr)}). Min.{' '}
                      {selectedHolding.minRedemptionUnits} unit.
                      {sellAllFlag && ' — Seluruh unit tersedia dipilih.'}
                    </p>
                  )}
                </Card>
              </div>

              {/* Kolom Kanan: Rekening Tujuan Pencairan & CTA Lanjutkan */}
              <div className="space-y-4">
                <Card className="p-5 lg:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                      Rekening Tujuan Pencairan
                    </h2>
                    {bankReady ? (
                      <Badge variant="success" className="gap-1.5 normal-case tracking-normal">
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>Aktif · Terverifikasi</span>
                      </Badge>
                    ) : (
                      <Badge
                        variant={
                          workspace.bankDestination.eligibility === 'MISMATCH_OR_UNVERIFIED'
                            ? 'error'
                            : 'muted'
                        }
                        className="normal-case tracking-normal"
                      >
                        {workspace.bankDestination.eligibility === 'MISMATCH_OR_UNVERIFIED'
                          ? 'Belum Valid'
                          : 'Belum Tersedia'}
                      </Badge>
                    )}
                  </div>

                  {bankReady ? (
                    <div className="mt-4 flex items-center gap-3">
                      <Landmark
                        className="h-6 w-6 shrink-0 text-orca-secondary"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold text-orca-ink-heading">
                          {workspace.bankDestination.bankName}
                        </p>
                        <p className="text-sm text-orca-ink-body tabular-nums">
                          {workspace.bankDestination.accountNumberMasked} · a.n.{' '}
                          {workspace.bankDestination.holderName}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-orca-ink-body">
                      {workspace.bankDestination.statusMessage}
                    </p>
                  )}
                </Card>

                <p className="flex items-start gap-2 text-xs text-orca-ink-muted">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-orca-secondary"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{C.nonCustodialDisclaimer}</span>
                </p>

                <Button
                  type="button"
                  variant="primary"
                  disabled={!bankReady || !hasAvailableUnits}
                  onClick={handleProceedToSonar}
                  className="w-full sm:w-auto"
                >
                  Lanjutkan
                </Button>
              </div>
            </div>
          </div>
        ) : screen === 'sonar' ? (
          /* LANGKAH 2: ORCA SONAR — REFLEKSI SEBELUM MENJUAL */
          <div className="space-y-5">
            <StepIndicator currentIndex={1} />
            <RedemptionSonarStep
              answers={sonarAnswers}
              onChangeAnswer={(index, value) => {
                setSonarAnswers((prev) => {
                  const next: [boolean | null, boolean | null, boolean | null] = [...prev];
                  next[index] = value;
                  return next;
                });
                setShowSonarError(false);
              }}
              showIncompleteError={showSonarError}
              onBack={() => setScreen('ajukan')}
              onContinue={handleProceedToConfirm}
            />
          </div>
        ) : (
          /* LANGKAH 3: RINGKASAN FINAL & KONFIRMASI (wf34 Bagian C) */
          <div className="space-y-5">
            <StepIndicator currentIndex={2} />

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
              >
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <p>{submitError}</p>
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
              <Card className="p-5 lg:p-6">
                <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                  Ringkasan Final
                </h2>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-orca-ink-muted">Produk</dt>
                    <dd className="font-semibold text-orca-ink-heading">
                      {selectedHolding?.productName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-orca-ink-muted">Jumlah</dt>
                    <dd className="font-semibold text-orca-ink-heading tabular-nums">
                      {previewReq?.quantityLabel ?? '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-orca-ink-muted">Nilai indikatif</dt>
                    <dd className="font-semibold text-orca-ink-heading tabular-nums">
                      {previewReq ? formatRupiah(previewReq.indicativeIdr) : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-orca-ink-muted">Biaya</dt>
                    <dd className="font-medium text-orca-ink-heading">
                      {selectedHolding?.feeText ?? 'Sesuai ketentuan mitra'}
                    </dd>
                  </div>
                </dl>
              </Card>

              <div className="space-y-3">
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
                        {workspace.bankDestination.bankName}
                      </p>
                      <p className="text-sm text-orca-ink-body tabular-nums">
                        {workspace.bankDestination.accountNumberMasked} · a.n.{' '}
                        {workspace.bankDestination.holderName}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-orca-ink-muted">{C.snapshotBoundNote}</p>
                </Card>
              </div>
            </div>

            <p className="flex items-start gap-2 text-xs text-orca-ink-muted">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-orca-secondary"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{C.nonCustodialDisclaimer}</span>
            </p>

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting}
                onClick={() => setScreen('sonar')}
                className="w-full sm:w-auto"
              >
                Kembali
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={isSubmitting}
                loadingText="Mengirim Permintaan..."
                onClick={handleConfirmSubmit}
                className="w-full sm:w-auto"
              >
                Konfirmasi Penjualan
              </Button>
            </div>
          </div>
        )}

        {/* Riwayat Permintaan Penjualan Kembali Milik Pengguna */}
        {workspace.redemptions.length > 0 && (
          <Card className="p-5 lg:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-base font-semibold text-orca-ink-heading">
                Riwayat Permintaan Penjualan Kembali ({workspace.redemptions.length})
              </h2>
              {screen === 'status' && hasAvailableUnits && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setScreen('ajukan');
                    setStatusFeedback(null);
                  }}
                >
                  Ajukan Baru
                </Button>
              )}
            </div>
            <ul className="mt-3 divide-y divide-orca-border-subtle">
              {workspace.redemptions.map((item) => {
                const bm = REDEMPTION_BADGE_META[item.badgeKey];
                const isSelected = screen === 'status' && activeRedemption?.id === item.id;
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-orca-ink-heading tabular-nums">
                          {item.referenceCode}
                        </span>
                        <Badge
                          variant={bm.variant}
                          size="sm"
                          className="normal-case tracking-normal"
                        >
                          {bm.label}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-sm text-orca-ink-body">
                        {item.productName} ·{' '}
                        <span className="tabular-nums">
                          {formatUnits4(item.settledUnits ?? item.requestedUnits ?? 0)} unit
                        </span>
                        {item.netPayoutAmountIdr != null
                          ? ` · Cair ${formatRupiah(item.netPayoutAmountIdr)}`
                          : ''}
                      </p>
                      <p className="text-xs text-orca-ink-muted tabular-nums">
                        Tujuan: {item.destinationBankName} ({item.destinationAccountMasked}) ·{' '}
                        {item.createdAtLabel}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant={isSelected ? 'primary' : 'secondary'}
                      onClick={() => {
                        setActiveRedemptionId(item.id);
                        setStatusFeedback(null);
                        setScreen('status');
                      }}
                    >
                      {isSelected ? 'Sedang Dibuka' : 'Lihat Status'}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </div>
    </InvestmentShell>
  );
}

function computeValidatedSummary(
  holding: RedeemableHoldingPosition,
  sellAllFlag: boolean,
  inputMode: 'BY_UNITS' | 'BY_AMOUNT',
  amountInput: string
): { quantityLabel: string; indicativeIdr: number } {
  if (sellAllFlag) {
    return {
      quantityLabel: `${formatUnits4(holding.availableUnits)} unit (Seluruh unit)`,
      indicativeIdr: holding.indicativeValueIdr,
    };
  }
  const n = parseDecimalInput(amountInput);
  if (!Number.isFinite(n) || n <= 0) {
    return { quantityLabel: '—', indicativeIdr: 0 };
  }
  if (inputMode === 'BY_UNITS') {
    return {
      quantityLabel: `${formatUnits4(n)} unit`,
      indicativeIdr: Math.round(n * holding.navPerUnit),
    };
  }
  const estUnits = n / holding.navPerUnit;
  return {
    quantityLabel: `${formatRupiah(Math.round(n))} (≈ ${formatUnits4(estUnits)} unit)`,
    indicativeIdr: Math.round(n),
  };
}
