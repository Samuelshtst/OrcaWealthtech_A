'use client';

import * as React from 'react';
import { CalendarClock, CheckCircle2, TrendingUp, Users } from 'lucide-react';
import { Card } from '@/shared/components/ui';
import { ORCA_POD_COPY as C } from '../constants/orca-pod';
import type {
  OrcaPodContributionConsistencyAggregate,
  OrcaPodParticipationAggregate,
} from '../types/orca-pod';

interface OrcaPodKpiGridProps {
  participation: OrcaPodParticipationAggregate;
  contributionConsistency: OrcaPodContributionConsistencyAggregate;
  hasLoadError?: boolean;
  isMasked?: boolean;
}

function formatIdNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(value);
}

function formatIdPercent(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Grid KPI utama PB-23 Orca Pod (agregat tingkat organisasi):
 * 1. Peserta Program Aktif (terundang vs aktif)
 * 2. Tingkat Partisipasi (%)
 * 3. Instruksi Berkala Aktif (agregat)
 * 4. Rata-Rata Konsistensi Kontribusi (%)
 */
export function OrcaPodKpiGrid({
  participation,
  contributionConsistency,
  hasLoadError = false,
  isMasked = false,
}: OrcaPodKpiGridProps) {
  const hideNumeric = hasLoadError || isMasked || !participation.meetsPrivacyThreshold;

  const activeCountDisplay =
    !hideNumeric && participation.activeEmployeeCount !== null
      ? formatIdNumber(participation.activeEmployeeCount)
      : '—';

  const invitedCaption =
    !hideNumeric && participation.invitedEmployeeCount !== null
      ? `${C.invitedVsActiveCaption} ${formatIdNumber(participation.invitedEmployeeCount)} karyawan`
      : isMasked
        ? 'Disamarkan demi privasi karyawan'
        : 'Memerlukan ukuran kelompok minimum';

  const participationRateDisplay =
    !hideNumeric && participation.participationRatePct !== null
      ? formatIdPercent(participation.participationRatePct)
      : '—';

  const consentedCaption =
    !hideNumeric && participation.consentedParticipantCount !== null
      ? `${formatIdNumber(participation.consentedParticipantCount)} peserta dengan persetujuan aktif`
      : 'Rasio karyawan aktif terhadap terundang';

  const activeInstructionsReady =
    !hasLoadError &&
    !isMasked &&
    contributionConsistency.status === 'ready' &&
    contributionConsistency.activeInstructionCount !== null;

  const activeInstructionsDisplay = activeInstructionsReady
    ? formatIdNumber(contributionConsistency.activeInstructionCount as number)
    : !hideNumeric && participation.activeInstructionParticipantCount !== null
      ? formatIdNumber(participation.activeInstructionParticipantCount)
      : '—';

  const activeInstructionsCaption =
    !hideNumeric && participation.activeInstructionParticipantCount !== null
      ? `${formatIdNumber(participation.activeInstructionParticipantCount)} peserta berkontribusi berkala`
      : contributionConsistency.status === 'insufficient_cohort'
        ? 'Disamarkan (di bawah ambang privasi)'
        : 'Jumlah instruksi aktif tingkat organisasi';

  const consistencyReady =
    !hasLoadError &&
    !isMasked &&
    contributionConsistency.status === 'ready' &&
    contributionConsistency.averageConsistencyPct !== null;

  const consistencyDisplay = consistencyReady
    ? formatIdPercent(contributionConsistency.averageConsistencyPct as number)
    : '—';

  const consistencyCaption = consistencyReady
    ? `Rata-rata ${formatIdPercent(contributionConsistency.averageConsistentMonths ?? 0)} dari ${contributionConsistency.evaluationWindowMonths} bln · ${formatIdPercent(contributionConsistency.fullConsistencySharePct ?? 0)}% konsisten penuh`
    : contributionConsistency.status === 'insufficient_cohort'
      ? 'Disamarkan karena peserta instruksi di bawah ambang privasi'
      : contributionConsistency.status === 'empty'
        ? 'Belum ada riwayat kontribusi berkala pada periode ini'
        : C.consistencyCaption;

  return (
    <section aria-label="Ringkasan metrik agregat program">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Peserta Program Aktif */}
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-orca-ink-body">
            <Users
              className="h-5 w-5 shrink-0 text-orca-secondary"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{C.activeParticipantsTitle}</span>
          </div>
          <p className="mt-3 font-heading text-3xl font-bold text-orca-ink-heading tabular-nums">
            {activeCountDisplay}
            {activeCountDisplay !== '—' && (
              <span className="ml-1.5 text-base font-semibold text-orca-ink-muted">
                {C.activeParticipantsUnit}
              </span>
            )}
          </p>
          <p className="mt-1.5 text-xs text-orca-ink-muted tabular-nums">{invitedCaption}</p>
        </Card>

        {/* 2. Tingkat Partisipasi */}
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-orca-ink-body">
            <TrendingUp
              className="h-5 w-5 shrink-0 text-orca-secondary"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{C.participationRateTitle}</span>
          </div>
          <p className="mt-3 font-heading text-3xl font-bold text-orca-ink-heading tabular-nums">
            {participationRateDisplay}
            {participationRateDisplay !== '—' && (
              <span className="ml-1 text-base font-semibold text-orca-ink-muted">
                {C.participationRateUnit}
              </span>
            )}
          </p>
          <p className="mt-1.5 text-xs text-orca-ink-muted tabular-nums">{consentedCaption}</p>
        </Card>

        {/* 3. Instruksi Berkala Aktif (agregat) */}
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-orca-ink-body">
            <CalendarClock
              className="h-5 w-5 shrink-0 text-orca-secondary"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{C.activeInstructionsTitle}</span>
          </div>
          <p className="mt-3 font-heading text-3xl font-bold text-orca-ink-heading tabular-nums">
            {activeInstructionsDisplay}
            {activeInstructionsDisplay !== '—' && (
              <span className="ml-1.5 text-base font-semibold text-orca-ink-muted">
                {C.activeInstructionsUnit}
              </span>
            )}
          </p>
          <p className="mt-1.5 text-xs text-orca-ink-muted tabular-nums">
            {activeInstructionsCaption}
          </p>
        </Card>

        {/* 4. Rata-Rata Konsistensi Kontribusi */}
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-orca-ink-body">
            <CheckCircle2
              className="h-5 w-5 shrink-0 text-orca-secondary"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{C.consistencyTitle}</span>
          </div>
          <p className="mt-3 font-heading text-3xl font-bold text-orca-ink-heading tabular-nums">
            {consistencyDisplay}
            {consistencyDisplay !== '—' && (
              <span className="ml-1 text-base font-semibold text-orca-ink-muted">
                {C.consistencyUnit}
              </span>
            )}
          </p>
          <p className="mt-1.5 text-xs text-orca-ink-muted tabular-nums">{consistencyCaption}</p>
        </Card>
      </div>
    </section>
  );
}
