'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Modal } from '@/shared/components/ui/modal';
import { formatRupiah } from '@/shared/lib/format';
import {
  CONTRIBUTION_AMOUNT_PRESETS,
  CONTRIBUTION_PERCENTAGE_PRESETS_BPS,
  formatContributionDisplay,
  PROGRAM_CONSENT_COPY as C,
  PROGRAM_CONSENT_FREQUENCY_LABELS,
  PROGRAM_CONSENT_FREQUENCY_SHORT_LABELS,
} from '../constants/program-consent';
import { formatBpsToPercent, INVESTMENT_CATALOG_PATH } from '../constants/rdpu-catalog';
import {
  submitProgramConsentSchema,
  toProgramConsentFieldErrors,
  updateProgramConsentSchema,
} from '../schemas/program-consent-schema';
import type {
  ContributionFrequency,
  ContributionType,
  EmployeeProgramEligibility,
  ProgramConsentFieldErrors,
  ProgramConsentRecord,
  ProgramTermSummary,
} from '../types/program-consent';
import type { RdpuProductSummary } from '../types/rdpu-catalog';
import {
  ProgramConsentAlertBanner,
  type ProgramConsentBannerTone,
} from './program-consent-status-screen';

export interface ProgramConsentFormPayload {
  activeConsentId?: string;
  productId: string;
  contributionType: ContributionType;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
  frequency: ContributionFrequency;
  programTermId: string;
  termsVersion: string;
  idempotencyKey: string;
  agreeTermsAndRisk: true;
  agreePayrollDeduction: true;
  agreePersonalDecision: true;
}

