'use client';

import * as React from 'react';
import { AlertCircle, Clock, Lock } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import {
  ACCOUNT_TYPE_DISPLAY_LABELS,
  PROFILE_MESSAGES as M,
  getIndividualAffiliationLabel,
} from '../constants/profile';
import type {
  ProfileEditFormValues,
  ProfileFieldErrors,
  ProfileFieldName,
  UserProfileData,
} from '../types/profile';

interface ProfileEditFormProps {
  profile: UserProfileData;
  values: ProfileEditFormValues;
  errors: ProfileFieldErrors;
  isSubmitting: boolean;
  onChangeField: (field: ProfileFieldName, value: string) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

function LockedFieldDisplay({
  label,
  value,
  hint = M.lockedFieldHint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="mt-4">
      <label className="block text-sm font-semibold text-orca-ink-heading">{label}</label>
      <div
        role="textbox"
        aria-readonly="true"
        tabIndex={0}
        className="mt-2 flex min-h-[48px] items-center justify-between gap-2 rounded-orca-input border-[1.5px] border-orca-border bg-orca-surface-muted px-4 text-base text-orca-ink-muted focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
      >
        <span className="break-words">{value}</span>
        <Lock
          className="h-4 w-4 shrink-0 text-orca-ink-muted"
          strokeWidth={2}
          aria-label={M.lockedFieldHint}
        />
      </div>
      <p className="mt-1 text-xs leading-4 text-orca-ink-muted">{hint}</p>
    </div>
  );
}

interface EditableFieldProps {
  id: string;
  field: ProfileFieldName;
  label: string;
  value: string;
  placeholder: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  required?: boolean;
  disabled?: boolean;
  error?: string;
  badge?: React.ReactNode;
  helperText?: string;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}

function EditableField({
  id,
  label,
  value,
  placeholder,
  inputMode = 'text',
  required = false,
  disabled = false,
  error,
  badge,
  helperText,
  autoFocus = false,
  onChange,
}: EditableFieldProps) {
  return (
    <div className="mt-4 first:mt-0">
      <label
        htmlFor={id}
        className="flex flex-wrap items-center gap-2 text-sm font-semibold text-orca-ink-heading"
      >
        <span>
          {label}
          {required && <span className="ml-1 text-orca-status-error">*</span>}
        </span>
        {badge}
      </label>
      <div
        className={`mt-2 flex min-h-[48px] items-center rounded-orca-input border-[1.5px] px-4 transition focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
          disabled ? 'bg-orca-surface-muted' : 'bg-white'
        } ${error ? 'border-orca-status-error' : 'border-orca-border'}`}
      >
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          autoFocus={autoFocus}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : helperText ? `${id}-helper` : undefined}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-orca-ink-heading outline-none placeholder:text-orca-ink-muted disabled:cursor-not-allowed disabled:text-orca-ink-muted"
        />
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 flex items-start gap-1 text-xs leading-4 text-orca-status-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="mt-1 text-xs leading-4 text-orca-ink-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

/** Formulir Mode Edit Profil PB-09 sesuai wf9 & mo9. */
export function ProfileEditForm({
  profile,
  values,
  errors,
  isSubmitting,
  onChangeField,
  onSubmit,
  onCancel,
}: ProfileEditFormProps) {
  const roleLabel = ACCOUNT_TYPE_DISPLAY_LABELS[profile.accountType];

  return (
    <Card className="mt-6">
      <form noValidate onSubmit={onSubmit}>
        <EditableField
          id="profil-fullName"
          field="fullName"
          label="Nama Lengkap"
          value={values.fullName}
          placeholder="Nama sesuai identitas"
          required
          autoFocus
          disabled={isSubmitting}
          error={errors.fullName}
          onChange={(val) => onChangeField('fullName', val)}
        />

        <EditableField
          id="profil-phoneNumber"
          field="phoneNumber"
          label="Nomor Kontak"
          value={values.phoneNumber}
          placeholder="Contoh: 081234567890"
          inputMode="tel"
          required
          disabled={isSubmitting}
          error={errors.phoneNumber}
          onChange={(val) => onChangeField('phoneNumber', val)}
        />

        <EditableField
          id="profil-email"
          field="email"
          label="Email"
          value={values.email}
          placeholder="nama@email.com"
          inputMode="email"
          required
          disabled={isSubmitting}
          error={errors.email}
          badge={
            <span className="inline-flex items-center gap-1 rounded-orca-pill bg-orca-status-warning-bg px-3 py-1 text-xs font-semibold text-orca-ink-body">
              <Clock
                className="h-4 w-4 text-orca-status-warning"
                strokeWidth={2}
                aria-hidden="true"
              />
              {M.emailVerificationBadge}
            </span>
          }
          helperText={M.emailVerificationHelper}
          onChange={(val) => onChangeField('email', val)}
        />

        {/* Field opsional yang diizinkan untuk Karyawan */}
        {profile.roleData.accountType === 'employee' && profile.roleData.hasEmployeeProfile && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="[&>div]:mt-0">
              <EditableField
                id="profil-department"
                field="department"
                label="Departemen (Opsional)"
                value={values.department}
                placeholder="Contoh: Operasional"
                disabled={isSubmitting}
                error={errors.department}
                onChange={(val) => onChangeField('department', val)}
              />
            </div>
            <div className="[&>div]:mt-0">
              <EditableField
                id="profil-jobPosition"
                field="jobPosition"
                label="Jabatan (Opsional)"
                value={values.jobPosition}
                placeholder="Contoh: Staf Operasional"
                disabled={isSubmitting}
                error={errors.jobPosition}
                onChange={(val) => onChangeField('jobPosition', val)}
              />
            </div>
          </div>
        )}

        {/* Field opsional yang diizinkan untuk Admin Perusahaan */}
        {profile.roleData.accountType === 'company_admin' &&
          profile.roleData.hasRegistrationRequest && (
            <EditableField
              id="profil-submitterJobTitle"
              field="submitterJobTitle"
              label="Jabatan Perwakilan"
              value={values.submitterJobTitle}
              placeholder="Contoh: HR Manager"
              disabled={isSubmitting}
              error={errors.submitterJobTitle}
              onChange={(val) => onChangeField('submitterJobTitle', val)}
            />
          )}

        {/* Field terkunci (read-only) sesuai peran */}
        <LockedFieldDisplay label="Jenis Akun" value={roleLabel} />

        {profile.roleData.accountType === 'employee' && (
          <LockedFieldDisplay
            label="Perusahaan"
            value={profile.roleData.companyName ?? M.emptyUnlinkedCompany}
          />
        )}

        {profile.roleData.accountType === 'company_admin' && (
          <LockedFieldDisplay
            label="Perusahaan"
            value={profile.roleData.companyName ?? 'Belum ada badan usaha terdaftar.'}
            hint={M.companyLockedHint}
          />
        )}

        {profile.roleData.accountType === 'individual' && (
          <LockedFieldDisplay
            label="Tipe Afiliasi"
            value={getIndividualAffiliationLabel(profile.roleData.affiliationType)}
          />
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            {M.cancelButton}
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            loadingText={M.savingButton}
            className="w-full sm:w-auto"
          >
            {M.saveButton}
          </Button>
        </div>
      </form>
    </Card>
  );
}
