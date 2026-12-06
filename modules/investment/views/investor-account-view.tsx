'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { KYC_STATUS_META, KYC_VERIFY_PATH } from '@/modules/auth/constants/kyc';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { PROFILE_PATH } from '@/modules/auth/constants/profile';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  reloadInvestorAccountStatusAction,
  simulateInvestorAccountPartnerCallbackAction,
  submitInvestorAccountRequestAction,
} from '../actions/investor-account-action';
import { InvestmentShell } from '../components/investment-shell';
import { InvestorAccountFlowForm } from '../components/investor-account-flow-form';
import { InvestorAccountStatusPanel } from '../components/investor-account-status-panel';
import { InvestorAccountStepIndicator } from '../components/investor-account-step-indicator';
import {
  INVESTOR_ACCOUNT_COPY as C,
  INVESTOR_ACCOUNT_PATH,
  INVESTOR_ACCOUNT_STATUS_META,
} from '../constants/investor-account';
import type {
  InvestorAccountCallbackTargetStatus,
  InvestorAccountFieldErrors,
  InvestorAccountLinkMode,
  InvestorAccountWorkspaceData,
  InvestorAccountWorkspaceInitialState,
} from '../types/investor-account';

interface InvestorAccountViewProps {
  initialState: InvestorAccountWorkspaceInitialState;
}

/**
 * Tampilan utama PB-28 (/akun-investor) sesuai wf28 & mo28:
 * - Menangani proteksi peran & kepemilikan lintas pengguna (AC-5).
 * - Menangani prasyarat KYC VERIFIED (PB-27) & ketidaksesuaian data profil vs KYC.
 * - Memandu pemilihan alur pembukaan akun baru / pengaitan SID eksisting, persetujuan, dan pemantauan status.
 */
