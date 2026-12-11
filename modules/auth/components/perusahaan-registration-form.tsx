import * as React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  FileText,
  Info,
  Loader2,
  Mail,
  MapPin,
  Phone,
  User,
  type LucideIcon,
} from 'lucide-react';
import { DummyDataDisclaimer } from '@/shared/components/ui/dummy-data-disclaimer';
import { cn } from '@/shared/lib/utils';
import { PERUSAHAAN_MESSAGES as M } from '../constants/perusahaan';
import type {
  PerusahaanFieldErrors,
  PerusahaanFieldName,
  PerusahaanFormValues,
} from '../types/perusahaan';

export type PerusahaanFieldRefs = Record<
  PerusahaanFieldName,
  React.RefObject<HTMLInputElement>
>;

interface PerusahaanRegistrationFormProps {
  values: PerusahaanFormValues;
  fieldErrors: PerusahaanFieldErrors;
  isSubmitting: boolean;
  fieldRefs: PerusahaanFieldRefs;
  onFieldChange: <K extends keyof PerusahaanFormValues>(
    field: K,
    value: PerusahaanFormValues[K]
  ) => void;
  onSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
}

interface InputFieldConfig {
  name: Exclude<PerusahaanFieldName, 'authorizedAgreement'>;
  label: string;
  placeholder: string;
  type?: 'text' | 'email' | 'tel';
  helpText?: string;
  halfWidth?: boolean;
  icon: LucideIcon;
}

const BUSINESS_ENTITY_FIELDS: InputFieldConfig[] = [
  {
    name: 'legalName',
    label: 'Nama Legal Perusahaan',
    placeholder: 'Contoh: PT Contoh Sejahtera',
    icon: Building2,
  },
  {
    name: 'registrationNumber',
    label: 'Nomor Registrasi Badan Usaha',
    placeholder: 'Contoh: nomor NIB',
    icon: FileText,
  },
  {
    name: 'businessAddress',
    label: 'Alamat Badan Usaha',
    placeholder: 'Alamat lengkap perusahaan',
    icon: MapPin,
  },
];

const CONTACT_REPRESENTATIVE_FIELDS: InputFieldConfig[] = [
  {
    name: 'companyEmail',
    label: 'Email Perusahaan',
    placeholder: 'nama@perusahaan.co.id',
    type: 'email',
    helpText: 'Gunakan email resmi perusahaan.',
    icon: Mail,
  },
  {
    name: 'contactName',
    label: 'Nama Kontak',
    placeholder: 'Nama lengkap perwakilan',
    halfWidth: true,
    icon: User,
  },
  {
    name: 'contactPhone',
    label: 'Nomor Telepon',
    placeholder: 'Contoh: 081234567890',
    type: 'tel',
    halfWidth: true,
    icon: Phone,
  },
];

