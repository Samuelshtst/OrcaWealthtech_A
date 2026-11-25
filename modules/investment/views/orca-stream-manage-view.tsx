'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, User } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import {
  cancelOrcaStreamInstructionAction,
  loadOrcaStreamInstructionDetailAction,
  pauseOrcaStreamInstructionAction,
  resumeOrcaStreamInstructionAction,
  updateOrcaStreamInstructionAction,
} from '../actions/orca-stream-manage-action';
import { InvestmentShell } from '../components/investment-shell';
import { OrcaStreamCurrentCard } from '../components/orca-stream-current-card';
import { OrcaStreamEditForm } from '../components/orca-stream-edit-form';
import { OrcaStreamHistoryTimeline } from '../components/orca-stream-history-timeline';
import {
  CancelInstructionModal,
  CutoffChangedModal,
  DiscardChangesModal,
  PauseInstructionModal,
  ResumeInstructionModal,
} from '../components/orca-stream-manage-modals';
import {
  OrcaStreamManageSkeleton,
  OrcaStreamManageStatusScreen,
  type OrcaStreamManageStatusScreenKind,
} from '../components/orca-stream-manage-status-screen';
import {
  OrcaStreamAlertBanner,
  type OrcaStreamBannerTone,
} from '../components/orca-stream-status-screen';
import { ORCA_STREAM_PATH, ORCA_STREAM_STATUS_META } from '../constants/orca-stream';
import { ORCA_STREAM_MANAGE_COPY as M } from '../constants/orca-stream-manage';
import { PROGRAM_CONSENT_PATH } from '../constants/program-consent';
import type {
  MutateOrcaStreamInstructionResult,
  OrcaStreamCancelPayload,
  OrcaStreamManageCutoffSchedule,
  OrcaStreamManageFieldErrors,
  OrcaStreamManageInitialState,
  OrcaStreamManageWorkspaceData,
  OrcaStreamPausePayload,
  OrcaStreamResumePayload,
  OrcaStreamUpdatePayload,
} from '../types/orca-stream-manage';

interface OrcaStreamManageViewProps {
  instructionId: string;
  initialState: OrcaStreamManageInitialState;
}

type PendingCutoffAction =
  | { kind: 'update'; payload: OrcaStreamUpdatePayload }
  | { kind: 'pause'; payload: OrcaStreamPausePayload }
  | { kind: 'resume'; payload: OrcaStreamResumePayload }
  | { kind: 'cancel'; payload: OrcaStreamCancelPayload };

/**
 * Tampilan Utama PB-18: Perubahan, Penonaktifan, dan Pembatalan Instruksi
 * (/orca-stream/instruksi/[id]) sesuai wf18 & mo18.
 */
