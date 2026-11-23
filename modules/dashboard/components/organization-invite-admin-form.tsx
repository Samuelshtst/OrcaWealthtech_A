'use client';

import * as React from 'react';
import { AlertCircle, Clock, Loader2, Mail, Shield, User } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
  COMPANY_ADMIN_ROLE_LABELS,
  ORGANIZATION_COPY as C,
} from '../constants/organization-management';
import type {
  CompanyAdminRole,
  InviteAdminFieldErrors,
  InviteAdminFieldName,
} from '../types/organization-management';

export interface InviteAdminFormValues {
  inviteeName: string;
  inviteeEmail: string;
  adminRole: CompanyAdminRole;
}

interface OrganizationInviteAdminFormProps {
  currentAdminRole: CompanyAdminRole;
  values: InviteAdminFormValues;
  fieldErrors: InviteAdminFieldErrors;
  isSubmitting: boolean;
  onChangeField: (field: InviteAdminFieldName, value: string) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

/**
 * Formulir Undang Admin Perusahaan sesuai wf12 & mo12:
 * - Nama Calon Admin *, Email Calon Admin *
 * - Pilihan peran kewenangan (khusus Admin Utama)
 * - Callout masa berlaku undangan (`Clock` icon)
 * - Tombol Batal & Kirim Undangan (min-h-[48px])
 */
export function OrganizationInviteAdminForm({
  currentAdminRole,
  values,
  fieldErrors,
  isSubmitting,
  onChangeField,
  onSubmit,
  onCancel,
}: OrganizationInviteAdminFormProps) {
  const inputWrapperClass = (hasError: boolean) =>
    cn(
      'mt-2 flex min-h-[48px] items-center rounded-orca-input border-[1.5px] px-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25',
      isSubmitting ? 'bg-orca-surface-muted' : 'bg-white',
      hasError ? 'border-orca-status-error' : 'border-orca-border'
    );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="mt-6 rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card"
    >
      {/* Nama Calon Admin */}
      <div>
        <label
          htmlFor="invite-admin-name"
          className="block text-sm font-semibold text-orca-ink-heading"
        >
          Nama Calon Admin <span className="text-orca-status-error">*</span>
        </label>
        <div className={inputWrapperClass(Boolean(fieldErrors.inviteeName))}>
          <User
            className="mr-2 h-5 w-5 shrink-0 text-orca-ink-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            id="invite-admin-name"
            name="inviteeName"
            type="text"
            value={values.inviteeName}
            onChange={(e) => onChangeField('inviteeName', e.target.value)}
            placeholder="Nama lengkap"
            autoComplete="name"
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.inviteeName)}
            aria-describedby={
              fieldErrors.inviteeName ? 'invite-admin-name-error' : undefined
            }
            className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-orca-ink-heading outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed"
          />
        </div>
        {fieldErrors.inviteeName && (
          <p
            id="invite-admin-name-error"
            role="alert"
            className="mt-1 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
          >
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{fieldErrors.inviteeName}</span>
          </p>
        )}
      </div>

      {/* Email Calon Admin */}
      <div className="mt-4">
        <label
          htmlFor="invite-admin-email"
          className="block text-sm font-semibold text-orca-ink-heading"
        >
          Email Calon Admin <span className="text-orca-status-error">*</span>
        </label>
        <div className={inputWrapperClass(Boolean(fieldErrors.inviteeEmail))}>
          <Mail
            className="mr-2 h-5 w-5 shrink-0 text-orca-ink-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            id="invite-admin-email"
            name="inviteeEmail"
            type="email"
            inputMode="email"
            value={values.inviteeEmail}
            onChange={(e) => onChangeField('inviteeEmail', e.target.value)}
            placeholder="nama@perusahaan.co.id"
            autoComplete="email"
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.inviteeEmail)}
            aria-describedby={
              fieldErrors.inviteeEmail ? 'invite-admin-email-error' : undefined
            }
            className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-orca-ink-heading outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed"
          />
        </div>
        {fieldErrors.inviteeEmail && (
          <p
            id="invite-admin-email-error"
            role="alert"
            className="mt-1 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
          >
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{fieldErrors.inviteeEmail}</span>
          </p>
        )}
      </div>

      {/* Pilihan Peran (khusus Admin Utama) */}
      {currentAdminRole === 'primary_admin' && (
        <div className="mt-4">
          <label
            htmlFor="invite-admin-role"
            className="block text-sm font-semibold text-orca-ink-heading"
          >
            Peran Kewenangan
          </label>
          <div className={inputWrapperClass(Boolean(fieldErrors.adminRole))}>
            <Shield
              className="mr-2 h-5 w-5 shrink-0 text-orca-ink-muted"
              strokeWidth={2}
              aria-hidden="true"
            />
            <select
              id="invite-admin-role"
              name="adminRole"
              value={values.adminRole}
              onChange={(e) => onChangeField('adminRole', e.target.value)}
              disabled={isSubmitting}
              className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-orca-ink-heading outline-none disabled:cursor-not-allowed"
            >
              <option value="admin">{COMPANY_ADMIN_ROLE_LABELS.admin}</option>
              <option value="primary_admin">
                {COMPANY_ADMIN_ROLE_LABELS.primary_admin}
              </option>
            </select>
          </div>
          {fieldErrors.adminRole && (
            <p
              role="alert"
              className="mt-1 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{fieldErrors.adminRole}</span>
            </p>
          )}
        </div>
      )}

      {/* Callout Masa Berlaku */}
      <p className="mt-4 flex items-start gap-2 rounded-orca-input bg-orca-status-info-bg p-3 text-xs leading-4 text-orca-status-info">
        <Clock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{C.invitationExpiryNote}</span>
      </p>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:text-orca-ink-muted sm:w-auto"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:border-orca-border disabled:bg-orca-border disabled:text-orca-ink-muted sm:w-auto"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} aria-hidden="true" />
              <span>{C.invitingText}</span>
            </>
          ) : (
            <span>Kirim Undangan</span>
          )}
        </button>
      </div>
    </form>
  );
}