export function PerusahaanRegistrationForm({
  values,
  fieldErrors,
  isSubmitting,
  fieldRefs,
  onFieldChange,
  onSubmit,
  onBack,
}: PerusahaanRegistrationFormProps) {
  const renderField = (field: InputFieldConfig) => {
    const error = fieldErrors[field.name];
    const Icon = field.icon;
    const inputId = `perusahaan-${field.name}`;
    const errorId = `${inputId}-error`;
    const helpId = `${inputId}-help`;

    return (
      <div
        key={field.name}
        className={field.halfWidth ? 'sm:col-span-1' : 'sm:col-span-2'}
      >
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-[#0F172A]"
        >
          {field.label} <span className="text-[#EF4444]">*</span>
        </label>

        <div
          className={cn(
            'mt-2 flex min-h-[48px] items-center gap-2.5 rounded-lg border-[1.5px] px-4 transition-all',
            isSubmitting ? 'bg-[#F1F5F9]' : 'bg-white',
            error
              ? 'border-[#EF4444] ring-4 ring-[#EF4444]/15'
              : 'border-[#CBD5E1] focus-within:border-[#48CFCB] focus-within:ring-4 focus-within:ring-[#48CFCB]/25'
          )}
        >
          <Icon
            className="h-5 w-5 shrink-0 text-[#64748B]"
            strokeWidth={2}
          />
          <input
            ref={fieldRefs[field.name]}
            id={inputId}
            name={field.name}
            type={field.type ?? 'text'}
            value={values[field.name]}
            disabled={isSubmitting}
            placeholder={field.placeholder}
            autoComplete="off"
            aria-invalid={Boolean(error)}
            aria-describedby={
              error ? errorId : field.helpText ? helpId : undefined
            }
            onChange={(e) => onFieldChange(field.name, e.target.value)}
            className="min-h-[48px] min-w-0 flex-1 bg-transparent text-base text-[#0F172A] outline-none placeholder:text-[#64748B] disabled:cursor-not-allowed"
          />
        </div>

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-4 text-[#EF4444]"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{error}</span>
          </p>
        ) : field.helpText ? (
          <p id={helpId} className="mt-1.5 text-xs leading-4 text-[#64748B]">
            {field.helpText}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <DummyDataDisclaimer context="general" className="mt-5" />

      {/* Seksi 1: Data Badan Usaha */}
      <div className="mt-6">
        <h3 className="flex items-center gap-2 font-heading text-[18px] font-semibold leading-6 text-[#0F172A]">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0B192C] text-xs font-semibold text-white">
            1
          </span>
          <span>Data Badan Usaha</span>
        </h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {BUSINESS_ENTITY_FIELDS.map(renderField)}
        </div>
      </div>

      {/* Seksi 2: Data Kontak Perwakilan */}
      <div className="mt-6">
        <h3 className="flex items-center gap-2 font-heading text-[18px] font-semibold leading-6 text-[#0F172A]">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0B192C] text-xs font-semibold text-white">
            2
          </span>
          <span>Data Kontak Perwakilan</span>
        </h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {CONTACT_REPRESENTATIVE_FIELDS.map(renderField)}
        </div>
      </div>

      {/* Pernyataan Kewenangan & Persetujuan */}
      <div className="mt-6">
        <label
          htmlFor="perusahaan-authorizedAgreement"
          className={cn(
            'flex min-h-[48px] cursor-pointer items-start gap-3 rounded-lg border-[1.5px] p-4 transition-all',
            isSubmitting && 'cursor-not-allowed bg-[#F1F5F9]',
            fieldErrors.authorizedAgreement
              ? 'border-[#EF4444] ring-4 ring-[#EF4444]/15'
              : 'border-[#CBD5E1] focus-within:border-[#48CFCB] focus-within:ring-4 focus-within:ring-[#48CFCB]/25'
          )}
        >
          <input
            ref={fieldRefs.authorizedAgreement}
            id="perusahaan-authorizedAgreement"
            name="authorizedAgreement"
            type="checkbox"
            checked={values.authorizedAgreement}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.authorizedAgreement)}
            aria-describedby={
              fieldErrors.authorizedAgreement
                ? 'perusahaan-agreement-error'
                : undefined
            }
            onChange={(e) =>
              onFieldChange('authorizedAgreement', e.target.checked)
            }
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#0B192C]"
          />
          <span className="text-sm leading-5 text-[#334155]">
            Saya berwenang mengajukan pendaftaran ini dan menyetujui{' '}
            <a
              href="/syarat-ketentuan"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-[#1A5F7A] underline underline-offset-2 hover:text-[#0B192C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#48CFCB] rounded-sm"
            >
              Syarat &amp; Ketentuan
            </a>{' '}
            serta{' '}
            <a
              href="/kebijakan-privasi"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-[#1A5F7A] underline underline-offset-2 hover:text-[#0B192C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#48CFCB] rounded-sm"
            >
              Kebijakan Privasi
            </a>
            .
          </span>
        </label>

        {fieldErrors.authorizedAgreement && (
          <p
            id="perusahaan-agreement-error"
            role="alert"
            className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-4 text-[#EF4444]"
          >
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{fieldErrors.authorizedAgreement}</span>
          </p>
        )}
      </div>

      {/* Info Callout */}
      <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-[#F0F9FF] p-3 text-xs leading-4 text-[#0284C7]">
        <Info className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{M.infoReviewNotice}</span>
      </div>

      {/* Tombol Utama: Ajukan Pendaftaran */}
      <button
        id="submit-perusahaan-btn"
        type="submit"
        disabled={isSubmitting}
        className={cn(
          'mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#0B192C] bg-[#0B192C] px-6 font-heading text-base font-semibold text-white transition-all',
          'hover:border-[#162B47] hover:bg-[#162B47]',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25',
          'disabled:cursor-not-allowed disabled:border-[#CBD5E1] disabled:bg-[#CBD5E1] disabled:text-[#64748B]'
        )}
      >
        {isSubmitting ? (
          <>
            <Loader2
              className="h-5 w-5 animate-spin text-white"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Mengirim Pengajuan...</span>
          </>
        ) : (
          <span>Ajukan Pendaftaran</span>
        )}
      </button>

      {/* Tombol Sekunder: Kembali */}
      <button
        id="back-perusahaan-btn"
        type="button"
        disabled={isSubmitting}
        onClick={onBack}
        className={cn(
          'mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#CBD5E1] bg-white px-6 font-heading text-sm font-semibold text-[#0B192C] transition-all',
          'hover:border-[#0B192C]',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25',
          'disabled:cursor-not-allowed disabled:text-[#64748B]'
        )}
      >
        <ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        <span>Kembali</span>
      </button>
    </form>
  );
}
