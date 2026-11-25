'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Plug,
  Plus,
  RefreshCw,
  RotateCw,
} from 'lucide-react';
import { formatWibDateTime } from '@/modules/dashboard/constants/employee-dashboard';
import { Badge, Button, Card } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import {
  HRIS_CONNECTION_STATUS_BADGE,
  HRIS_COPY as C,
  getPayrollCycleLabel,
} from '../constants/hris-integration';
import type {
  HrisIntegrationItem,
  HrisIntegrationStatus,
} from '../types/hris-integration';

interface HrisConnectionListCardProps {
  integrations: HrisIntegrationItem[];
  selectedIntegrationId: string | null;
  isApproved: boolean;
  canManage: boolean;
  busyAction: 'test' | 'sync' | 'disconnect' | null;
  busyIntegrationId: string | null;
  onAddIntegration: () => void;
  onSelectDetail: (integrationId: string) => void;
  onRetest: (integrationId: string) => void;
  onSync: (integrationId: string) => void;
}

function ConnectionStatusBadge({ status }: { status: HrisIntegrationStatus }) {
  const meta = HRIS_CONNECTION_STATUS_BADGE[status];
  const Icon =
    status === 'connected'
      ? CheckCircle2
      : status === 'disconnected'
        ? AlertTriangle
        : AlertCircle;

  return (
    <Badge variant={meta.tone} className="gap-1 normal-case tracking-normal">
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}

/**
 * Panel daftar koneksi sandbox HRIS/Payroll (kolom kiri desktop & tampilan utama mobile)
 * selaras wf14 & mo14.
 */
export function HrisConnectionListCard({
  integrations,
  selectedIntegrationId,
  isApproved,
  canManage,
  busyAction,
  busyIntegrationId,
  onAddIntegration,
  onSelectDetail,
  onRetest,
  onSync,
}: HrisConnectionListCardProps) {
  const canCreateNew = isApproved && canManage;

  return (
    <div>
      <Button
        type="button"
        variant="primary"
        disabled={!canCreateNew}
        leftIcon={<Plus className="h-5 w-5" strokeWidth={2} />}
        onClick={onAddIntegration}
        className="w-full"
      >
        {C.addIntegrationButton}
      </Button>

      <h2 className="mb-3 mt-6 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
        {C.connectionListHeading}
      </h2>

      {integrations.length === 0 ? (
        <div className="rounded-orca-card border border-dashed border-orca-border bg-white p-6 text-center">
          <Plug
            className="mx-auto h-6 w-6 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <h3 className="mt-2 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
            {C.emptyTitle}
          </h3>
          <p className="mt-1 text-sm text-orca-ink-body">
            {isApproved ? C.emptyDescription : C.emptyApprovalRequired}
          </p>
          {canCreateNew && (
            <Button
              type="button"
              variant="primary"
              leftIcon={<Plus className="h-5 w-5" strokeWidth={2} />}
              onClick={onAddIntegration}
              className="mt-4 w-full sm:w-auto"
            >
              {C.addIntegrationButton}
            </Button>
          )}
        </div>
      ) : (
        <ul className="grid gap-3">
          {integrations.map((item) => {
            const isSelected = item.id === selectedIntegrationId;
            const isItemBusy = busyIntegrationId === item.id && busyAction !== null;

            return (
              <li key={item.id}>
                <Card
                  isSelected={isSelected}
                  className={cn('p-4 transition-colors', isSelected && 'bg-white')}
                >
                  <p className="font-semibold text-orca-ink-heading">{item.name}</p>
                  <p className="mt-1 text-sm text-orca-ink-muted">
                    Penyedia: {item.providerName}
                  </p>
                  <p className="mt-0.5 text-xs text-orca-ink-muted">
                    Siklus: {getPayrollCycleLabel(item.payrollCycleSchedule)}
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <ConnectionStatusBadge status={item.status} />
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

                  <div className="mt-2.5 space-y-0.5 text-xs text-orca-ink-muted tabular-nums">
                    <p>
                      Uji terakhir:{' '}
                      {item.lastTestedAt ? formatWibDateTime(item.lastTestedAt) : '-'}
                    </p>
                    <p>
                      Sinkron terakhir:{' '}
                      {item.lastSyncAt ? formatWibDateTime(item.lastSyncAt) : '-'}
                    </p>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => onSelectDetail(item.id)}
                      className="w-full text-sm"
                    >
                      {C.detailButton}
                    </Button>
                    {canManage && isApproved && (
                      <span className="contents lg:hidden">
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isItemBusy}
                          isLoading={isItemBusy && busyAction === 'test'}
                          loadingText={C.retestingButton}
                          leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
                          onClick={() => onRetest(item.id)}
                          className="w-full text-sm"
                        >
                          {C.retestButton}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isItemBusy || item.status !== 'connected'}
                          isLoading={isItemBusy && busyAction === 'sync'}
                          loadingText={C.syncingButton}
                          leftIcon={<RotateCw className="h-4 w-4" strokeWidth={2} />}
                          onClick={() => onSync(item.id)}
                          className="w-full text-sm"
                        >
                          {C.syncButton}
                        </Button>
                      </span>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
