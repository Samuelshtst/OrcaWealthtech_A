import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
  EMPLOYEE_DASHBOARD_COPY as C,
  EMPLOYEE_LINKING_PATH,
  MEMBERSHIP_STATUS_BADGE,
  PROGRAM_STATUS_BADGE,
} from '../constants/employee-dashboard';
import type { EmployeeMembershipSummary } from '../types/employee-dashboard';

interface MembershipStatusCardProps {
  membership: EmployeeMembershipSummary;
}

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: 'success' | 'warning' | 'error';
}) {
  const styleMap = {
    success: {
      bg: 'bg-orca-status-success-bg',
      iconColor: 'text-orca-status-success',
      Icon: CheckCircle2,
    },
    warning: {
      bg: 'bg-orca-status-warning-bg',
      iconColor: 'text-orca-status-warning',
      Icon: Clock,
    },
    error: {
      bg: 'bg-orca-status-error-bg',
      iconColor: 'text-orca-status-error',
      Icon: AlertCircle,
    },
  } as const;

  const { bg, iconColor, Icon } = styleMap[tone];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-orca-pill px-3 py-1 text-xs font-semibold text-orca-ink-body',
        bg
      )}
    >
      <Icon className={cn('h-4 w-4 shrink-0', iconColor)} strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function getAf01NoticeText(membership: EmployeeMembershipSummary): string {
  if (membership.membershipStatus === 'rejected') {
    return C.af01RejectedNotice;
  }
  if (membership.membershipStatus === 'inactive') {
    return C.af01InactiveNotice;
  }
  return C.af01DefaultNotice;
}

/**
 * Kartu Status Keanggotaan PB-10 (AC-1 & AF-01) sesuai wf10 & mo10.
 */
export function MembershipStatusCard({ membership }: MembershipStatusCardProps) {
  const membershipBadge = MEMBERSHIP_STATUS_BADGE[membership.membershipStatus];
  const programBadge = membership.isLinkedActive
    ? PROGRAM_STATUS_BADGE[membership.programStatus]
    : PROGRAM_STATUS_BADGE.unavailable;

  return (
    <section
      aria-labelledby="membership-status-heading"
      className="rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card"
    >
      <h2
        id="membership-status-heading"
        className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
      >
        {C.membershipCardTitle}
      </h2>

      <dl className="mt-4 grid gap-3 text-sm">
        <div>
          <dt className="text-xs text-orca-ink-muted">{C.companyLabel}</dt>
          <dd className="mt-1 text-base font-medium text-orca-ink-heading">
            {membership.companyName ?? C.emptyCompanyValue}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-orca-ink-muted">{C.membershipLabel}</dt>
          <dd>
            <StatusPill label={membershipBadge.label} tone={membershipBadge.tone} />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-orca-ink-muted">{C.programLabel}</dt>
          <dd>
            <StatusPill label={programBadge.label} tone={programBadge.tone} />
          </dd>
        </div>
      </dl>

      {!membership.isLinkedActive && (
        <div className="mt-4 space-y-4">
          <p
            role="status"
            className="rounded-orca-input border border-orca-status-warning bg-orca-status-warning-bg p-3 text-sm leading-5 text-orca-ink-body"
          >
            {getAf01NoticeText(membership)}
          </p>
          <Link
            href={EMPLOYEE_LINKING_PATH}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            {C.completeLinkingButton}
          </Link>
        </div>
      )}
    </section>
  );
}
