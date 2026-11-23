'use client';

import * as React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { formatWibDateTime } from '../constants/employee-dashboard';
import {
  COMPANY_ADMIN_ROLE_LABELS,
  ORGANIZATION_COPY as C,
} from '../constants/organization-management';
import type {
  OrganizationAdminInvitationItem,
  OrganizationAdminItem,
} from '../types/organization-management';

interface OrganizationAdminListCardProps {
  admins: OrganizationAdminItem[];
  invitations: OrganizationAdminInvitationItem[];
  resendingInvitationId: string | null;
  revokingInvitationId: string | null;
  onStartInvite: () => void;
  onResendInvitation: (invitationId: string) => void;
  onRequestRevokeInvitation: (invitation: OrganizationAdminInvitationItem) => void;
  onRequestRevokeAdmin: (admin: OrganizationAdminItem) => void;
}

function StatusPill({
  variant,
  label,
}: {
  variant: 'active' | 'pending' | 'failed' | 'expired' | 'revoked';
  label: string;
}) {
  const styles = {
    active: {
      Icon: CheckCircle2,
      iconColor: 'text-orca-status-success',
      bg: 'bg-orca-status-success-bg',
    },
    pending: {
      Icon: Clock,
      iconColor: 'text-orca-status-warning',
      bg: 'bg-orca-status-warning-bg',
    },
    failed: {
      Icon: AlertCircle,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
    },
    expired: {
      Icon: Clock,
      iconColor: 'text-orca-status-error',
      bg: 'bg-orca-status-error-bg',
    },
    revoked: {
      Icon: XCircle,
      iconColor: 'text-orca-ink-muted',
      bg: 'bg-orca-surface-muted',
    },
  }[variant];

  const { Icon, iconColor, bg } = styles;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-orca-ink-body ${bg}`}
    >
      <Icon className={`h-4 w-4 ${iconColor}`} strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

/**
 * Kartu Admin Perusahaan sesuai wf12 & mo12:
 * - Menampilkan daftar admin aktif (dengan penanda `(Anda)` dan tombol Cabut Akses jika diizinkan)
 * - Menampilkan daftar undangan admin (`Menunggu`, `Gagal Terkirim` + `Kirim Ulang`, `Kedaluwarsa` + `Kirim Ulang`, `Batalkan`)
 * - Menampilkan empty state ramah jika belum ada admin lain maupun undangan aktif
 * - Tombol sekunder `Undang Admin` (min-h-[48px])
 */
export function OrganizationAdminListCard({
  admins,
  invitations,
  resendingInvitationId,
  revokingInvitationId,
  onStartInvite,
  onResendInvitation,
  onRequestRevokeInvitation,
  onRequestRevokeAdmin,
}: OrganizationAdminListCardProps) {
  const activeAdmins = admins.filter((item) => item.status === 'active');
  const revokedAdmins = admins.filter((item) => item.status === 'revoked');
  const hasOtherAdminOrInvitation = activeAdmins.length > 1 || invitations.length > 0;

  return (
    <section
      aria-labelledby="org-admins-heading"
      className="mt-4 rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="org-admins-heading"
          className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
        >
          Admin Perusahaan
        </h2>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orca-ink-muted">
          <ShieldCheck
            className="h-4 w-4 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span className="tabular-nums">{activeAdmins.length} admin aktif</span>
        </span>
      </div>

      {/* Daftar Admin Aktif + Undangan Aktif */}
      <ul className="mt-2 divide-y divide-orca-border-subtle">
        {activeAdmins.map((admin) => (
          <li
            key={admin.id}
            className="flex flex-wrap items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-medium text-orca-ink-heading">
                  {admin.fullName}
                  {admin.isCurrentUser ? ' (Anda)' : ''}
                </p>
                <span className="rounded-full bg-orca-surface-muted px-2.5 py-0.5 text-xs font-semibold text-orca-ink-muted">
                  {COMPANY_ADMIN_ROLE_LABELS[admin.adminRole]}
                </span>
              </div>
              <p className="break-all text-sm text-orca-ink-muted">{admin.email}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusPill variant="active" label="Aktif" />
              {admin.canRevoke && (
                <button
                  type="button"
                  onClick={() => onRequestRevokeAdmin(admin)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-status-error transition-colors hover:border-orca-status-error hover:bg-orca-status-error-bg focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  <UserMinus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Cabut Akses</span>
                </button>
              )}
            </div>
          </li>
        ))}

        {invitations.map((inv) => {
          const isFailed = inv.deliveryStatus === 'failed';
          const isExpired = inv.status === 'expired';
          const isResending = resendingInvitationId === inv.id;
          const isRevoking = revokingInvitationId === inv.id;
          const isBusy = isResending || isRevoking;

          return (
            <li
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-medium text-orca-ink-heading">
                    {inv.inviteeName}
                  </p>
                  <span className="rounded-full bg-orca-surface-muted px-2.5 py-0.5 text-xs font-semibold text-orca-ink-muted">
                    {COMPANY_ADMIN_ROLE_LABELS[inv.adminRole]}
                  </span>
                </div>
                <p className="break-all text-sm text-orca-ink-muted">
                  {inv.inviteeEmail}
                </p>
                <p className="mt-0.5 text-xs text-orca-ink-muted">
                  Berlaku hingga {formatWibDateTime(inv.expiresAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isFailed ? (
                  <StatusPill variant="failed" label="Gagal Terkirim" />
                ) : isExpired ? (
                  <StatusPill variant="expired" label="Kedaluwarsa" />
                ) : (
                  <StatusPill variant="pending" label="Menunggu" />
                )}

                {inv.canResend && (isFailed || isExpired) && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onResendInvitation(inv.id)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:text-orca-ink-muted"
                  >
                    {isResending ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    ) : (
                      <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{isResending ? 'Mengirim...' : 'Kirim Ulang'}</span>
                  </button>
                )}

                {inv.canRevoke && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onRequestRevokeInvitation(inv)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-ink-body transition-colors hover:border-orca-status-error hover:text-orca-status-error focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:text-orca-ink-muted"
                  >
                    {isRevoking ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>Batalkan</span>
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {!hasOtherAdminOrInvitation && (
        <div className="mt-2 rounded-orca-btn border border-dashed border-orca-border p-4 text-center">
          <Users
            className="mx-auto h-6 w-6 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className="mt-2 text-sm text-orca-ink-body">{C.emptyOtherAdmins}</p>
        </div>
      )}

      <button
        type="button"
        onClick={onStartInvite}
        className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
      >
        <UserPlus className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        <span>Undang Admin</span>
      </button>

      {/* Riwayat Admin yang Dicabut (transparan & terpisah dari admin aktif) */}
      {revokedAdmins.length > 0 && (
        <div className="mt-6 border-t border-orca-border-subtle pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-orca-ink-muted">
            Riwayat Akses Dicabut
          </h3>
          <ul className="mt-2 divide-y divide-orca-border-subtle">
            {revokedAdmins.map((admin) => (
              <li
                key={admin.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-orca-ink-body">{admin.fullName}</p>
                  <p className="break-all text-xs text-orca-ink-muted">{admin.email}</p>
                </div>
                <StatusPill variant="revoked" label="Dicabut" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
