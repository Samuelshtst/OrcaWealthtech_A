'use client';

import * as React from 'react';
import { Briefcase, Building2, Mail, Phone, User } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { DummyDataDisclaimer } from '@/shared/components/ui/dummy-data-disclaimer';
import { Input } from '@/shared/components/ui/input';
import { getAccountTypeOption } from '../constants/account-types';
import { CONSENT_DOCUMENTS } from '../constants/register';
import type { AccountType, RegisterFieldErrors, RegisterFormValues } from '../types/register';
import { ConsentCheckbox } from './consent-checkbox';
import { FormAlert } from './form-alert';
import { PasswordField } from './password-field';

export type BlurValidatedField = 'email' | 'phoneNumber';

interface RegisterFormProps {
  accountType: AccountType;
  values: RegisterFormValues;
  errors: RegisterFieldErrors;
  /** A2: tandai field Email dengan border merah tanpa membuka data akun. */
  emailTaken: boolean;
  isSubmitting: boolean;
  /** Bertambah setiap kali validasi gagal untuk memfokuskan field salah pertama. */
  focusSignal: number;
  onFieldChange: <K extends keyof RegisterFormValues>(field: K, value: RegisterFormValues[K]) => void;
  onFieldBlur: (field: BlurValidatedField) => void;
  onSubmit: () => void;
}

const iconProps = { className: 'h-5 w-5', strokeWidth: 2, 'aria-hidden': true } as const;

function GroupHeading({ children, divider }: { children: React.ReactNode; divider?: boolean }) {
  return (
    <h2
      className={
        divider
          ? 'border-t border-orca-border-subtle pt-4 font-heading text-lg font-semibold leading-6 text-orca-ink-heading'
          : 'font-heading text-lg font-semibold leading-6 text-orca-ink-heading'
      }
    >
      {children}
    </h2>
  );
}

/** Layar 2: formulir dinamis sesuai jenis akun (wf4-register.md). */
export function RegisterForm({
  accountType,
  values,
  errors,
  emailTaken,
  isSubmitting,
  focusSignal,
  onFieldChange,
  onFieldBlur,
  onSubmit,
}: RegisterFormProps) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const option = getAccountTypeOption(accountType);
  const isCompany = accountType === 'company_admin';
  const [termsDoc, privacyDoc] = CONSENT_DOCUMENTS;

  React.useEffect(() => {
    if (!focusSignal) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusSignal]);

  const invalid = (msg?: string) => (msg ? true : undefined);

  return (
    <form
      ref={formRef}
      noValidate
      aria-busy={isSubmitting}
      className="mt-6 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!isSubmitting) onSubmit();
      }}
    >
      <DummyDataDisclaimer context="auth" />

      {isCompany && <GroupHeading>1. Data Perwakilan</GroupHeading>}

      <Input
        id="fullName"
        name="fullName"
        label="Nama Lengkap"
        isRequired
        autoComplete="name"
        placeholder="Nama lengkap Anda"
        value={values.fullName}
        onChange={(e) => onFieldChange('fullName', e.target.value)}
        disabled={isSubmitting}
        errorMessage={errors.fullName}
        aria-invalid={invalid(errors.fullName)}
        leftIcon={<User {...iconProps} />}
      />

      <Input
        id="phoneNumber"
        name="phoneNumber"
        label="Nomor Ponsel"
        isRequired
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="0812 3456 7890"
        value={values.phoneNumber}
        onChange={(e) => onFieldChange('phoneNumber', e.target.value)}
        onBlur={() => onFieldBlur('phoneNumber')}
        disabled={isSubmitting}
        errorMessage={errors.phoneNumber}
        aria-invalid={invalid(errors.phoneNumber)}
        leftIcon={<Phone {...iconProps} />}
        className="tabular-nums"
      />

      <Input
        id="email"
        name="email"
        label="Email"
        isRequired
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="nama@email.com"
        value={values.email}
        onChange={(e) => onFieldChange('email', e.target.value)}
        onBlur={() => onFieldBlur('email')}
        disabled={isSubmitting}
        errorMessage={errors.email}
        aria-invalid={emailTaken || errors.email ? true : undefined}
        leftIcon={<Mail {...iconProps} />}
        className={emailTaken ? 'border-orca-status-error' : undefined}
      />

      <PasswordField
        value={values.password}
        onChange={(v) => onFieldChange('password', v)}
        error={errors.password}
        disabled={isSubmitting}
      />

      {isCompany && (
        <>
          <GroupHeading divider>2. Informasi Awal Perusahaan</GroupHeading>
          <Input
            id="companyName"
            name="companyName"
            label="Nama Perusahaan"
            isRequired
            autoComplete="organization"
            placeholder="Nama perusahaan Anda"
            value={values.companyName}
            onChange={(e) => onFieldChange('companyName', e.target.value)}
            disabled={isSubmitting}
            errorMessage={errors.companyName}
            aria-invalid={invalid(errors.companyName)}
            leftIcon={<Building2 {...iconProps} />}
          />
          <Input
            id="jobTitle"
            name="jobTitle"
            label="Jabatan Anda"
            isRequired
            autoComplete="organization-title"
            placeholder="Contoh: HR Manager"
            value={values.jobTitle}
            onChange={(e) => onFieldChange('jobTitle', e.target.value)}
            disabled={isSubmitting}
            errorMessage={errors.jobTitle}
            aria-invalid={invalid(errors.jobTitle)}
            leftIcon={<Briefcase {...iconProps} />}
          />
          <FormAlert tone="info" title="Data legalitas perusahaan">
            Data legalitas diminta pada tahap pemeriksaan berikutnya.
          </FormAlert>
        </>
      )}

      {accountType === 'employee' && (
        <FormAlert tone="info" title="Kode undangan perusahaan">
          Kode undangan diisi pada tahap verifikasi karyawan setelah akun dibuat.
        </FormAlert>
      )}

      <div className="border-t border-orca-border-subtle pt-2">
        <ConsentCheckbox
          id="acceptTerms"
          checked={values.acceptTerms}
          onChange={(v) => onFieldChange('acceptTerms', v)}
          prefix="Saya menyetujui"
          documentLabel={termsDoc.label}
          documentHref={termsDoc.href}
          error={errors.acceptTerms}
          disabled={isSubmitting}
        />
        <ConsentCheckbox
          id="acceptPrivacy"
          checked={values.acceptPrivacy}
          onChange={(v) => onFieldChange('acceptPrivacy', v)}
          prefix="Saya telah membaca"
          documentLabel={privacyDoc.label}
          documentHref={privacyDoc.href}
          error={errors.acceptPrivacy}
          disabled={isSubmitting}
        />
      </div>

      <Button
        type="submit"
        className="w-full"
        isLoading={isSubmitting}
        loadingText={option.loadingText}
      >
        {option.cta}
      </Button>
    </form>
  );
}
