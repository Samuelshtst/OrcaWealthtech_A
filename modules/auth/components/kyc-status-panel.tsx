'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileQuestion,
  FlaskConical,
  LifeBuoy,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { HELP_PATH } from '../constants/login';
import { KYC_COPY as M, KYC_STATUS_META } from '../constants/kyc';
import type {
  KycPartnerCallbackTarget,
  KycStatus,
  KycWorkspaceData,
} from '../types/kyc';

interface KycStatusPanelProps {
  workspace: KycWorkspaceData;
  dashboardPath: string;
  isReloading: boolean;
  isSimulatingCallback: boolean;
  onStartNew: () => void;
  onReloadStatus: () => Promise<void>;
  onSimulateCallback: (
    targetStatus: KycPartnerCallbackTarget,
    options?: { allowResubmit?: boolean }
  ) => Promise<void>;
}

function StatusIcon({ status }: { status: KycStatus }) {
  switch (status) {
    case 'APPROVED':
      return <CheckCircle2 className="h-5 w-5 shrink-0 text-orca-status-success" strokeWidth={2} aria-hidden="true" />;
    case 'NEEDS_CORRECTION':
      return <AlertCircle className="h-5 w-5 shrink-0 text-orca-status-error" strokeWidth={2} aria-hidden="true" />;
    case 'REJECTED':
      return <XCircle className="h-5 w-5 shrink-0 text-orca-status-error" strokeWidth={2} aria-hidden="true" />;
    case 'ERROR':
      return <AlertTriangle className="h-5 w-5 shrink-0 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />;
    default:
      return <Clock className="h-5 w-5 shrink-0 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />;
  }
}

function statusAlertBoxClass(status: KycStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'border-orca-status-success bg-orca-status-success-bg text-orca-ink-heading';
    case 'NEEDS_CORRECTION':
    case 'REJECTED':
      return 'border-orca-status-error bg-orca-status-error-bg text-orca-ink-heading';
    default:
      return 'border-orca-status-warning bg-orca-status-warning-bg text-orca-ink-heading';
  }
}

/**
 * Langkah 3 PB-27 (Kartu Status Verifikasi, Ringkasan Data Tersamarkan, Riwayat Pengajuan,
 * serta Panel Simulator Callback Mitra khusus mode development/sandbox) sesuai wf27 & mo27.
 */
