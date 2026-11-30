'use client';

import * as React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  Info,
} from 'lucide-react';
import { Button, Card } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import {
  formatGoalTargetDate,
  formatThousandId,
  getTodayWibDateString,
  GOAL_CATEGORY_OPTIONS,
  GOAL_SIMULATION_FREQUENCY_LABELS,
  ORCA_GOALS_COPY as C,
  ORCA_GOALS_MAX_NAME_LENGTH,
  ORCA_GOALS_MAX_NOTES_LENGTH,
  parseCalendarDateUtc,
  parseRupiahDigits,
} from '../constants/orca-goals';
import {
  createFinancialGoalSchema,
  toGoalFieldErrors,
  updateFinancialGoalSchema,
} from '../schemas/orca-goals-schema';
import type {
  GoalCategory,
  GoalFieldErrors,
  GoalSimulationFrequency,
} from '../types/orca-goals';
import { computeGoalDepositSimulation } from '../utils/orca-goals-calculator';

export interface GoalFormValues {
  goalId: string | null;
  name: string;
  category: GoalCategory;
  targetAmountDigits: string;
  targetDate: string;
  manualCurrentAmountDigits: string;
  notes: string;
  simulationFrequency: GoalSimulationFrequency;
}

export const EMPTY_GOAL_FORM_VALUES: GoalFormValues = {
  goalId: null,
  name: '',
  category: 'EMERGENCY_FUND',
  targetAmountDigits: '',
  targetDate: '',
  manualCurrentAmountDigits: '',
  notes: '',
  simulationFrequency: 'MONTHLY',
};

interface OrcaGoalsFormProps {
  values: GoalFormValues;
  fieldErrors: GoalFieldErrors;
  submitError: string | null;
  isSubmitting: boolean;
  activeMonthlyContributionIdr: number;
  existingPortfolioShareIdr?: number;
  onChange: (next: GoalFormValues) => void;
  onFieldErrorsChange: (next: GoalFieldErrors) => void;
  onSubmit: (payload: {
    goalId: string | null;
    name: string;
    category: GoalCategory;
    targetAmountIdr: number;
    targetDate: string;
    manualCurrentAmountIdr: number | null;
    notes: string | null;
    simulationFrequency: GoalSimulationFrequency;
  }) => void;
  onCancel: () => void;
}

