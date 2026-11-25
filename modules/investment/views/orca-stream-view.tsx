'use client';

import * as React from 'react';
import { Building2, CheckCircle2, User } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import {
  createOrcaStreamInstructionAction,
  loadOrcaStreamWorkspaceAction,
} from '../actions/orca-stream-action';
import { InvestmentShell } from '../components/investment-shell';
import { OrcaStreamForm, type OrcaStreamSubmitPayload } from '../components/orca-stream-form';
import { OrcaStreamInstructionList } from '../components/orca-stream-instruction-list';
import { OrcaStreamResultCard } from '../components/orca-stream-result-card';
import {
  OrcaStreamSkeleton,
  OrcaStreamStatusScreen,
  type OrcaStreamBannerTone,
  type OrcaStreamStatusScreenKind,
} from '../components/orca-stream-status-screen';
import { ORCA_STREAM_COPY as C } from '../constants/orca-stream';
import type {
  OrcaStreamFieldErrors,
  OrcaStreamInitialState,
  OrcaStreamInstructionRecord,
  OrcaStreamWorkspaceData,
} from '../types/orca-stream';

interface OrcaStreamViewProps {
  preselectedProductSlug?: string | null;
  initialState: OrcaStreamInitialState;
}

interface BannerState {
  tone: OrcaStreamBannerTone;
  message: string;
  actionLabel?: string;
  actionHref?: string;
  canRetry?: boolean;
}

/**
 * Tampilan Utama PB-17: Pengaturan Instruksi Investasi Berkala (Orca Stream — /orca-stream).
 */
