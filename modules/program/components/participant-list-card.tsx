'use client';

import * as React from 'react';
import {
  CheckCircle2,
  Clock,
  MinusCircle,
  ShieldCheck,
  UserMinus,
  Users,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import {
  PARTICIPANT_COPY as C,
  PARTICIPANT_STATUS_LABELS,
} from '../constants/participant-management';
import type {
  CompanyParticipantItem,
  ParticipantMembershipStatus,
} from '../types/participant-management';

interface ParticipantListCardProps {
  participants: CompanyParticipantItem[];
  deactivatingUserId: string | null;
  onSwitchToInvitations: () => void;
  onRequestDeactivate: (participant: CompanyParticipantItem) => void;
}

function ParticipantStatusBadge({ status }: { status: ParticipantMembershipStatus }) {
  const label = PARTICIPANT_STATUS_LABELS[status];
  const config = {
    active: { variant: 'success' as const, Icon: CheckCircle2 },
    pending_verification: { variant: 'warning' as const, Icon: Clock },
    inactive: { variant: 'muted' as const, Icon: MinusCircle },
    rejected: { variant: 'error' as const, Icon: XCircle },
    unavailable: { variant: 'muted' as const, Icon: MinusCircle },
  }[status];

  const { variant, Icon } = config;
  return (
    <Badge variant={variant} className="gap-1 normal-case tracking-normal font-semibold">
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}

/**
 * Daftar Peserta Karyawan PB-13 sesuai wf13 & mo13:
 * hanya menampilkan data operasional minimum (Nama, NIK/Jabatan opsional, Divisi, Status)
 * dan tombol Nonaktifkan untuk peserta aktif/menunggu. Saldo & portofolio tidak ditampilkan.
 */
export function ParticipantListCard({
  participants,
  deactivatingUserId,
  onSwitchToInvitations,
  onRequestDeactivate,
}: ParticipantListCardProps) {
  if (participants.length === 0) {
    return (
      <div className="mt-4 rounded-orca-card border border-dashed border-orca-border bg-orca-surface-card p-6 text-center">
        <Users
          className="mx-auto h-6 w-6 text-orca-secondary"
          strokeWidth={2}
          aria-hidden="true"
        />
        <h3 className="mt-2 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          {C.emptyParticipantsTitle}
        </h3>
        <p className="mt-1 text-sm text-orca-ink-body">{C.emptyParticipantsBody}</p>
        <Button
          type="button"
          variant="primary"
          onClick={onSwitchToInvitations}
          className="mt-4 w-full sm:w-auto"
        >
          {C.viewInvitationsCta}
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      <Card className="overflow-hidden p-0">
        <h2 className="p-4 pb-2 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          {C.participantsHeading}
        </h2>

        <div className="hidden grid-cols-[2fr_1.3fr_1.4fr_auto] gap-3 bg-orca-surface-muted px-4 py-2 text-xs font-semibold text-orca-ink-muted lg:grid">
          <span>Nama</span>
          <span>Divisi</span>
          <span>Status</span>
          <span className="text-right">Tindakan</span>
        </div>

        <ul aria-label={C.participantsHeading}>
          {participants.map((participant) => {
            const isDeactivating = deactivatingUserId === participant.userId;
            const subline = [participant.employeeNumber, participant.jobPosition]
              .filter(Boolean)
              .join(' • ');

            return (
              <li
                key={participant.userId}
                className="grid min-h-[48px] gap-2 border-t border-orca-border-subtle px-4 py-3 lg:grid-cols-[2fr_1.3fr_1.4fr_auto] lg:items-center lg:gap-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-base font-medium text-orca-ink-heading">
                    {participant.fullName}
                  </p>
                  {subline && (
                    <p className="truncate text-xs text-orca-ink-muted">{subline}</p>
                  )}
                </div>

                <span
                  className={
                    participant.department
                      ? 'text-sm text-orca-ink-body'
                      : 'text-sm text-orca-ink-muted'
                  }
                >
                  {participant.department ?? '-'}
                </span>

                <div>
                  <ParticipantStatusBadge status={participant.membershipStatus} />
                </div>

                <div className="lg:text-right">
                  {participant.canDeactivate ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={deactivatingUserId !== null}
                      isLoading={isDeactivating}
                      loadingText={C.deactivatingParticipantLabel}
                      leftIcon={<UserMinus className="h-4 w-4" strokeWidth={2} />}
                      onClick={() => onRequestDeactivate(participant)}
                      className="w-full text-sm lg:w-auto"
                    >
                      Nonaktifkan
                    </Button>
                  ) : (
                    <span className="text-xs text-orca-ink-muted">—</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <p className="flex items-start gap-2 rounded-orca-input bg-orca-status-info-bg p-3 text-xs leading-4 text-orca-status-info">
        <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{C.privacyNotice}</span>
      </p>
    </div>
  );
}
