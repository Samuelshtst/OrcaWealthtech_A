'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FlaskConical,
  Info,
  Landmark,
  LifeBuoy,
  MinusCircle,
  Plus,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  INVESTOR_ACCOUNT_COPY as C,
  INVESTOR_ACCOUNT_LINK_MODE_LABELS,
  INVESTOR_ACCOUNT_STATUS_META,
} from '../constants/investor-account';
import type {
  InvestorAccountCallbackTargetStatus,
  InvestorAccountStatus,
  InvestorAccountWorkspaceData,
} from '../types/investor-account';

interface InvestorAccountStatusPanelProps {
  workspace: InvestorAccountWorkspaceData;
  isReloading: boolean;
  isSimulating: boolean;
  onReload: () => Promise<void>;
  onStartNewRequest: () => void;
  onSimulateCallback: (payload: {
    requestId?: string;
    targetStatus: InvestorAccountCallbackTargetStatus;
    allowResubmit?: boolean;
  }) => Promise<void>;
}

function StatusIcon({ status }: { status: InvestorAccountStatus }) {
  switch (status) {
    case 'ACTIVE':
      return <CheckCircle2 className="h-4 w-4 text-orca-status-success" strokeWidth={2} aria-hidden="true" />;
    case 'PENDING':
      return <Clock className="h-4 w-4 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />;
    case 'NEEDS_ACTION':
    case 'ERROR':
      return <AlertTriangle className="h-4 w-4 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />;
    case 'REJECTED':
      return <XCircle className="h-4 w-4 text-orca-status-error" strokeWidth={2} aria-hidden="true" />;
    default:
      return <MinusCircle className="h-4 w-4 text-orca-ink-muted" strokeWidth={2} aria-hidden="true" />;
  }
}

/**
 * Panel Status Pengajuan & Profil Investasi PB-28 (wf28 & mo28):
 * - Menampilkan banner timeout (G) atau respons tidak valid secara terpisah dari status akun.
 * - Menampilkan daftar akun investor aktif (AC-2 & AC-4) + banner simulasi.
 * - Menampilkan status pengajuan terbaru (Menunggu AC-3, Perlu Tindak Lanjut, Ditolak, Konflik Kepemilikan F).
 * - Menyediakan panel simulator respons mitra khusus mode development/sandbox.
 */