export function OrcaStreamManageView({
  instructionId,
  initialState,
}: OrcaStreamManageViewProps) {
  const [workspace, setWorkspace] = React.useState<OrcaStreamManageWorkspaceData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [statusScreen, setStatusScreen] = React.useState<
    'none' | 'loading' | OrcaStreamManageStatusScreenKind
  >(() => (initialState.kind === 'ready' ? 'none' : initialState.kind));
  const [statusMessage, setStatusMessage] = React.useState<string | undefined>(() =>
    initialState.kind === 'ready' ? undefined : initialState.message
  );
  const [statusDetail, setStatusDetail] = React.useState<string | undefined>(() =>
    initialState.kind === 'forbidden' ? initialState.reasonDetail : undefined
  );
  const [statusAction, setStatusAction] = React.useState<{
    href: string;
    label: string;
  } | null>(() =>
    initialState.kind === 'inactive_account' || initialState.kind === 'forbidden'
      ? { href: initialState.actionHref, label: initialState.actionLabel }
      : null
  );

  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const [topBanner, setTopBanner] = React.useState<{
    tone: OrcaStreamBannerTone;
    message: string;
    canRetry?: boolean;
  } | null>(null);
  const [formBanner, setFormBanner] = React.useState<{
    tone: OrcaStreamBannerTone;
    message: string;
  } | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = React.useState<OrcaStreamManageFieldErrors>({});

  const [activeModal, setActiveModal] = React.useState<
    'none' | 'pause' | 'resume' | 'cancel' | 'discard' | 'cutoff_changed'
  >('none');
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [refreshedSchedule, setRefreshedSchedule] =
    React.useState<OrcaStreamManageCutoffSchedule | null>(null);
  const [pendingCutoffAction, setPendingCutoffAction] = React.useState<PendingCutoffAction | null>(
    null
  );
  const [resetSignal, setResetSignal] = React.useState(0);
  const [isMutating, setIsMutating] = React.useState(false);
  const [isReloading, setIsReloading] = React.useState(false);

  React.useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 6500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const shellUser =
    workspace?.user ??
    (initialState.kind === 'ready' ? initialState.data.user : initialState.sessionUser);

  const handleReload = async () => {
    setIsReloading(true);
    setStatusScreen('loading');
    setTopBanner(null);
    setFormBanner(null);
    setServerFieldErrors({});
    setModalError(null);
    setRefreshedSchedule(null);
    setPendingCutoffAction(null);

    try {
      const result = await loadOrcaStreamInstructionDetailAction(instructionId);
      if (result.ok) {
        setWorkspace(result.data);
        setStatusScreen('none');
        setStatusMessage(undefined);
        setStatusDetail(undefined);
        return;
      }

      if (result.code === 'UNAUTHENTICATED') {
        setStatusScreen('session_expired');
        setStatusMessage(result.message);
        return;
      }
      if (result.code === 'INACTIVE_ACCOUNT') {
        setStatusScreen('inactive_account');
        setStatusMessage(result.message);
        setStatusAction(
          result.actionHref && result.actionLabel
            ? { href: result.actionHref, label: result.actionLabel }
            : null
        );
        return;
      }
      if (result.code === 'FORBIDDEN_NOT_OWNER' || result.code === 'ROLE_NOT_ALLOWED') {
        setStatusScreen('forbidden');
        setStatusMessage(result.message);
        setStatusDetail(result.reasonDetail);
        setStatusAction(
          result.actionHref && result.actionLabel
            ? { href: result.actionHref, label: result.actionLabel }
            : null
        );
        return;
      }
      if (result.code === 'NOT_FOUND') {
        setStatusScreen('not_found');
        setStatusMessage(result.message);
        return;
      }
      setStatusScreen('load_failed');
      setStatusMessage(result.message);
    } catch {
      setStatusScreen('load_failed');
      setStatusMessage(M.ef01LoadBanner);
    } finally {
      setIsReloading(false);
    }
  };

  const applyMutationResult = (
    result: MutateOrcaStreamInstructionResult,
    origin: PendingCutoffAction
  ) => {
    if (result.ok) {
      setWorkspace(result.workspace);
      setActiveModal('none');
      setModalError(null);
      setFormBanner(null);
      setServerFieldErrors({});
      setRefreshedSchedule(null);
      setPendingCutoffAction(null);
      setToastMessage(result.message);

      // EF-03: Jika integrasi belum terkonfirmasi, tampilkan banner jujur "Menunggu Verifikasi".
      if (result.processingStatus === 'UNCONFIRMED_INTEGRATION') {
        setTopBanner({
          tone: 'warning',
          message: M.ef03UnconfirmedBanner,
        });
      } else {
        setTopBanner(null);
      }
      return;
    }

    if (result.latestWorkspace) {
      setWorkspace(result.latestWorkspace);
    }

    if (result.code === 'UNAUTHENTICATED') {
      setActiveModal('none');
      setStatusScreen('session_expired');
      setStatusMessage(result.message);
      return;
    }

    if (result.code === 'INACTIVE_ACCOUNT') {
      setActiveModal('none');
      setStatusScreen('inactive_account');
      setStatusMessage(result.message);
      return;
    }

    if (result.code === 'FORBIDDEN_NOT_OWNER' || result.code === 'ROLE_NOT_ALLOWED') {
      setActiveModal('none');
      setStatusScreen('forbidden');
      setStatusMessage(result.message);
      return;
    }

    if (result.code === 'NOT_FOUND') {
      setActiveModal('none');
      setStatusScreen('not_found');
      setStatusMessage(result.message);
      return;
    }

    // EF-05: Cut-off berubah saat konfirmasi -> tampilkan modal ringkasan periode terbaru
    if (result.code === 'CUTOFF_CHANGED' && result.refreshedSchedule) {
      setRefreshedSchedule(result.refreshedSchedule);
      setPendingCutoffAction(origin);
      setModalError(null);
      setActiveModal('cutoff_changed');
      return;
    }

    if (result.fieldErrors) {
      setServerFieldErrors(result.fieldErrors);
    }

    // AC-5: Gagal tidak pernah ditampilkan sebagai berhasil
    if (origin.kind === 'update') {
      setFormBanner({
        tone: 'error',
        message: result.message || M.ac5FailedBanner,
      });
    } else {
      setModalError(result.message || M.ac5FailedBanner);
    }
  };

  const handleSubmitUpdate = async (payload: OrcaStreamUpdatePayload) => {
    setIsMutating(true);
    setFormBanner(null);
    setServerFieldErrors({});
    try {
      const result = await updateOrcaStreamInstructionAction(payload);
      applyMutationResult(result, { kind: 'update', payload });
    } catch {
      setFormBanner({ tone: 'error', message: M.ef02SaveBanner });
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmPause = async (payload: OrcaStreamPausePayload) => {
    setIsMutating(true);
    setModalError(null);
    setServerFieldErrors({});
    try {
      const result = await pauseOrcaStreamInstructionAction(payload);
      applyMutationResult(result, { kind: 'pause', payload });
    } catch {
      setModalError(M.ef02SaveBanner);
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmResume = async (payload: OrcaStreamResumePayload) => {
    setIsMutating(true);
    setModalError(null);
    try {
      const result = await resumeOrcaStreamInstructionAction(payload);
      applyMutationResult(result, { kind: 'resume', payload });
    } catch {
      setModalError(M.ef02SaveBanner);
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmCancel = async (payload: OrcaStreamCancelPayload) => {
    setIsMutating(true);
    setModalError(null);
    setServerFieldErrors({});
    try {
      const result = await cancelOrcaStreamInstructionAction(payload);
      applyMutationResult(result, { kind: 'cancel', payload });
    } catch {
      setModalError(M.ef02SaveBanner);
    } finally {
      setIsMutating(false);
    }
  };

  const handleReconfirmAfterCutoffChange = async () => {
    if (!pendingCutoffAction || !refreshedSchedule || !workspace) return;

    const latestVersion = workspace.instruction.version;
    const latestEffectiveDate = refreshedSchedule.effectiveDateIso;
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (pendingCutoffAction.kind === 'update') {
      await handleSubmitUpdate({
        ...pendingCutoffAction.payload,
        expectedVersion: latestVersion,
        expectedEffectiveDate: latestEffectiveDate,
        idempotencyKey: `upd-${workspace.instruction.id}-v${latestVersion}-${suffix}`,
      });
      return;
    }
    if (pendingCutoffAction.kind === 'pause') {
      await handleConfirmPause({
        ...pendingCutoffAction.payload,
        expectedVersion: latestVersion,
        expectedEffectiveDate: latestEffectiveDate,
        idempotencyKey: `pause-${workspace.instruction.id}-v${latestVersion}-${suffix}`,
      });
      return;
    }
    if (pendingCutoffAction.kind === 'resume') {
      await handleConfirmResume({
        ...pendingCutoffAction.payload,
        expectedVersion: latestVersion,
        expectedEffectiveDate: latestEffectiveDate,
        idempotencyKey: `resume-${workspace.instruction.id}-v${latestVersion}-${suffix}`,
      });
      return;
    }
    await handleConfirmCancel({
      ...pendingCutoffAction.payload,
      expectedVersion: latestVersion,
      expectedEffectiveDate: latestEffectiveDate,
      idempotencyKey: `cancel-${workspace.instruction.id}-v${latestVersion}-${suffix}`,
    });
  };

  const renderContent = () => {
    if (statusScreen === 'loading') {
      return <OrcaStreamManageSkeleton />;
    }

    if (statusScreen !== 'none') {
      return (
        <OrcaStreamManageStatusScreen
          kind={statusScreen}
          message={statusMessage}
          reasonDetail={statusDetail}
          actionHref={statusAction?.href}
          actionLabel={statusAction?.label}
          onRetry={statusScreen === 'load_failed' ? () => void handleReload() : undefined}
          isRetrying={isReloading}
        />
      );
    }

    if (!workspace) {
      return (
        <OrcaStreamManageStatusScreen
          kind="load_failed"
          message={M.ef01LoadBanner}
          onRetry={() => void handleReload()}
          isRetrying={isReloading}
        />
      );
    }

    const { instruction, capabilities, currentCutoffSchedule } = workspace;
    const statusMeta = ORCA_STREAM_STATUS_META[instruction.status];

    return (
      <div className="space-y-5">
        {/* Toast Sukses AC-2 / AC-3 */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed left-1/2 top-4 z-50 flex w-[calc(100%-32px)] max-w-md -translate-x-1/2 items-start gap-3 rounded-orca-card border border-orca-status-success bg-orca-status-success-bg p-4 text-sm font-medium text-orca-ink-heading shadow-orca-modal"
          >
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="flex-1">{toastMessage}</p>
          </div>
        )}

        {/* Navigasi Kembali Mobile & Breadcrumb Desktop sesuai wf18 & mo18 */}
        <div className="lg:hidden">
          <Link
            href={ORCA_STREAM_PATH}
            className="inline-flex min-h-[48px] items-center gap-2 text-sm font-semibold text-orca-secondary hover:underline"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            <span>{M.backToStreamLabel}</span>
          </Link>
        </div>

        <div className="hidden min-h-[48px] items-center justify-between lg:flex">
          <p className="text-sm text-orca-ink-muted">
            <Link href={ORCA_STREAM_PATH} className="hover:text-orca-primary hover:underline">
              {M.backToStreamLabel}
            </Link>
            <span className="mx-1.5">/</span>
            <span className="tabular-nums">Instruksi #{instruction.referenceCode}</span>
            <span className="mx-1.5">/</span>
            <span className="font-semibold text-orca-ink-heading">Kelola</span>
          </p>
          <div className="flex min-h-[48px] items-center gap-2 rounded-orca-btn border border-orca-border-subtle bg-white px-3.5 text-sm font-semibold text-orca-ink-heading">
            <User className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            <span>{workspace.user.fullName}</span>
          </div>
        </div>

        {/* Banner Kondisi Khusus (AF-03, AF-07, EF-03) */}
        {capabilities.lockMessage && (
          <OrcaStreamAlertBanner
            tone={
              capabilities.lockReasonCode === 'CONSENT_INVALID' ||
              capabilities.lockReasonCode === 'PROGRAM_INACTIVE'
                ? 'error'
                : capabilities.lockReasonCode === 'PAUSED_MUST_RESUME_FIRST'
                  ? 'warning'
                  : 'info'
            }
            message={capabilities.lockMessage}
            actionLabel={
              capabilities.lockReasonCode === 'CONSENT_INVALID'
                ? 'Periksa Persetujuan Program'
                : undefined
            }
            actionHref={
              capabilities.lockReasonCode === 'CONSENT_INVALID'
                ? PROGRAM_CONSENT_PATH
                : undefined
            }
          />
        )}

        {topBanner && (
          <OrcaStreamAlertBanner
            tone={topBanner.tone}
            message={topBanner.message}
            actionLabel={topBanner.canRetry ? 'Coba Lagi' : undefined}
            onAction={topBanner.canRetry ? () => void handleReload() : undefined}
            isActionLoading={isReloading}
          />
        )}

        {/* Header Halaman + Status Badge Terkini */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
              {M.pageTitle}
            </h1>
            <p className="mt-1 text-sm text-orca-ink-body">
              Ubah nominal/jadwal, nonaktifkan sementara, atau batalkan instruksi investasi berkala Anda.
            </p>
          </div>
          <Badge variant={statusMeta.tone}>{statusMeta.label}</Badge>
        </header>

        {/* Grid 2 Kolom Desktop / 1 Kolom Mobile sesuai wf18 & mo18 */}
        <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
          <OrcaStreamCurrentCard
            workspace={workspace}
            isBusy={isMutating}
            onScrollToEdit={() => {
              document
                .getElementById('form-ubah-instruksi')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            onOpenPauseModal={() => {
              setModalError(null);
              setServerFieldErrors({});
              setActiveModal('pause');
            }}
            onOpenResumeModal={() => {
              setModalError(null);
              setActiveModal('resume');
            }}
            onOpenCancelModal={() => {
              setModalError(null);
              setServerFieldErrors({});
              setActiveModal('cancel');
            }}
            onScrollToHistory={() => {
              document
                .getElementById('riwayat-perubahan-instruksi')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />

          <OrcaStreamEditForm
            workspace={workspace}
            serverFieldErrors={serverFieldErrors}
            formBanner={formBanner}
            isSubmitting={isMutating}
            refreshedScheduleOverride={refreshedSchedule}
            resetSignal={resetSignal}
            onSubmitUpdate={(payload) => void handleSubmitUpdate(payload)}
            onRequestCancelEdit={(hasUnsavedChanges) => {
              if (hasUnsavedChanges) {
                setActiveModal('discard');
              } else {
                setFormBanner(null);
                setServerFieldErrors({});
              }
            }}
            onClearFormBanner={() => setFormBanner(null)}
          />
        </div>

        {/* Timeline Riwayat Perubahan Instruksi */}
        <OrcaStreamHistoryTimeline
          histories={workspace.histories}
          referenceCode={instruction.referenceCode}
          processingStatus={instruction.processingStatus}
        />

        {/* Modal Konfirmasi Penonaktifan Sementara (Pause) */}
        <PauseInstructionModal
          isOpen={activeModal === 'pause'}
          onClose={() => setActiveModal('none')}
          instruction={instruction}
          effectiveSchedule={currentCutoffSchedule}
          isSubmitting={isMutating}
          serverError={modalError}
          fieldErrors={serverFieldErrors}
          onConfirm={(payload) => void handleConfirmPause(payload)}
        />

        {/* Modal Konfirmasi Aktivasi Kembali (Resume) */}
        <ResumeInstructionModal
          isOpen={activeModal === 'resume'}
          onClose={() => setActiveModal('none')}
          instruction={instruction}
          effectiveSchedule={currentCutoffSchedule}
          isSubmitting={isMutating}
          serverError={modalError}
          onConfirm={(payload) => void handleConfirmResume(payload)}
        />

        {/* Modal Konfirmasi Pembatalan Permanen (Cancel) */}
        <CancelInstructionModal
          isOpen={activeModal === 'cancel'}
          onClose={() => setActiveModal('none')}
          instruction={instruction}
          effectiveSchedule={currentCutoffSchedule}
          isSubmitting={isMutating}
          serverError={modalError}
          fieldErrors={serverFieldErrors}
          onConfirm={(payload) => void handleConfirmCancel(payload)}
        />

        {/* Modal AF-06: Batalkan Perubahan Form */}
        <DiscardChangesModal
          isOpen={activeModal === 'discard'}
          onClose={() => setActiveModal('none')}
          onConfirmDiscard={() => {
            setResetSignal((prev) => prev + 1);
            setFormBanner(null);
            setServerFieldErrors({});
            setActiveModal('none');
          }}
        />

        {/* Modal EF-05: Cut-off Berubah Saat Konfirmasi */}
        <CutoffChangedModal
          isOpen={activeModal === 'cutoff_changed'}
          onClose={() => {
            setActiveModal('none');
            setPendingCutoffAction(null);
          }}
          refreshedSchedule={refreshedSchedule}
          isSubmitting={isMutating}
          onReconfirm={() => void handleReconfirmAfterCutoffChange()}
        />
      </div>
    );
  };

  return (
    <InvestmentShell user={shellUser} activeNav="orca-stream">
      {renderContent()}
    </InvestmentShell>
  );
}
