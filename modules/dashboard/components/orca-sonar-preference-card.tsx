'use client';

import * as React from 'react';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Button, Card } from '@/shared/components/ui';
import { ORCA_SONAR_COPY as C } from '../constants/orca-sonar';
import type { SonarPreferenceState } from '../types/orca-sonar';

interface OrcaSonarPreferenceSummaryMobileProps {
  preference: SonarPreferenceState;
  onOpenPrefs: () => void;
}

/**
 * Kartu ringkasan preferensi khusus tampilan mobile daftar materi (wf22 Mobile A).
 */
export function OrcaSonarPreferenceSummaryMobile({
  preference,
  onOpenPrefs,
}: OrcaSonarPreferenceSummaryMobileProps) {
  const statusText =
    preference.status === 'unavailable' || preference.sonarRemindersEnabled === null
      ? 'Belum dapat dipastikan'
      : preference.sonarRemindersEnabled
        ? 'Aktif'
        : 'Nonaktif';

  return (
    <Card className="p-4 lg:hidden">
      <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
        {C.preferenceSummaryTitle}
      </h2>
      <p className="mt-1 text-sm text-orca-ink-body">
        Status: <b className="font-semibold text-orca-ink-heading">{statusText}</b>
      </p>
      <Button
        type="button"
        variant="secondary"
        onClick={onOpenPrefs}
        className="mt-3 w-full"
      >
        {C.managePreferenceButton}
      </Button>
    </Card>
  );
}

interface OrcaSonarPreferenceCardProps {
  preference: SonarPreferenceState;
  draftEnabled: boolean;
  isSaving: boolean;
  saveError: string | null;
  onToggleDraft: () => void;
  onSave: () => void;
  onCancel: () => void;
  onBackMobile?: () => void;
  className?: string;
}

/**
 * Kartu pengaturan Preferensi Pengingat Non-Esensial (AC-4, A3, A7) sesuai wf22 & mo22.
 */
export function OrcaSonarPreferenceCard({
  preference,
  draftEnabled,
  isSaving,
  saveError,
  onToggleDraft,
  onSave,
  onCancel,
  onBackMobile,
  className,
}: OrcaSonarPreferenceCardProps) {
  const isUnknown = preference.status === 'unavailable' || preference.sonarRemindersEnabled === null;
  const isDisabled = isSaving || isUnknown;
  const hasUnsavedChanges =
    !isUnknown && preference.sonarRemindersEnabled !== draftEnabled;

  return (
    <Card className={className ? `p-4 lg:p-6 ${className}` : 'p-4 lg:p-6'}>
      {onBackMobile && (
        <Button
          type="button"
          variant="secondary"
          onClick={onBackMobile}
          leftIcon={<ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="mb-3 lg:hidden"
        >
          {C.backToListLabel}
        </Button>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          {C.preferenceCardTitle}
        </h2>
        {hasUnsavedChanges && (
          <span className="text-xs font-medium text-orca-secondary">
            Perubahan belum disimpan
          </span>
        )}
      </div>

      <div className="mt-4 flex min-h-[48px] items-center justify-between gap-3 rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25">
        <span id="sonar-pref-label" className="text-sm font-semibold text-orca-ink-heading">
          {C.preferenceToggleLabel}
        </span>

        <button
          type="button"
          role="switch"
          aria-labelledby="sonar-pref-label"
          aria-checked={!isUnknown && draftEnabled}
          disabled={isDisabled}
          onClick={onToggleDraft}
          className="inline-flex min-h-[48px] items-center gap-2.5 text-sm font-semibold text-orca-ink-heading focus-visible:outline-none disabled:cursor-not-allowed disabled:text-orca-ink-muted"
        >
          <span
            aria-hidden="true"
            className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
              !isUnknown && draftEnabled
                ? 'justify-end bg-orca-status-success'
                : 'justify-start bg-orca-border'
            } ${isDisabled ? 'opacity-60' : ''}`}
          >
            <span className="h-5 w-5 rounded-full bg-white shadow" />
          </span>
          <span>
            {isUnknown ? 'Belum dapat dipastikan' : draftEnabled ? 'Aktif' : 'Nonaktif'}
          </span>
        </button>
      </div>

      <p className="mt-2 text-xs text-orca-ink-muted">{C.preferenceEssentialNote}</p>

      {saveError && (
        <div
          role="alert"
          className="mt-4 flex gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-body"
        >
          <AlertCircle
            className="h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="flex-1">
            <p>{saveError}</p>
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving}
              className="mt-1 inline-flex min-h-[48px] items-center font-semibold text-orca-secondary underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              {C.retryButton}
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-3 lg:flex">
        <Button
          type="button"
          variant="primary"
          disabled={isDisabled}
          isLoading={isSaving}
          loadingText={C.savingText}
          onClick={onSave}
          className="w-full lg:w-auto"
        >
          {C.savePreferenceButton}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={isSaving}
          onClick={onCancel}
          className="w-full lg:w-auto"
        >
          {C.cancelButton}
        </Button>
      </div>
    </Card>
  );
}
