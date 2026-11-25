'use client';

import * as React from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import {
  formatBpsCompactPercent,
  formatOrcaStreamContribution,
  ORCA_STREAM_COPY as C,
  ORCA_STREAM_FREQUENCY_LABELS,
} from '../constants/orca-stream';
import {
  computeManageCutoffSchedule,
  formatManageNominalBoundsError,
  formatManagePercentageBoundsError,
  ORCA_STREAM_MANAGE_COPY as M,
  ORCA_STREAM_SCHEDULE_DAYS,
} from '../constants/orca-stream-manage';
import { formatShortWibDate } from '../constants/rdpu-catalog';
import { OrcaStreamAlertBanner, type OrcaStreamBannerTone } from './orca-stream-status-screen';
import type {
  InstructionContributionType,
  InstructionScheduleFrequency,
} from '../types/orca-stream';
import type {
  OrcaStreamManageCutoffSchedule,
  OrcaStreamManageFieldErrors,
  OrcaStreamManageWorkspaceData,
  OrcaStreamUpdatePayload,
} from '../types/orca-stream-manage';

interface OrcaStreamEditFormProps {
  workspace: OrcaStreamManageWorkspaceData;
  serverFieldErrors: OrcaStreamManageFieldErrors;
  formBanner: { tone: OrcaStreamBannerTone; message: string } | null;
  isSubmitting: boolean;
  refreshedScheduleOverride: OrcaStreamManageCutoffSchedule | null;
  resetSignal: number;
  onSubmitUpdate: (payload: OrcaStreamUpdatePayload) => void;
  onRequestCancelEdit: (hasUnsavedChanges: boolean) => void;
  onClearFormBanner: () => void;
}

