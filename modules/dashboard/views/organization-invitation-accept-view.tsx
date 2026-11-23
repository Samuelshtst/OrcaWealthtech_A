'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { acceptCompanyAdminInvitationAction } from '../actions/organization-management-action';
import { CompanyDashboardShell } from '../components/company-dashboard-shell';
import { OrganizationStatusScreen } from '../components/organization-status-screen';
import { formatWibDateTime } from '../constants/employee-dashboard';
import {
  COMPANY_ADMIN_ROLE_LABELS,
  ORGANIZATION_COPY as C,
  ORGANIZATION_SETTINGS_PATH,
} from '../constants/organization-management';
import type { InvitationInspectResult } from '../types/organization-management';

interface OrganizationInvitationAcceptViewProps {
  sessionUser: AuthSessionUser;
  token: string;
  inspection: InvitationInspectResult;
}

/**
 * Antarmuka penerimaan undangan admin perusahaan (`/organisasi/undangan/[token]`).
 * Menangani konfirmasi penerimaan undangan valid dan layar EF-03 saat undangan kedaluwarsa.
 */
export function OrganizationInvitationAcceptView({
  sessionUser,
  token,
  inspection,
}: OrganizationInvitationAcceptViewProps) {
  const [isAccepting, setIsAccepting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [expiredState, setExpiredState] = React.useState(inspection.kind === 'expired');
  const [acceptedCompanyName, setAcceptedCompanyName] = React.useState<string | null>(null);
  const [isSessionExpired, setIsSessionExpired] = React.useState(false);

  const fallbackRoute = DASHBOARD_ROUTES[sessionUser.accountType];

  const handleAccept = async () => {
    setIsAccepting(true);
    setErrorMessage(null);

    try {
      const res = await acceptCompanyAdminInvitationAction({ token });
      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setIsSessionExpired(true);
          return;
        }
        if (res.code === 'INVITATION_EXPIRED') {
          setExpiredState(true);
          return;
        }
        setErrorMessage(res.message);
        return;
      }

      setAcceptedCompanyName(res.companyName);
    } finally {
      setIsAccepting(false);
    }
  };

  return (
    <CompanyDashboardShell user={sessionUser} activeNav="organization">
      {isSessionExpired ? (
        <OrganizationStatusScreen kind="session_expired" />
      ) : expiredState ? (
        <OrganizationStatusScreen
          kind="invitation_expired"
          message={C.ef03InvitationExpired}
          fallbackPath={fallbackRoute.path}
        />
      ) : inspection.kind !== 'valid' ? (
        <OrganizationStatusScreen
          kind="invitation_invalid"
          message={inspection.message}
          fallbackPath={fallbackRoute.path}
        />
      ) : acceptedCompanyName ? (
        <section className="mx-auto mt-6 max-w-[560px] rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 text-center shadow-orca-card">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-success-bg">
            <CheckCircle2
              className="h-6 w-6 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>
          <h1 className="mt-3 font-heading text-[20px] font-bold text-orca-ink-heading">
            Kewenangan Admin Aktif
          </h1>
          <p className="mt-2 text-sm text-orca-ink-body">
            Anda kini terdaftar sebagai admin perusahaan yang berwenang untuk{' '}
            <strong className="text-orca-ink-heading">{acceptedCompanyName}</strong>.
          </p>
          <Link
            href={ORGANIZATION_SETTINGS_PATH}
            className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
          >
            Lanjutkan ke Pengaturan Organisasi
          </Link>
        </section>
      ) : (
        <section className="mx-auto mt-6 max-w-[560px] rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-orca-status-info-bg text-orca-secondary">
              <Building2 className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-heading text-[20px] font-bold text-orca-ink-heading">
                Undangan Admin Perusahaan
              </h1>
              <p className="text-sm text-orca-ink-body">{inspection.companyName}</p>
            </div>
          </div>

          <dl className="mt-5 grid gap-3 rounded-orca-btn bg-orca-surface-canvas p-4 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-orca-ink-muted">Calon Admin</dt>
              <dd className="font-semibold text-orca-ink-heading">
                {inspection.inviteeName}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-orca-ink-muted">Email Undangan</dt>
              <dd className="break-all font-semibold text-orca-ink-heading">
                {inspection.inviteeEmail}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-orca-ink-muted">Peran</dt>
              <dd className="font-semibold text-orca-ink-heading">
                {COMPANY_ADMIN_ROLE_LABELS[inspection.adminRole]}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-orca-ink-muted">Berlaku Hingga</dt>
              <dd className="inline-flex items-center gap-1 text-orca-ink-body">
                <Clock className="h-4 w-4 text-orca-ink-muted" strokeWidth={2} />
                <span>{formatWibDateTime(inspection.expiresAt)}</span>
              </dd>
            </div>
          </dl>

          {!inspection.emailMatchesSession && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-body"
            >
              <AlertCircle
                className="h-5 w-5 shrink-0 text-orca-status-warning"
                strokeWidth={2}
                aria-hidden="true"
              />
              <p>
                {C.invitationEmailMismatch} Anda masuk sebagai{' '}
                <strong>{sessionUser.email}</strong>.
              </p>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-body"
            >
              <AlertCircle
                className="h-5 w-5 shrink-0 text-orca-status-error"
                strokeWidth={2}
                aria-hidden="true"
              />
              <p>{errorMessage}</p>
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link
              href={fallbackRoute.path}
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
            >
              Kembali
            </Link>
            <button
              type="button"
              disabled={!inspection.emailMatchesSession || isAccepting}
              onClick={() => void handleAccept()}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:border-orca-border disabled:bg-orca-border disabled:text-orca-ink-muted sm:w-auto"
            >
              {isAccepting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-5 w-5" strokeWidth={2} />
                  <span>Terima Undangan Admin</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}
    </CompanyDashboardShell>
  );
}
