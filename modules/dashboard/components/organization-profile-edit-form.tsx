'use client';

import * as React from 'react';
import { AlertCircle, Loader2, Lock, Mail, MapPin, Phone } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ORGANIZATION_COPY as C } from '../constants/organization-management';
import type {
  OrganizationProfileData,
  OrganizationProfileFieldErrors,
  OrganizationProfileFieldName,
} from '../types/organization-management';

export interface OrganizationProfileEditValues {
  businessAddress: string;
  contactEmail: string;
  contactPhone: string;
}

interface OrganizationProfileEditFormProps {
  profile: OrganizationProfileData;
  values: OrganizationProfileEditValues;
  fieldErrors: OrganizationProfileFieldErrors;
  isSaving: boolean;
  onChangeField: (field: OrganizationProfileFieldName, value: string) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

function LockedFieldDisplay({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-4">
      <label className="block text-sm font-semibold text-orca-ink-heading">{label}</label>
      <div
        tabIndex={0}
        role="textbox"
        aria-readonly="true"
        aria-label={`${label}: ${value}. ${C.lockedFieldHint}`}
        className="mt-2 flex min-h-[48px] items-center justify-between gap-2 rounded-orca-input border-[1.5px] border-orca-border bg-orca-surface-muted px-4 text-base text-orca-ink-muted focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
      >
        <span className="break-words">{value}</span>
        <Lock
          className="h-4 w-4 shrink-0 text-orca-ink-muted"
          strokeWidth={2}
          aria-hidden="true"
        />
      </div>
      <p className="mt-1 text-xs leading-4 text-orca-ink-muted">{C.lockedFieldHint}</p>
    </div>
  );
}

/**
 * Formulir Ubah Profil Organisasi sesuai wf12 & mo12:
 * - 3 field editable (* wajib): Alamat Badan Usaha, Email Kontak, Nomor Telepon
 * - 2 field terkunci ([Lock]): Nama Legal Perusahaan, Nomor Registrasi
 * - Semua input dan tombol memenuhi minimum touch target 48px
 */
export function OrganizationProfileEditForm({
  profile,
  values,
  fieldErrors,
  isSaving,
  onChangeField,
  onSubmit,
  onCancel,
}: OrganizationProfileEditFormProps) {
  const inputWrapperClass = (hasError: boolean) =>
    cn(
      'mt-2 flex min-h-[48px] items-center rounded-orca-input border-[1.5px] px-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25',
      isSaving ? 'bg-orca-surface-muted' : 'bg-white',
      hasError ? 'border-orca-status-error' : 'border-orca-border'
    );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="mt-6 rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card"
    >
      {/* Alamat Badan Usaha */}
      <div>
        <label
          htmlFor="org-business-address"
          className="block text-sm font-semibold text-orca-ink-heading"
        >
          Alamat Badan Usaha <span className="text-orca-status-error">*</span>
        </label>
        <div className={inputWrapperClass(Boolean(fieldErrors.businessAddress))}>
          <MapPin
            className="mr-2 h-5 w-5 shrink-0 text-orca-ink-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            id="org-business-address"
            name="businessAddress"
            type="text"
            value={values.businessAddress}
            onChange={(e) => onChangeField('businessAddress', e.target.value)}
            placeholder="Alamat lengkap perusahaan"
            autoComplete="street-address"
            disabled={isSaving}
            aria-invalid={Boolean(fieldErrors.businessAddress)}
            aria-describedby={
              fieldErrors.businessAddress ? 'org-business-address-error' : undefined
            }
            className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-orca-ink-heading outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed"
          />
        </div>
        {fieldErrors.businessAddress && (
          <p
            id="org-business-address-error"
            role="alert"
            className="mt-1 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
          >
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{fieldErrors.businessAddress}</span>
          </p>
        )}
      </div>

      {/* Email Kontak */}
      <div className="mt-4">
        <label
          htmlFor="org-contact-email"
          className="block text-sm font-semibold text-orca-ink-heading"
        >
          Email Kontak <span className="text-orca-status-error">*</span>
        </label>
        <div className={inputWrapperClass(Boolean(fieldErrors.contactEmail))}>
          <Mail
            className="mr-2 h-5 w-5 shrink-0 text-orca-ink-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            id="org-contact-email"
            name="contactEmail"
            type="email"
            inputMode="email"
            value={values.contactEmail}
            onChange={(e) => onChangeField('contactEmail', e.target.value)}
            placeholder="nama@perusahaan.co.id"
            autoComplete="email"
            disabled={isSaving}
            aria-invalid={Boolean(fieldErrors.contactEmail)}
            aria-describedby={
              fieldErrors.contactEmail ? 'org-contact-email-error' : undefined
            }
            className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-orca-ink-heading outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed"
          />
        </div>
        {fieldErrors.contactEmail && (
          <p
            id="org-contact-email-error"
            role="alert"
            className="mt-1 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
          >
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{fieldErrors.contactEmail}</span>
          </p>
        )}
      </div>

      {/* Nomor Telepon */}
      <div className="mt-4">
        <label
          htmlFor="org-contact-phone"
          className="block text-sm font-semibold text-orca-ink-heading"
        >
          Nomor Telepon <span className="text-orca-status-error">*</span>
        </label>
        <div className={inputWrapperClass(Boolean(fieldErrors.contactPhone))}>
          <Phone
            className="mr-2 h-5 w-5 shrink-0 text-orca-ink-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            id="org-contact-phone"
            name="contactPhone"
            type="tel"
            inputMode="tel"
            value={values.contactPhone}
            onChange={(e) => onChangeField('contactPhone', e.target.value)}
            placeholder="Contoh: 0211234567"
            autoComplete="tel"
            disabled={isSaving}
            aria-invalid={Boolean(fieldErrors.contactPhone)}
            aria-describedby={
              fieldErrors.contactPhone ? 'org-contact-phone-error' : undefined
            }
            className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-orca-ink-heading outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed"
          />
        </div>
        {fieldErrors.contactPhone && (
          <p
            id="org-contact-phone-error"
            role="alert"
            className="mt-1 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
          >
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{fieldErrors.contactPhone}</span>
          </p>
        )}
      </div>

      {/* Field Terkunci ([Lock]) */}
      <LockedFieldDisplay label="Nama Legal Perusahaan" value={profile.legalName} />
      <LockedFieldDisplay label="Nomor Registrasi" value={profile.registrationNumber} />

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:text-orca-ink-muted sm:w-auto"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:border-orca-border disabled:bg-orca-border disabled:text-orca-ink-muted sm:w-auto"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} aria-hidden="true" />
              <span>{C.savingText}</span>
            </>
          ) : (
            <span>Simpan Perubahan</span>
          )}
        </button>
      </div>
    </form>
  );
}
