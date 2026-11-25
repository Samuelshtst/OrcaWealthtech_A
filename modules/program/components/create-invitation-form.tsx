'use client';

import * as React from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { Button, Card, Input } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import {
  DEFAULT_INVITATION_EXPIRY_DAYS,
  DEFAULT_INVITATION_MAX_USES,
  INVITATION_EXPIRY_DAY_OPTIONS,
  PARTICIPANT_COPY as C,
} from '../constants/participant-management';
import {
  createEmployeeInvitationSchema,
  toCreateInvitationFieldErrors,
} from '../schemas/participant-management-schema';
import type {
  CreateEmployeeInvitationFieldErrors,
  CreateEmployeeInvitationFieldName,
} from '../types/participant-management';

export interface CreateInvitationFormValues {
  expiryDays: string;
  maxUses: string;
  inviteeEmail: string;
  inviteeName: string;
  employeeNumber: string;
  department: string;
  jobPosition: string;
}

interface CreateInvitationFormProps {
  isOpenOnMobile: boolean;
  isSubmitting: boolean;
  serverFieldErrors: CreateEmployeeInvitationFieldErrors;
  resetSignal: number;
  disabledByProgram?: boolean;
  onCloseMobile: () => void;
  onClearFieldError: (field: CreateEmployeeInvitationFieldName) => void;
  onSubmit: (values: CreateInvitationFormValues) => Promise<void>;
}

const INITIAL_VALUES: CreateInvitationFormValues = {
  expiryDays: String(DEFAULT_INVITATION_EXPIRY_DAYS),
  maxUses: String(DEFAULT_INVITATION_MAX_USES),
  inviteeEmail: '',
  inviteeName: '',
  employeeNumber: '',
  department: '',
  jobPosition: '',
};

/**
 * Formulir Buat Undangan Karyawan PB-13 sesuai wf13 & mo13:
 * - Kolom wajib: Masa Berlaku & Batas Penggunaan (min-h-[48px])
 * - Seksi opsional: target karyawan spesifik (Email, Nama, NIK/ID Karyawan, Divisi, Jabatan)
 *   dengan validasi Zod klien + server dan pencegahan duplikasi email aktif.
 */
