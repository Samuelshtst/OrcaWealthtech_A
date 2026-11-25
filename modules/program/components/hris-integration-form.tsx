'use client';

import * as React from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  FlaskConical,
  Lock,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import {
  HRIS_AUTH_METHOD_OPTIONS,
  HRIS_COPY as C,
  HRIS_PAYROLL_CYCLE_OPTIONS,
  HRIS_PROVIDER_OPTIONS,
  HRIS_SANDBOX_ENVIRONMENT,
} from '../constants/hris-integration';
import {
  saveHrisIntegrationSchema,
  toHrisIntegrationFieldErrors,
} from '../schemas/hris-integration-schema';
import type {
  HrisAuthMethod,
  HrisIntegrationFieldErrors,
  HrisIntegrationFormFieldName,
  HrisIntegrationItem,
  HrisPayrollCycleSchedule,
} from '../types/hris-integration';

export interface HrisIntegrationFormValues {
  integrationId?: string;
  name: string;
  providerName: string;
  endpointUrl: string;
  authMethod: HrisAuthMethod | '';
  payrollCycleSchedule: HrisPayrollCycleSchedule | '';
  credential: string;
}

interface HrisIntegrationFormProps {
  companyId: string;
  editingIntegration: HrisIntegrationItem | null;
  isSubmitting: boolean;
  serverFieldErrors: HrisIntegrationFieldErrors;
  onClearServerFieldError: (field: HrisIntegrationFormFieldName) => void;
  onCancel: () => void;
  onSubmit: (values: HrisIntegrationFormValues) => Promise<void>;
}

function buildInitialValues(
  editing: HrisIntegrationItem | null
): HrisIntegrationFormValues {
  if (!editing) {
    return {
      name: '',
      providerName: '',
      endpointUrl: '',
      authMethod: '',
      payrollCycleSchedule: 'monthly_25',
      credential: '',
    };
  }
  return {
    integrationId: editing.id,
    name: editing.name,
    providerName: editing.providerName,
    endpointUrl: editing.endpointUrl,
    authMethod: editing.authMethod,
    payrollCycleSchedule: editing.payrollCycleSchedule,
    credential: '',
  };
}

/**
 * Formulir Tambah / Perbarui Integrasi HRIS/Payroll Mode Sandbox (PB-14)
 * sesuai wf14 & mo14.
 */
