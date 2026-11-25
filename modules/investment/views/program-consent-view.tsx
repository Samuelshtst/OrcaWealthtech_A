'use client';

import * as React from 'react';
import {
  loadProgramConsentWorkspaceAction,
  revokeProgramConsentAction,
  submitProgramConsentAction,
  updateProgramConsentAction,
} from '../actions/program-consent-action';
import { InvestmentShell } from '../components/investment-shell';
import { ProgramConsentActiveCard } from '../components/program-consent-active-card';
import {
  ProgramConsentForm,
  type ProgramConsentFormPayload,
} from '../components/program-consent-form';
import { ProgramConsentHistoryList } from '../components/program-consent-history-list';
import {
  ProgramConsentAlertBanner,
  ProgramConsentSkeleton,
  ProgramConsentStatusScreen,
  type ProgramConsentBannerTone,
  type ProgramConsentStatusScreenKind,
} from '../components/program-consent-status-screen';
import { PROGRAM_CONSENT_COPY as C } from '../constants/program-consent';
import type {
  ProgramConsentFieldErrors,
  ProgramConsentInitialState,
  ProgramConsentWorkspaceData,
} from '../types/program-consent';

interface ProgramConsentViewProps {
  preselectedProductSlug?: string | null;
  initialState: ProgramConsentInitialState;
}

interface BannerState {
  tone: ProgramConsentBannerTone;
  message: string;
  canRetry?: boolean;
}

/**
 * Tampilan Utama PB-16: Persetujuan Eksplisit Program Investasi (/program/persetujuan).
 * Menangani:
 * - Alur 2 langkah persetujuan eksplisit (Tinjau -> Konfirmasi)
 * - Ringkasan instruksi aktif (AF-03) + Ubah nominal/persentase/produk + Hentikan/Cabut persetujuan
 * - Riwayat persetujuan & log audit trail
 * - Seluruh alur alternatif & galat (AF-01..AF-06, EF-01..EF-04) sesuai wf16 & mo16.
 */
