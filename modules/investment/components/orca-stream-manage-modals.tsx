'use client';

import * as React from 'react';
import { AlertTriangle, Ban, PauseCircle, PlayCircle } from 'lucide-react';
import { Modal } from '@/shared/components/ui/modal';
import {
  formatOrcaStreamContribution,
  ORCA_STREAM_FREQUENCY_LABELS,
} from '../constants/orca-stream';
import {
  CANCEL_REASON_OPTIONS,
  ORCA_STREAM_MANAGE_COPY as M,
  PAUSE_REASON_OPTIONS,
} from '../constants/orca-stream-manage';
import { formatShortWibDate } from '../constants/rdpu-catalog';
import { OrcaStreamAlertBanner } from './orca-stream-status-screen';
import type { OrcaStreamInstructionRecord } from '../types/orca-stream';
import type {
  CancelReasonCategory,
  OrcaStreamCancelPayload,
  OrcaStreamManageCutoffSchedule,
  OrcaStreamManageFieldErrors,
  OrcaStreamPausePayload,
  OrcaStreamResumePayload,
  PauseReasonCategory,
} from '../types/orca-stream-manage';

/* =============================================================================
 * 1. MODAL NONAKTIFKAN SEMENTARA (PAUSE — ACTIVE -> PAUSED)
 * ============================================================================= */

interface PauseInstructionModalProps {
  isOpen: boolean;
  onClose: () => void;
  instruction: OrcaStreamInstructionRecord;
  effectiveSchedule: OrcaStreamManageCutoffSchedule;
  isSubmitting: boolean;
  serverError: string | null;
  fieldErrors: OrcaStreamManageFieldErrors;
  onConfirm: (payload: OrcaStreamPausePayload) => void;
}