export function HrisIntegrationForm({
  companyId,
  editingIntegration,
  isSubmitting,
  serverFieldErrors,
  onClearServerFieldError,
  onCancel,
  onSubmit,
}: HrisIntegrationFormProps) {
  const [values, setValues] = React.useState<HrisIntegrationFormValues>(() =>
    buildInitialValues(editingIntegration)
  );
  const [clientErrors, setClientErrors] =
    React.useState<HrisIntegrationFieldErrors>({});
  const [showCredential, setShowCredential] = React.useState(false);

  const isEditMode = Boolean(editingIntegration);

  React.useEffect(() => {
    setValues(buildInitialValues(editingIntegration));
    setClientErrors({});
    setShowCredential(false);
  }, [editingIntegration]);

  const mergedErrors: HrisIntegrationFieldErrors = {
    ...clientErrors,
    ...serverFieldErrors,
  };

  const selectedAuthOption = HRIS_AUTH_METHOD_OPTIONS.find(
    (item) => item.value === values.authMethod
  );

  const handleFieldChange = (
    field: HrisIntegrationFormFieldName,
    nextValue: string
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (clientErrors[field]) {
      setClientErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    onClearServerFieldError(field);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const parsed = saveHrisIntegrationSchema.safeParse({
      companyId,
      integrationId: values.integrationId,
      name: values.name,
      providerName: values.providerName,
      endpointUrl: values.endpointUrl,
      authMethod: values.authMethod || undefined,
      payrollCycleSchedule: values.payrollCycleSchedule || undefined,
      credential: values.credential,
      environment: HRIS_SANDBOX_ENVIRONMENT,
    });

    if (!parsed.success) {
      const nextErrors = toHrisIntegrationFieldErrors(parsed.error.issues);
      setClientErrors(nextErrors);
      const firstErrorField = (
        [
          'name',
          'providerName',
          'endpointUrl',
          'authMethod',
          'payrollCycleSchedule',
          'credential',
        ] as const
      ).find((key) => Boolean(nextErrors[key]));
      if (firstErrorField) {
        const el = document.getElementById(`hris-field-${firstErrorField}`);
        el?.focus();
      }
      return;
    }

    setClientErrors({});
    await onSubmit(values);
  };

  const selectClassName = (hasError: boolean) =>
    cn(
      'min-h-[48px] w-full rounded-orca-input border-[1.5px] bg-white px-4 py-2.5 text-[14px] text-orca-ink-heading transition-all duration-150 focus:outline-none',
      hasError
        ? 'border-orca-status-error focus:ring-2 focus:ring-orca-status-error/20'
        : 'border-orca-border hover:border-orca-secondary focus:border-orca-accent focus:ring-2 focus:ring-orca-accent/25',
      isSubmitting && 'cursor-not-allowed bg-orca-surface-muted text-orca-ink-muted opacity-75'
    );

  return (
    <Card className="mt-6 max-w-[640px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-orca-border-subtle pb-4">
        <div>
          <h2 className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
            {isEditMode ? C.editFormTitle : C.createFormTitle}
          </h2>
          <p className="mt-1 text-xs text-orca-ink-muted">{C.formSubtitle}</p>
        </div>
        <Badge
          variant="muted"
          className="gap-1 border-orca-secondary/30 bg-orca-surface-muted text-orca-secondary normal-case tracking-normal"
        >
          <FlaskConical className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          <span>{C.sandboxModeBadge}</span>
        </Badge>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Nama Integrasi */}
        <Input
          id="hris-field-name"
          label={C.fieldNameLabel}
          placeholder={C.fieldNamePlaceholder}
          isRequired
          disabled={isSubmitting}
          value={values.name}
          onChange={(e) => handleFieldChange('name', e.target.value)}
          errorMessage={mergedErrors.name}
          autoComplete="off"
        />

        {/* Penyedia HRIS/Payroll */}
        <div className="space-y-1.5 text-left">
          <label
            htmlFor="hris-field-providerName"
            className="block text-[14px] font-semibold text-orca-ink-heading"
          >
            {C.fieldProviderLabel}
            <span className="ml-1 text-orca-status-error">*</span>
          </label>
          <select
            id="hris-field-providerName"
            disabled={isSubmitting}
            aria-invalid={Boolean(mergedErrors.providerName)}
            value={values.providerName}
            onChange={(e) => handleFieldChange('providerName', e.target.value)}
            className={selectClassName(Boolean(mergedErrors.providerName))}
          >
            <option value="">{C.fieldProviderPlaceholder}</option>
            {HRIS_PROVIDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {mergedErrors.providerName && (
            <p
              role="alert"
              className="flex items-center text-[12px] font-medium text-orca-status-error"
            >
              <AlertCircle
                className="mr-1.5 h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              {mergedErrors.providerName}
            </p>
          )}
        </div>

        {/* Endpoint Sandbox */}
        <Input
          id="hris-field-endpointUrl"
          label={C.fieldEndpointLabel}
          placeholder={C.fieldEndpointPlaceholder}
          type="url"
          inputMode="url"
          isRequired
          disabled={isSubmitting}
          value={values.endpointUrl}
          onChange={(e) => handleFieldChange('endpointUrl', e.target.value)}
          errorMessage={mergedErrors.endpointUrl}
          helperText="Hanya menerima alamat HTTPS khusus lingkungan sandbox (bukan endpoint produksi)."
          autoComplete="off"
        />

        {/* Metode Autentikasi */}
        <div className="space-y-1.5 text-left">
          <label
            htmlFor="hris-field-authMethod"
            className="block text-[14px] font-semibold text-orca-ink-heading"
          >
            {C.fieldAuthMethodLabel}
            <span className="ml-1 text-orca-status-error">*</span>
          </label>
          <select
            id="hris-field-authMethod"
            disabled={isSubmitting}
            aria-invalid={Boolean(mergedErrors.authMethod)}
            value={values.authMethod}
            onChange={(e) => handleFieldChange('authMethod', e.target.value)}
            className={selectClassName(Boolean(mergedErrors.authMethod))}
          >
            <option value="">{C.fieldAuthMethodPlaceholder}</option>
            {HRIS_AUTH_METHOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {mergedErrors.authMethod && (
            <p
              role="alert"
              className="flex items-center text-[12px] font-medium text-orca-status-error"
            >
              <AlertCircle
                className="mr-1.5 h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              {mergedErrors.authMethod}
            </p>
          )}
        </div>

        {/* Jadwal Siklus Payroll (Simulasi) */}
        <div className="space-y-1.5 text-left">
          <label
            htmlFor="hris-field-payrollCycleSchedule"
            className="block text-[14px] font-semibold text-orca-ink-heading"
          >
            {C.fieldScheduleLabel}
            <span className="ml-1 text-orca-status-error">*</span>
          </label>
          <select
            id="hris-field-payrollCycleSchedule"
            disabled={isSubmitting}
            aria-invalid={Boolean(mergedErrors.payrollCycleSchedule)}
            value={values.payrollCycleSchedule}
            onChange={(e) =>
              handleFieldChange('payrollCycleSchedule', e.target.value)
            }
            className={selectClassName(Boolean(mergedErrors.payrollCycleSchedule))}
          >
            <option value="">{C.fieldSchedulePlaceholder}</option>
            {HRIS_PAYROLL_CYCLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {mergedErrors.payrollCycleSchedule ? (
            <p
              role="alert"
              className="flex items-center text-[12px] font-medium text-orca-status-error"
            >
              <AlertCircle
                className="mr-1.5 h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              {mergedErrors.payrollCycleSchedule}
            </p>
          ) : (
            <p className="text-[12px] text-orca-ink-muted">
              Digunakan untuk penjadwalan simulasi sinkronisasi data uji, tanpa pemotongan gaji nyata.
            </p>
          )}
        </div>

        {/* Kredensial Sandbox */}
        <div className="space-y-1.5 text-left">
          <label
            htmlFor="hris-field-credential"
            className="block text-[14px] font-semibold text-orca-ink-heading"
          >
            {C.fieldCredentialLabel}
            {!isEditMode && <span className="ml-1 text-orca-status-error">*</span>}
          </label>
          <div
            className={cn(
              'flex min-h-[48px] items-center rounded-orca-input border-[1.5px] pl-4 pr-1 transition-all duration-150 focus-within:ring-2',
              mergedErrors.credential
                ? 'border-orca-status-error focus-within:ring-orca-status-error/20'
                : 'border-orca-border focus-within:border-orca-accent focus-within:ring-orca-accent/25',
              isSubmitting ? 'bg-orca-surface-muted opacity-75' : 'bg-white'
            )}
          >
            <input
              id="hris-field-credential"
              type={showCredential ? 'text' : 'password'}
              disabled={isSubmitting}
              aria-invalid={Boolean(mergedErrors.credential)}
              placeholder={
                isEditMode
                  ? 'Biarkan kosong untuk mempertahankan kredensial vault'
                  : selectedAuthOption?.placeholder ?? 'Masukkan token sandbox'
              }
              autoComplete="off"
              value={values.credential}
              onChange={(e) => handleFieldChange('credential', e.target.value)}
              className="min-h-[48px] min-w-0 flex-1 bg-transparent text-[14px] text-orca-ink-heading placeholder:text-orca-ink-muted focus:outline-none"
            />
            <button
              type="button"
              disabled={isSubmitting}
              aria-label={
                showCredential ? 'Sembunyikan kredensial' : 'Tampilkan kredensial'
              }
              onClick={() => setShowCredential((prev) => !prev)}
              className="grid min-h-[48px] w-12 place-items-center rounded-orca-input text-orca-ink-muted hover:text-orca-ink-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              {showCredential ? (
                <EyeOff className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
          {mergedErrors.credential ? (
            <p
              role="alert"
              className="flex items-center text-[12px] font-medium text-orca-status-error"
            >
              <AlertCircle
                className="mr-1.5 h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
              {mergedErrors.credential}
            </p>
          ) : isEditMode ? (
            <p className="text-[12px] text-orca-ink-muted">
              {C.fieldCredentialEditHint}
            </p>
          ) : null}
        </div>

        {/* Environment Terkunci Sandbox */}
        <div className="space-y-1.5 text-left">
          <span className="block text-[14px] font-semibold text-orca-ink-heading">
            {C.fieldEnvironmentLabel}
          </span>
          <div
            role="textbox"
            aria-readonly="true"
            tabIndex={0}
            className="flex min-h-[48px] items-center justify-between rounded-orca-input border-[1.5px] border-orca-border bg-orca-surface-muted px-4 text-[14px] font-medium text-orca-ink-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
          >
            <span>{C.environmentLockedValue}</span>
            <Lock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          </div>
        </div>

        {/* Catatan Vault */}
        <p className="flex items-start gap-2 rounded-orca-input bg-orca-status-info-bg p-3 text-xs leading-4 text-orca-status-info">
          <Lock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{C.credentialVaultNotice}</span>
        </p>

        {/* Aksi Form */}
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText={C.retestingButton}
            className="w-full sm:w-auto"
          >
            {C.saveAndTestButton}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            {C.cancelButton}
          </Button>
        </div>
      </form>
    </Card>
  );
}