export function ProgramConsentView({
  preselectedProductSlug,
  initialState,
}: ProgramConsentViewProps) {
  const [workspace, setWorkspace] = React.useState<ProgramConsentWorkspaceData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [statusScreen, setStatusScreen] = React.useState<
    'none' | 'loading' | ProgramConsentStatusScreenKind
  >(() => {
    if (initialState.kind === 'ready') return 'none';
    return initialState.kind;
  });
  const [statusMessage, setStatusMessage] = React.useState<string | undefined>(() =>
    initialState.kind === 'ready' ? undefined : initialState.message
  );
  const [statusDetail, setStatusDetail] = React.useState<string | undefined>(() =>
    initialState.kind === 'not_eligible' ? initialState.reasonDetail : undefined
  );
  const [statusAction, setStatusAction] = React.useState<{
    href: string;
    label: string;
  } | null>(() =>
    initialState.kind === 'inactive_account' || initialState.kind === 'not_eligible'
      ? { href: initialState.actionHref, label: initialState.actionLabel }
      : null
  );

  const [isEditingActive, setIsEditingActive] = React.useState(false);
  const [isJustRecorded, setIsJustRecorded] = React.useState(false);
  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = React.useState<ProgramConsentFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isRevoking, setIsRevoking] = React.useState(false);
  const [revokeError, setRevokeError] = React.useState<string | null>(null);
  const [isReloading, setIsReloading] = React.useState(false);

  const shellUser =
    workspace?.user ??
    (initialState.kind === 'ready' ? initialState.data.user : initialState.sessionUser);

  const handleReloadWorkspace = async () => {
    setIsReloading(true);
    setStatusScreen('loading');
    setBanner(null);

    try {
      const result = await loadProgramConsentWorkspaceAction(preselectedProductSlug);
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

      if (result.code === 'NOT_ELIGIBLE') {
        setStatusScreen('not_eligible');
        setStatusMessage(result.message);
        setStatusDetail(result.reasonDetail);
        setStatusAction(
          result.actionHref && result.actionLabel
            ? { href: result.actionHref, label: result.actionLabel }
            : null
        );
        return;
      }

      if (result.code === 'NO_TERMS') {
        setStatusScreen('no_terms');
        setStatusMessage(result.message);
        return;
      }

      setStatusScreen('load_failed');
      setStatusMessage(result.message);
    } catch {
      setStatusScreen('load_failed');
      setStatusMessage(C.ef03Banner);
    } finally {
      setIsReloading(false);
    }
  };

  const handleConfirmSubmit = async (payload: ProgramConsentFormPayload) => {
    setIsSubmitting(true);
    setBanner(null);
    setServerFieldErrors({});

    try {
      if (isEditingActive && payload.activeConsentId) {
        const result = await updateProgramConsentAction(payload);
        if (result.ok) {
          setWorkspace(result.workspace);
          setIsEditingActive(false);
          setIsJustRecorded(true);
          setBanner({ tone: 'success', message: result.message });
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
          return;
        }
        if (result.code === 'TERMS_VERSION_CHANGED' && result.latestTerm) {
          setWorkspace((prev) =>
            prev ? { ...prev, activeTerm: result.latestTerm! } : prev
          );
          setBanner({ tone: 'info', message: result.message });
          return;
        }
        if (result.code === 'NO_TERMS') {
          setStatusScreen('no_terms');
          setStatusMessage(result.message);
          return;
        }
        if (result.fieldErrors) {
          setServerFieldErrors(result.fieldErrors);
        }
        setBanner({
          tone: 'error',
          message: result.message,
          canRetry: result.code === 'SAVE_FAILED',
        });
        return;
      }

      const result = await submitProgramConsentAction(payload);
      if (result.ok) {
        setWorkspace(result.workspace);
        setIsEditingActive(false);
        setIsJustRecorded(result.mode !== 'already_active');
        setBanner({
          tone: result.mode === 'already_active' ? 'info' : 'success',
          message: result.message,
        });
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
        return;
      }
      if (result.code === 'TERMS_VERSION_CHANGED' && result.latestTerm) {
        setWorkspace((prev) =>
          prev ? { ...prev, activeTerm: result.latestTerm! } : prev
        );
        setBanner({ tone: 'info', message: result.message });
        return;
      }
      if (result.code === 'NO_TERMS') {
        setStatusScreen('no_terms');
        setStatusMessage(result.message);
        return;
      }
      if (result.fieldErrors) {
        setServerFieldErrors(result.fieldErrors);
      }
      setBanner({
        tone: 'error',
        message: result.message,
        canRetry: result.code === 'SAVE_FAILED',
      });
    } catch {
      setBanner({
        tone: 'error',
        message: C.ef03Banner,
        canRetry: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeConfirm = async (payload: {
    consentId: string;
    revokeReason: string;
    confirmRevoke: true;
  }): Promise<boolean> => {
    setIsRevoking(true);
    setRevokeError(null);
    setBanner(null);

    try {
      const result = await revokeProgramConsentAction(payload);
      if (result.ok) {
        setWorkspace(result.workspace);
        setIsEditingActive(false);
        setIsJustRecorded(false);
        setBanner({ tone: 'info', message: result.message });
        return true;
      }

      if (result.code === 'UNAUTHENTICATED') {
        setStatusScreen('session_expired');
        setStatusMessage(result.message);
        return false;
      }
      if (result.code === 'INACTIVE_ACCOUNT') {
        setStatusScreen('inactive_account');
        setStatusMessage(result.message);
        return false;
      }

      setRevokeError(result.message);
      return false;
    } catch {
      setRevokeError(C.ef03Banner);
      return false;
    } finally {
      setIsRevoking(false);
    }
  };

  const handleCancelExit = () => {
    setServerFieldErrors({});
    if (isEditingActive) {
      setIsEditingActive(false);
      setBanner({
        tone: 'info',
        message: 'Perubahan dibatalkan. Persetujuan aktif Anda sebelumnya tetap berlaku.',
      });
      return;
    }
    setBanner({
      tone: 'info',
      message: C.af04Banner,
    });
  };

  const renderMainContent = () => {
    if (statusScreen === 'loading') {
      return <ProgramConsentSkeleton />;
    }

    if (statusScreen !== 'none') {
      return (
        <ProgramConsentStatusScreen
          kind={statusScreen}
          message={statusMessage}
          reasonDetail={statusDetail}
          actionHref={statusAction?.href}
          actionLabel={statusAction?.label}
          onRetry={
            statusScreen === 'load_failed' || statusScreen === 'no_terms'
              ? () => void handleReloadWorkspace()
              : undefined
          }
          isRetrying={isReloading}
        />
      );
    }

    if (!workspace) {
      return (
        <ProgramConsentStatusScreen
          kind="load_failed"
          message={C.ef03Banner}
          onRetry={() => void handleReloadWorkspace()}
          isRetrying={isReloading}
        />
      );
    }

    const showForm = !workspace.activeConsent || isEditingActive;

    return (
      <div>
        {showForm ? (
          <ProgramConsentForm
            key={`${isEditingActive ? 'update' : 'initial'}-${workspace.activeConsent?.id ?? 'none'}-${workspace.activeTerm.id}`}
            mode={isEditingActive ? 'update' : 'initial'}
            eligibility={workspace.eligibility}
            products={workspace.products}
            initialProductId={workspace.preselectedProductId}
            activeTerm={workspace.activeTerm}
            existingConsent={isEditingActive ? workspace.activeConsent : null}
            banner={banner}
            serverFieldErrors={serverFieldErrors}
            isSubmitting={isSubmitting}
            onConfirmSubmit={handleConfirmSubmit}
            onCancelExit={handleCancelExit}
            onClearBanner={() => setBanner(null)}
          />
        ) : (
          <div>
            <header>
              <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
                {C.pageTitle}
              </h1>
              <p className="mt-1 text-sm text-orca-ink-body">
                Ringkasan status persetujuan dan instruksi investasi berkala Anda melalui payroll{' '}
                <strong className="font-semibold text-orca-ink-heading">
                  {workspace.eligibility.companyName}
                </strong>
                .
              </p>
            </header>

            {banner && (
              <ProgramConsentAlertBanner tone={banner.tone} message={banner.message} />
            )}

            <div className="mt-6">
              <ProgramConsentActiveCard
                consent={workspace.activeConsent!}
                eligibility={workspace.eligibility}
                isJustRecorded={isJustRecorded}
                isRevoking={isRevoking}
                revokeError={revokeError}
                onStartEdit={() => {
                  setBanner(null);
                  setServerFieldErrors({});
                  setIsEditingActive(true);
                }}
                onRevokeConfirm={handleRevokeConfirm}
              />
            </div>
          </div>
        )}

        {/* Riwayat Persetujuan & Bukti Audit */}
        <ProgramConsentHistoryList
          history={workspace.consentHistory}
          auditTrail={workspace.auditTrail}
        />
      </div>
    );
  };

  return (
    <InvestmentShell user={shellUser} activeNav="program">
      {renderMainContent()}
    </InvestmentShell>
  );
}