export function CreateInvitationForm({
  isOpenOnMobile,
  isSubmitting,
  serverFieldErrors,
  resetSignal,
  disabledByProgram = false,
  onCloseMobile,
  onClearFieldError,
  onSubmit,
}: CreateInvitationFormProps) {
  const [values, setValues] = React.useState<CreateInvitationFormValues>(INITIAL_VALUES);
  const [clientErrors, setClientErrors] =
    React.useState<CreateEmployeeInvitationFieldErrors>({});
  const [showTargetSection, setShowTargetSection] = React.useState(false);

  const expirySelectRef = React.useRef<HTMLSelectElement>(null);

  React.useEffect(() => {
    if (resetSignal > 0) {
      setValues(INITIAL_VALUES);
      setClientErrors({});
      setShowTargetSection(false);
    }
  }, [resetSignal]);

  React.useEffect(() => {
    if (
      serverFieldErrors.inviteeEmail ||
      serverFieldErrors.inviteeName ||
      serverFieldErrors.employeeNumber ||
      serverFieldErrors.department ||
      serverFieldErrors.jobPosition
    ) {
      setShowTargetSection(true);
    }
  }, [serverFieldErrors]);

  const mergedErrors: CreateEmployeeInvitationFieldErrors = {
    ...clientErrors,
    ...serverFieldErrors,
  };

  const handleFieldChange = (
    field: CreateEmployeeInvitationFieldName,
    nextValue: string
  ) => {
    setValues((prev) => {
      const updated = { ...prev, [field]: nextValue };
      // Jika admin mulai mengisi email karyawan spesifik & batas masih default 50, ubah nyaman ke 1
      if (
        field === 'inviteeEmail' &&
        nextValue.trim().length > 0 &&
        prev.inviteeEmail.trim().length === 0 &&
        prev.maxUses === String(DEFAULT_INVITATION_MAX_USES)
      ) {
        updated.maxUses = '1';
      }
      return updated;
    });

    if (clientErrors[field]) {
      setClientErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (serverFieldErrors[field]) {
      onClearFieldError(field);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || disabledByProgram) return;

    const parsed = createEmployeeInvitationSchema.safeParse(values);
    if (!parsed.success) {
      const errors = toCreateInvitationFieldErrors(parsed.error);
      setClientErrors(errors);
      if (
        errors.inviteeEmail ||
        errors.inviteeName ||
        errors.employeeNumber ||
        errors.department ||
        errors.jobPosition
      ) {
        setShowTargetSection(true);
      }
      return;
    }

    setClientErrors({});
    await onSubmit(values);
  };

  const isDisabled = isSubmitting || disabledByProgram;

  return (
    <Card
      className={cn(isOpenOnMobile ? 'block' : 'hidden lg:block')}
      aria-labelledby="create-invitation-heading"
    >
      <h2
        id="create-invitation-heading"
        className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
      >
        {C.formTitle}
      </h2>
      <p className="mt-1 text-sm text-orca-ink-body">{C.formSubtitle}</p>

      <form onSubmit={handleFormSubmit} noValidate className="mt-4 space-y-4">
        {/* Masa Berlaku */}
        <div className="w-full space-y-1.5 text-left">
          <label
            htmlFor="invitation-expiry-days"
            className="block text-[14px] font-semibold text-orca-ink-heading"
          >
            {C.formExpiryLabel}
            <span className="ml-1 text-orca-status-error">*</span>
          </label>
          <select
            ref={expirySelectRef}
            id="invitation-expiry-days"
            name="expiryDays"
            value={values.expiryDays}
            disabled={isDisabled}
            aria-invalid={Boolean(mergedErrors.expiryDays)}
            onChange={(e) => handleFieldChange('expiryDays', e.target.value)}
            className={cn(
              'min-h-[48px] w-full rounded-orca-input border-[1.5px] bg-orca-surface-card px-4 py-2.5 text-[14px] text-orca-ink-heading transition-all duration-150 focus:outline-none',
              mergedErrors.expiryDays
                ? 'border-orca-status-error focus:ring-2 focus:ring-orca-status-error/20'
                : 'border-orca-border hover:border-orca-secondary focus:border-orca-accent focus:ring-2 focus:ring-orca-accent/25',
              isDisabled &&
                'cursor-not-allowed bg-orca-surface-muted text-orca-ink-muted opacity-75'
            )}
          >
            <option value="">{C.formExpiryPlaceholder}</option>
            {INVITATION_EXPIRY_DAY_OPTIONS.map((days) => (
              <option key={days} value={String(days)}>
                {days} hari
              </option>
            ))}
          </select>
          {mergedErrors.expiryDays && (
            <p
              role="alert"
              className="flex items-center text-[12px] font-medium text-orca-status-error"
            >
              <AlertCircle className="mr-1.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              {mergedErrors.expiryDays}
            </p>
          )}
        </div>

        {/* Batas Penggunaan */}
        <Input
          id="invitation-max-uses"
          name="maxUses"
          label={C.formMaxUsesLabel}
          isRequired
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={C.formMaxUsesPlaceholder}
          value={values.maxUses}
          disabled={isDisabled}
          errorMessage={mergedErrors.maxUses}
          onChange={(e) => handleFieldChange('maxUses', e.target.value)}
        />

        {/* Seksi Target Karyawan Opsional (Email, Nama, NIK/ID, Divisi, Jabatan) */}
        <div className="rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-3">
          <button
            type="button"
            disabled={isDisabled}
            aria-expanded={showTargetSection}
            onClick={() => setShowTargetSection((prev) => !prev)}
            className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-orca-input px-1 text-left text-sm font-semibold text-orca-ink-heading transition-colors hover:text-orca-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{C.formTargetToggleLabel}</span>
            {showTargetSection ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-orca-ink-muted" strokeWidth={2} />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-orca-ink-muted" strokeWidth={2} />
            )}
          </button>

          {showTargetSection && (
            <div className="mt-2 space-y-3 border-t border-orca-border-subtle pt-3">
              <p className="text-xs leading-4 text-orca-ink-muted">{C.formTargetHelper}</p>

              <Input
                id="invitation-invitee-email"
                name="inviteeEmail"
                type="email"
                autoComplete="off"
                label={C.formEmailLabel}
                placeholder={C.formEmailPlaceholder}
                value={values.inviteeEmail}
                disabled={isDisabled}
                errorMessage={mergedErrors.inviteeEmail}
                onChange={(e) => handleFieldChange('inviteeEmail', e.target.value)}
              />

              <Input
                id="invitation-invitee-name"
                name="inviteeName"
                type="text"
                autoComplete="off"
                label={C.formNameLabel}
                isRequired={values.inviteeEmail.trim().length > 0}
                placeholder={C.formNamePlaceholder}
                value={values.inviteeName}
                disabled={isDisabled}
                errorMessage={mergedErrors.inviteeName}
                onChange={(e) => handleFieldChange('inviteeName', e.target.value)}
              />

              <Input
                id="invitation-employee-number"
                name="employeeNumber"
                type="text"
                autoComplete="off"
                label={C.formEmployeeNumberLabel}
                placeholder={C.formEmployeeNumberPlaceholder}
                value={values.employeeNumber}
                disabled={isDisabled}
                errorMessage={mergedErrors.employeeNumber}
                onChange={(e) => handleFieldChange('employeeNumber', e.target.value)}
              />

              <Input
                id="invitation-department"
                name="department"
                type="text"
                autoComplete="off"
                label={C.formDepartmentLabel}
                placeholder={C.formDepartmentPlaceholder}
                value={values.department}
                disabled={isDisabled}
                errorMessage={mergedErrors.department}
                onChange={(e) => handleFieldChange('department', e.target.value)}
              />

              <Input
                id="invitation-job-position"
                name="jobPosition"
                type="text"
                autoComplete="off"
                label={C.formJobPositionLabel}
                placeholder={C.formJobPositionPlaceholder}
                value={values.jobPosition}
                disabled={isDisabled}
                errorMessage={mergedErrors.jobPosition}
                onChange={(e) => handleFieldChange('jobPosition', e.target.value)}
              />
            </div>
          )}
        </div>

        {/* Info kode tampil sekali */}
        <p className="flex items-start gap-2 rounded-orca-input bg-orca-status-info-bg p-3 text-xs leading-4 text-orca-status-info">
          <Info className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{C.formOneTimeNotice}</span>
        </p>

        <Button
          type="submit"
          variant="primary"
          disabled={isDisabled}
          isLoading={isSubmitting}
          loadingText={C.creatingInvitationButton}
          className="w-full"
        >
          {C.createInvitationButton}
        </Button>

        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onCloseMobile}
          className="w-full lg:hidden"
        >
          Batal
        </Button>
      </form>
    </Card>
  );
}