export function InvestorAccountStatusPanel({
  workspace,
  isReloading,
  isSimulating,
  onReload,
  onStartNewRequest,
  onSimulateCallback,
}: InvestorAccountStatusPanelProps) {
  const latest = workspace.latestRequest;
  const primaryActiveLink = workspace.activeLinks[0] ?? null;
  const dashboardHref = DASHBOARD_ROUTES[workspace.sessionUser.accountType].path;
  const hasRemainingPartners = workspace.partners.some(
    (p) => !workspace.activeLinks.some((link) => link.partnerId === p.id)
  );

  // Empty state: belum ada pengajuan maupun akun aktif
  if (!primaryActiveLink && !latest) {
    return (
      <Card className="p-6 text-center lg:p-8">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-orca-surface-muted text-orca-secondary">
            <Landmark className="h-8 w-8" strokeWidth={2} aria-hidden="true" />
          </span>
          <h2 className="font-heading text-xl font-bold text-orca-ink-heading">{C.emptyTitle}</h2>
          <p className="text-sm leading-6 text-orca-ink-body">{C.emptyDescription}</p>
          <Button
            type="button"
            variant="primary"
            onClick={onStartNewRequest}
            className="mt-2 w-full sm:w-auto sm:min-w-[220px]"
          >
            {C.startRequestButton}
          </Button>
        </div>
      </Card>
    );
  }

  const isOwnershipConflict =
    latest?.ownershipValidationStatus === 'MISMATCH' ||
    latest?.ownershipValidationStatus === 'DUPLICATE_OWNERSHIP_CONFLICT' ||
    latest?.safeErrorCode === 'OWNERSHIP_MISMATCH';
  const hasTimeoutError = latest?.safeErrorCode === 'PARTNER_TIMEOUT';

  return (
    <div className="space-y-4">
      {/* Banner G: Timeout / layanan mitra tidak tersedia */}
      {hasTimeoutError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{C.timeoutBanner}</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            isLoading={isReloading}
            loadingText={C.reloadingStatusButton}
            onClick={onReload}
            className="min-h-[48px] shrink-0"
          >
            {C.retryButton}
          </Button>
        </div>
      )}

      {/* Banner Respons Mitra Tidak Valid */}
      {workspace.hasInvalidResponseWarning && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.invalidResponseBanner}</p>
        </div>
      )}

      {/* Kartu Profil Investasi — Akun Investor Aktif / Terhubung (AC-2 & AC-4) */}
      {workspace.activeLinks.length > 0 && (
        <Card className="p-5 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                {C.profileHeading}
              </h2>
              <p className="mt-1 text-sm text-orca-ink-body">
                {C.activeSummary(
                  primaryActiveLink!.partnerName,
                  primaryActiveLink!.maskedAccountLabel
                )}
              </p>
            </div>
            <Badge variant="success" className="gap-1.5 normal-case tracking-normal">
              <StatusIcon status="ACTIVE" />
              <span>{INVESTOR_ACCOUNT_STATUS_META.ACTIVE.badgeLabel}</span>
            </Badge>
          </div>

          <div className="mt-4 space-y-3">
            {workspace.activeLinks.map((link) => (
              <div
                key={link.id}
                className="rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4"
              >
                <dl className="divide-y divide-orca-border-subtle text-sm">
                  <div className="flex justify-between gap-4 py-2 first:pt-0">
                    <dt className="text-orca-ink-muted">Mitra</dt>
                    <dd className="text-right font-semibold text-orca-ink-heading">
                      {link.partnerName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-orca-ink-muted">Alur</dt>
                    <dd className="text-right font-medium text-orca-ink-heading">
                      {INVESTOR_ACCOUNT_LINK_MODE_LABELS[link.linkMode].title}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-orca-ink-muted">Referensi akun</dt>
                    <dd className="text-right font-mono font-semibold text-orca-ink-heading tabular-nums">
                      {link.maskedAccountLabel}
                    </dd>
                  </div>
                  {link.ifuaRef && (
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-orca-ink-muted">Referensi IFUA</dt>
                      <dd className="text-right font-mono font-medium text-orca-ink-heading tabular-nums">
                        {link.ifuaRef}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 py-2 last:pb-0">
                    <dt className="text-orca-ink-muted">Terhubung</dt>
                    <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
                      {link.verifiedAtLabel ?? link.createdAtLabel}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          {/* Penanda eksplisit akun simulasi sesuai wf28 & mo28 */}
          <div
            role="note"
            className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
          >
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{C.activeSimulationBanner}</p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/pesan-investasi"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[220px]"
            >
              <span>{C.goToOrderButton}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link
              href={dashboardHref}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
            >
              <span>{C.goToDashboardButton}</span>
            </Link>
            {hasRemainingPartners && (
              <Button
                type="button"
                variant="outline"
                leftIcon={<Plus className="h-4 w-4" strokeWidth={2} />}
                onClick={onStartNewRequest}
                className="w-full sm:w-auto"
              >
                Hubungkan Mitra Lain
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Kartu Status Pengajuan Terakhir (bila belum aktif atau ada pengajuan baru untuk mitra lain) */}
      {latest && latest.status !== 'ACTIVE' && (
        <Card className="p-5 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
              {C.requestStatusHeading}
            </h2>
            <Badge
              variant={INVESTOR_ACCOUNT_STATUS_META[latest.status].badgeVariant}
              className="gap-1.5 normal-case tracking-normal"
            >
              <StatusIcon status={latest.status} />
              <span>{INVESTOR_ACCOUNT_STATUS_META[latest.status].badgeLabel}</span>
            </Badge>
          </div>

          <p className="mt-3 text-sm leading-6 text-orca-ink-body">
            {isOwnershipConflict
              ? C.ownershipConflictBanner
              : latest.status === 'PENDING'
                ? C.pendingSummary(latest.partnerName)
                : latest.status === 'NEEDS_ACTION'
                  ? C.needsActionSummary(latest.statusReasonSafe)
                  : C.rejectedSummary}
          </p>

          {!isOwnershipConflict && (
            <dl className="mt-4 divide-y divide-orca-border-subtle rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas px-4 text-sm">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-orca-ink-muted">Mitra</dt>
                <dd className="text-right font-semibold text-orca-ink-heading">
                  {latest.partnerName}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-orca-ink-muted">Alur</dt>
                <dd className="text-right font-medium text-orca-ink-heading">
                  {INVESTOR_ACCOUNT_LINK_MODE_LABELS[latest.requestType].title}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-orca-ink-muted">ID Referensi</dt>
                <dd className="text-right font-mono font-semibold text-orca-ink-heading tabular-nums">
                  {latest.referenceCode}
                </dd>
              </div>
              {latest.returnedExternalInvestorRef && (
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-orca-ink-muted">Referensi akun</dt>
                  <dd className="text-right font-mono font-medium text-orca-ink-heading tabular-nums">
                    {latest.returnedExternalInvestorRef}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-orca-ink-muted">Diajukan</dt>
                <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
                  {latest.submittedAtLabel ?? latest.updatedAtLabel}
                </dd>
              </div>
            </dl>
          )}

          {latest.status === 'REJECTED' && !latest.allowResubmit && (
            <p className="mt-3 text-xs font-medium text-orca-ink-muted">
              {C.resubmitNotAllowedNote}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {latest.status === 'PENDING' && (
              <Button
                type="button"
                variant="secondary"
                isLoading={isReloading}
                loadingText={C.reloadingStatusButton}
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
                onClick={onReload}
                className="w-full sm:w-auto"
              >
                {C.reloadStatusButton}
              </Button>
            )}

            {latest.status === 'NEEDS_ACTION' && (
              <>
                <Button
                  type="button"
                  variant="primary"
                  onClick={onStartNewRequest}
                  className="w-full sm:w-auto sm:min-w-[200px]"
                >
                  {C.completeRequirementButton}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onStartNewRequest}
                  className="w-full sm:w-auto"
                >
                  {C.resubmitButton}
                </Button>
              </>
            )}

            {latest.status === 'REJECTED' && !isOwnershipConflict && (
              <>
                {latest.allowResubmit && (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={onStartNewRequest}
                    className="w-full sm:w-auto sm:min-w-[180px]"
                  >
                    {C.resubmitButton}
                  </Button>
                )}
                <Link
                  href="/profil"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
                >
                  <LifeBuoy className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>{C.helpButton}</span>
                </Link>
              </>
            )}

            {isOwnershipConflict && (
              <>
                <Link
                  href="/profil"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
                >
                  <LifeBuoy className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>{C.helpButton}</span>
                </Link>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onStartNewRequest}
                  className="w-full sm:w-auto"
                >
                  {C.backButton}
                </Button>
              </>
            )}
          </div>
        </Card>
      )}

      {/* Panel Simulator Callback Mitra Sandbox (Development/Sandbox Only) */}
      {workspace.isSandboxSimulatorEnabled && latest && (
        <Card className="border-dashed border-orca-status-info/60 bg-orca-status-info-bg/40 p-5">
          <div className="flex items-start gap-2.5">
            <FlaskConical
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div>
              <h3 className="font-heading text-sm font-semibold text-orca-ink-heading">
                Simulator Respons Mitra Akun Investor (Mode Sandbox)
              </h3>
              <p className="mt-0.5 text-xs text-orca-ink-body">
                Uji pembaruan status aktivasi akun investor untuk pengajuan{' '}
                <strong className="font-mono text-orca-ink-heading">{latest.referenceCode}</strong>{' '}
                ({latest.partnerName}).
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={isSimulating}
              onClick={() =>
                onSimulateCallback({ requestId: latest.id, targetStatus: 'ACTIVE' })
              }
              className="min-h-[48px]"
            >
              Simulasikan Aktif / Terhubung
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSimulating}
              onClick={() =>
                onSimulateCallback({ requestId: latest.id, targetStatus: 'PENDING' })
              }
              className="min-h-[48px]"
            >
              Simulasikan Menunggu
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSimulating}
              onClick={() =>
                onSimulateCallback({ requestId: latest.id, targetStatus: 'NEEDS_ACTION' })
              }
              className="min-h-[48px]"
            >
              Perlu Tindak Lanjut
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSimulating}
              onClick={() =>
                onSimulateCallback({
                  requestId: latest.id,
                  targetStatus: 'REJECTED',
                  allowResubmit: true,
                })
              }
              className="min-h-[48px]"
            >
              Ditolak (Bisa Ulang)
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSimulating}
              onClick={() =>
                onSimulateCallback({
                  requestId: latest.id,
                  targetStatus: 'OWNERSHIP_MISMATCH',
                })
              }
              className="min-h-[48px]"
            >
              Konflik Kepemilikan (F)
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSimulating}
              onClick={() =>
                onSimulateCallback({ requestId: latest.id, targetStatus: 'TIMEOUT_ERROR' })
              }
              className="min-h-[48px]"
            >
              Timeout Mitra (G)
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSimulating}
              onClick={() =>
                onSimulateCallback({ requestId: latest.id, targetStatus: 'INVALID_RESPONSE' })
              }
              className="min-h-[48px]"
            >
              Respons Tidak Valid
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
