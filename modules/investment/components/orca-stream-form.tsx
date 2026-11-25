'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Info,
  PackageOpen,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Modal } from '@/shared/components/ui/modal';
import { formatRupiah } from '@/shared/lib/format';
import {
  formatBpsCompactPercent,
  formatCutoffExceededMessage,
  formatNominalBoundsError,
  formatOrcaStreamContribution,
  formatPercentageBoundsError,
  ORCA_STREAM_AMOUNT_PRESETS,
  ORCA_STREAM_CONTRIBUTION_LABELS,
  ORCA_STREAM_COPY as C,
  ORCA_STREAM_FREQUENCY_LABELS,
  ORCA_STREAM_PERCENTAGE_PRESETS_BPS,
} from '../constants/orca-stream';
import { PROGRAM_CONSENT_PATH } from '../constants/program-consent';
import { formatShortWibDate, INVESTMENT_CATALOG_PATH } from '../constants/rdpu-catalog';
import {
  buildCreateOrcaStreamInstructionSchema,
  toOrcaStreamFieldErrors,
} from '../schemas/orca-stream-schema';
import type {
  InstructionContributionType,
  InstructionScheduleFrequency,
  OrcaStreamFieldErrors,
  OrcaStreamWorkspaceData,
} from '../types/orca-stream';
import { OrcaStreamAlertBanner, type OrcaStreamBannerTone } from './orca-stream-status-screen';

export interface OrcaStreamSubmitPayload {
  contributionType: InstructionContributionType;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  productId: string;
  scheduleFrequency: InstructionScheduleFrequency;
  effectiveDate: string;
  consentId: string;
  programTermId: string;
  termsVersion: string;
  idempotencyKey: string;
}

