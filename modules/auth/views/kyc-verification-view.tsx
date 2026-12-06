'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, FlaskConical, ShieldAlert } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  reloadKycStatusAction,
  simulateKycPartnerCallbackAction,
  submitKycApplicationAction,
} from '../actions/kyc-action';
import { KycInfoConsentCard } from '../components/kyc-info-consent-card';
import { KycRequiredGate } from '../components/kyc-required-gate';
import { KycStatusPanel } from '../components/kyc-status-panel';
import { KycStepIndicator, type KycWizardStep } from '../components/kyc-step-indicator';
import {
  KycSubmissionForm,
  type KycSubmissionFormPayload,
} from '../components/kyc-submission-form';
import { ProfileShell } from '../components/profile-shell';
import { DASHBOARD_ROUTES } from '../constants/login';
import { KYC_COPY as M } from '../constants/kyc';
import type {
  KycFormFieldErrors,
  KycPartnerCallbackTarget,
  KycWorkspaceData,
  KycWorkspaceInitialState,
} from '../types/kyc';

interface KycVerificationViewProps {
  initialState: KycWorkspaceInitialState;
}

/**
 * Halaman penuh Verifikasi Identitas KYC melalui Mitra (PB-27) sesuai wf27 & mo27.
 */
export function KycVerificationView({ initialState }: KycVerificationViewProps) {
  const readyWorkspace = initialState.kind === 'ready' ? initialState.data : null;

  const [workspace, setWorkspace] = React.useState<KycWorkspaceData | null>(readyWorkspace);
  const [step, setStep] = React.useState<KycWizardStep>(() =>
    readyWorkspace?.latestSubmission ? 3 : 1
  );
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const [consentError, setConsentError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isReloading, setIsReloading] = React.useState(false);
  const [isSimulatingCallback, setIsSimulatingCallback] = React.useState(false);
  const [formServerError, setFormServerError] = React.useState<string | null>(null);
  const [formFieldErrors, setFormFieldErrors] = React.useState<KycFormFieldErrors>({});
  const [duplicateWarning, setDuplicateWarning] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<{
    tone: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (initialState.kind === 'role_not_allowed') {
    const dashboardPath = DASHBOARD_ROUTES[initialState.sessionUser.accountType].path;
    return (
      <ProfileShell user={initialState.sessionUser} activeNav="kyc">
        <Card className="mx-auto max-w-[640px] py-10 text-center">
          <ShieldAlert
            className="mx-auto h-12 w-12 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <h1 className="mt-4 font-heading text-2xl font-bold text-orca-ink-heading">
            {M.roleNotAllowedTitle}
          </h1>
          <p className="mt-2 text-sm text-orca-ink-body">{initialState.message}</p>
          <div className="mt-6 flex justify-center">
            <Link
              href={dashboardPath}
              className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              Kembali ke Dashboard
            </Link>
          </div>
        </Card>
      </ProfileShell>
    );
  }

  if (initialState.kind === 'load_failed' || !workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-orca-surface-canvas p-4">
        <Card className="w-full max-w-md text-center">
          <AlertCircle
            className="mx-auto h-10 w-10 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <h1 className="mt-3 font-heading text-xl font-bold text-orca-ink-heading">
            Gagal Memuat Verifikasi KYC
          </h1>
          <p className="mt-2 text-sm text-orca-ink-body">
            {initialState.kind === 'load_failed'
              ? initialState.message
              : 'Status verifikasi KYC belum dapat dimuat.'}
          </p>
          <Button
            type="button"
            className="mt-5 w-full"
            onClick={() => window.location.reload()}
          >
            {M.retryButton}
          </Button>
        </Card>
      </div>
    );
  }

  const dashboardPath = DASHBOARD_ROUTES[workspace.sessionUser.accountType].path;

  const handleContinueFromInfo = () => {
    if (!consentAccepted) {
      setConsentError(M.consentRequiredError);
      return;
    }
    setConsentError(null);
    setFormServerError(null);
    setFormFieldErrors({});
    setDuplicateWarning(null);
    setStep(2);
  };

  const handleSubmitForm = async (payload: KycSubmissionFormPayload) => {
    setFormServerError(null);
    setFormFieldErrors({});
    setDuplicateWarning(null);
    setIsSubmitting(true);

    try {
      const res = await submitKycApplicationAction(payload);
      if (res.ok) {
        setWorkspace(res.workspace);
        setStep(3);
        setToast({
          tone: res.hadTechnicalError ? 'warning' : 'success',
          message: res.message,
        });
        return;
      }

      if (res.code === 'VALIDATION_ERROR') {
        setFormFieldErrors(res.fieldErrors ?? {});
        setFormServerError(res.message);
        return;
      }

      if (res.code === 'PENDING_EXISTS') {
        setDuplicateWarning(res.message);
        return;
      }

      setFormServerError(res.message);
    } catch {
      setFormServerError(M.timeoutBanner);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReloadStatus = async () => {
    setIsReloading(true);
    try {
      const res = await reloadKycStatusAction();
      if (res.ok) {
        setWorkspace(res.workspace);
        setToast({ tone: 'success', message: res.message });
      } else {
        setToast({ tone: 'error', message: res.message });
      }
    } catch {
      setToast({ tone: 'error', message: M.timeoutBanner });
    } finally {
      setIsReloading(false);
    }
  };

  const handleSimulateCallback = async (
    targetStatus: KycPartnerCallbackTarget,
    options?: { allowResubmit?: boolean }
  ) => {
    if (!workspace.latestSubmission) return;
    setIsSimulatingCallback(true);

    try {
      const res = await simulateKycPartnerCallbackAction({
        kycVerificationId: workspace.latestSubmission.id,
        targetStatus,
        allowResubmit: options?.allowResubmit,
      });

      if (res.ok) {
        setWorkspace(res.workspace);
        setToast({
          tone:
            res.ingestionStatus === 'QUARANTINED_INVALID' || res.hadTechnicalError
              ? 'warning'
              : res.appliedStatus === 'APPROVED'
                ? 'success'
                : 'warning',
          message: res.message,
        });
      } else {
        setToast({ tone: 'error', message: res.message });
      }
    } catch {
      setToast({ tone: 'error', message: M.timeoutBanner });
    } finally {
      setIsSimulatingCallback(false);
    }
  };

  return (
    <ProfileShell user={workspace.sessionUser} activeNav="kyc">
      {toast && (
        <div
          role="status"
          className={`fixed left-1/2 top-4 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 rounded-orca-btn border p-4 text-sm text-orca-ink-heading shadow-orca-modal ${
            toast.tone === 'success'
              ? 'border-orca-status-success bg-orca-status-success-bg'
              : toast.tone === 'warning'
                ? 'border-orca-status-warning bg-orca-status-warning-bg'
                : 'border-orca-status-error bg-orca-status-error-bg'
          }`}
        >
          <div className="flex items-start gap-3">
            {toast.tone === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <p className="font-medium">{toast.message}</p>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[720px]">
        <p className="text-xs font-medium text-orca-ink-muted">
          {M.breadcrumbRoot} <span className="mx-1">/</span>{' '}
          <span className="font-semibold text-orca-ink-heading">{M.breadcrumbCurrent}</span>
        </p>

        <h1 className="mt-2 font-heading text-2xl font-bold leading-8 tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
          {M.pageTitle}
        </h1>

        {workspace.partner.isSimulated && (
          <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-orca-status-info">
            <FlaskConical className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{M.simulationNotice}</span>
          </p>
        )}

        <KycStepIndicator activeStep={step} />

        {/* Indikator AC-4 bila KYC belum APPROVED dan pengguna berada pada tab Status */}
        {step === 3 && !workspace.isEligibleForTransactions && workspace.latestSubmission && (
          <div className="mt-4">
            <KycRequiredGate kycStatus={workspace.latestSubmission.status} compact />
          </div>
        )}

        <div className="mt-5">
          {step === 1 && (
            <KycInfoConsentCard
              partnerName={workspace.partner.name}
              consentAccepted={consentAccepted}
              onConsentChange={(checked) => {
                setConsentAccepted(checked);
                if (checked) setConsentError(null);
              }}
              consentError={consentError}
              onContinue={handleContinueFromInfo}
              backHref={dashboardPath}
              hasExistingSubmission={Boolean(workspace.latestSubmission)}
              onViewStatus={() => setStep(3)}
            />
          )}

          {step === 2 && (
            <KycSubmissionForm
              defaultFullName={workspace.sessionUser.fullName}
              consentAccepted={consentAccepted}
              isSandboxSimulatorEnabled={workspace.isSandboxSimulatorEnabled}
              isSubmitting={isSubmitting}
              serverError={formServerError}
              serverFieldErrors={formFieldErrors}
              duplicateWarning={duplicateWarning}
              onBackToInfo={() => setStep(1)}
              onCancel={() => setStep(workspace.latestSubmission ? 3 : 1)}
              onSubmit={handleSubmitForm}
            />
          )}

          {step === 3 && (
            <KycStatusPanel
              workspace={workspace}
              dashboardPath={dashboardPath}
              isReloading={isReloading}
              isSimulatingCallback={isSimulatingCallback}
              onStartNew={() => {
                setConsentAccepted(false);
                setConsentError(null);
                setStep(1);
              }}
              onReloadStatus={handleReloadStatus}
              onSimulateCallback={handleSimulateCallback}
            />
          )}
        </div>
      </div>
    </ProfileShell>
  );
}
