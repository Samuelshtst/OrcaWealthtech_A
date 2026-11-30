'use client';

import * as React from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { BodyDefault, Heading1 } from '@/shared/components/ui/typography';
import { ActivityAuditPanel } from '../components/activity-audit-panel';
import { ProfileShell } from '../components/profile-shell';
import { SecurityStatusScreen } from '../components/security-status-screen';
import { SECURITY_COPY as M, SECURITY_PATH } from '../constants/security';
import type { AuthSessionUser } from '../types/login';
import type { ActivityLogPage } from '../types/security';

export type ActivityAuditInitialState =
  | {
      kind: 'ready';
      sessionUser: AuthSessionUser;
      data: ActivityLogPage;
    }
  | {
      kind: 'forbidden';
      sessionUser: AuthSessionUser;
      message?: string;
    }
  | {
      kind: 'error';
      sessionUser: AuthSessionUser;
      message?: string;
    };

interface ActivityAuditViewProps {
  initialState: ActivityAuditInitialState;
}

/**
 * Halaman Aktivitas Akun & Audit Aktivitas (PB-25, rute `/aktivitas`)
 * selaras dengan wf25 & mo25.
 */
export function ActivityAuditView({ initialState }: ActivityAuditViewProps) {
  const [sessionExpiredMsg, setSessionExpiredMsg] = React.useState<string | null>(null);
  const { sessionUser } = initialState;

  return (
    <ProfileShell user={sessionUser} activeNav="activity">
      <div className="space-y-6">
        {/* Breadcrumb & Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="hidden text-sm text-orca-ink-muted lg:block">{M.activityBreadcrumb}</p>
            <Heading1 className="mt-1">{M.activityTitle}</Heading1>
            <BodyDefault className="mt-1">{M.activitySubtitle}</BodyDefault>
          </div>
          <Link
            href={SECURITY_PATH}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/35"
          >
            <Lock className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>{M.securityTitle}</span>
          </Link>
        </div>

        {/* Konten */}
        {sessionExpiredMsg ? (
          <SecurityStatusScreen kind="session_expired" message={sessionExpiredMsg} />
        ) : initialState.kind === 'forbidden' ? (
          <SecurityStatusScreen
            kind="forbidden"
            accountType={sessionUser.accountType}
            message={initialState.message}
          />
        ) : initialState.kind === 'error' ? (
          <ActivityAuditPanel
            initialData={{
              query: { tab: 'me', type: 'all', period: '30', page: 1 },
              items: [],
              total: 0,
              pageSize: 10,
              hasMasked: false,
              partiallyFiltered: false,
              canViewSystemAudit: false,
            }}
            accountType={sessionUser.accountType}
            onSessionExpired={(msg) => setSessionExpiredMsg(msg ?? M.sessionExpiredMessage)}
          />
        ) : (
          <ActivityAuditPanel
            initialData={initialState.data}
            accountType={sessionUser.accountType}
            onSessionExpired={(msg) => setSessionExpiredMsg(msg ?? M.sessionExpiredMessage)}
          />
        )}
      </div>
    </ProfileShell>
  );
}