interface OrcaStreamFormProps {
  workspace: OrcaStreamWorkspaceData;
  banner: {
    tone: OrcaStreamBannerTone;
    message: string;
    actionLabel?: string;
    actionHref?: string;
    canRetry?: boolean;
  } | null;
  serverFieldErrors: OrcaStreamFieldErrors;
  cutoffWarning?: {
    message: string;
    nextEffectiveDateIso: string;
  } | null;
  modalState: 'none' | 'af04' | 'ef03';
  isSubmitting: boolean;
  onSubmitInstruction: (payload: OrcaStreamSubmitPayload) => Promise<void>;
  onReloadWorkspace: () => Promise<void>;
  onCloseModal: () => void;
  onClearBanner: () => void;
  onClearCutoffWarning: () => void;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ors-${crypto.randomUUID()}`;
  }
  return `ors-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Formulir Pengaturan Orca Stream (PB-17) sesuai wf.17 & mo.17:
 * - Desktop: 2 kolom (Formulir 3 bagian di kiri + Panel Ringkasan sticky 340px di kanan)
 * - Mobile: Langkah formulir -> Layar Ringkasan & Konfirmasi ("Tinjau Instruksi" / "Ubah Pengaturan")
 * - Mendukung seluruh state AF-02..AF-09 & EF-01..EF-05.
 */
export function OrcaStreamForm({
  workspace,
  banner,
  serverFieldErrors,
  cutoffWarning,
  modalState,
  isSubmitting,
  onSubmitInstruction,
  onReloadWorkspace,
  onCloseModal,
  onClearBanner,
  onClearCutoffWarning,
}: OrcaStreamFormProps) {
  const rules = workspace.rules;
  const allowNominal = rules?.allowNominalContribution ?? true;
  const allowPercentage = rules?.allowPercentageContribution ?? true;
  const isMethodRestricted = !(allowNominal && allowPercentage);

  const initialContributionType: InstructionContributionType =
    allowNominal && !allowPercentage
      ? 'NOMINAL'
      : !allowNominal && allowPercentage
        ? 'PERSENTASE'
        : workspace.activeConsent?.contributionType === 'percentage' &&
            workspace.salaryStatus.status === 'available'
          ? 'PERSENTASE'
          : 'NOMINAL';

  const initialAmountDigits = String(
    workspace.activeConsent?.contributionType === 'fixed_amount' &&
      workspace.activeConsent.contributionAmountIdr
      ? Math.min(
          Math.max(workspace.activeConsent.contributionAmountIdr, rules?.minAmountIdr ?? 100_000),
          rules?.maxAmountIdr ?? 2_000_000
        )
      : 500_000
  );

  const initialPercentInput = String(
    workspace.activeConsent?.contributionType === 'percentage' &&
      workspace.activeConsent.contributionPercentageBps
      ? Math.min(
          Math.max(
            Math.round(workspace.activeConsent.contributionPercentageBps / 100),
            Math.round((rules?.minPercentageBps ?? 100) / 100)
          ),
          Math.round((rules?.maxPercentageBps ?? 1_000) / 100)
        )
      : 5
  );

  const initialFrequency: InstructionScheduleFrequency =
    workspace.activeConsent?.frequency === 'biweekly' ? 'BIWEEKLY' : 'MONTHLY';

  const [contributionType, setContributionType] =
    React.useState<InstructionContributionType>(initialContributionType);
  const [nominalDigits, setNominalDigits] = React.useState<string>(initialAmountDigits);
  const [percentText, setPercentText] = React.useState<string>(initialPercentInput);
  const [productId, setProductId] = React.useState<string>(workspace.preselectedProductId ?? '');
  const [scheduleFrequency, setScheduleFrequency] =
    React.useState<InstructionScheduleFrequency>(initialFrequency);
  const [useNextPeriodEffective, setUseNextPeriodEffective] = React.useState<boolean>(false);
  const [isMobileReviewOpen, setIsMobileReviewOpen] = React.useState<boolean>(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = React.useState<boolean>(false);
  const [localFieldErrors, setLocalFieldErrors] = React.useState<OrcaStreamFieldErrors>({});

  const idempotencyKeyRef = React.useRef<string>(createIdempotencyKey());
  const summarySectionRef = React.useRef<HTMLElement | null>(null);

  // Prasyarat menonaktifkan formulir sesuai mo.17 (AF-02, AF-03, aturan tidak ada)
  const isProgramBlocked =
    !workspace.employeeContext.membershipActive || !workspace.employeeContext.programActive;
  const isConsentMissing = !isProgramBlocked && !workspace.activeConsent;
  const isFormDisabled = isProgramBlocked || isConsentMissing || !rules;
  const hasProducts = workspace.products.length > 0;

  const activeWindow = workspace.scheduleWindows[scheduleFrequency];
  const selectedEffectiveDateIso = useNextPeriodEffective
    ? activeWindow.nextPeriodEffectiveDateIso
    : activeWindow.effectiveDateIso;
  const selectedCutoffDateIso = useNextPeriodEffective
    ? activeWindow.nextPeriodCutoffDateIso
    : activeWindow.cutoffDateIso;

  const selectedProduct = workspace.products.find((item) => item.id === productId) ?? null;

  const effectiveMinAmountIdr = Math.max(
    rules?.minAmountIdr ?? 100_000,
    selectedProduct?.minimumInvestmentIdr ?? 0
  );
  const effectiveMaxAmountIdr = rules?.maxAmountIdr ?? 2_000_000;
  const effectiveMinPctBps = rules?.minPercentageBps ?? 100;
  const effectiveMaxPctBps = rules?.maxPercentageBps ?? 1_000;

  const parsedAmountIdr = nominalDigits.trim() ? Number(nominalDigits) : null;
  const parsedPercentNumber = percentText.trim()
    ? Number(percentText.replace(',', '.'))
    : null;
  const parsedPercentageBps =
    parsedPercentNumber !== null && !Number.isNaN(parsedPercentNumber)
      ? Math.round(parsedPercentNumber * 100)
      : null;

  const isSalaryMissingForPct =
    contributionType === 'PERSENTASE' && workspace.salaryStatus.status !== 'available';

  const estimatedFromSalaryIdr =
    contributionType === 'PERSENTASE' &&
    workspace.salaryStatus.status === 'available' &&
    workspace.salaryStatus.baseSalaryIdr !== null &&
    parsedPercentageBps !== null
      ? Math.round((workspace.salaryStatus.baseSalaryIdr * parsedPercentageBps) / 10_000)
      : null;

  const mergedErrors: OrcaStreamFieldErrors = {
    ...serverFieldErrors,
    ...localFieldErrors,
  };

  const resetIdempotencyKey = () => {
    idempotencyKeyRef.current = createIdempotencyKey();
  };

  const handleMethodChange = (nextMethod: InstructionContributionType) => {
    setContributionType(nextMethod);
    setLocalFieldErrors((prev) => ({
      ...prev,
      contributionType: undefined,
      contributionAmountIdr: undefined,
      contributionPercentageBps: undefined,
    }));
    onClearBanner();
    resetIdempotencyKey();
  };

  const buildPayload = (): OrcaStreamSubmitPayload | null => {
    if (!workspace.activeConsent || !rules) return null;

    return {
      contributionType,
      contributionAmountIdr: contributionType === 'NOMINAL' ? parsedAmountIdr : null,
      contributionPercentageBps: contributionType === 'PERSENTASE' ? parsedPercentageBps : null,
      productId,
      scheduleFrequency,
      effectiveDate: selectedEffectiveDateIso,
      consentId: workspace.activeConsent.id,
      programTermId: rules.programTermId,
      termsVersion: rules.termsVersion,
      idempotencyKey: idempotencyKeyRef.current,
    };
  };

  const validateClientSide = (): OrcaStreamSubmitPayload | null => {
    const payload = buildPayload();
    if (!payload || !rules) return null;

    if (isSalaryMissingForPct) {
      setLocalFieldErrors({
        contributionPercentageBps: C.ef01Banner,
      });
      return null;
    }

    const schema = buildCreateOrcaStreamInstructionSchema({
      allowNominalContribution: rules.allowNominalContribution,
      allowPercentageContribution: rules.allowPercentageContribution,
      minAmountIdr: effectiveMinAmountIdr,
      maxAmountIdr: effectiveMaxAmountIdr,
      minPercentageBps: effectiveMinPctBps,
      maxPercentageBps: effectiveMaxPctBps,
      allowedFrequencies: rules.allowedFrequencies,
    });

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      setLocalFieldErrors(toOrcaStreamFieldErrors(parsed.error));
      return null;
    }

    setLocalFieldErrors({});
    return payload;
  };

  const handleReviewClick = () => {
    onClearBanner();
    const validPayload = validateClientSide();
    if (!validPayload) return;

    setIsMobileReviewOpen(true);
    summarySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleConfirmSave = async () => {
    if (isSubmitting) return;
    const validPayload = validateClientSide();
    if (!validPayload) return;

    await onSubmitInstruction(validPayload);
  };

  const handleConfirmCancelReset = () => {
    setContributionType(initialContributionType);
    setNominalDigits(initialAmountDigits);
    setPercentText(initialPercentInput);
    setProductId(workspace.preselectedProductId ?? '');
    setScheduleFrequency(initialFrequency);
    setUseNextPeriodEffective(false);
    setLocalFieldErrors({});
    setIsMobileReviewOpen(false);
    setIsCancelModalOpen(false);
    onClearBanner();
    onClearCutoffWarning();
    resetIdempotencyKey();
  };

  const summaryValueDisplay =
    contributionType === 'NOMINAL'
      ? parsedAmountIdr !== null && !Number.isNaN(parsedAmountIdr) && parsedAmountIdr > 0
        ? formatRupiah(parsedAmountIdr)
        : '—'
      : parsedPercentageBps !== null && !Number.isNaN(parsedPercentageBps) && parsedPercentageBps > 0
        ? formatOrcaStreamContribution('PERSENTASE', null, parsedPercentageBps)
        : '—';

  const valueError =
    contributionType === 'NOMINAL'
      ? mergedErrors.contributionAmountIdr
      : mergedErrors.contributionPercentageBps;

  const nominalPresets = ORCA_STREAM_AMOUNT_PRESETS.filter(
    (amount) => amount >= effectiveMinAmountIdr && amount <= effectiveMaxAmountIdr
  );
  const percentagePresets = ORCA_STREAM_PERCENTAGE_PRESETS_BPS.filter(
    (bps) => bps >= effectiveMinPctBps && bps <= effectiveMaxPctBps
  );

  return (
    <div className="space-y-4">
      {/* Banner Prasyarat AF-02 / AF-03 */}
      {isProgramBlocked && (
        <OrcaStreamAlertBanner tone="error" message={C.af02Banner} />
      )}

      {isConsentMissing && (
        <OrcaStreamAlertBanner
          tone="warning"
          message={C.af03Banner}
          actionLabel={C.af03Button}
          actionHref={PROGRAM_CONSENT_PATH}
        />
      )}

      {/* Banner EF-01 Data Gaji Tidak Tersedia saat tab Persentase Gaji */}
      {!isFormDisabled && isSalaryMissingForPct && (
        <OrcaStreamAlertBanner
          tone="error"
          message={C.ef01Banner}
          actionLabel={C.ef01SwitchButton}
          onAction={() => handleMethodChange('NOMINAL')}
        />
      )}

      {/* Banner galat / sukses dari server (EF-02, dll.) */}
      {banner && (
        <OrcaStreamAlertBanner
          tone={banner.tone}
          message={banner.message}
          actionLabel={banner.canRetry ? C.ef02RetryButton : banner.actionLabel}
          actionHref={banner.actionHref}
          onAction={banner.canRetry ? () => void handleConfirmSave() : undefined}
          isActionLoading={banner.canRetry ? isSubmitting : false}
        />
      )}

      {/* Grid Utama 2 Kolom Desktop / 2 Langkah Mobile */}
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        {/* Kolom Kiri: Formulir Pengaturan */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            handleReviewClick();
          }}
          noValidate
          className={`${isMobileReviewOpen ? 'hidden lg:block' : 'block'}`}
        >
          <Card
            className={`space-y-6 p-4 sm:p-6 ${
              isFormDisabled ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {/* Bagian 1: Metode Kontribusi */}
            <section aria-labelledby="stream-section-1">
              <h2
                id="stream-section-1"
                className="font-heading text-lg font-semibold text-orca-ink-heading"
              >
                {C.section1Title} <span className="text-orca-status-error">*</span>
              </h2>

              <div
                role="tablist"
                aria-label="Pilih metode kontribusi"
                className={`mt-3 grid gap-1 rounded-orca-input bg-orca-surface-muted p-1 ${
                  isMethodRestricted ? 'grid-cols-1' : 'grid-cols-2'
                }`}
              >
                {allowNominal && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={contributionType === 'NOMINAL'}
                    disabled={isFormDisabled}
                    onClick={() => handleMethodChange('NOMINAL')}
                    className={`min-h-[48px] rounded-orca-input px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                      contributionType === 'NOMINAL'
                        ? 'border-2 border-orca-accent bg-white text-orca-primary shadow-sm'
                        : 'border-2 border-transparent text-orca-ink-muted hover:text-orca-primary'
                    }`}
                  >
                    {ORCA_STREAM_CONTRIBUTION_LABELS.NOMINAL}
                  </button>
                )}
                {allowPercentage && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={contributionType === 'PERSENTASE'}
                    disabled={isFormDisabled}
                    onClick={() => handleMethodChange('PERSENTASE')}
                    className={`min-h-[48px] rounded-orca-input px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                      contributionType === 'PERSENTASE'
                        ? 'border-2 border-orca-accent bg-white text-orca-primary shadow-sm'
                        : 'border-2 border-transparent text-orca-ink-muted hover:text-orca-primary'
                    }`}
                  >
                    {ORCA_STREAM_CONTRIBUTION_LABELS.PERSENTASE}
                  </button>
                )}
              </div>

              {isMethodRestricted && (
                <p className="mt-2 text-xs text-orca-ink-muted">{C.af06MethodHint}</p>
              )}

              {/* Input Nilai Kontribusi */}
              <div className="mt-4">
                <label
                  htmlFor="orca-stream-value-input"
                  className="mb-2 block text-sm font-semibold text-orca-ink-heading"
                >
                  {contributionType === 'NOMINAL' ? C.nominalLabel : C.percentageLabel}{' '}
                  <span className="text-orca-status-error">*</span>
                </label>

                <div
                  className={`flex min-h-[48px] items-center gap-2 rounded-orca-input border-[1.5px] bg-white px-4 transition-colors focus-within:ring-4 ${
                    valueError
                      ? 'border-orca-status-error focus-within:border-orca-status-error focus-within:ring-orca-status-error/20'
                      : 'border-orca-border hover:border-orca-secondary focus-within:border-orca-accent focus-within:ring-orca-accent/25'
                  }`}
                >
                  {contributionType === 'NOMINAL' && (
                    <span className="font-semibold text-orca-ink-muted">Rp</span>
                  )}

                  {contributionType === 'NOMINAL' ? (
                    <input
                      id="orca-stream-value-input"
                      type="text"
                      inputMode="numeric"
                      disabled={isFormDisabled}
                      value={
                        nominalDigits
                          ? Number(nominalDigits).toLocaleString('id-ID')
                          : ''
                      }
                      onChange={(event) => {
                        const rawDigits = event.target.value.replace(/\D/g, '').slice(0, 10);
                        setNominalDigits(rawDigits);
                        resetIdempotencyKey();
                        const numericVal = rawDigits ? Number(rawDigits) : null;
                        if (numericVal === null) {
                          setLocalFieldErrors((prev) => ({
                            ...prev,
                            contributionAmountIdr: 'Nilai kontribusi wajib diisi.',
                          }));
                        } else if (
                          numericVal < effectiveMinAmountIdr ||
                          numericVal > effectiveMaxAmountIdr
                        ) {
                          setLocalFieldErrors((prev) => ({
                            ...prev,
                            contributionAmountIdr: formatNominalBoundsError(
                              effectiveMinAmountIdr,
                              effectiveMaxAmountIdr
                            ),
                          }));
                        } else {
                          setLocalFieldErrors((prev) => ({
                            ...prev,
                            contributionAmountIdr: undefined,
                          }));
                        }
                      }}
                      placeholder="500.000"
                      aria-invalid={Boolean(valueError)}
                      className="min-h-[48px] w-full flex-1 bg-transparent text-base font-medium text-orca-ink-heading outline-none tabular-nums placeholder:text-orca-ink-muted disabled:text-orca-ink-muted"
                    />
                  ) : (
                    <input
                      id="orca-stream-value-input"
                      type="text"
                      inputMode="decimal"
                      disabled={isFormDisabled || isSalaryMissingForPct}
                      value={percentText}
                      onChange={(event) => {
                        const cleaned = event.target.value.replace(/[^0-9.,]/g, '').slice(0, 5);
                        setPercentText(cleaned);
                        resetIdempotencyKey();
                        const num = cleaned ? Number(cleaned.replace(',', '.')) : null;
                        const bps =
                          num !== null && !Number.isNaN(num) ? Math.round(num * 100) : null;
                        if (bps === null) {
                          setLocalFieldErrors((prev) => ({
                            ...prev,
                            contributionPercentageBps: 'Nilai kontribusi wajib diisi.',
                          }));
                        } else if (bps < effectiveMinPctBps || bps > effectiveMaxPctBps) {
                          setLocalFieldErrors((prev) => ({
                            ...prev,
                            contributionPercentageBps: formatPercentageBoundsError(
                              effectiveMinPctBps,
                              effectiveMaxPctBps
                            ),
                          }));
                        } else {
                          setLocalFieldErrors((prev) => ({
                            ...prev,
                            contributionPercentageBps: undefined,
                          }));
                        }
                      }}
                      placeholder="5"
                      aria-invalid={Boolean(valueError)}
                      className="min-h-[48px] w-full flex-1 bg-transparent text-base font-medium text-orca-ink-heading outline-none tabular-nums placeholder:text-orca-ink-muted disabled:text-orca-ink-muted"
                    />
                  )}

                  {contributionType === 'PERSENTASE' && (
                    <span className="font-semibold text-orca-ink-muted">%</span>
                  )}
                </div>

                {valueError && (
                  <p
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-orca-status-error"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{valueError}</span>
                  </p>
                )}

                <p className="mt-1.5 text-xs text-orca-ink-muted tabular-nums">
                  Batas:{' '}
                  {contributionType === 'NOMINAL'
                    ? `${formatRupiah(effectiveMinAmountIdr)} – ${formatRupiah(effectiveMaxAmountIdr)}`
                    : `${formatBpsCompactPercent(effectiveMinPctBps)} – ${formatBpsCompactPercent(effectiveMaxPctBps)} dari gaji`}
                </p>

                {contributionType === 'PERSENTASE' &&
                  workspace.salaryStatus.status === 'available' &&
                  workspace.salaryStatus.baseSalaryIdr !== null && (
                    <p className="mt-1 text-xs text-orca-ink-body tabular-nums">
                      Dasar gaji resmi: <strong>{formatRupiah(workspace.salaryStatus.baseSalaryIdr)}</strong>
                      {estimatedFromSalaryIdr !== null && (
                        <>
                          {' '}
                          • Estimasi kontribusi:{' '}
                          <strong className="text-orca-primary">
                            {formatRupiah(estimatedFromSalaryIdr)}
                          </strong>
                        </>
                      )}
                    </p>
                  )}

                {/* Tombol Preset Cepat */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {contributionType === 'NOMINAL'
                    ? nominalPresets.map((preset) => {
                        const isSelected = parsedAmountIdr === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            disabled={isFormDisabled}
                            onClick={() => {
                              setNominalDigits(String(preset));
                              setLocalFieldErrors((prev) => ({
                                ...prev,
                                contributionAmountIdr: undefined,
                              }));
                              resetIdempotencyKey();
                            }}
                            className={`min-h-[48px] rounded-orca-input border-[1.5px] px-3.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                              isSelected
                                ? 'border-orca-accent bg-[#F0FDFA] text-orca-primary'
                                : 'border-orca-border bg-white text-orca-ink-body hover:border-orca-secondary'
                            }`}
                          >
                            {formatRupiah(preset)}
                          </button>
                        );
                      })
                    : !isSalaryMissingForPct &&
                      percentagePresets.map((presetBps) => {
                        const isSelected = parsedPercentageBps === presetBps;
                        return (
                          <button
                            key={presetBps}
                            type="button"
                            disabled={isFormDisabled}
                            onClick={() => {
                              setPercentText(String(presetBps / 100));
                              setLocalFieldErrors((prev) => ({
                                ...prev,
                                contributionPercentageBps: undefined,
                              }));
                              resetIdempotencyKey();
                            }}
                            className={`min-h-[48px] rounded-orca-input border-[1.5px] px-3.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                              isSelected
                                ? 'border-orca-accent bg-[#F0FDFA] text-orca-primary'
                                : 'border-orca-border bg-white text-orca-ink-body hover:border-orca-secondary'
                            }`}
                          >
                            {formatBpsCompactPercent(presetBps)}
                          </button>
                        );
                      })}
                </div>
              </div>
            </section>

            {/* Bagian 2: Produk RDPU */}
            <section aria-labelledby="stream-section-2">
              <h2
                id="stream-section-2"
                className="font-heading text-lg font-semibold text-orca-ink-heading"
              >
                {C.section2Title} <span className="text-orca-status-error">*</span>
              </h2>

              {!hasProducts ? (
                <div className="mt-3 rounded-xl border-2 border-dashed border-orca-border p-5 text-center">
                  <PackageOpen
                    className="mx-auto h-6 w-6 text-orca-ink-muted"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-sm font-semibold text-orca-ink-heading">
                    {C.emptyProductsMessage}
                  </p>
                  <Link
                    href={INVESTMENT_CATALOG_PATH}
                    className="mt-3 inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                  >
                    {C.emptyProductsButton}
                  </Link>
                </div>
              ) : (
                <div className="mt-3">
                  <label htmlFor="orca-stream-product-select" className="sr-only">
                    Pilih produk RDPU
                  </label>
                  <div
                    className={`flex min-h-[48px] items-center rounded-orca-input border-[1.5px] bg-white px-4 transition-colors focus-within:ring-4 ${
                      mergedErrors.productId
                        ? 'border-orca-status-error focus-within:border-orca-status-error focus-within:ring-orca-status-error/20'
                        : 'border-orca-border hover:border-orca-secondary focus-within:border-orca-accent focus-within:ring-orca-accent/25'
                    }`}
                  >
                    <select
                      id="orca-stream-product-select"
                      disabled={isFormDisabled}
                      value={productId}
                      onChange={(event) => {
                        setProductId(event.target.value);
                        setLocalFieldErrors((prev) => ({ ...prev, productId: undefined }));
                        resetIdempotencyKey();
                      }}
                      aria-invalid={Boolean(mergedErrors.productId)}
                      className="min-h-[48px] w-full flex-1 bg-transparent text-sm font-medium text-orca-ink-heading outline-none disabled:text-orca-ink-muted"
                    >
                      <option value="">{C.selectProductPlaceholder}</option>
                      {workspace.products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} — {product.partner.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {mergedErrors.productId && (
                    <p
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-orca-status-error"
                    >
                      <AlertCircle
                        className="h-4 w-4 shrink-0"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{mergedErrors.productId}</span>
                    </p>
                  )}

                  {selectedProduct && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orca-border-subtle bg-orca-surface-canvas px-3.5 py-2.5 text-xs text-orca-ink-body">
                      <span>
                        Mitra berizin:{' '}
                        <strong className="text-orca-ink-heading">
                          {selectedProduct.partner.name}
                        </strong>
                        {selectedProduct.minimumInvestmentIdr !== null && (
                          <span className="tabular-nums">
                            {' '}
                            • Min. produk {formatRupiah(selectedProduct.minimumInvestmentIdr)}
                          </span>
                        )}
                      </span>
                      <Link
                        href={`${INVESTMENT_CATALOG_PATH}/${selectedProduct.slug}`}
                        className="font-semibold text-orca-secondary hover:underline"
                      >
                        Lihat Detail Produk
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Bagian 3: Jadwal Kontribusi */}
            <section aria-labelledby="stream-section-3">
              <h2
                id="stream-section-3"
                className="font-heading text-lg font-semibold text-orca-ink-heading"
              >
                {C.section3Title} <span className="text-orca-status-error">*</span>
              </h2>

              <div className="mt-3 space-y-3">
                <div>
                  <label htmlFor="orca-stream-frequency-select" className="sr-only">
                    Frekuensi jadwal kontribusi
                  </label>
                  <div className="flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 transition-colors hover:border-orca-secondary focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25">
                    <select
                      id="orca-stream-frequency-select"
                      disabled={isFormDisabled}
                      value={scheduleFrequency}
                      onChange={(event) => {
                        const nextFreq = event.target.value as InstructionScheduleFrequency;
                        setScheduleFrequency(nextFreq);
                        setUseNextPeriodEffective(false);
                        onClearCutoffWarning();
                        setLocalFieldErrors((prev) => ({
                          ...prev,
                          scheduleFrequency: undefined,
                          effectiveDate: undefined,
                        }));
                        resetIdempotencyKey();
                      }}
                      className="min-h-[48px] w-full flex-1 bg-transparent text-sm font-medium text-orca-ink-heading outline-none disabled:text-orca-ink-muted"
                    >
                      {(rules?.allowedFrequencies ?? ['MONTHLY', 'BIWEEKLY']).map((freq) => (
                        <option key={freq} value={freq}>
                          {ORCA_STREAM_FREQUENCY_LABELS[freq]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Pilihan Periode Efektif (terdekat vs periode berikutnya) */}
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={isFormDisabled}
                    onClick={() => {
                      setUseNextPeriodEffective(false);
                      onClearCutoffWarning();
                      resetIdempotencyKey();
                    }}
                    className={`min-h-[48px] rounded-orca-input border-[1.5px] px-3.5 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                      !useNextPeriodEffective
                        ? 'border-orca-accent bg-[#F0FDFA] text-orca-primary'
                        : 'border-orca-border bg-white text-orca-ink-body hover:border-orca-secondary'
                    }`}
                  >
                    <span className="block font-semibold">Periode Terdekat</span>
                    <span className="mt-0.5 block text-orca-ink-muted tabular-nums">
                      Efektif {formatShortWibDate(activeWindow.effectiveDateIso)}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={isFormDisabled}
                    onClick={() => {
                      setUseNextPeriodEffective(true);
                      onClearCutoffWarning();
                      resetIdempotencyKey();
                    }}
                    className={`min-h-[48px] rounded-orca-input border-[1.5px] px-3.5 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                      useNextPeriodEffective
                        ? 'border-orca-accent bg-[#F0FDFA] text-orca-primary'
                        : 'border-orca-border bg-white text-orca-ink-body hover:border-orca-secondary'
                    }`}
                  >
                    <span className="block font-semibold">Periode Berikutnya</span>
                    <span className="mt-0.5 block text-orca-ink-muted tabular-nums">
                      Efektif {formatShortWibDate(activeWindow.nextPeriodEffectiveDateIso)}
                    </span>
                  </button>
                </div>

                {/* Callout Informasi Tanggal Efektif & Cut-off (atau AF-08) */}
                {cutoffWarning || mergedErrors.effectiveDate ? (
                  <div
                    role="alert"
                    className="flex gap-3 rounded-xl border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
                  >
                    <CalendarClock
                      className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <div className="space-y-2">
                      <p>
                        {cutoffWarning?.message ??
                          mergedErrors.effectiveDate ??
                          formatCutoffExceededMessage(activeWindow.nextPeriodEffectiveDateIso)}
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setUseNextPeriodEffective(true);
                          onClearCutoffWarning();
                          setLocalFieldErrors((prev) => ({ ...prev, effectiveDate: undefined }));
                          resetIdempotencyKey();
                        }}
                        className="min-h-[48px]"
                      >
                        Gunakan Tanggal Efektif Berikutnya
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-3 rounded-xl border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading">
                    <CalendarClock
                      className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <p className="tabular-nums">
                        Tanggal efektif:{' '}
                        <strong className="font-semibold">
                          {formatShortWibDate(selectedEffectiveDateIso)}
                        </strong>
                      </p>
                      <p className="text-orca-ink-body tabular-nums">
                        Batas pengajuan (cut-off): {formatShortWibDate(selectedCutoffDateIso)}
                      </p>
                      {activeWindow.isCurrentPeriodPastCutoff && !useNextPeriodEffective && (
                        <p className="pt-1 text-xs text-orca-ink-muted">
                          Cut-off bulan berjalan telah terlewati; jadwal otomatis mengarah ke
                          tanggal efektif terdekat berikutnya.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Tombol Aksi Bawah Formulir */}
            <div className="space-y-3 pt-2">
              <Button
                type="submit"
                variant="primary"
                disabled={isFormDisabled || !hasProducts || isSalaryMissingForPct}
                className="w-full"
              >
                {C.reviewButton}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isFormDisabled}
                onClick={() => setIsCancelModalOpen(true)}
                className="w-full lg:hidden"
              >
                {C.cancelButton}
              </Button>
            </div>
          </Card>
        </form>

        {/* Kolom Kanan: Ringkasan Instruksi (Sticky di Desktop, Layar Ringkasan di Mobile) */}
        <aside
          ref={summarySectionRef}
          aria-labelledby="stream-summary-heading"
          className={`${
            isMobileReviewOpen ? 'block' : 'hidden lg:block'
          } lg:sticky lg:top-6`}
        >
          <Card className="p-4 sm:p-6">
            <div className="flex items-center gap-2">
              {isMobileReviewOpen && (
                <button
                  type="button"
                  onClick={() => setIsMobileReviewOpen(false)}
                  aria-label="Kembali ke formulir"
                  className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-orca-btn text-orca-primary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 lg:hidden"
                >
                  <ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </button>
              )}
              <h2
                id="stream-summary-heading"
                className="font-heading text-lg font-semibold text-orca-ink-heading"
              >
                {C.summaryTitle}
              </h2>
            </div>

            <dl className="mt-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-3">
                <dt className="text-orca-ink-muted">Metode</dt>
                <dd className="text-right font-semibold text-orca-ink-heading">
                  {ORCA_STREAM_CONTRIBUTION_LABELS[contributionType]}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-3">
                <dt className="text-orca-ink-muted">Nilai</dt>
                <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
                  {summaryValueDisplay}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-3">
                <dt className="text-orca-ink-muted">Produk</dt>
                <dd className="text-right font-semibold text-orca-ink-heading">
                  {selectedProduct?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-3">
                <dt className="text-orca-ink-muted">Frekuensi</dt>
                <dd className="text-right font-semibold text-orca-ink-heading">
                  {ORCA_STREAM_FREQUENCY_LABELS[scheduleFrequency]}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-3">
                <dt className="text-orca-ink-muted">Tanggal efektif</dt>
                <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
                  {cutoffWarning ? '—' : formatShortWibDate(selectedEffectiveDateIso)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-orca-border-subtle py-3">
                <dt className="text-orca-ink-muted">Cut-off</dt>
                <dd className="text-right font-semibold text-orca-ink-heading tabular-nums">
                  {formatShortWibDate(selectedCutoffDateIso)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex gap-2 rounded-xl bg-orca-status-info-bg p-3 text-xs leading-5 text-orca-ink-body">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-info"
                strokeWidth={2}
                aria-hidden="true"
              />
              <p>{C.roleSeparationNote}</p>
            </div>

            <div className="mt-4 space-y-3">
              <Button
                type="button"
                variant="primary"
                disabled={isFormDisabled || !hasProducts || isSalaryMissingForPct}
                isLoading={isSubmitting}
                loadingText={C.savingButton}
                onClick={() => void handleConfirmSave()}
                className="w-full"
              >
                {C.confirmSaveButton}
              </Button>

              {isSubmitting && (
                <p className="text-center text-xs text-orca-ink-muted">
                  {C.ef05SubmittingHint}
                </p>
              )}

              {isMobileReviewOpen && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isSubmitting}
                  onClick={() => setIsMobileReviewOpen(false)}
                  className="w-full lg:hidden"
                >
                  {C.editSettingButton}
                </Button>
              )}

              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting || isFormDisabled}
                onClick={() => setIsCancelModalOpen(true)}
                className="w-full"
              >
                {C.cancelButton}
              </Button>
            </div>
          </Card>
        </aside>
      </div>

      {/* Modal AF-09: Konfirmasi Batal Sebelum Konfirmasi */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title={C.af09ModalTitle}
        description={C.af09ModalBody}
        confirmText={C.af09ConfirmButton}
        cancelText={C.af09StayButton}
        onConfirm={handleConfirmCancelReset}
        isDestructive
      />

      {/* Modal AF-04: Persetujuan Dicabut / Kedaluwarsa Saat Simpan */}
      <Modal
        isOpen={modalState === 'af04'}
        onClose={onCloseModal}
        title={C.af04ModalTitle}
        description={C.af04ModalBody}
        cancelText="Tutup"
        icon={
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
            <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </div>
        }
      >
        <div className="pt-2">
          <Link
            href={PROGRAM_CONSENT_PATH}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40"
          >
            {C.af03Button}
          </Link>
        </div>
      </Modal>

      {/* Modal EF-03: Aturan Program atau Produk Berubah Saat Simpan */}
      <Modal
        isOpen={modalState === 'ef03'}
        onClose={onCloseModal}
        title={C.ef03ModalTitle}
        description={C.ef03ModalBody}
        confirmText={C.ef03ActionButton}
        cancelText="Tutup"
        onConfirm={() => {
          onCloseModal();
          void onReloadWorkspace();
        }}
        icon={
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
            <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </div>
        }
      />
    </div>
  );
}