export function OrcaStreamView({
  preselectedProductSlug,
  initialState,
}: OrcaStreamViewProps) {
  const [workspace, setWorkspace] = React.useState<OrcaStreamWorkspaceData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [statusScreen, setStatusScreen] = React.useState<
    'none' | 'loading' | OrcaStreamStatusScreenKind
  >(() => (initialState.kind === 'ready' ? 'none' : initialState.kind));
  const [statusMessage, setStatusMessage] = React.useState<string | undefined>(() =>
    initialState.kind === 'ready' ? undefined : initialState.message
  );
  const [statusDetail, setStatusDetail] = React.useState<string | undefined>(() =>
    initialState.kind === 'role_not_allowed' ? initialState.reasonDetail : undefined
  );
  const [statusAction, setStatusAction] = React.useState<{
    href: string;
    label: string;
  } | null>(() =>
    initialState.kind === 'inactive_account' || initialState.kind === 'role_not_allowed'
      ? { href: initialState.actionHref, label: initialState.actionLabel }
      : null
  );

  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = React.useState<OrcaStreamFieldErrors>({});
  const [cutoffWarning, setCutoffWarning] = React.useState<{
    message: string;
    nextEffectiveDateIso: string;
  } | null>(null);
  const [modalState, setModalState] = React.useState<'none' | 'af04' | 'ef03'>('none');
  const [createdResult, setCreatedResult] = React.useState<OrcaStreamInstructionRecord | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isReloading, setIsReloading] = React.useState(false);

  const shellUser =
    workspace?.user ??
    (initialState.kind === 'ready' ? initialState.data.user : initialState.sessionUser);

  const handleReloadWorkspace = async () => {
    setIsReloading(true);
    setStatusScreen('loading');
    setBanner(null);
    setServerFieldErrors({});
    setCutoffWarning(null);
    setModalState('none');

    try {
      const result = await loadOrcaStreamWorkspaceAction(preselectedProductSlug);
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

      if (result.code === 'ROLE_NOT_ALLOWED') {
        setStatusScreen('role_not_allowed');
        setStatusMessage(result.message);
        setStatusDetail(result.reasonDetail);
        setStatusAction(
          result.actionHref && result.actionLabel
            ? { href: result.actionHref, label: result.actionLabel }
            : null
        );
        return;
      }

      setStatusScreen('load_failed');
      setStatusMessage(result.message);
    } catch {
      setStatusScreen('load_failed');
      setStatusMessage(C.ef02Banner);
    } finally {
      setIsReloading(false);
    }
  };

  const handleSubmitInstruction = async (payload: OrcaStreamSubmitPayload) => {
    setIsSubmitting(true);
    setBanner(null);
    setServerFieldErrors({});
    setCutoffWarning(null);
    setModalState('none');

    try {
      const result = await createOrcaStreamInstructionAction(payload);

      if (result.ok) {
        setWorkspace(result.workspace);
        setCreatedResult(result.instruction);
        return;
      }

      if (result.latestWorkspace) {
        setWorkspace(result.latestWorkspace);
      }

      if (result.code === 'UNAUTHENTICATED') {
        setStatusScreen('session_expired');
        setStatusMessage(result.message);
        return;
      }

      if (result.code === 'INACTIVE_ACCOUNT') {
        setStatusScreen('inactive_account');
        setStatusMessage(result.message);
        return;
      }

      if (result.code === 'ROLE_NOT_ALLOWED') {
        setStatusScreen('role_not_allowed');
        setStatusMessage(result.message);
        return;
      }

      if (result.code === 'CONSENT_REVOKED_OR_EXPIRED') {
        setModalState('af04');
        return;
      }

      if (result.code === 'RULES_CHANGED') {
        setModalState('ef03');
        return;
      }

      if (result.code === 'SCHEDULE_PAST_CUTOFF' && result.nextEffectiveDateIso) {
        setCutoffWarning({
          message: result.message,
          nextEffectiveDateIso: result.nextEffectiveDateIso,
        });
      }

      if (result.fieldErrors) {
        setServerFieldErrors(result.fieldErrors);
      }

      setBanner({
        tone: result.code === 'CONSENT_REQUIRED' ? 'warning' : 'error',
        message: result.message,
        canRetry: result.code === 'SAVE_FAILED',
      });
    } catch {
      setBanner({
        tone: 'error',
        message: C.ef02Banner,
        canRetry: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderContent = () => {
    if (statusScreen === 'loading') {
      return <OrcaStreamSkeleton />;
    }

    if (statusScreen !== 'none') {
      return (
        <OrcaStreamStatusScreen
          kind={statusScreen}
          message={statusMessage}
          reasonDetail={statusDetail}
          actionHref={statusAction?.href}
          actionLabel={statusAction?.label}
          onRetry={
            statusScreen === 'load_failed' ? () => void handleReloadWorkspace() : undefined
          }
          isRetrying={isReloading}
        />
      );
    }

    if (!workspace) {
      return (
        <OrcaStreamStatusScreen
          kind="load_failed"
          message={C.ef02Banner}
          onRetry={() => void handleReloadWorkspace()}
          isRetrying={isReloading}
        />
      );
    }

    const isProgramActive =
      workspace.employeeContext.membershipActive && workspace.employeeContext.programActive;
    const hasActiveConsent = Boolean(workspace.activeConsent);

    return (
      <div className="space-y-5">
        {/* Bar Breadcrumb & Identitas Pengguna Desktop sesuai wf.17 & mo.17 */}
        <div className="hidden min-h-[48px] items-center justify-between lg:flex">
          <p className="text-sm text-orca-ink-muted">{C.breadcrumb}</p>
          <div className="flex min-h-[48px] items-center gap-2 rounded-orca-btn border border-orca-border-subtle bg-white px-3.5 text-sm font-semibold text-orca-ink-heading">
            <User className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            <span>{workspace.user.fullName}</span>
          </div>
        </div>

        {/* Header Halaman & Badge Status Program / Persetujuan */}
        <header>
          <h1 className="font-heading text-2xl font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-orca-ink-body">{C.pageSubtitle}</p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {workspace.employeeContext.companyName && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orca-ink-heading">
                <Building2 className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
                <span>{workspace.employeeContext.companyName}</span>
              </span>
            )}
            <Badge variant={isProgramActive ? 'success' : 'warning'} size="sm">
              {isProgramActive ? 'Program Aktif' : 'Belum Tersedia'}
            </Badge>
            <Badge variant={hasActiveConsent ? 'success' : 'warning'} size="sm">
              {hasActiveConsent ? (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Persetujuan Berlaku</span>
                </span>
              ) : (
                'Persetujuan Belum Ada'
              )}
            </Badge>
          </div>
        </header>

        {/* Layar Hasil Penyimpanan atau Formulir Pengaturan */}
        {createdResult ? (
          <OrcaStreamResultCard
            instruction={createdResult}
            onCreateAnother={() => {
              setCreatedResult(null);
              setBanner(null);
              setServerFieldErrors({});
            }}
          />
        ) : (
          <OrcaStreamForm
            key={`${workspace.rules?.programTermId ?? 'no-rules'}-${workspace.activeConsent?.id ?? 'no-consent'}-${workspace.fetchedAt}`}
            workspace={workspace}
            banner={banner}
            serverFieldErrors={serverFieldErrors}
            cutoffWarning={cutoffWarning}
            modalState={modalState}
            isSubmitting={isSubmitting}
            onSubmitInstruction={handleSubmitInstruction}
            onReloadWorkspace={handleReloadWorkspace}
            onCloseModal={() => setModalState('none')}
            onClearBanner={() => setBanner(null)}
            onClearCutoffWarning={() => setCutoffWarning(null)}
          />
        )}

        {/* Daftar Instruksi Tersimpan & Riwayat Perubahan */}
        <OrcaStreamInstructionList instructions={workspace.instructions} />
      </div>
    );
  };

  return (
    <InvestmentShell user={shellUser} activeNav="orca-stream">
      {renderContent()}
    </InvestmentShell>
  );
}