interface ProgramConsentFormProps {
  mode: 'initial' | 'update';
  eligibility: EmployeeProgramEligibility;
  products: RdpuProductSummary[];
  initialProductId: string | null;
  activeTerm: ProgramTermSummary;
  existingConsent?: ProgramConsentRecord | null;
  banner?: { tone: ProgramConsentBannerTone; message: string; canRetry?: boolean } | null;
  serverFieldErrors?: ProgramConsentFieldErrors;
  isSubmitting: boolean;
  onConfirmSubmit: (payload: ProgramConsentFormPayload) => Promise<void>;
  onCancelExit: (cancelledFromConfirm: boolean) => void;
  onClearBanner: () => void;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `consent-${crypto.randomUUID()}`;
  }
  return `consent-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function parseRupiahDigits(raw: string): number | null {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function parsePercentageToBps(raw: string): number | null {
  const normalized = raw.replace(',', '.').replace(/[^0-9.]/g, '');
  if (!normalized) return null;
  const parsed = Number.parseFloat(normalized);
  if (Number.isNaN(parsed)) return null;
  return Math.round(parsed * 100);
}

function formatBpsInputValue(bps: number | null): string {
  if (bps === null) return '';
  const value = bps / 100;
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace('.', ',');
}

function SummaryRow({
  label,
  value,
  isTabular = false,
}: {
  label: string;
  value: React.ReactNode;
  isTabular?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4 border-t border-orca-border-subtle py-2.5 text-sm first:border-t-0 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-orca-ink-muted">{label}</dt>
      <dd
        className={`text-right font-medium text-orca-ink-heading ${isTabular ? 'tabular-nums' : ''}`}
      >
        {value}
      </dd>
    </div>
  );
}

function Stepper({ step }: { step: 1 | 2 }) {
  return (
    <div className="mt-4" aria-label={`Langkah ${step} dari 2`}>
      <p className="text-xs font-semibold text-orca-ink-muted">
        {step === 1 ? C.step1Label : C.step2Label}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <span className="h-1.5 rounded-full bg-orca-accent" />
        <span
          className={`h-1.5 rounded-full transition-colors ${
            step === 2 ? 'bg-orca-accent' : 'bg-orca-border-subtle'
          }`}
        />
      </div>
    </div>
  );
}

/**
 * Formulir Persetujuan Eksplisit Program Investasi 2 Langkah (Tinjau -> Konfirmasi)
 * selaras wf16 & mo16. Seluruh checkbox persetujuan selalu diawali `false` (tidak pernah pre-checked).
 */
export function ProgramConsentForm({
  mode,
  eligibility,
  products,
  initialProductId,
  activeTerm,
  existingConsent,
  banner,
  serverFieldErrors,
  isSubmitting,
  onConfirmSubmit,
  onCancelExit,
  onClearBanner,
}: ProgramConsentFormProps) {
  const defaultProductId =
    existingConsent?.productId ?? initialProductId ?? products[0]?.id ?? '';
  const defaultType: ContributionType =
    existingConsent?.contributionType ?? activeTerm.defaultContributionType;
  const defaultAmount =
    existingConsent?.contributionAmountIdr ?? activeTerm.defaultAmountIdr ?? 500_000;
  const defaultPercentBps =
    existingConsent?.contributionPercentageBps ?? activeTerm.defaultPercentageBps ?? 500;
  const defaultFrequency: ContributionFrequency =
    existingConsent?.frequency ?? activeTerm.defaultFrequency;

  const [step, setStep] = React.useState<1 | 2>(1);
  const [productId, setProductId] = React.useState<string>(defaultProductId);
  const [contributionType, setContributionType] = React.useState<ContributionType>(defaultType);
  const [amountInput, setAmountInput] = React.useState<string>(
    defaultAmount ? defaultAmount.toLocaleString('id-ID') : ''
  );
  const [percentInput, setPercentInput] = React.useState<string>(
    formatBpsInputValue(defaultPercentBps)
  );
  const [frequency, setFrequency] = React.useState<ContributionFrequency>(defaultFrequency);

  // Seluruh checkbox persetujuan eksplisit WAJIB default false (tidak boleh terpilih otomatis).
  const [agreeTermsAndRisk, setAgreeTermsAndRisk] = React.useState(false);
  const [agreePayrollDeduction, setAgreePayrollDeduction] = React.useState(false);
  const [agreePersonalDecision, setAgreePersonalDecision] = React.useState(false);

  const [isTermsExpanded, setIsTermsExpanded] = React.useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<ProgramConsentFieldErrors>({});
  const [duplicateSubmitNotice, setDuplicateSubmitNotice] = React.useState(false);

  const idempotencyKeyRef = React.useRef<string>(generateIdempotencyKey());
  const lastTermVersionRef = React.useRef<string>(activeTerm.version);
  const firstCheckboxRef = React.useRef<HTMLInputElement>(null);

  // AF-06: Jika versi ketentuan berubah dari server, reset langkah ke 1 & reset checkbox agar karyawan meninjau ulang.
  React.useEffect(() => {
    if (lastTermVersionRef.current !== activeTerm.version) {
      lastTermVersionRef.current = activeTerm.version;
      setStep(1);
      setAgreeTermsAndRisk(false);
      setAgreePayrollDeduction(false);
      setAgreePersonalDecision(false);
      setIsTermsExpanded(true);
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
  }, [activeTerm.version]);

  // Sinkronkan error field dari server bila ada
  React.useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
      setFieldErrors(serverFieldErrors);
      setStep(1);
    }
  }, [serverFieldErrors]);

  const selectedProduct = React.useMemo(
    () => products.find((item) => item.id === productId) ?? null,
    [products, productId]
  );

  const parsedAmountIdr =
    contributionType === 'fixed_amount' ? parseRupiahDigits(amountInput) : null;
  const parsedPercentageBps =
    contributionType === 'percentage' ? parsePercentageToBps(percentInput) : null;

  const allCheckboxesChecked =
    agreeTermsAndRisk && agreePayrollDeduction && agreePersonalDecision;
  const anyCheckboxChecked =
    agreeTermsAndRisk || agreePayrollDeduction || agreePersonalDecision;

  const payrollProcessorText = `${eligibility.companyName} (payroll)`;
  const investmentProcessorText =
    selectedProduct?.partner.name ?? activeTerm.investmentProcessorName;
  const contributionPreview = formatContributionDisplay(
    contributionType,
    parsedAmountIdr,
    parsedPercentageBps
  );

  const clearFieldError = (key: keyof ProgramConsentFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const buildPayloadCandidate = () => ({
    ...(mode === 'update' && existingConsent ? { activeConsentId: existingConsent.id } : {}),
    productId,
    contributionType,
    contributionAmountIdr: parsedAmountIdr,
    contributionPercentageBps: parsedPercentageBps,
    frequency,
    programTermId: activeTerm.id,
    termsVersion: activeTerm.version,
    idempotencyKey: idempotencyKeyRef.current,
    agreeTermsAndRisk,
    agreePayrollDeduction,
    agreePersonalDecision,
  });

  const handleProceedToStep2 = () => {
    onClearBanner();
    const candidate = buildPayloadCandidate();
    const schema =
      mode === 'update' ? updateProgramConsentSchema : submitProgramConsentSchema;
    const parsed = schema.safeParse(candidate);

    if (!parsed.success) {
      const nextErrors = toProgramConsentFieldErrors(parsed.error);
      setFieldErrors(nextErrors);
      if (
        nextErrors.agreeTermsAndRisk ||
        nextErrors.agreePayrollDeduction ||
        nextErrors.agreePersonalDecision
      ) {
        firstCheckboxRef.current?.focus();
      }
      return;
    }

    // Validasi minimum investasi produk RDPU terpilih sebelum lanjut ke konfirmasi
    if (
      contributionType === 'fixed_amount' &&
      selectedProduct?.minimumInvestmentIdr !== null &&
      selectedProduct?.minimumInvestmentIdr !== undefined &&
      (parsedAmountIdr ?? 0) < selectedProduct.minimumInvestmentIdr
    ) {
      setFieldErrors({
        contributionAmountIdr: `Nominal minimal untuk ${selectedProduct.name} adalah ${formatRupiah(selectedProduct.minimumInvestmentIdr)}.`,
      });
      return;
    }

    setFieldErrors({});
    setDuplicateSubmitNotice(false);
    idempotencyKeyRef.current = generateIdempotencyKey();
    setStep(2);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleConfirm = async () => {
    if (isSubmitting) {
      setDuplicateSubmitNotice(true);
      return;
    }

    const candidate = buildPayloadCandidate();
    const schema =
      mode === 'update' ? updateProgramConsentSchema : submitProgramConsentSchema;
    const parsed = schema.safeParse(candidate);

    if (!parsed.success) {
      setFieldErrors(toProgramConsentFieldErrors(parsed.error));
      setStep(1);
      return;
    }

    setDuplicateSubmitNotice(false);
    await onConfirmSubmit({
      ...(mode === 'update' && existingConsent ? { activeConsentId: existingConsent.id } : {}),
      productId: parsed.data.productId,
      contributionType: parsed.data.contributionType,
      contributionAmountIdr: parsed.data.contributionAmountIdr ?? null,
      contributionPercentageBps: parsed.data.contributionPercentageBps ?? null,
      frequency: parsed.data.frequency,
      programTermId: parsed.data.programTermId,
      termsVersion: parsed.data.termsVersion,
      idempotencyKey: idempotencyKeyRef.current,
      agreeTermsAndRisk: true,
      agreePayrollDeduction: true,
      agreePersonalDecision: true,
    });
  };

  const handleCancelClick = () => {
    if (anyCheckboxChecked || step === 2) {
      setIsCancelModalOpen(true);
      return;
    }
    onCancelExit(false);
  };

  const handleConfirmCancel = () => {
    setIsCancelModalOpen(false);
    setStep(1);
    setAgreeTermsAndRisk(false);
    setAgreePayrollDeduction(false);
    setAgreePersonalDecision(false);
    setFieldErrors({});
    onCancelExit(true);
  };

  const termBullets = activeTerm.fullContent
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div>
      <header>
        <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
          {step === 2
            ? C.confirmTitle
            : mode === 'update'
              ? C.updatePageTitle
              : C.pageTitle}
        </h1>
        <p className="mt-1 text-sm text-orca-ink-body">
          {step === 2
            ? C.confirmSubtitle
            : mode === 'update'
              ? C.updatePageSubtitle
              : C.pageSubtitle}
        </p>
      </header>

      {banner && (
        <ProgramConsentAlertBanner
          tone={banner.tone}
          message={banner.message}
          onRetry={banner.canRetry ? () => void handleConfirm() : undefined}
          isRetrying={isSubmitting}
        />
      )}

      <Stepper step={step} />

      {step === 1 ? (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            {/* Kolom Kiri: Pengaturan Program + Risiko */}
            <div className="grid gap-4">
              <Card className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
                    Informasi Program &amp; Kontribusi
                  </h2>
                  <Badge variant="info" size="sm">
                    Versi {activeTerm.version}
                  </Badge>
                </div>

                {/* 1. Pilihan Produk RDPU */}
                <div>
                  <label
                    htmlFor="consent-product-select"
                    className="mb-1.5 block text-sm font-medium text-orca-ink-heading"
                  >
                    Produk Reksa Dana Pasar Uang (RDPU)
                  </label>
                  <select
                    id="consent-product-select"
                    value={productId}
                    onChange={(event) => {
                      setProductId(event.target.value);
                      clearFieldError('productId');
                      clearFieldError('contributionAmountIdr');
                    }}
                    className={`min-h-[48px] w-full rounded-orca-input border-[1.5px] bg-white px-3.5 text-sm font-medium text-orca-ink-heading transition-colors focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                      fieldErrors.productId ? 'border-orca-status-error' : 'border-orca-border'
                    }`}
                  >
                    <option value="">Pilih produk RDPU...</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} ({product.productCode})
                      </option>
                    ))}
                  </select>
                  {fieldErrors.productId && (
                    <p
                      role="alert"
                      className="mt-1.5 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{fieldErrors.productId}</span>
                    </p>
                  )}
                  {selectedProduct && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-orca-surface-canvas px-3 py-2 text-xs text-orca-ink-muted">
                      <span className="tabular-nums">
                        Min. investasi:{' '}
                        <strong className="font-semibold text-orca-ink-heading">
                          {selectedProduct.minimumInvestmentIdr !== null
                            ? formatRupiah(selectedProduct.minimumInvestmentIdr)
                            : 'Tidak tersedia'}
                        </strong>
                      </span>
                      <Link
                        href={`${INVESTMENT_CATALOG_PATH}/${selectedProduct.slug}`}
                        className="font-semibold text-orca-secondary underline-offset-2 hover:underline"
                      >
                        Lihat detail produk
                      </Link>
                    </div>
                  )}
                </div>

                {/* 2. Tipe & Nominal/Persentase Kontribusi Berkala */}
                <div className="space-y-3 border-t border-orca-border-subtle pt-4">
                  <span className="block text-sm font-medium text-orca-ink-heading">
                    Metode Kontribusi per Siklus Payroll
                  </span>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Metode kontribusi">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={contributionType === 'fixed_amount'}
                      onClick={() => {
                        setContributionType('fixed_amount');
                        clearFieldError('contributionPercentageBps');
                        clearFieldError('contributionAmountIdr');
                      }}
                      className={`min-h-[48px] rounded-orca-btn border-[1.5px] px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                        contributionType === 'fixed_amount'
                          ? 'border-orca-primary bg-orca-primary text-white'
                          : 'border-orca-border bg-white text-orca-primary hover:border-orca-secondary'
                      }`}
                    >
                      Nominal (Rp)
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={contributionType === 'percentage'}
                      onClick={() => {
                        setContributionType('percentage');
                        clearFieldError('contributionAmountIdr');
                        clearFieldError('contributionPercentageBps');
                      }}
                      className={`min-h-[48px] rounded-orca-btn border-[1.5px] px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                        contributionType === 'percentage'
                          ? 'border-orca-primary bg-orca-primary text-white'
                          : 'border-orca-border bg-white text-orca-primary hover:border-orca-secondary'
                      }`}
                    >
                      Persentase (%)
                    </button>
                  </div>

                  {contributionType === 'fixed_amount' ? (
                    <div>
                      <label
                        htmlFor="consent-amount-input"
                        className="mb-1.5 block text-xs font-medium text-orca-ink-muted"
                      >
                        Nominal Kontribusi Berkala (Rupiah)
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-orca-ink-muted">
                          Rp
                        </span>
                        <input
                          id="consent-amount-input"
                          type="text"
                          inputMode="numeric"
                          value={amountInput}
                          onChange={(event) => {
                            const digits = parseRupiahDigits(event.target.value);
                            setAmountInput(digits !== null ? digits.toLocaleString('id-ID') : '');
                            clearFieldError('contributionAmountIdr');
                          }}
                          placeholder="500.000"
                          className={`min-h-[48px] w-full rounded-orca-input border-[1.5px] bg-white pl-11 pr-4 text-base font-semibold text-orca-ink-heading tabular-nums transition-colors focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                            fieldErrors.contributionAmountIdr
                              ? 'border-orca-status-error'
                              : 'border-orca-border'
                          }`}
                        />
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {CONTRIBUTION_AMOUNT_PRESETS.map((preset) => {
                          const isSelected = parsedAmountIdr === preset;
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setAmountInput(preset.toLocaleString('id-ID'));
                                clearFieldError('contributionAmountIdr');
                              }}
                              className={`min-h-[48px] rounded-orca-input border px-2 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                                isSelected
                                  ? 'border-orca-accent bg-orca-accent/15 text-orca-primary'
                                  : 'border-orca-border bg-white text-orca-ink-body hover:border-orca-secondary'
                              }`}
                            >
                              {formatRupiah(preset)}
                            </button>
                          );
                        })}
                      </div>
                      {fieldErrors.contributionAmountIdr && (
                        <p
                          role="alert"
                          className="mt-1.5 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
                        >
                          <AlertCircle
                            className="h-4 w-4 shrink-0"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          <span>{fieldErrors.contributionAmountIdr}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="consent-percent-input"
                        className="mb-1.5 block text-xs font-medium text-orca-ink-muted"
                      >
                        Persentase dari Gaji per Siklus Payroll (0,50% – 50,00%)
                      </label>
                      <div className="relative">
                        <input
                          id="consent-percent-input"
                          type="text"
                          inputMode="decimal"
                          value={percentInput}
                          onChange={(event) => {
                            setPercentInput(event.target.value);
                            clearFieldError('contributionPercentageBps');
                          }}
                          placeholder="5"
                          className={`min-h-[48px] w-full rounded-orca-input border-[1.5px] bg-white pl-4 pr-11 text-base font-semibold text-orca-ink-heading tabular-nums transition-colors focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                            fieldErrors.contributionPercentageBps
                              ? 'border-orca-status-error'
                              : 'border-orca-border'
                          }`}
                        />
                        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-orca-ink-muted">
                          %
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-4 gap-2">
                        {CONTRIBUTION_PERCENTAGE_PRESETS_BPS.map((bps) => {
                          const isSelected = parsedPercentageBps === bps;
                          return (
                            <button
                              key={bps}
                              type="button"
                              onClick={() => {
                                setPercentInput(formatBpsInputValue(bps));
                                clearFieldError('contributionPercentageBps');
                              }}
                              className={`min-h-[48px] rounded-orca-input border px-2 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                                isSelected
                                  ? 'border-orca-accent bg-orca-accent/15 text-orca-primary'
                                  : 'border-orca-border bg-white text-orca-ink-body hover:border-orca-secondary'
                              }`}
                            >
                              {formatBpsToPercent(bps)}
                            </button>
                          );
                        })}
                      </div>
                      {fieldErrors.contributionPercentageBps && (
                        <p
                          role="alert"
                          className="mt-1.5 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
                        >
                          <AlertCircle
                            className="h-4 w-4 shrink-0"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          <span>{fieldErrors.contributionPercentageBps}</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* 3. Frekuensi Siklus Payroll */}
                <div className="space-y-2 border-t border-orca-border-subtle pt-4">
                  <span className="block text-sm font-medium text-orca-ink-heading">
                    Frekuensi Pemotongan Payroll
                  </span>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Frekuensi">
                    {(['monthly', 'biweekly'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={frequency === option}
                        onClick={() => {
                          setFrequency(option);
                          clearFieldError('frequency');
                        }}
                        className={`min-h-[48px] rounded-orca-btn border-[1.5px] px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
                          frequency === option
                            ? 'border-orca-primary bg-orca-primary text-white'
                            : 'border-orca-border bg-white text-orca-primary hover:border-orca-secondary'
                        }`}
                      >
                        {PROGRAM_CONSENT_FREQUENCY_SHORT_LABELS[option]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Ringkasan Pihak Pemroses */}
                <dl className="border-t border-orca-border-subtle pt-3">
                  <SummaryRow label="Perusahaan (Payroll)" value={payrollProcessorText} />
                  <SummaryRow label="Mitra Investasi" value={investmentProcessorText} />
                  <SummaryRow
                    label="Ketentuan"
                    value={`Versi ${activeTerm.version}`}
                    isTabular
                  />
                </dl>
              </Card>

              {/* Kartu Risiko sesuai wf16 & mo16 */}
              <Card>
                <div className="flex items-center gap-2">
                  <ShieldAlert
                    className="h-5 w-5 text-orca-status-warning"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
                    Risiko
                  </h2>
                </div>
                <p className="mt-2 text-sm leading-6 text-orca-ink-body">
                  {activeTerm.riskDisclosureText}
                </p>
              </Card>
            </div>

            {/* Kolom Kanan: Ketentuan + Checkbox Persetujuan Eksplisit + Catatan Mandiri */}
            <div className="grid gap-4">
              <Card>
                <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
                  Ketentuan (Versi {activeTerm.version})
                </h2>
                <p className="mt-2 text-sm leading-6 text-orca-ink-body">
                  {activeTerm.summaryText}
                </p>

                {isTermsExpanded && (
                  <ul className="mt-3 list-disc space-y-1.5 rounded-xl bg-orca-surface-canvas p-4 pl-8 text-sm leading-6 text-orca-ink-body">
                    {termBullets.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  aria-expanded={isTermsExpanded}
                  onClick={() => setIsTermsExpanded((prev) => !prev)}
                  rightIcon={
                    isTermsExpanded ? (
                      <ChevronUp className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    )
                  }
                  className="mt-4 w-full"
                >
                  {isTermsExpanded ? C.hideMoreLabel : C.readMoreLabel}
                </Button>
              </Card>

              {/* 3 Checkbox Persetujuan Eksplisit (default false, wajib semua true) */}
              <div className="space-y-3" role="group" aria-label="Pernyataan persetujuan eksplisit">
                <p className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
                  Persetujuan Eksplisit (Wajib Dicentang Seluruhnya)
                </p>

                {/* Checkbox 1 */}
                <div>
                  <label
                    className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-input border-[1.5px] bg-white p-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
                      fieldErrors.agreeTermsAndRisk
                        ? 'border-orca-status-error'
                        : agreeTermsAndRisk
                          ? 'border-orca-accent bg-orca-accent/5'
                          : 'border-orca-border'
                    }`}
                  >
                    <input
                      ref={firstCheckboxRef}
                      id="agree-terms-risk"
                      type="checkbox"
                      checked={agreeTermsAndRisk}
                      onChange={(event) => {
                        setAgreeTermsAndRisk(event.target.checked);
                        clearFieldError('agreeTermsAndRisk');
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[#0B192C]"
                    />
                    <span className="text-sm leading-5 text-orca-ink-heading">
                      {C.checkboxTermsLabel}
                    </span>
                  </label>
                  {fieldErrors.agreeTermsAndRisk && (
                    <p
                      role="alert"
                      className="mt-1.5 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{fieldErrors.agreeTermsAndRisk}</span>
                    </p>
                  )}
                </div>

                {/* Checkbox 2 */}
                <div>
                  <label
                    className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-input border-[1.5px] bg-white p-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
                      fieldErrors.agreePayrollDeduction
                        ? 'border-orca-status-error'
                        : agreePayrollDeduction
                          ? 'border-orca-accent bg-orca-accent/5'
                          : 'border-orca-border'
                    }`}
                  >
                    <input
                      id="agree-payroll-deduction"
                      type="checkbox"
                      checked={agreePayrollDeduction}
                      onChange={(event) => {
                        setAgreePayrollDeduction(event.target.checked);
                        clearFieldError('agreePayrollDeduction');
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[#0B192C]"
                    />
                    <span className="text-sm leading-5 text-orca-ink-heading">
                      {C.checkboxPayrollLabel}
                    </span>
                  </label>
                  {fieldErrors.agreePayrollDeduction && (
                    <p
                      role="alert"
                      className="mt-1.5 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{fieldErrors.agreePayrollDeduction}</span>
                    </p>
                  )}
                </div>

                {/* Checkbox 3 */}
                <div>
                  <label
                    className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-input border-[1.5px] bg-white p-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
                      fieldErrors.agreePersonalDecision
                        ? 'border-orca-status-error'
                        : agreePersonalDecision
                          ? 'border-orca-accent bg-orca-accent/5'
                          : 'border-orca-border'
                    }`}
                  >
                    <input
                      id="agree-personal-decision"
                      type="checkbox"
                      checked={agreePersonalDecision}
                      onChange={(event) => {
                        setAgreePersonalDecision(event.target.checked);
                        clearFieldError('agreePersonalDecision');
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[#0B192C]"
                    />
                    <span className="text-sm leading-5 text-orca-ink-heading">
                      {C.checkboxPersonalLabel}
                    </span>
                  </label>
                  {fieldErrors.agreePersonalDecision && (
                    <p
                      role="alert"
                      className="mt-1.5 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{fieldErrors.agreePersonalDecision}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Info Box sesuai wf16 & mo16 */}
              <div className="space-y-2 rounded-xl bg-orca-status-info-bg p-3.5 text-xs leading-5 text-orca-status-info">
                <p className="flex items-start gap-2 font-medium">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{C.selfOnlyNotice}</span>
                </p>
                <p className="pl-6 text-orca-ink-body">{C.noDeductionNotice}</p>
              </div>
            </div>
          </div>

          {/* Tombol Aksi Langkah 1 */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant="primary"
              aria-disabled={!allCheckboxesChecked}
              onClick={handleProceedToStep2}
              className={`w-full ${
                !allCheckboxesChecked
                  ? 'bg-orca-border text-orca-ink-muted hover:bg-orca-border'
                  : ''
              }`}
            >
              {C.continueButtonText}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleCancelClick}
              className="w-full"
            >
              {C.cancelButtonText}
            </Button>
          </div>
        </div>
      ) : (
        /* Langkah 2: Konfirmasi Persetujuan sesuai wf16 & mo16 */
        <div className="mt-6 space-y-6">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
                Ringkasan Persetujuan
              </h2>
              <Badge variant="info" size="sm">
                Versi {activeTerm.version}
              </Badge>
            </div>

            <dl className="mt-4">
              <SummaryRow
                label="Produk RDPU"
                value={selectedProduct ? `${selectedProduct.name} (${selectedProduct.productCode})` : '-'}
              />
              <SummaryRow
                label={contributionType === 'fixed_amount' ? 'Nominal Kontribusi' : 'Persentase Kontribusi'}
                value={contributionPreview}
                isTabular
              />
              <SummaryRow
                label="Frekuensi"
                value={PROGRAM_CONSENT_FREQUENCY_LABELS[frequency]}
              />
              <SummaryRow
                label="Ketentuan"
                value={`Versi ${activeTerm.version}`}
                isTabular
              />
              <SummaryRow
                label="Pemroses"
                value={`${payrollProcessorText} dan ${investmentProcessorText}`}
              />
            </dl>

            <div className="mt-4 rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
                Pernyataan yang Anda Setujui
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-5 text-orca-ink-body">
                <li className="flex items-start gap-2">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-success"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{C.checkboxTermsLabel}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-success"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{C.checkboxPayrollLabel}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-success"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{C.checkboxPersonalLabel}</span>
                </li>
              </ul>
            </div>

            <p className="mt-3 text-xs text-orca-ink-muted">{C.timestampNotice}</p>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant="primary"
              onClick={() => void handleConfirm()}
              isLoading={isSubmitting}
              loadingText={C.savingButtonText}
              disabled={isSubmitting}
              className="w-full"
            >
              {C.confirmButtonText}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => {
                onClearBanner();
                setStep(1);
              }}
              leftIcon={<ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
              className="w-full"
            >
              {C.backButtonText}
            </Button>
          </div>

          {(isSubmitting || duplicateSubmitNotice) && (
            <p role="status" className="text-sm text-orca-status-info">
              {C.ef04Status}
            </p>
          )}
        </div>
      )}

      {/* Modal Konfirmasi Batal (AF-05) */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title={C.af05ModalTitle}
        description={C.af05ModalBody}
        cancelText={C.af05StayButton}
        confirmText={C.af05LeaveButton}
        onConfirm={handleConfirmCancel}
        isDestructive
      />
    </div>
  );
}
