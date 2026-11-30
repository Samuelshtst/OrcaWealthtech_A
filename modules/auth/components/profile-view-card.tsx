'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  Pencil,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { DASHBOARD_ROUTES } from '../constants/login';
import {
  ACCOUNT_STATUS_DISPLAY,
  ACCOUNT_TYPE_DISPLAY_LABELS,
  PROFILE_MESSAGES as M,
  getCompanyProgramStatusLabel,
  getCompanyRegistrationStatusLabel,
  getIndividualAffiliationLabel,
  getIndividualServiceStatusLabel,
  getIndividualTierLabel,
  getMembershipStatusLabel,
} from '../constants/profile';
import { formatPhoneForDisplay } from '../schemas/profile-schema';
import type { UserProfileData } from '../types/profile';
import { LogoutButton } from './logout-button';

interface ProfileViewCardProps {
  profile: UserProfileData;
  isCancellingPendingEmail: boolean;
  onStartEdit: () => void;
  onCancelPendingEmail: (requestId: string) => void;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateId(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function LockIndicator() {
  return (
    <Lock
      className="h-4 w-4 shrink-0 text-orca-ink-muted"
      strokeWidth={2}
      aria-label={M.lockedFieldHint}
    />
  );
}

interface ProfileDetailItemProps {
  label: string;
  value: string | null | undefined;
  emptyText?: string;
  locked?: boolean;
  fullWidth?: boolean;
  badge?: React.ReactNode;
  subContent?: React.ReactNode;
}

function ProfileDetailItem({
  label,
  value,
  emptyText = M.emptyOptionalField,
  locked = false,
  fullWidth = false,
  badge,
  subContent,
}: ProfileDetailItemProps) {
  const trimmed = value?.trim() ?? '';
  const isEmpty = trimmed.length === 0;

  return (
    <div className={fullWidth ? 'sm:col-span-2' : undefined}>
      <dt className="text-xs font-medium text-orca-ink-muted">{label}</dt>
      <dd
        className={`mt-1 flex min-h-[24px] flex-wrap items-center gap-2 text-base ${
          isEmpty ? 'text-orca-ink-muted' : 'text-orca-ink-heading'
        }`}
      >
        <span className="break-words">{isEmpty ? emptyText : trimmed}</span>
        {locked && <LockIndicator />}
        {badge}
      </dd>
      {subContent}
    </div>
  );
}

/** Mode Lihat Profil sesuai wf9-profil-dan-pengaturan-akun.md & mo9-profil-dan-pengaturan-akun.html. */
export function ProfileViewCard({
  profile,
  isCancellingPendingEmail,
  onStartEdit,
  onCancelPendingEmail,
}: ProfileViewCardProps) {
  const initials = getInitials(profile.fullName);
  const roleLabel = ACCOUNT_TYPE_DISPLAY_LABELS[profile.accountType];
  const accountStatusMeta = ACCOUNT_STATUS_DISPLAY[profile.accountStatus];
  const dashboardMeta = DASHBOARD_ROUTES[profile.accountType];

  const RoleIcon =
    profile.accountType === 'employee'
      ? Briefcase
      : profile.accountType === 'company_admin'
        ? Building2
        : UserCheck;

  const pendingEmail = profile.pendingEmailChange;

  return (
    <div className="space-y-4">
      {/* Kartu Identitas & Lencana Status */}
      <Card className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-orca-secondary font-heading text-lg font-semibold text-white"
        >
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
            {profile.fullName}
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-orca-pill bg-orca-surface-muted px-3 py-1 text-xs font-semibold text-orca-ink-body">
              <RoleIcon className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
              {roleLabel}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-orca-pill px-3 py-1 text-xs font-semibold text-orca-ink-body ${
                accountStatusMeta.variant === 'success'
                  ? 'bg-orca-status-success-bg'
                  : accountStatusMeta.variant === 'warning'
                    ? 'bg-orca-status-warning-bg'
                    : 'bg-orca-status-error-bg'
              }`}
            >
              <CheckCircle2
                className={`h-4 w-4 ${
                  accountStatusMeta.variant === 'success'
                    ? 'text-orca-status-success'
                    : accountStatusMeta.variant === 'warning'
                      ? 'text-orca-status-warning'
                      : 'text-orca-status-error'
                }`}
                strokeWidth={2}
                aria-hidden="true"
              />
              {accountStatusMeta.label}
            </span>
          </div>
        </div>
      </Card>

      {/* Kartu Informasi Akun */}
      <Card>
        <h3 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
          {M.accountInfoHeading}
        </h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <ProfileDetailItem label="Nama Lengkap" value={profile.fullName} />
          <ProfileDetailItem
            label="Email"
            value={profile.email}
            badge={
              pendingEmail ? (
                <span className="inline-flex items-center gap-1 rounded-orca-pill bg-orca-status-warning-bg px-3 py-1 text-xs font-semibold text-orca-ink-body">
                  <Clock
                    className="h-4 w-4 text-orca-status-warning"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  {M.pendingVerificationBadge}
                </span>
              ) : undefined
            }
            subContent={
              pendingEmail ? (
                <div className="mt-1.5 space-y-1.5">
                  <p className="text-xs text-orca-ink-muted">
                    {M.pendingEmailPrefix}{' '}
                    <span className="font-semibold text-orca-ink-heading">
                      {pendingEmail.requestedValue}
                    </span>
                  </p>
                  <button
                    type="button"
                    disabled={isCancellingPendingEmail}
                    onClick={() => onCancelPendingEmail(pendingEmail.id)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-orca-border bg-white px-2.5 text-xs font-semibold text-orca-ink-body transition-colors hover:border-orca-primary hover:text-orca-primary disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>
                      {isCancellingPendingEmail ? 'Membatalkan...' : M.cancelPendingEmailButton}
                    </span>
                  </button>
                </div>
              ) : undefined
            }
          />
          <ProfileDetailItem
            label="Nomor Kontak"
            value={formatPhoneForDisplay(profile.phoneNumber)}
          />
          <ProfileDetailItem label="Jenis Akun" value={roleLabel} locked />

          {/* Field Spesifik Peran: Karyawan */}
          {profile.roleData.accountType === 'employee' && (
            <>
              <ProfileDetailItem
                label="Perusahaan"
                value={profile.roleData.companyName}
                emptyText={M.emptyUnlinkedCompany}
                locked
                fullWidth
              />
              <ProfileDetailItem
                label="Status Keanggotaan"
                value={getMembershipStatusLabel(profile.roleData.membershipStatus)}
                locked
              />
              {profile.roleData.employeeNumber && (
                <ProfileDetailItem
                  label="Nomor Induk Karyawan (NIP)"
                  value={profile.roleData.employeeNumber}
                  locked
                />
              )}
              {profile.roleData.hasEmployeeProfile && (
                <>
                  <ProfileDetailItem
                    label="Departemen"
                    value={profile.roleData.department}
                  />
                  <ProfileDetailItem
                    label="Jabatan"
                    value={profile.roleData.jobPosition}
                  />
                </>
              )}
            </>
          )}

          {/* Field Spesifik Peran: Admin Perusahaan */}
          {profile.roleData.accountType === 'company_admin' && (
            <>
              <ProfileDetailItem
                label="Perusahaan"
                value={profile.roleData.companyName}
                emptyText="Belum ada badan usaha terdaftar."
                locked
                fullWidth
              />
              <ProfileDetailItem
                label="Status Pendaftaran Perusahaan"
                value={getCompanyRegistrationStatusLabel(profile.roleData.registrationStatus)}
                locked
              />
              <ProfileDetailItem
                label="Status Program Manfaat"
                value={getCompanyProgramStatusLabel(profile.roleData.programStatus)}
                locked
              />
              {profile.roleData.companyEmail && (
                <ProfileDetailItem
                  label="Email Resmi Perusahaan"
                  value={profile.roleData.companyEmail}
                  locked
                />
              )}
              {profile.roleData.hasRegistrationRequest && (
                <ProfileDetailItem
                  label="Jabatan Perwakilan"
                  value={profile.roleData.submitterJobTitle}
                />
              )}
            </>
          )}

          {/* Field Spesifik Peran: Customer Individu */}
          {profile.roleData.accountType === 'individual' && (
            <>
              <ProfileDetailItem
                label="Tipe Afiliasi"
                value={getIndividualAffiliationLabel(profile.roleData.affiliationType)}
                locked
                fullWidth
              />
              <ProfileDetailItem
                label="Tingkat Akses Layanan"
                value={getIndividualTierLabel(profile.roleData.serviceAccessTier)}
                locked
              />
              <ProfileDetailItem
                label="Status Layanan"
                value={getIndividualServiceStatusLabel(profile.roleData.serviceStatus)}
                locked
              />
            </>
          )}
        </dl>
      </Card>

      {/* Tombol Edit Profil */}
      <div className="pt-2">
        <Button
          type="button"
          onClick={onStartEdit}
          leftIcon={<Pencil className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="w-full sm:w-auto"
        >
          {M.editButton}
        </Button>
      </div>

      {/* Kotak Info AF-01 */}
      <p className="flex items-start gap-2 rounded-lg bg-orca-status-info-bg p-3 text-xs leading-4 text-orca-status-info">
        <Info className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{M.ownProfileInfoNote}</span>
      </p>

      {/* Kartu Pengaturan Akun */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
              {M.accountSettingsHeading}
            </h3>
            <p className="mt-1 text-sm text-orca-ink-muted">
              Kelola sesi masuk dan tinjau status verifikasi akun Anda.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-orca-pill bg-orca-status-success-bg px-3 py-1 text-xs font-semibold text-orca-ink-body">
            <ShieldCheck
              className="h-4 w-4 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
            {profile.emailVerified ? 'Email Terverifikasi' : 'Belum Terverifikasi'}
          </span>
        </div>

        <dl className="mt-4 grid gap-3 border-t border-orca-border-subtle pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-orca-ink-muted">Bergabung sejak</dt>
            <dd className="mt-0.5 font-medium text-orca-ink-heading">
              {formatDateId(profile.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-orca-ink-muted">Terakhir diperbarui</dt>
            <dd className="mt-0.5 font-medium text-orca-ink-heading">
              {formatDateId(profile.updatedAt)}
            </dd>
          </div>
        </dl>

        <div className="mt-4 grid gap-3 border-t border-orca-border-subtle pt-4 sm:grid-cols-2">
          <Link
            href="/keamanan"
            className="flex min-h-[48px] items-center justify-between rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas px-4 py-3 text-sm font-semibold text-orca-ink-heading transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
          >
            <span className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
              <span>Keamanan &amp; Privasi</span>
            </span>
            <span className="text-xs font-medium text-orca-secondary">Kelola →</span>
          </Link>
          <Link
            href="/aktivitas"
            className="flex min-h-[48px] items-center justify-between rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas px-4 py-3 text-sm font-semibold text-orca-ink-heading transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
          >
            <span className="flex items-center gap-2.5">
              <ShieldCheck
                className="h-4 w-4 text-orca-secondary"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Aktivitas Akun</span>
            </span>
            <span className="text-xs font-medium text-orca-secondary">Lihat →</span>
          </Link>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-orca-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={dashboardMeta.path}
            className="inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
          >
            Kembali ke {dashboardMeta.label}
          </Link>
          <LogoutButton />
        </div>
      </Card>
    </div>
  );
}