export function OrcaGoalsForm({
  values,
  fieldErrors,
  submitError,
  isSubmitting,
  activeMonthlyContributionIdr,
  existingPortfolioShareIdr = 0,
  onChange,
  onFieldErrorsChange,
  onSubmit,
  onCancel,
}: OrcaGoalsFormProps) {
  const isEditing = values.goalId !== null;
  const todayWib = React.useMemo(() => getTodayWibDateString(), []);

  const targetAmountIdr = parseRupiahDigits(values.targetAmountDigits);
  const manualAmountIdr = parseRupiahDigits(values.manualCurrentAmountDigits);

  // Pratinjau live simulasi rekomendasi setoran berkala (linear tanpa asumsi return)
  const liveSimulation = React.useMemo(() => {
    if (targetAmountIdr <= 0 || !parseCalendarDateUtc(values.targetDate)) {
      return null;
    }
    return computeGoalDepositSimulation({
      targetAmountIdr,
      currentTrackedAmountIdr: manualAmountIdr + existingPortfolioShareIdr,
      targetDate: values.targetDate,
      referenceDate: todayWib,
      activeMonthlyContributionIdr,
    });
  }, [
    targetAmountIdr,
    manualAmountIdr,
    existingPortfolioShareIdr,
    values.targetDate,
    todayWib,
    activeMonthlyContributionIdr,
  ]);

  function clearFieldError(field: keyof GoalFieldErrors) {
    if (fieldErrors[field]) {
      const next = { ...fieldErrors };
      delete next[field];
      onFieldErrorsChange(next);
    }
  }

  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      name: values.name.trim(),
      category: values.category,
      targetAmountIdr,
      targetDate: values.targetDate.trim(),
      manualCurrentAmountIdr:
        values.manualCurrentAmountDigits.trim() !== '' ? manualAmountIdr : null,
      notes: values.notes.trim() ? values.notes.trim() : null,
      simulationFrequency: values.simulationFrequency,
    };

    const parsed = isEditing
      ? updateFinancialGoalSchema.safeParse({
          goalId: values.goalId,
          ...payload,
        })
      : createFinancialGoalSchema.safeParse(payload);

    if (!parsed.success) {
      onFieldErrorsChange(toGoalFieldErrors(parsed.error));
      return;
    }

    onFieldErrorsChange({});
    onSubmit({
      goalId: values.goalId,
      ...payload,
    });
  }

  const inputWrapperBase =
    'flex min-h-[48px] items-center gap-2 rounded-orca-input border-[1.5px] bg-white px-4 transition-all focus-within:ring-4 focus-within:ring-orca-accent/25';

  return (
    <Card className="p-4 lg:p-6">
      <div className="mb-4 flex items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          leftIcon={<ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          onClick={onCancel}
          className="w-auto lg:hidden"
        >
          {C.backButton}
        </Button>
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {isEditing ? C.formTitleEdit : C.formTitleCreate}
        </h2>
      </div>

      <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
        {/* Baris 1: Nama, Target Nominal, Target Waktu (sesuai grid 3 kolom wf21 & mo21) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Nama tujuan */}
          <div>
            <label
              htmlFor="goal-name"
              className="mb-1 block text-sm font-semibold text-orca-ink-heading"
            >
              Nama tujuan <span className="text-orca-status-error">*</span>
            </label>
            <div
              className={`${inputWrapperBase} ${
                fieldErrors.name
                  ? 'border-orca-status-error focus-within:border-orca-status-error'
                  : 'border-orca-border focus-within:border-orca-accent'
              }`}
            >
              <input
                id="goal-name"
                type="text"
                maxLength={ORCA_GOALS_MAX_NAME_LENGTH}
                placeholder="Contoh: Dana Darurat"
                value={values.name}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'goal-name-error' : 'goal-name-hint'}
                onChange={(e) => {
                  onChange({ ...values, name: e.target.value });
                  clearFieldError('name');
                }}
                className="min-h-[44px] min-w-0 flex-1 bg-transparent text-sm text-orca-ink-heading outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed disabled:text-orca-ink-muted"
              />
            </div>
            {fieldErrors.name ? (
              <p
                id="goal-name-error"
                role="alert"
                className="mt-1 text-xs font-medium text-orca-status-error"
              >
                {fieldErrors.name}
              </p>
            ) : (
              <p id="goal-name-hint" className="mt-1 text-xs text-orca-ink-muted">
                Wajib diisi (maks. {ORCA_GOALS_MAX_NAME_LENGTH} karakter)
              </p>
            )}
          </div>

          {/* Target nominal */}
          <div>
            <label
              htmlFor="goal-target-amount"
              className="mb-1 block text-sm font-semibold text-orca-ink-heading"
            >
              Target nominal <span className="text-orca-status-error">*</span>
            </label>
            <div
              className={`${inputWrapperBase} ${
                fieldErrors.targetAmountIdr
                  ? 'border-orca-status-error focus-within:border-orca-status-error'
                  : 'border-orca-border focus-within:border-orca-accent'
              }`}
            >
              <span className="text-sm font-semibold text-orca-ink-muted">Rp</span>
              <input
                id="goal-target-amount"
                type="text"
                inputMode="numeric"
                placeholder="30.000.000"
                value={formatThousandId(targetAmountIdr)}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.targetAmountIdr)}
                aria-describedby={
                  fieldErrors.targetAmountIdr ? 'goal-amount-error' : 'goal-amount-hint'
                }
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '');
                  onChange({ ...values, targetAmountDigits: digits });
                  clearFieldError('targetAmountIdr');
                }}
                className="min-h-[44px] min-w-0 flex-1 bg-transparent text-sm text-orca-ink-heading tabular-nums outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed disabled:text-orca-ink-muted"
              />
            </div>
            {fieldErrors.targetAmountIdr ? (
              <p
                id="goal-amount-error"
                role="alert"
                className="mt-1 text-xs font-medium text-orca-status-error"
              >
                {fieldErrors.targetAmountIdr}
              </p>
            ) : (
              <p id="goal-amount-hint" className="mt-1 text-xs text-orca-ink-muted">
                Harus lebih dari Rp 0
              </p>
            )}
          </div>

          {/* Target waktu */}
          <div>
            <label
              htmlFor="goal-target-date"
              className="mb-1 block text-sm font-semibold text-orca-ink-heading"
            >
              Target waktu <span className="text-orca-status-error">*</span>
            </label>
            <div
              className={`${inputWrapperBase} ${
                fieldErrors.targetDate
                  ? 'border-orca-status-error focus-within:border-orca-status-error'
                  : 'border-orca-border focus-within:border-orca-accent'
              }`}
            >
              <input
                id="goal-target-date"
                type="date"
                min={isEditing ? undefined : todayWib}
                value={values.targetDate}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.targetDate)}
                aria-describedby={
                  fieldErrors.targetDate ? 'goal-date-error' : 'goal-date-hint'
                }
                onChange={(e) => {
                  onChange({ ...values, targetDate: e.target.value });
                  clearFieldError('targetDate');
                }}
                className="min-h-[44px] min-w-0 flex-1 bg-transparent text-sm text-orca-ink-heading tabular-nums outline-none disabled:cursor-not-allowed disabled:text-orca-ink-muted"
              />
            </div>
            {fieldErrors.targetDate ? (
              <p
                id="goal-date-error"
                role="alert"
                className="mt-1 text-xs font-medium text-orca-status-error"
              >
                {fieldErrors.targetDate}
              </p>
            ) : (
              <p id="goal-date-hint" className="mt-1 text-xs text-orca-ink-muted">
                Gunakan tanggal yang valid
              </p>
            )}
          </div>
        </div>

        {/* Baris 2: Kategori Tujuan, Dana Awal Manual (opsional), Frekuensi Simulasi */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Kategori */}
          <div>
            <label
              htmlFor="goal-category"
              className="mb-1 block text-sm font-semibold text-orca-ink-heading"
            >
              Kategori tujuan
            </label>
            <div
              className={`${inputWrapperBase} ${
                fieldErrors.category
                  ? 'border-orca-status-error focus-within:border-orca-status-error'
                  : 'border-orca-border focus-within:border-orca-accent'
              }`}
            >
              <select
                id="goal-category"
                value={values.category}
                disabled={isSubmitting}
                onChange={(e) => {
                  onChange({
                    ...values,
                    category: e.target.value as GoalCategory,
                  });
                  clearFieldError('category');
                }}
                className="min-h-[44px] min-w-0 flex-1 bg-transparent text-sm text-orca-ink-heading outline-none disabled:cursor-not-allowed disabled:text-orca-ink-muted"
              >
                {GOAL_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            {fieldErrors.category && (
              <p role="alert" className="mt-1 text-xs font-medium text-orca-status-error">
                {fieldErrors.category}
              </p>
            )}
          </div>

          {/* Dana awal manual opsional */}
          <div>
            <label
              htmlFor="goal-manual-amount"
              className="mb-1 block text-sm font-semibold text-orca-ink-heading"
            >
              Dana awal manual{' '}
              <span className="font-normal text-orca-ink-muted">(opsional)</span>
            </label>
            <div
              className={`${inputWrapperBase} ${
                fieldErrors.manualCurrentAmountIdr
                  ? 'border-orca-status-error focus-within:border-orca-status-error'
                  : 'border-orca-border focus-within:border-orca-accent'
              }`}
            >
              <span className="text-sm font-semibold text-orca-ink-muted">Rp</span>
              <input
                id="goal-manual-amount"
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={formatThousandId(manualAmountIdr)}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.manualCurrentAmountIdr)}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '');
                  onChange({ ...values, manualCurrentAmountDigits: digits });
                  clearFieldError('manualCurrentAmountIdr');
                }}
                className="min-h-[44px] min-w-0 flex-1 bg-transparent text-sm text-orca-ink-heading tabular-nums outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed disabled:text-orca-ink-muted"
              />
            </div>
            {fieldErrors.manualCurrentAmountIdr ? (
              <p role="alert" className="mt-1 text-xs font-medium text-orca-status-error">
                {fieldErrors.manualCurrentAmountIdr}
              </p>
            ) : (
              <p className="mt-1 text-xs text-orca-ink-muted">
                Catat dana pribadi di luar portofolio jika ada
              </p>
            )}
          </div>

          {/* Frekuensi simulasi */}
          <div>
            <label
              htmlFor="goal-simulation-frequency"
              className="mb-1 block text-sm font-semibold text-orca-ink-heading"
            >
              Frekuensi simulasi setoran
            </label>
            <div className={`${inputWrapperBase} border-orca-border focus-within:border-orca-accent`}>
              <select
                id="goal-simulation-frequency"
                value={values.simulationFrequency}
                disabled={isSubmitting}
                onChange={(e) =>
                  onChange({
                    ...values,
                    simulationFrequency: e.target.value as GoalSimulationFrequency,
                  })
                }
                className="min-h-[44px] min-w-0 flex-1 bg-transparent text-sm text-orca-ink-heading outline-none disabled:cursor-not-allowed disabled:text-orca-ink-muted"
              >
                <option value="MONTHLY">{GOAL_SIMULATION_FREQUENCY_LABELS.MONTHLY}</option>
                <option value="BIWEEKLY">{GOAL_SIMULATION_FREQUENCY_LABELS.BIWEEKLY}</option>
              </select>
            </div>
            <p className="mt-1 text-xs text-orca-ink-muted">
              Hanya untuk simulasi perencanaan
            </p>
          </div>
        </div>

        {/* Catatan opsional */}
        <div>
          <label
            htmlFor="goal-notes"
            className="mb-1 block text-sm font-semibold text-orca-ink-heading"
          >
            Catatan pribadi{' '}
            <span className="font-normal text-orca-ink-muted">(opsional)</span>
          </label>
          <input
            id="goal-notes"
            type="text"
            maxLength={ORCA_GOALS_MAX_NOTES_LENGTH}
            placeholder="Misal: Prioritas cadangan 6 bulan biaya hidup keluarga"
            value={values.notes}
            disabled={isSubmitting}
            onChange={(e) => {
              onChange({ ...values, notes: e.target.value });
              clearFieldError('notes');
            }}
            className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 text-sm text-orca-ink-heading outline-none transition-all placeholder:text-orca-ink-muted focus:border-orca-accent focus:ring-4 focus:ring-orca-accent/25 disabled:cursor-not-allowed disabled:bg-orca-surface-muted disabled:text-orca-ink-muted"
          />
          {fieldErrors.notes && (
            <p role="alert" className="mt-1 text-xs font-medium text-orca-status-error">
              {fieldErrors.notes}
            </p>
          )}
        </div>

        {/* Pratinjau Live Simulasi Rekomendasi Setoran Berkala */}
        {liveSimulation && (
          <div className="rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-orca-ink-heading">
              <Calculator
                className="h-4 w-4 text-orca-secondary"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Pratinjau Simulasi Setoran Berkala</span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs text-orca-ink-muted">
                  Rekomendasi{' '}
                  {values.simulationFrequency === 'BIWEEKLY'
                    ? 'per 2 minggu'
                    : 'per bulan'}{' '}
                  hingga {formatGoalTargetDate(values.targetDate)}
                </p>
                <p className="mt-0.5 font-heading text-xl font-bold text-orca-primary tabular-nums">
                  {formatRupiah(
                    values.simulationFrequency === 'BIWEEKLY'
                      ? liveSimulation.recommendedBiweeklyDepositIdr
                      : liveSimulation.recommendedMonthlyDepositIdr
                  )}
                  <span className="text-xs font-normal text-orca-ink-muted">
                    {values.simulationFrequency === 'BIWEEKLY' ? ' /2 minggu' : ' /bulan'}
                  </span>
                </p>
              </div>
              <div className="text-xs text-orca-ink-body tabular-nums">
                <p>
                  Sisa target:{' '}
                  <strong className="text-orca-ink-heading">
                    {formatRupiah(liveSimulation.remainingAmountIdr)}
                  </strong>
                </p>
                <p className="mt-0.5">
                  Jangka waktu:{' '}
                  <strong className="text-orca-ink-heading">
                    {liveSimulation.isPastDue
                      ? 'Tenggat terlewati'
                      : `${liveSimulation.remainingMonths} bulan (${liveSimulation.remainingDays} hari)`}
                  </strong>
                </p>
                {activeMonthlyContributionIdr > 0 && (
                  <p className="mt-0.5">
                    Instruksi Orca Stream aktif:{' '}
                    <strong className="text-orca-secondary">
                      {formatRupiah(activeMonthlyContributionIdr)}/bulan
                    </strong>
                  </p>
                )}
              </div>
            </div>
            <p className="mt-2.5 text-xs text-orca-ink-muted">{C.simulationDisclaimer}</p>
          </div>
        )}

        {/* Banner Info AC-5 di Form (sesuai wf21 & mo21) */}
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-orca-status-info bg-orca-status-info-bg p-3.5 text-sm text-orca-ink-body"
        >
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.disclaimerForm}</p>
        </div>

        {/* Banner Error Gagal Simpan (A7) */}
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
          >
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="flex-1">{submitError}</p>
          </div>
        )}

        {/* Tombol Simpan & Batalkan (min-h-[48px]) */}
        <div className="grid gap-3 pt-1 lg:flex">
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText={C.savingButton}
            className="w-full lg:w-auto"
          >
            {C.saveButton}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
            className="w-full lg:w-auto"
          >
            {C.cancelButton}
          </Button>
        </div>
      </form>
    </Card>
  );
}
