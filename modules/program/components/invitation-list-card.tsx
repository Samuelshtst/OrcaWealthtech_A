'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Mail,
  RefreshCw,
  Ticket,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import {
  INVITATION_STATUS_LABELS,
  PARTICIPANT_COPY as C,
  formatShortIdDate,
} from '../constants/participant-management';
import type {
  EmployeeInvitationItem,
  InvitationEffectiveStatus,
} from '../types/participant-management';

interface InvitationListCardProps {
  invitations: EmployeeInvitationItem[];
  resendingId: string | null;
  revokingId: string | null;
  onOpenCreateForm: () => void;
  onRequestRevoke: (invitation: EmployeeInvitationItem) => void;
  onResend: (invitation: EmployeeInvitationItem) => void;
}

function InvitationStatusBadge({ status }: { status: InvitationEffectiveStatus }) {
  const label = INVITATION_STATUS_LABELS[status];
  const config = {
    active: { variant: 'success' as const, Icon: CheckCircle2 },
    expired: { variant: 'muted' as const, Icon: Clock },
    revoked: { variant: 'error' as const, Icon: XCircle },
    limit_reached: { variant: 'warning' as const, Icon: AlertTriangle },
    delivery_failed: { variant: 'error' as const, Icon: AlertCircle },
  }[status];

  const { variant, Icon } = config;
  return (
    <Badge variant={variant} className="gap-1 normal-case tracking-normal font-semibold">
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}

function formatInvitationDateLine(item: EmployeeInvitationItem): string {
  if (item.status === 'revoked' && item.revokedAt) {
    return `Dicabut ${formatShortIdDate(item.revokedAt)}`;
  }
  if (item.expiresAt) {
    return `Berlaku sampai ${formatShortIdDate(item.expiresAt)}`;
  }
  return `Dibuat ${formatShortIdDate(item.createdAt)}`;
}

/**
 * Daftar Undangan Karyawan PB-13 sesuai wf13 & mo13:
 * menampilkan kode tersamar ORCA-****-XXX, detail penerima opsional, status semantik,
 * batas penggunaan, aksi Cabut Undangan, dan Kirim Ulang (AF-03).
 */
export function InvitationListCard({
  invitations,
  resendingId,
  revokingId,
  onOpenCreateForm,
  onRequestRevoke,
  onResend,
}: InvitationListCardProps) {
  if (invitations.length === 0) {
    return (
      <div className="rounded-orca-card border border-dashed border-orca-border bg-orca-surface-card p-6 text-center">
        <Ticket
          className="mx-auto h-6 w-6 text-orca-secondary"
          strokeWidth={2}
          aria-hidden="true"
        />
        <h3 className="mt-2 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          {C.emptyInvitationsTitle}
        </h3>
        <p className="mt-1 text-sm text-orca-ink-body">{C.emptyInvitationsBody}</p>
        <Button
          type="button"
          variant="primary"
          onClick={onOpenCreateForm}
          className="mt-4 w-full sm:w-auto"
        >
          {C.createInvitationButton}
        </Button>
      </div>
    );
  }

  return (
    <ul className="grid gap-3" aria-label={C.invitationsHeading}>
      {invitations.map((item) => {
        const isResending = resendingId === item.id;
        const isRevoking = revokingId === item.id;
        const isBusy = resendingId !== null || revokingId !== null;
        const targetSummary = [item.employeeNumber, item.department, item.jobPosition]
          .filter(Boolean)
          .join(' • ');

        return (
          <li key={item.id}>
            <Card className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold text-orca-ink-heading tabular-nums">
                  {item.maskedCode}
                </p>
                <InvitationStatusBadge status={item.status} />
              </div>

              {(item.inviteeName || item.inviteeEmail) && (
                <div className="mt-2 rounded-orca-input bg-orca-surface-muted/70 px-3 py-2 text-xs text-orca-ink-body">
                  {item.inviteeName && (
                    <p className="font-semibold text-orca-ink-heading">{item.inviteeName}</p>
                  )}
                  {item.inviteeEmail && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-orca-ink-body">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-orca-secondary" strokeWidth={2} />
                      <span className="break-all">{item.inviteeEmail}</span>
                    </p>
                  )}
                  {targetSummary && (
                    <p className="mt-0.5 text-orca-ink-muted">{targetSummary}</p>
                  )}
                </div>
              )}

              <p className="mt-2 text-sm text-orca-ink-muted">
                {formatInvitationDateLine(item)}
              </p>
              <p className="mt-1 text-sm text-orca-ink-body">
                Penggunaan:{' '}
                <strong className="font-semibold text-orca-ink-heading tabular-nums">
                  {item.usedCount} / {item.maxUses}
                </strong>
              </p>

              {(item.status === 'expired' || item.status === 'revoked') && (
                <p className="mt-1.5 text-xs text-orca-ink-muted">
                  {C.af04ExpiredOrRevokedHint}
                </p>
              )}

              {item.status === 'limit_reached' && (
                <p className="mt-1.5 text-xs text-orca-status-warning">
                  {C.af05LimitReachedHint}
                </p>
              )}

              {(item.canResend || item.canRevoke) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.canResend && (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isBusy}
                      isLoading={isResending}
                      loadingText="Mengirim Ulang..."
                      leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
                      onClick={() => onResend(item)}
                      className="w-full text-sm sm:w-auto"
                    >
                      Kirim Ulang
                    </Button>
                  )}
                  {item.canRevoke && (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isBusy}
                      isLoading={isRevoking}
                      loadingText={C.revokingInvitationLabel}
                      onClick={() => onRequestRevoke(item)}
                      className="w-full text-sm sm:w-auto"
                    >
                      Cabut Undangan
                    </Button>
                  )}
                </div>
              )}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