export function PauseInstructionModal({
  isOpen,
  onClose,
  instruction,
  effectiveSchedule,
  isSubmitting,
  serverError,
  fieldErrors,
  onConfirm,
}: PauseInstructionModalProps) {
  const [reasonCategory, setReasonCategory] =
    React.useState<PauseReasonCategory>('kebutuhan_sementara');
  const [reasonNote, setReasonNote] = React.useState('');
  const [confirmPause, setConfirmPause] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setReasonCategory('kebutuhan_sementara');
      setReasonNote('');
      setConfirmPause(false);
      setLocalError(null);
    }
  }, [isOpen]);

  const handleConfirm = () => {
    if (reasonCategory === 'lainnya' && reasonNote.trim().length < 5) {
      setLocalError('Tuliskan alasan penonaktifan minimal 5 karakter.');
      return;
    }
    if (!confirmPause) {
      setLocalError('Centang konfirmasi terlebih dahulu sebelum menonaktifkan instruksi.');
      return;
    }
    setLocalError(null);

    const idempotencyKey = `pause-${instruction.id}-v${instruction.version}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    onConfirm({
      instructionId: instruction.id,
      expectedVersion: instruction.version,
      expectedEffectiveDate: effectiveSchedule.effectiveDateIso,
      reasonCategory,
      reasonNote: reasonNote.trim() || undefined,
      confirmPause: true,
      idempotencyKey,
    });
  };

  const displayError = localError ?? serverError;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={M.pauseModalTitle}
      description={`Instruksi #${instruction.referenceCode} akan berhenti sementara mulai ${effectiveSchedule.effectivePeriodLabel} (${formatShortWibDate(effectiveSchedule.effectiveDateIso)}).`}
      confirmText={M.pauseConfirmButton}
      cancelText={M.cancelEditButtonLabel}
      loadingText={M.savingButtonLabel}
      isDestructive
      isLoading={isSubmitting}
      onConfirm={handleConfirm}
      icon={
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
          <PauseCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    >
      <div className="space-y-4">
        {/* Peringatan Dampak EF-06 */}
        <div className="rounded-xl border border-orca-status-warning bg-orca-status-warning-bg p-3 text-xs leading-5 text-orca-ink-heading">
          <p className="font-semibold">{M.ef06ImpactNotice}</p>
          <p className="mt-1 text-orca-ink-body">
            Anda dapat mengaktifkan kembali instruksi ini kapan saja tanpa membuat instruksi baru.
          </p>
        </div>

        {/* Pilihan Alasan */}
        <div>
          <label
            htmlFor="pause-reason-category"
            className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
          >
            Alasan penonaktifan sementara *
          </label>
          <select
            id="pause-reason-category"
            disabled={isSubmitting}
            value={reasonCategory}
            onChange={(event) => {
              setReasonCategory(event.target.value as PauseReasonCategory);
              setLocalError(null);
            }}
            className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm text-orca-ink-heading outline-none focus:border-orca-accent focus:ring-4 focus:ring-orca-accent/25 disabled:bg-orca-surface-muted"
          >
            {PAUSE_REASON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {fieldErrors.reasonCategory && (
            <p role="alert" className="mt-1 text-xs text-orca-status-error">
              {fieldErrors.reasonCategory}
            </p>
          )}
        </div>

        {/* Catatan Tambahan */}
        <div>
          <label
            htmlFor="pause-reason-note"
            className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
          >
            Catatan tambahan{' '}
            <span className="font-normal text-orca-ink-muted">
              {reasonCategory === 'lainnya' ? '(wajib min. 5 karakter)' : '(opsional)'}
            </span>
          </label>
          <textarea
            id="pause-reason-note"
            rows={2}
            maxLength={240}
            disabled={isSubmitting}
            value={reasonNote}
            onChange={(event) => {
              setReasonNote(event.target.value);
              setLocalError(null);
            }}
            placeholder="Tuliskan alasan singkat Anda..."
            className="min-h-[72px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 py-2.5 text-sm text-orca-ink-heading outline-none placeholder:text-orca-ink-muted focus:border-orca-accent focus:ring-4 focus:ring-orca-accent/25 disabled:bg-orca-surface-muted"
          />
          {fieldErrors.reasonNote && (
            <p role="alert" className="mt-1 text-xs text-orca-status-error">
              {fieldErrors.reasonNote}
            </p>
          )}
        </div>

        {/* Checkbox Konfirmasi Eksplisit */}
        <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-3 text-xs leading-5 text-orca-ink-body">
          <input
            type="checkbox"
            checked={confirmPause}
            disabled={isSubmitting}
            onChange={(event) => {
              setConfirmPause(event.target.checked);
              setLocalError(null);
            }}
            className="mt-0.5 h-5 w-5 shrink-0 accent-orca-primary"
          />
          <span>{M.pauseConfirmCheckbox}</span>
        </label>

        {displayError && <OrcaStreamAlertBanner tone="error" message={displayError} />}
      </div>
    </Modal>
  );
}

/* =============================================================================
 * 2. MODAL AKTIFKAN KEMBALI (RESUME — PAUSED -> ACTIVE)
 * ============================================================================= */

interface ResumeInstructionModalProps {
  isOpen: boolean;
  onClose: () => void;
  instruction: OrcaStreamInstructionRecord;
  effectiveSchedule: OrcaStreamManageCutoffSchedule;
  isSubmitting: boolean;
  serverError: string | null;
  onConfirm: (payload: OrcaStreamResumePayload) => void;
}

export function ResumeInstructionModal({
  isOpen,
  onClose,
  instruction,
  effectiveSchedule,
  isSubmitting,
  serverError,
  onConfirm,
}: ResumeInstructionModalProps) {
  const valueDisplay = formatOrcaStreamContribution(
    instruction.contributionType,
    instruction.contributionAmountIdr,
    instruction.contributionPercentageBps
  );

  const handleConfirm = () => {
    const idempotencyKey = `resume-${instruction.id}-v${instruction.version}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    onConfirm({
      instructionId: instruction.id,
      expectedVersion: instruction.version,
      expectedEffectiveDate: effectiveSchedule.effectiveDateIso,
      idempotencyKey,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={M.resumeModalTitle}
      description={M.resumeModalBody}
      confirmText={M.resumeConfirmButton}
      cancelText={M.cancelEditButtonLabel}
      loadingText={M.savingButtonLabel}
      isLoading={isSubmitting}
      onConfirm={handleConfirm}
      icon={
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orca-status-success-bg text-orca-status-success">
          <PlayCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    >
      <div className="space-y-3">
        <dl className="space-y-1.5 rounded-xl bg-orca-surface-muted p-4 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-orca-ink-muted">Instruksi</dt>
            <dd className="font-mono font-semibold text-orca-ink-heading tabular-nums">
              #{instruction.referenceCode}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-orca-ink-muted">Kontribusi</dt>
            <dd className="font-semibold text-orca-ink-heading tabular-nums">{valueDisplay}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-orca-ink-muted">Jadwal</dt>
            <dd className="text-orca-ink-heading tabular-nums">
              {ORCA_STREAM_FREQUENCY_LABELS[instruction.scheduleFrequency]}, tanggal{' '}
              {instruction.scheduleDayOfMonth}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-orca-ink-muted">Aktif kembali mulai</dt>
            <dd className="font-semibold text-orca-ink-heading tabular-nums">
              {effectiveSchedule.effectivePeriodLabel} ({formatShortWibDate(effectiveSchedule.effectiveDateIso)})
            </dd>
          </div>
        </dl>
        {serverError && <OrcaStreamAlertBanner tone="error" message={serverError} />}
      </div>
    </Modal>
  );
}

/* =============================================================================
 * 3. MODAL BATALKAN PERMANEN (CANCEL — ACTIVE | PAUSED -> CANCELED)
 * ============================================================================= */

interface CancelInstructionModalProps {
  isOpen: boolean;
  onClose: () => void;
  instruction: OrcaStreamInstructionRecord;
  effectiveSchedule: OrcaStreamManageCutoffSchedule;
  isSubmitting: boolean;
  serverError: string | null;
  fieldErrors: OrcaStreamManageFieldErrors;
  onConfirm: (payload: OrcaStreamCancelPayload) => void;
}

export function CancelInstructionModal({
  isOpen,
  onClose,
  instruction,
  effectiveSchedule,
  isSubmitting,
  serverError,
  fieldErrors,
  onConfirm,
}: CancelInstructionModalProps) {
  const [reasonCategory, setReasonCategory] =
    React.useState<CancelReasonCategory>('tidak_melanjutkan');
  const [reasonNote, setReasonNote] = React.useState('');
  const [confirmPermanentCancel, setConfirmPermanentCancel] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setReasonCategory('tidak_melanjutkan');
      setReasonNote('');
      setConfirmPermanentCancel(false);
      setLocalError(null);
    }
  }, [isOpen]);

  const handleConfirm = () => {
    if (reasonCategory === 'lainnya' && reasonNote.trim().length < 5) {
      setLocalError('Tuliskan alasan pembatalan minimal 5 karakter.');
      return;
    }
    if (!confirmPermanentCancel) {
      setLocalError('Centang konfirmasi bahwa pembatalan ini bersifat permanen.');
      return;
    }
    setLocalError(null);

    const idempotencyKey = `cancel-${instruction.id}-v${instruction.version}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    onConfirm({
      instructionId: instruction.id,
      expectedVersion: instruction.version,
      expectedEffectiveDate: effectiveSchedule.effectiveDateIso,
      reasonCategory,
      reasonNote: reasonNote.trim() || undefined,
      confirmPermanentCancel: true,
      idempotencyKey,
    });
  };

  const displayError = localError ?? serverError;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={M.cancelModalTitle}
      description={`Instruksi #${instruction.referenceCode} akan dihentikan permanen mulai ${effectiveSchedule.effectivePeriodLabel} (${formatShortWibDate(effectiveSchedule.effectiveDateIso)}).`}
      confirmText={M.cancelConfirmButton}
      cancelText={M.cancelEditButtonLabel}
      loadingText={M.savingButtonLabel}
      isDestructive
      isLoading={isSubmitting}
      onConfirm={handleConfirm}
      icon={
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orca-status-error-bg text-orca-status-error">
          <Ban className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-orca-status-error bg-orca-status-error-bg p-3 text-xs leading-5 text-orca-ink-heading">
          <p>{M.cancelImpactNotice}</p>
        </div>

        <div>
          <label
            htmlFor="cancel-reason-category"
            className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
          >
            Alasan pembatalan permanen *
          </label>
          <select
            id="cancel-reason-category"
            disabled={isSubmitting}
            value={reasonCategory}
            onChange={(event) => {
              setReasonCategory(event.target.value as CancelReasonCategory);
              setLocalError(null);
            }}
            className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm text-orca-ink-heading outline-none focus:border-orca-accent focus:ring-4 focus:ring-orca-accent/25 disabled:bg-orca-surface-muted"
          >
            {CANCEL_REASON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {fieldErrors.reasonCategory && (
            <p role="alert" className="mt-1 text-xs text-orca-status-error">
              {fieldErrors.reasonCategory}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="cancel-reason-note"
            className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
          >
            Catatan tambahan{' '}
            <span className="font-normal text-orca-ink-muted">
              {reasonCategory === 'lainnya' ? '(wajib min. 5 karakter)' : '(opsional)'}
            </span>
          </label>
          <textarea
            id="cancel-reason-note"
            rows={2}
            maxLength={240}
            disabled={isSubmitting}
            value={reasonNote}
            onChange={(event) => {
              setReasonNote(event.target.value);
              setLocalError(null);
            }}
            placeholder="Tuliskan alasan pembatalan Anda..."
            className="min-h-[72px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 py-2.5 text-sm text-orca-ink-heading outline-none placeholder:text-orca-ink-muted focus:border-orca-accent focus:ring-4 focus:ring-orca-accent/25 disabled:bg-orca-surface-muted"
          />
          {fieldErrors.reasonNote && (
            <p role="alert" className="mt-1 text-xs text-orca-status-error">
              {fieldErrors.reasonNote}
            </p>
          )}
        </div>

        <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-orca-status-error/40 bg-orca-surface-canvas p-3 text-xs leading-5 text-orca-ink-body">
          <input
            type="checkbox"
            checked={confirmPermanentCancel}
            disabled={isSubmitting}
            onChange={(event) => {
              setConfirmPermanentCancel(event.target.checked);
              setLocalError(null);
            }}
            className="mt-0.5 h-5 w-5 shrink-0 accent-orca-status-error"
          />
          <span>{M.cancelConfirmCheckbox}</span>
        </label>

        {displayError && <OrcaStreamAlertBanner tone="error" message={displayError} />}
      </div>
    </Modal>
  );
}

/* =============================================================================
 * 4. MODAL BATALKAN PERUBAHAN FORM (AF-06)
 * ============================================================================= */

interface DiscardChangesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDiscard: () => void;
}

export function DiscardChangesModal({
  isOpen,
  onClose,
  onConfirmDiscard,
}: DiscardChangesModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={M.af06ModalTitle}
      description={M.af06ModalBody}
      confirmText={M.af06ConfirmButton}
      cancelText={M.af06StayButton}
      isDestructive
      onConfirm={onConfirmDiscard}
    />
  );
}

/* =============================================================================
 * 5. MODAL CUT-OFF BERUBAH SAAT KONFIRMASI (EF-05)
 * ============================================================================= */

interface CutoffChangedModalProps {
  isOpen: boolean;
  onClose: () => void;
  refreshedSchedule: OrcaStreamManageCutoffSchedule | null;
  isSubmitting: boolean;
  onReconfirm: () => void;
}

export function CutoffChangedModal({
  isOpen,
  onClose,
  refreshedSchedule,
  isSubmitting,
  onReconfirm,
}: CutoffChangedModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={M.ef05ModalTitle}
      description={M.ef05ModalBody}
      confirmText={M.ef05ConfirmButton}
      cancelText={M.ef05CloseButton}
      loadingText={M.savingButtonLabel}
      isLoading={isSubmitting}
      onConfirm={onReconfirm}
      icon={
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
          <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    >
      {refreshedSchedule && (
        <div className="space-y-1 rounded-xl bg-orca-surface-muted p-4 text-sm">
          <p className="text-orca-ink-muted">Periode berlaku terbaru:</p>
          <p className="font-heading text-base font-bold text-orca-ink-heading tabular-nums">
            {refreshedSchedule.effectivePeriodLabel} ({formatShortWibDate(refreshedSchedule.effectiveDateIso)})
          </p>
          <p className="text-xs text-orca-ink-body">{refreshedSchedule.impactDescription}</p>
        </div>
      )}
    </Modal>
  );
}