function parseDigits(raw: string): number | null {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function parsePercentToBps(raw: string): number | null {
  const normalized = raw.replace(',', '.').replace(/[^0-9.]/g, '');
  if (!normalized) return null;
  const parsed = Number.parseFloat(normalized);
  if (Number.isNaN(parsed)) return null;
  return Math.round(parsed * 100);
}

/**
 * Kartu Kanan PB-18: "Ubah Instruksi" + "Ringkasan Perubahan" sesuai wf18 & mo18.
 * Mendukung pembaruan nominal/persentase, frekuensi, tanggal potongan (1–28),
 * validasi inline AF-04, peringatan cut-off AF-05, dan ringkasan perbandingan AC-1.
 */
export function OrcaStreamEditForm({
  workspace,
  serverFieldErrors,
  formBanner,
  isSubmitting,
  refreshedScheduleOverride,
  resetSignal,
  onSubmitUpdate,
  onRequestCancelEdit,
  onClearFormBanner,
}: OrcaStreamEditFormProps) {
  const { instruction, rules, salaryStatus, capabilities } = workspace;

  const [contributionType, setContributionType] = React.useState<InstructionContributionType>(
    instruction.contributionType
  );
  const [amountInput, setAmountInput] = React.useState<string>(
    instruction.contributionAmountIdr !== null
      ? String(instruction.contributionAmountIdr)
      : String(rules.minAmountIdr)
  );
  const [percentageInput, setPercentageInput] = React.useState<string>(
    instruction.contributionPercentageBps !== null
      ? String(instruction.contributionPercentageBps / 100)
      : String(rules.minPercentageBps / 100)
  );
  const [scheduleFrequency, setScheduleFrequency] = React.useState<InstructionScheduleFrequency>(
    instruction.scheduleFrequency
  );
  const [scheduleDayOfMonth, setScheduleDayOfMonth] = React.useState<number>(
    instruction.scheduleDayOfMonth
  );
  const [reasonNote, setReasonNote] = React.useState<string>('');
  const [touched, setTouched] = React.useState(false);

  // Sinkronkan form ketika instruksi diperbarui dari server atau user menekan "Ya, Batalkan" (AF-06).
  React.useEffect(() => {
    setContributionType(instruction.contributionType);
    setAmountInput(
      instruction.contributionAmountIdr !== null
        ? String(instruction.contributionAmountIdr)
        : String(rules.minAmountIdr)
    );
    setPercentageInput(
      instruction.contributionPercentageBps !== null
        ? String(instruction.contributionPercentageBps / 100)
        : String(rules.minPercentageBps / 100)
    );
    setScheduleFrequency(instruction.scheduleFrequency);
    setScheduleDayOfMonth(instruction.scheduleDayOfMonth);
    setReasonNote('');
    setTouched(false);
  }, [
    instruction.version,
    instruction.contributionType,
    instruction.contributionAmountIdr,
    instruction.contributionPercentageBps,
    instruction.scheduleFrequency,
    instruction.scheduleDayOfMonth,
    rules.minAmountIdr,
    rules.minPercentageBps,
    resetSignal,
  ]);

  const isLocked = !capabilities.canUpdate || isSubmitting;

  const parsedAmountIdr = contributionType === 'NOMINAL' ? parseDigits(amountInput) : null;
  const parsedPercentageBps =
    contributionType === 'PERSENTASE' ? parsePercentToBps(percentageInput) : null;

  const effectiveMinAmount = Math.max(
    rules.minAmountIdr,
    workspace.productMinimumInvestmentIdr ?? 0
  );

  // Validasi inline AF-04
  let clientValueError: string | null = null;
  if (contributionType === 'NOMINAL') {
    if (
      parsedAmountIdr === null ||
      parsedAmountIdr < effectiveMinAmount ||
      parsedAmountIdr > rules.maxAmountIdr
    ) {
      clientValueError = formatManageNominalBoundsError(effectiveMinAmount, rules.maxAmountIdr);
    }
  } else {
    if (salaryStatus.status !== 'available') {
      clientValueError = C.ef01Banner;
    } else if (
      parsedPercentageBps === null ||
      parsedPercentageBps < rules.minPercentageBps ||
      parsedPercentageBps > rules.maxPercentageBps
    ) {
      clientValueError = formatManagePercentageBoundsError(
        rules.minPercentageBps,
        rules.maxPercentageBps
      );
    }
  }

  const displayedValueError =
    (contributionType === 'NOMINAL'
      ? serverFieldErrors.contributionAmountIdr
      : serverFieldErrors.contributionPercentageBps) ??
    (touched ? clientValueError : null);

  const hasUnsavedChanges =
    contributionType !== instruction.contributionType ||
    (contributionType === 'NOMINAL'
      ? parsedAmountIdr !== instruction.contributionAmountIdr
      : parsedPercentageBps !== instruction.contributionPercentageBps) ||
    scheduleFrequency !== instruction.scheduleFrequency ||
    scheduleDayOfMonth !== instruction.scheduleDayOfMonth;

  // Hitung jadwal & cut-off untuk pilihan jadwal form (AF-05)
  const previewSchedule = React.useMemo(() => {
    if (
      refreshedScheduleOverride &&
      refreshedScheduleOverride.frequency === scheduleFrequency &&
      refreshedScheduleOverride.scheduleDayOfMonth === scheduleDayOfMonth
    ) {
      return refreshedScheduleOverride;
    }
    return computeManageCutoffSchedule(
      scheduleFrequency,
      scheduleDayOfMonth,
      rules.payrollCutoffLeadDays,
      new Date(workspace.fetchedAt)
    );
  }, [
    refreshedScheduleOverride,
    scheduleFrequency,
    scheduleDayOfMonth,
    rules.payrollCutoffLeadDays,
    workspace.fetchedAt,
  ]);

  const oldContributionLabel = formatOrcaStreamContribution(
    instruction.contributionType,
    instruction.contributionAmountIdr,
    instruction.contributionPercentageBps
  );
  const newContributionLabel = formatOrcaStreamContribution(
    contributionType,
    parsedAmountIdr,
    parsedPercentageBps
  );

  const estimatedFromSalary =
    contributionType === 'PERSENTASE' &&
    salaryStatus.status === 'available' &&
    salaryStatus.baseSalaryIdr !== null &&
    parsedPercentageBps !== null
      ? Math.round((salaryStatus.baseSalaryIdr * parsedPercentageBps) / 10_000)
      : null;

  const canSubmit = !isLocked && !clientValueError && hasUnsavedChanges;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    if (!canSubmit) return;

    const idempotencyKey = `upd-${instruction.id}-v${instruction.version}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    onSubmitUpdate({
      instructionId: instruction.id,
      contributionType,
      contributionAmountIdr: contributionType === 'NOMINAL' ? parsedAmountIdr : null,
      contributionPercentageBps: contributionType === 'PERSENTASE' ? parsedPercentageBps : null,
      scheduleFrequency,
      scheduleDayOfMonth,
      expectedEffectiveDate: previewSchedule.effectiveDateIso,
      expectedVersion: instruction.version,
      reason: reasonNote.trim() || undefined,
      idempotencyKey,
    });
  };

  return (
    <Card id="form-ubah-instruksi" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {M.editCardTitle}
        </h2>
        {!capabilities.canUpdate && (
          <span className="text-xs font-medium text-orca-ink-muted">Mode baca saja</span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Segmented Control Metode Kontribusi */}
        <div>
          <p className="mb-1.5 text-sm font-semibold text-orca-ink-heading">Metode kontribusi</p>
          <div
            role="group"
            aria-label="Metode kontribusi"
            className="flex gap-1 rounded-orca-input bg-orca-surface-muted p-1"
          >
            <button
              type="button"
              disabled={isLocked || !rules.allowNominalContribution}
              aria-pressed={contributionType === 'NOMINAL'}
              onClick={() => {
                setContributionType('NOMINAL');
                setTouched(true);
                onClearFormBanner();
              }}
              className={`min-h-[48px] flex-1 rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60 ${
                contributionType === 'NOMINAL'
                  ? 'border border-orca-accent bg-white text-orca-primary shadow-sm'
                  : 'text-orca-ink-muted hover:text-orca-primary'
              }`}
            >
              Nominal
            </button>
            <button
              type="button"
              disabled={isLocked || !rules.allowPercentageContribution}
              aria-pressed={contributionType === 'PERSENTASE'}
              onClick={() => {
                setContributionType('PERSENTASE');
                setTouched(true);
                onClearFormBanner();
              }}
              className={`min-h-[48px] flex-1 rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60 ${
                contributionType === 'PERSENTASE'
                  ? 'border border-orca-accent bg-white text-orca-primary shadow-sm'
                  : 'text-orca-ink-muted hover:text-orca-primary'
              }`}
            >
              Persentase
            </button>
          </div>
          {serverFieldErrors.contributionType && (
            <p role="alert" className="mt-1 text-xs text-orca-status-error">
              {serverFieldErrors.contributionType}
            </p>
          )}
        </div>

        {/* Input Nominal atau Persentase */}
        <div>
          <label
            htmlFor="manage-contribution-input"
            className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
          >
            {contributionType === 'NOMINAL' ? 'Nominal kontribusi *' : 'Persentase kontribusi *'}
          </label>
          <div
            className={`flex min-h-[48px] items-center gap-2 rounded-orca-input border-[1.5px] px-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
              isLocked ? 'bg-orca-surface-muted' : 'bg-white'
            } ${displayedValueError ? 'border-orca-status-error' : 'border-orca-border'}`}
          >
            {contributionType === 'NOMINAL' && (
              <span className="font-semibold text-orca-ink-muted" aria-hidden="true">
                Rp
              </span>
            )}
            <input
              id="manage-contribution-input"
              type="text"
              inputMode={contributionType === 'NOMINAL' ? 'numeric' : 'decimal'}
              disabled={isLocked}
              aria-invalid={Boolean(displayedValueError)}
              aria-describedby="manage-contribution-help"
              value={contributionType === 'NOMINAL' ? amountInput : percentageInput}
              onChange={(event) => {
                setTouched(true);
                onClearFormBanner();
                if (contributionType === 'NOMINAL') {
                  setAmountInput(event.target.value.replace(/[^\d]/g, ''));
                } else {
                  setPercentageInput(event.target.value.replace(/[^0-9.,]/g, ''));
                }
              }}
              className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base font-medium text-orca-ink-heading outline-none tabular-nums disabled:cursor-not-allowed disabled:text-orca-ink-muted"
            />
            {contributionType === 'PERSENTASE' && (
              <span className="font-semibold text-orca-ink-muted" aria-hidden="true">
                %
              </span>
            )}
          </div>

          {displayedValueError && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-orca-status-error">
              {displayedValueError}
            </p>
          )}

          <p id="manage-contribution-help" className="mt-1 text-xs text-orca-ink-muted tabular-nums">
            {contributionType === 'NOMINAL'
              ? `Min ${formatRupiah(effectiveMinAmount)} – maks ${formatRupiah(rules.maxAmountIdr)}`
              : `Min ${formatBpsCompactPercent(rules.minPercentageBps)} – maks ${formatBpsCompactPercent(rules.maxPercentageBps)} dari gaji`}
            {estimatedFromSalary !== null && (
              <span className="ml-1.5 font-semibold text-orca-ink-body">
                (estimasi {formatRupiah(estimatedFromSalary)}/siklus)
              </span>
            )}
          </p>
        </div>

        {/* Select Frekuensi */}
        <div>
          <label
            htmlFor="manage-frequency-select"
            className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
          >
            Frekuensi *
          </label>
          <div
            className={`flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border px-3 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
              isLocked ? 'bg-orca-surface-muted' : 'bg-white'
            }`}
          >
            <select
              id="manage-frequency-select"
              disabled={isLocked}
              value={scheduleFrequency}
              onChange={(event) => {
                setScheduleFrequency(event.target.value as InstructionScheduleFrequency);
                setTouched(true);
                onClearFormBanner();
              }}
              className="min-h-[48px] w-full bg-transparent text-sm font-medium text-orca-ink-heading outline-none disabled:cursor-not-allowed disabled:text-orca-ink-muted"
            >
              <option value="MONTHLY">Bulanan ({ORCA_STREAM_FREQUENCY_LABELS.MONTHLY})</option>
              <option value="BIWEEKLY">
                Dua Mingguan ({ORCA_STREAM_FREQUENCY_LABELS.BIWEEKLY})
              </option>
            </select>
          </div>
          {serverFieldErrors.scheduleFrequency && (
            <p role="alert" className="mt-1 text-xs text-orca-status-error">
              {serverFieldErrors.scheduleFrequency}
            </p>
          )}
        </div>

        {/* Select Tanggal Potongan (1–28 sesuai wf18 & mo18) */}
        <div>
          <label
            htmlFor="manage-day-select"
            className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
          >
            Tanggal potongan *
          </label>
          <div
            className={`flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border px-3 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
              isLocked ? 'bg-orca-surface-muted' : 'bg-white'
            }`}
          >
            <select
              id="manage-day-select"
              disabled={isLocked}
              value={scheduleDayOfMonth}
              onChange={(event) => {
                setScheduleDayOfMonth(Number.parseInt(event.target.value, 10));
                setTouched(true);
                onClearFormBanner();
              }}
              className="min-h-[48px] w-full bg-transparent text-sm font-medium text-orca-ink-heading outline-none tabular-nums disabled:cursor-not-allowed disabled:text-orca-ink-muted"
            >
              {ORCA_STREAM_SCHEDULE_DAYS.map((day) => (
                <option key={day} value={day}>
                  Tanggal {day}
                </option>
              ))}
            </select>
          </div>
          {serverFieldErrors.scheduleDayOfMonth && (
            <p role="alert" className="mt-1 text-xs text-orca-status-error">
              {serverFieldErrors.scheduleDayOfMonth}
            </p>
          )}
        </div>

        {/* Catatan Perubahan Opsional */}
        <div>
          <label
            htmlFor="manage-change-reason"
            className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
          >
            Catatan perubahan <span className="font-normal text-orca-ink-muted">(opsional)</span>
          </label>
          <input
            id="manage-change-reason"
            type="text"
            maxLength={240}
            disabled={isLocked}
            placeholder="Contoh: Menyesuaikan anggaran bulanan"
            value={reasonNote}
            onChange={(event) => setReasonNote(event.target.value)}
            className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 text-sm text-orca-ink-heading outline-none transition-colors placeholder:text-orca-ink-muted focus:border-orca-accent focus:ring-4 focus:ring-orca-accent/25 disabled:cursor-not-allowed disabled:bg-orca-surface-muted disabled:text-orca-ink-muted"
          />
        </div>

        {/* Banner Peringatan AF-05 Cut-off Terlewati */}
        {capabilities.canUpdate && previewSchedule.isCurrentPeriodPastCutoff && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-orca-status-warning bg-orca-status-warning-bg p-3.5 text-sm leading-5 text-orca-ink-heading"
          >
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{M.af05CutoffBanner}</p>
          </div>
        )}

        {/* Banner Error / Status Penyimpanan Form (EF-02) */}
        {formBanner && (
          <OrcaStreamAlertBanner tone={formBanner.tone} message={formBanner.message} />
        )}

        {/* Kartu Ringkasan Perubahan (AC-1) */}
        <div className="space-y-1.5 rounded-xl bg-orca-surface-muted p-4 text-sm">
          <h3 className="font-heading text-base font-semibold text-orca-ink-heading">
            {M.summaryCardTitle}
          </h3>
          <p className="tabular-nums text-orca-ink-body">
            <span>{oldContributionLabel}</span>
            <span className="mx-1.5 text-orca-ink-muted" aria-hidden="true">
              →
            </span>
            <strong className="font-semibold text-orca-ink-heading">{newContributionLabel}</strong>
          </p>
          <p className="tabular-nums text-orca-ink-body">
            Jadwal:{' '}
            <strong className="font-semibold text-orca-ink-heading">
              {ORCA_STREAM_FREQUENCY_LABELS[scheduleFrequency]}, tanggal {scheduleDayOfMonth}
            </strong>
          </p>
          <p className="tabular-nums text-orca-ink-body">
            Berlaku mulai{' '}
            <strong className="font-semibold text-orca-ink-heading">
              {previewSchedule.effectivePeriodLabel} ({formatShortWibDate(previewSchedule.effectiveDateIso)})
            </strong>
          </p>
          <p className="text-xs leading-5 text-orca-ink-body">{previewSchedule.impactDescription}</p>
          <p className="pt-1 text-xs text-orca-ink-muted">{M.reviewHelperText}</p>
        </div>

        {/* Catatan Batas Peran Orca */}
        <p className="flex items-start gap-2 text-xs leading-5 text-orca-ink-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
          <span>{M.roleSeparationNote}</span>
        </p>

        {/* Tombol Simpan & Batalkan */}
        <div className="grid gap-3">
          <Button
            type="submit"
            variant="primary"
            disabled={!canSubmit}
            isLoading={isSubmitting}
            loadingText={M.savingButtonLabel}
            className="w-full"
          >
            {M.saveChangesButtonLabel}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={isLocked}
            onClick={() => onRequestCancelEdit(hasUnsavedChanges)}
            className="w-full"
          >
            {M.cancelEditButtonLabel}
          </Button>
        </div>

        {isSubmitting && (
          <p className="text-center text-xs text-orca-ink-muted" aria-live="polite">
            {M.submittingHint}
          </p>
        )}
      </form>
    </Card>
  );
}