export function InvestorAccountView({ initialState }: InvestorAccountViewProps) {
  const [workspace, setWorkspace] = React.useState<InvestorAccountWorkspaceData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [showForm, setShowForm] = React.useState<boolean>(() => {
    if (initialState.kind !== 'ready') return false;
    const d = initialState.data;
    return (
      d.kyc.isEligible &&
      d.kyc.dataMismatches.length === 0 &&
      d.activeLinks.length === 0 &&
      !d.latestRequest
    );
  });
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isReloading, setIsReloading] = React.useState(false);
  const [isSimulating, setIsSimulating] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitFieldErrors, setSubmitFieldErrors] = React.useState<InvestorAccountFieldErrors>({});
  const [toast, setToast] = React.useState<{
    tone: 'success' | 'info' | 'warning' | 'error';
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // AC-5: Akses ditolak untuk akun investor milik pengguna lain
  if (initialState.kind === 'forbidden') {
    return (
      <InvestmentShell user={initialState.sessionUser} activeNav="akun-investor">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <ShieldAlert
              className="h-12 w-12 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-2xl font-bold text-orca-ink-heading">
              {C.forbiddenTitle}
            </h1>
            <p className="max-w-md text-sm text-orca-ink-body">{initialState.message}</p>
            <Link
              href={INVESTOR_ACCOUNT_PATH}
              className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[220px]"
            >
              {C.forbiddenBackCta}
            </Link>
          </div>
        </Card>
      </InvestmentShell>
    );
  }

  // Peran bukan karyawan/customer individu (mis. company_admin)
  if (initialState.kind === 'role_not_allowed') {
    const dashboardHref = DASHBOARD_ROUTES[initialState.sessionUser.accountType].path;
    return (
      <InvestmentShell user={initialState.sessionUser} activeNav="akun-investor">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <ShieldAlert
              className="h-12 w-12 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-2xl font-bold text-orca-ink-heading">
              {C.roleNotAllowedTitle}
            </h1>
            <p className="max-w-md text-sm text-orca-ink-body">{initialState.message}</p>
            <Link
              href={dashboardHref}
              className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[200px]"
            >
              {C.goToDashboardButton}
            </Link>
          </div>
        </Card>
      </InvestmentShell>
    );
  }

  // Gagal memuat workspace
  if (initialState.kind === 'load_failed' || !workspace) {
    const fallbackUser =
      initialState.kind === 'load_failed'
        ? initialState.sessionUser
        : initialState.data.sessionUser;
    return (
      <InvestmentShell user={fallbackUser} activeNav="akun-investor">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <AlertCircle
              className="h-12 w-12 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-xl font-bold text-orca-ink-heading">
              Gagal Memuat Akun Investor
            </h1>
            <p className="text-sm text-orca-ink-body">
              {initialState.kind === 'load_failed'
                ? initialState.message
                : 'Terjadi gangguan saat memuat data akun investor.'}
            </p>
            <Button
              type="button"
              variant="primary"
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
              onClick={() => window.location.reload()}
              className="mt-2"
            >
              {C.retryButton}
            </Button>
          </div>
        </Card>
      </InvestmentShell>
    );
  }

  const kycMeta = KYC_STATUS_META[workspace.kyc.status];
  const overallMeta = INVESTOR_ACCOUNT_STATUS_META[workspace.overallStatus];

  const activeStep: 0 | 1 | 2 = !workspace.kyc.isEligible
    ? 0
    : showForm || workspace.kyc.dataMismatches.length > 0
      ? 1
      : 2;

  const handleSubmitRequest = async (payload: {
    partnerId: string;
    requestType: InvestorAccountLinkMode;
    existingSidNumber?: string;
    consentAccepted: boolean;
    idempotencyKey: string;
    simulateTimeout?: boolean;
  }) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitFieldErrors({});
    try {
      const res = await submitInvestorAccountRequestAction(payload);
      if (!res.ok) {
        setSubmitError(res.message);
        if (res.fieldErrors) setSubmitFieldErrors(res.fieldErrors);
        return;
      }
      setWorkspace(res.workspace);
      setShowForm(false);
      setToast({
        tone: res.hadTechnicalError ? 'warning' : res.idempotentHit ? 'info' : 'success',
        message: res.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReload = async () => {
    setIsReloading(true);
    try {
      const res = await reloadInvestorAccountStatusAction(
        workspace.selectedPartnerId ?? undefined
      );
      if (!res.ok) {
        setToast({ tone: 'error', message: res.message });
        return;
      }
      setWorkspace(res.workspace);
      setToast({ tone: 'info', message: res.message });
    } finally {
      setIsReloading(false);
    }
  };

  const handleSimulateCallback = async (payload: {
    requestId?: string;
    targetStatus: InvestorAccountCallbackTargetStatus;
    allowResubmit?: boolean;
  }) => {
    setIsSimulating(true);
    try {
      const res = await simulateInvestorAccountPartnerCallbackAction(payload);
      if (!res.ok) {
        setToast({ tone: 'error', message: res.message });
        return;
      }
      setWorkspace(res.workspace);
      setShowForm(false);
      setToast({
        tone:
          res.appliedStatus === 'ACTIVE'
            ? 'success'
            : res.hadTechnicalError || res.hadInvalidResponse
              ? 'warning'
              : 'info',
        message: res.message,
      });
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <InvestmentShell user={workspace.sessionUser} activeNav="akun-investor">
      <div className="mx-auto max-w-[780px]">
        {/* Breadcrumb */}
        <p className="text-xs font-medium text-orca-ink-muted">
          {C.breadcrumbRoot} <span className="mx-1">/</span>{' '}
          <span className="font-semibold text-orca-ink-heading">{C.breadcrumbCurrent}</span>
        </p>

        {/* Judul & Badge Status */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
          <Badge variant={overallMeta.badgeVariant} className="normal-case tracking-normal">
            {overallMeta.badgeLabel}
          </Badge>
        </div>

        {/* Penanda Mode Simulasi */}
        <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-orca-status-info">
          <FlaskConical className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{C.simulationNotice}</span>
        </p>

        {/* Step Indicator */}
        <InvestorAccountStepIndicator activeStep={activeStep} />

        {/* Toast feedback */}
        {toast && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-3 rounded-orca-btn border p-4 text-sm text-orca-ink-heading ${
              toast.tone === 'success'
                ? 'border-orca-status-success bg-orca-status-success-bg'
                : toast.tone === 'error'
                  ? 'border-orca-status-error bg-orca-status-error-bg'
                  : toast.tone === 'warning'
                    ? 'border-orca-status-warning bg-orca-status-warning-bg'
                    : 'border-orca-status-info bg-orca-status-info-bg'
            }`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <p>{toast.message}</p>
          </div>
        )}

        {/* Area Konten Utama */}
        <div className="mt-5">
          {/* A. Prasyarat KYC Belum Memenuhi Syarat (PB-27) */}
          {!workspace.kyc.isEligible ? (
            <Card className="p-6 text-center lg:p-8">
              <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-2">
                <ShieldAlert
                  className="h-12 w-12 text-orca-status-warning"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <h2 className="font-heading text-2xl font-bold text-orca-ink-heading">
                  {C.kycBlockedTitle}
                </h2>
                <div className="flex items-center gap-2 text-sm text-orca-ink-body">
                  <span>Status KYC:</span>
                  <Badge variant={kycMeta.badgeVariant} className="normal-case tracking-normal">
                    {kycMeta.badgeLabel}
                  </Badge>
                </div>
                <p className="text-sm leading-6 text-orca-ink-body">{C.kycBlockedDescription}</p>
                <Link
                  href={KYC_VERIFY_PATH}
                  className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[220px]"
                >
                  {C.kycBlockedCta}
                </Link>
              </div>
            </Card>
          ) : workspace.kyc.dataMismatches.length > 0 && workspace.activeLinks.length === 0 ? (
            /* B. Data Profil Tidak Sesuai dengan Data KYC */
            <Card className="p-5 lg:p-8">
              <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                {C.dataMismatchTitle}
              </h2>
              <div
                role="alert"
                className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
              >
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <p>{C.dataMismatchBanner}</p>
              </div>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-orca-ink-body">
                {workspace.kyc.dataMismatches.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-orca-ink-muted">{C.dataMismatchNote}</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={PROFILE_PATH}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[220px]"
                >
                  {C.updateProfileCta}
                </Link>
              </div>
            </Card>
          ) : showForm ? (
            /* Langkah 2: Pilih Alur & Persetujuan */
            <InvestorAccountFlowForm
              workspace={workspace}
              isSubmitting={isSubmitting}
              serverError={submitError}
              serverFieldErrors={submitFieldErrors}
              onCancel={
                workspace.activeLinks.length > 0 || workspace.latestRequest
                  ? () => {
                      setShowForm(false);
                      setSubmitError(null);
                      setSubmitFieldErrors({});
                    }
                  : undefined
              }
              onSubmit={handleSubmitRequest}
            />
          ) : (
            /* Langkah 3: Status Pengajuan & Profil Investasi */
            <InvestorAccountStatusPanel
              workspace={workspace}
              isReloading={isReloading}
              isSimulating={isSimulating}
              onReload={handleReload}
              onStartNewRequest={() => {
                setSubmitError(null);
                setSubmitFieldErrors({});
                setShowForm(true);
              }}
              onSimulateCallback={handleSimulateCallback}
            />
          )}
        </div>
      </div>
    </InvestmentShell>
  );
}
