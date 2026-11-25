'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  Lock,
  Pencil,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Unplug,
  XCircle,
} from 'lucide-react';
import { formatWibDateTime } from '@/modules/dashboard/constants/employee-dashboard';
import { Badge, Button, Card } from '@/shared/components/ui';
import {
  HRIS_CONNECTION_STATUS_BADGE,
  HRIS_COPY as C,
  HRIS_SYNC_RUN_STATUS_BADGE,
  getAuthMethodLabel,
  getPayrollCycleLabel,
} from '../constants/hris-integration';
import type {
  HrisIntegrationItem,
  HrisSyncRunItem,
} from '../types/hris-integration';

interface HrisConnectionDetailPanelProps {
  integration: HrisIntegrationItem | null;
  isApproved: boolean;
  canManage: boolean;
  busyAction: 'test' | 'sync' | 'disconnect' | null;
  onBackMobile: () => void;
  onEdit: (integration: HrisIntegrationItem) => void;
  onRetest: (integrationId: string) => void;
  onSync: (integrationId: string) => void;
  onRequestDisconnect: (integration: HrisIntegrationItem) => void;
}

function SyncRunStatusBadge({ status }: { status: HrisSyncRunItem['status'] }) {
  const meta = HRIS_SYNC_RUN_STATUS_BADGE[status];
  const Icon =
    status === 'succeeded'
      ? CheckCircle2
      : status === 'rejected_non_sandbox_data'
        ? XCircle
        : AlertCircle;

  return (
    <Badge variant={meta.tone} className="gap-1 normal-case tracking-normal">
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}

/**
 * Panel detail koneksi sandbox & riwayat sinkronisasi simulasi (PB-14 Main Flow 4.3–4.5)
 * sesuai wf14 & mo14.
 */
export function HrisConnectionDetailPanel({
  integration,
  isApproved,
  canManage,
  busyAction,
  onBackMobile,
  onEdit,
  onRetest,
  onSync,
  onRequestDisconnect,
}: HrisConnectionDetailPanelProps) {
  if (!integration) {
    return (
      <Card className="text-center text-sm text-orca-ink-muted">
        {C.selectConnectionPrompt}
      </Card>
    );
  }

  const statusMeta = HRIS_CONNECTION_STATUS_BADGE[integration.status];
  const StatusIcon =
    integration.status === 'connected'
      ? CheckCircle2
      : integration.status === 'disconnected'
        ? AlertTriangle
        : AlertCircle;

  const isBusy = busyAction !== null;
  const canMutate = canManage && isApproved;

  return (
    <div>
      <Button
        type="button"
        variant="secondary"
        leftIcon={<ArrowLeft className="h-5 w-5" strokeWidth={2} />}
        onClick={onBackMobile}
        className="mb-4 w-full sm:w-auto lg:hidden"
      >
        {C.backButton}
      </Button>

      {/* Kartu Status Koneksi */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
              {C.detailHeading}
            </h2>
            <p className="mt-2 text-base font-semibold text-orca-ink-heading">
              {integration.name}
            </p>
            <p className="mt-0.5 text-sm text-orca-ink-muted">
              Penyedia: {integration.providerName}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge
              variant={statusMeta.tone}
              className="gap-1 normal-case tracking-normal"
            >
              <StatusIcon
                className="h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{statusMeta.label}</span>
            </Badge>
            <Badge
              variant="muted"
              className="gap-1 border-orca-secondary/30 bg-orca-surface-muted text-orca-secondary normal-case tracking-normal"
            >
              <FlaskConical
                className="h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{C.sandboxModeBadge}</span>
            </Badge>
          </div>
        </div>

        {/* Detail Konfigurasi Tersanitasi (Tanpa Secret) */}
        <dl className="mt-4 grid gap-3 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold text-orca-ink-muted">
              Endpoint Sandbox
            </dt>
            <dd className="mt-0.5 break-all font-medium text-orca-ink-heading">
              {integration.endpointUrl}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-orca-ink-muted">
              Metode Autentikasi
            </dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-orca-ink-heading">
              <KeyRound
                className="h-4 w-4 shrink-0 text-orca-secondary"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>
                {getAuthMethodLabel(integration.authMethod)}
                {integration.credentialMaskedHint
                  ? ` (${integration.credentialMaskedHint})`
                  : ''}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-orca-ink-muted">
              Jadwal Siklus Payroll (Simulasi)
            </dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-orca-ink-heading">
              <CalendarClock
                className="h-4 w-4 shrink-0 text-orca-secondary"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{getPayrollCycleLabel(integration.payrollCycleSchedule)}</span>
            </dd>
          </div>
          <div className="tabular-nums">
            <dt className="text-xs font-semibold text-orca-ink-muted">
              Waktu Pengujian &amp; Sinkronisasi
            </dt>
            <dd className="mt-0.5 space-y-0.5 text-xs text-orca-ink-body">
              <p>
                Uji terakhir:{' '}
                <strong className="font-semibold text-orca-ink-heading">
                  {integration.lastTestedAt
                    ? formatWibDateTime(integration.lastTestedAt)
                    : '-'}
                </strong>
              </p>
              <p>
                Sinkron terakhir:{' '}
                <strong className="font-semibold text-orca-ink-heading">
                  {integration.lastSyncAt
                    ? formatWibDateTime(integration.lastSyncAt)
                    : '-'}
                </strong>
              </p>
            </dd>
          </div>
        </dl>

        {/* Ringkasan Galat Aman Terakhir (bila ada) */}
        {integration.lastErrorCode && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-orca-input border border-orca-status-warning/50 bg-orca-status-warning-bg p-3 text-xs text-orca-ink-body"
          >
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-orca-ink-heading">
                Kode terakhir: {integration.lastErrorCode}
              </p>
              {integration.lastErrorSummary && (
                <p className="mt-0.5">{integration.lastErrorSummary}</p>
              )}
            </div>
          </div>
        )}

        {/* Tombol Aksi */}
        {canManage && (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button
              type="button"
              variant="secondary"
              disabled={isBusy || !canMutate}
              isLoading={busyAction === 'test'}
              loadingText={C.retestingButton}
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
              onClick={() => onRetest(integration.id)}
              className="w-full text-sm sm:w-auto"
            >
              {C.retestButton}
            </Button>

            <Button
              type="button"
              variant="primary"
              disabled={isBusy || !canMutate || integration.status !== 'connected'}
              isLoading={busyAction === 'sync'}
              loadingText={C.syncingButton}
              leftIcon={<RotateCw className="h-4 w-4" strokeWidth={2} />}
              onClick={() => onSync(integration.id)}
              className="w-full text-sm sm:w-auto"
            >
              {C.syncButton}
            </Button>

            <Button
              type="button"
              variant="secondary"
              disabled={isBusy || !canMutate}
              leftIcon={<Pencil className="h-4 w-4" strokeWidth={2} />}
              onClick={() => onEdit(integration)}
              className="w-full text-sm sm:w-auto"
            >
              {C.editIntegrationButton}
            </Button>

            {integration.status !== 'disconnected' && (
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                isLoading={busyAction === 'disconnect'}
                loadingText={C.disconnectingButton}
                leftIcon={<Unplug className="h-4 w-4" strokeWidth={2} />}
                onClick={() => onRequestDisconnect(integration)}
                className="w-full border-orca-status-error/60 text-sm text-orca-status-error hover:bg-orca-status-error-bg sm:w-auto"
              >
                {C.disconnectButton}
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Kartu Riwayat Sinkronisasi & Uji */}
      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
            {C.historyHeading}
          </h2>
          <span className="text-xs font-medium text-orca-ink-muted tabular-nums">
            {integration.syncRuns.length} catatan simulasi
          </span>
        </div>

        {integration.syncRuns.length === 0 ? (
          <p className="mt-3 text-sm text-orca-ink-muted">{C.noHistoryYet}</p>
        ) : (
          <ul className="mt-3 divide-y divide-orca-border-subtle">
            {integration.syncRuns.map((run) => (
              <li key={run.id} className="py-3 first:pt-1 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-orca-ink-heading">
                      {run.runType === 'sandbox_sync'
                        ? 'Sinkronisasi Uji'
                        : 'Uji Koneksi'}
                    </p>
                    <span className="rounded-full bg-orca-surface-muted px-2 py-0.5 text-[11px] font-medium text-orca-ink-muted">
                      {run.isSimulatedData ? 'Data Simulasi' : 'Non-Sandbox Ditolak'}
                    </span>
                  </div>
                  <SyncRunStatusBadge status={run.status} />
                </div>

                <p className="mt-1 text-xs text-orca-ink-muted tabular-nums">
                  {formatWibDateTime(run.startedAt)}
                  {run.triggeredByName ? ` • oleh ${run.triggeredByName}` : ''}
                </p>

                {run.runType === 'sandbox_sync' && (
                  <p className="mt-1 text-sm font-medium text-orca-ink-heading tabular-nums">
                    {run.recordsAccepted} diterima, {run.recordsRejected} ditolak
                    {run.recordsReceived > 0
                      ? ` (dari ${run.recordsReceived} record simulasi)`
                      : ''}
                  </p>
                )}

                {run.safeErrorCode && (
                  <p className="mt-1 text-xs font-semibold text-orca-status-error">
                    Kode: {run.safeErrorCode}
                  </p>
                )}

                {run.sanitizedSummary && (
                  <p className="mt-1 text-xs leading-5 text-orca-ink-body">
                    {run.sanitizedSummary}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Catatan Keamanan Secret & Guardrail Sandbox */}
      <div className="mt-4 space-y-2">
        <p className="flex items-start gap-2 rounded-orca-input bg-orca-status-info-bg p-3 text-xs leading-4 text-orca-status-info">
          <Lock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{C.credentialStoredNotice}</span>
        </p>
        <p className="flex items-start gap-2 rounded-orca-input border border-orca-border-subtle bg-white p-3 text-xs leading-4 text-orca-ink-muted">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{C.sandboxGuardrailDetail}</span>
        </p>
      </div>
    </div>
  );
}