export function KycStatusPanel({
  workspace,
  dashboardPath,
  isReloading,
  isSimulatingCallback,
  onStartNew,
  onReloadStatus,
  onSimulateCallback,
}: KycStatusPanelProps) {
  const latest = workspace.latestSubmission;

  if (!latest) {
    return (
      <Card className="py-12 text-center">
        <FileQuestion
          className="mx-auto mb-3 h-12 w-12 text-orca-ink-muted"
          strokeWidth={2}
          aria-hidden="true"
        />
        <h2 className="font-heading text-xl font-bold text-orca-ink-heading">
          {M.emptyTitle}
        </h2>
        <p className="mt-1 text-sm text-orca-ink-muted">{M.emptySubtitle}</p>
        <div className="mt-6 flex justify-center">
          <Button type="button" onClick={onStartNew}>
            {M.startVerificationButton}
          </Button>
        </div>
      </Card>
    );
  }

  const meta = KYC_STATUS_META[latest.status];

  return (
    <div className="space-y-5">
      {/* Banner Gangguan Teknis / Timeout (UF27 E) */}
      {latest.technicalErrorCode && (
        <div
          role="alert"
          className="flex gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="flex-1">
            <p className="font-medium">{latest.technicalErrorSummary || M.timeoutBanner}</p>
            <Button
              type="button"
              variant="secondary"
              className="mt-3 w-full sm:w-auto"
              isLoading={isReloading}
              loadingText={M.reloadingStatusButton}
              onClick={onReloadStatus}
            >
              {M.retryButton}
            </Button>
          </div>
        </div>
      )}

      {/* Banner Respons Mitra Tidak Valid / Terkarantina (UF27 F) */}
      {workspace.hasQuarantinedCallbackWarning && (
        <div
          role="alert"
          className="flex gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{M.invalidCallbackBanner}</p>
        </div>
      )}

      <Card className="p-5 lg:p-8">
        <div className="flex flex-col justify-between gap-3 border-b border-orca-border-subtle pb-5 sm:flex-row sm:items-center">
          <div>
            <Badge variant={meta.badgeVariant} className="gap-1.5 normal-case tracking-normal">
              <StatusIcon status={latest.status} />
              <span>{meta.badgeLabel}</span>
            </Badge>
            <h2 className="mt-2 font-heading text-xl font-bold text-orca-ink-heading">
              {M.statusCardTitle}
            </h2>
            <p className="mt-0.5 text-xs text-orca-ink-muted">
              ID Referensi:{' '}
              <strong className="font-mono font-semibold text-orca-ink-heading">
                {latest.referenceCode}
              </strong>
              {latest.rawPartnerStatus && (
                <span className="ml-2 text-[11px] text-orca-ink-muted">
                  (Status mitra: {latest.rawPartnerStatus})
                </span>
              )}
            </p>
          </div>

          <div className="text-left text-xs text-orca-ink-muted sm:text-right">
            <p>
              Diajukan:{' '}
              <strong className="font-semibold tabular-nums text-orca-ink-heading">
                {latest.submittedAtLabel ?? 'Baru saja'}
              </strong>
            </p>
            <p className="mt-0.5">
              Mitra:{' '}
              <strong className="font-semibold text-orca-ink-heading">
                {latest.kycProviderName}
              </strong>
            </p>
            {latest.verifiedAtLabel && (
              <p className="mt-0.5">
                Diperbarui:{' '}
                <strong className="font-semibold tabular-nums text-orca-ink-heading">
                  {latest.verifiedAtLabel}
                </strong>
              </p>
            )}
          </div>
        </div>

        {/* Kotak Penjelasan Status */}
        <div
          role="alert"
          className={`mt-5 flex gap-3 rounded-orca-btn border p-4 text-sm ${statusAlertBoxClass(latest.status)}`}
        >
          <StatusIcon status={latest.status} />
          <div className="flex-1">
            <p className="font-semibold">{meta.summaryText(latest.kycProviderName)}</p>
            {latest.status === 'NEEDS_CORRECTION' && latest.correctionItems.length > 0 && (
              <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-orca-ink-body">
                {latest.correctionItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {latest.reasonSafe &&
              (latest.status === 'REJECTED' || latest.status === 'NEEDS_CORRECTION') && (
                <p className="mt-2 text-xs text-orca-ink-body">{latest.reasonSafe}</p>
              )}
            {latest.status === 'REJECTED' && !latest.allowResubmit && (
              <p className="mt-2 text-xs font-medium text-orca-ink-muted">
                {M.resubmitNotAllowedNote}
              </p>
            )}
          </div>
        </div>

        {/* Ringkasan Data Sensitif Tersamarkan */}
        <div className="mt-5 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-orca-ink-muted">
            {M.summaryCardHeading}
          </h3>
          <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            <div>
              <span className="text-orca-ink-muted">Nama:</span>{' '}
              <strong className="font-semibold text-orca-ink-heading">
                {latest.verifiedLegalName || workspace.sessionUser.fullName}
              </strong>
            </div>
            <div>
              <span className="text-orca-ink-muted">Nomor identitas:</span>{' '}
              <strong className="font-mono font-semibold tabular-nums text-orca-ink-heading">
                {latest.maskedIdentityNumber || '••••••••'}
              </strong>
            </div>
          </div>
        </div>

        {/* Riwayat Status & Pengajuan (Preserved History) */}
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-orca-ink-heading">
              {M.historyHeading}
            </h3>
            <span className="text-xs text-orca-ink-muted">{M.historyPreservedNote}</span>
          </div>

          <div className="mt-3 overflow-hidden rounded-orca-btn border border-orca-border-subtle text-xs">
            {latest.events.map((evt) => {
              const evtMeta = KYC_STATUS_META[evt.newStatus];
              return (
                <div
                  key={evt.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-orca-border-subtle bg-white p-3 last:border-b-0"
                >
                  <div>
                    <p className="font-semibold text-orca-ink-heading">
                      {evt.safeMessage || evtMeta.badgeLabel}
                    </p>
                    <p className="mt-0.5 text-[11px] tabular-nums text-orca-ink-muted">
                      {evt.receivedAtLabel} • Pengajuan #{latest.submissionNumber}
                    </p>
                  </div>
                  <Badge variant={evtMeta.badgeVariant} size="sm" className="normal-case tracking-normal">
                    {evtMeta.badgeLabel}
                  </Badge>
                </div>
              );
            })}
          </div>

          {workspace.submissionHistory.length > 1 && (
            <div className="mt-3 rounded-orca-input bg-orca-surface-canvas p-3 text-xs">
              <p className="font-semibold text-orca-ink-heading">
                Pengajuan Sebelumnya ({workspace.submissionHistory.length - 1})
              </p>
              <ul className="mt-1.5 space-y-1 text-orca-ink-muted">
                {workspace.submissionHistory.slice(1).map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono tabular-nums">
                      #{item.submissionNumber} {item.referenceCode} ({item.submittedAtLabel})
                    </span>
                    <Badge
                      variant={KYC_STATUS_META[item.status].badgeVariant}
                      size="sm"
                      className="normal-case tracking-normal"
                    >
                      {KYC_STATUS_META[item.status].badgeLabel}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Tombol Aksi */}
        <div className="mt-6 flex flex-col gap-3 border-t border-orca-border-subtle pt-5 sm:flex-row">
          {latest.status === 'APPROVED' && (
            <>
              <Link
                href="/akun-investor"
                className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:min-w-[200px]"
              >
                Lanjut ke Akun Investor
              </Link>
              <Link
                href={dashboardPath}
                className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-base font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:min-w-[160px]"
              >
                {M.goToDashboardButton}
              </Link>
            </>
          )}

          {latest.status === 'PENDING' && (
            <Button
              type="button"
              className="sm:min-w-[180px]"
              isLoading={isReloading}
              loadingText={M.reloadingStatusButton}
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
              onClick={onReloadStatus}
            >
              {M.reloadStatusButton}
            </Button>
          )}

          {latest.status === 'NEEDS_CORRECTION' && (
            <Button type="button" className="sm:min-w-[180px]" onClick={onStartNew}>
              {M.updateDataButton}
            </Button>
          )}

          {latest.status === 'REJECTED' && latest.allowResubmit && (
            <Button type="button" className="sm:min-w-[180px]" onClick={onStartNew}>
              {M.resubmitButton}
            </Button>
          )}

          <Link
            href={HELP_PATH}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-base font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:min-w-[180px]"
          >
            <LifeBuoy className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            {M.helpButton}
          </Link>
        </div>
      </Card>

      {/* Panel Simulator Callback Mitra KYC (hanya tampil pada mode dev/sandbox) */}
      {workspace.isSandboxSimulatorEnabled && (
        <Card variant="muted" className="border-orca-status-info/40 bg-orca-status-info-bg/50 p-5">
          <div className="flex items-start gap-2.5">
            <FlaskConical
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div>
              <h3 className="font-heading text-sm font-bold text-orca-ink-heading">
                Simulator Callback Mitra KYC (Mode Pengembangan / Sandbox)
              </h3>
              <p className="mt-1 text-xs text-orca-ink-body">
                Gunakan kontrol berikut untuk menguji perubahan status callback dari mitra beserta
                notifikasi (PB-24) dan pencatatan audit log (PB-25).
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <Button
              type="button"
              variant="secondary"
              disabled={isSimulatingCallback}
              onClick={() => onSimulateCallback('PENDING')}
            >
              Callback: PENDING
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={isSimulatingCallback}
              onClick={() => onSimulateCallback('VERIFIED')}
            >
              Callback: VERIFIED (Berhasil)
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isSimulatingCallback}
              onClick={() => onSimulateCallback('NEEDS_CORRECTION')}
            >
              Callback: Perlu Perbaikan
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isSimulatingCallback}
              onClick={() => onSimulateCallback('REJECTED', { allowResubmit: true })}
            >
              Callback: REJECTED
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSimulatingCallback}
              onClick={() => onSimulateCallback('TIMEOUT_ERROR')}
            >
              Simulasi: Timeout Mitra
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSimulatingCallback}
              onClick={() => onSimulateCallback('INVALID_CALLBACK')}
            >
              Simulasi: Callback Tidak Valid
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
