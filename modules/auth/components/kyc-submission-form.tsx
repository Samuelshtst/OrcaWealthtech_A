'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileImage,
  UploadCloud,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { DummyDataDisclaimer } from '@/shared/components/ui/dummy-data-disclaimer';
import { Input } from '@/shared/components/ui/input';
import {
  KYC_ALLOWED_MIME_TYPES,
  KYC_COPY as M,
  KYC_MAX_FILE_SIZE_BYTES,
} from '../constants/kyc';
import { kycSubmissionSchema, toKycFieldErrors } from '../schemas/kyc-schema';
import type { KycFormFieldErrors } from '../types/kyc';

export interface KycUploadedDocumentDraft {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  isSimulatedSample: boolean;
}

export interface KycSubmissionFormPayload {
  consentAccepted: boolean;
  fullName: string;
  nik: string;
  dateOfBirth: string;
  documentType: 'KTP';
  documentFileName: string;
  documentMimeType: string;
  documentFileSizeBytes: number;
  idempotencyKey: string;
  simulateTimeout?: boolean;
}

interface KycSubmissionFormProps {
  defaultFullName: string;
  consentAccepted: boolean;
  isSandboxSimulatorEnabled: boolean;
  isSubmitting: boolean;
  serverError?: string | null;
  serverFieldErrors?: KycFormFieldErrors;
  duplicateWarning?: string | null;
  onBackToInfo: () => void;
  onCancel: () => void;
  onSubmit: (payload: KycSubmissionFormPayload) => Promise<void>;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `kyc-sub-${crypto.randomUUID()}`;
  }
  return `kyc-sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatFileSizeKb(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Langkah 2 PB-27 (Formulir Data & Dokumen Identitas) sesuai wf27 & mo27.
 * Memakai komponen shared/ (Card, Input, Button), validasi Zod lokal + server,
 * anti double submit, idempotencyKey, serta dukungan unggah JPG/PNG nyata atau sampel simulasi.
 */
export function KycSubmissionForm({
  defaultFullName,
  consentAccepted,
  isSandboxSimulatorEnabled,
  isSubmitting,
  serverError,
  serverFieldErrors,
  duplicateWarning,
  onBackToInfo,
  onCancel,
  onSubmit,
}: KycSubmissionFormProps) {
  const [fullName, setFullName] = React.useState(defaultFullName);
  const [nik, setNik] = React.useState('');
  const [dateOfBirth, setDateOfBirth] = React.useState('');
  const [docDraft, setDocDraft] = React.useState<KycUploadedDocumentDraft | null>(null);
  const [simulateTimeout, setSimulateTimeout] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<KycFormFieldErrors>({});
  const [idempotencyKey] = React.useState(() => createIdempotencyKey());
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  const clearError = (key: keyof KycFormFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const mime = file.type.toLowerCase();
    if (!(KYC_ALLOWED_MIME_TYPES as readonly string[]).includes(mime)) {
      setDocDraft({
        fileName: file.name,
        mimeType: mime || 'application/octet-stream',
        fileSizeBytes: file.size,
        isSimulatedSample: false,
      });
      setFieldErrors((prev) => ({ ...prev, documentFile: M.docFormatInvalid }));
      return;
    }

    if (file.size > KYC_MAX_FILE_SIZE_BYTES) {
      setDocDraft({
        fileName: file.name,
        mimeType: mime,
        fileSizeBytes: file.size,
        isSimulatedSample: false,
      });
      setFieldErrors((prev) => ({ ...prev, documentFile: M.docSizeExceeded }));
      return;
    }

    setDocDraft({
      fileName: file.name,
      mimeType: mime,
      fileSizeBytes: file.size,
      isSimulatedSample: false,
    });
    clearError('documentFile');
  };

  const handleUseSimulatedDocument = () => {
    setDocDraft({
      fileName: 'ktp-simulasi-orca.jpg',
      mimeType: 'image/jpeg',
      fileSizeBytes: 428_640,
      isSimulatedSample: true,
    });
    clearError('documentFile');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const payload: KycSubmissionFormPayload = {
      consentAccepted,
      fullName: fullName.trim(),
      nik: nik.replace(/\D/g, ''),
      dateOfBirth,
      documentType: 'KTP',
      documentFileName: docDraft?.fileName ?? '',
      documentMimeType: docDraft?.mimeType ?? '',
      documentFileSizeBytes: docDraft?.fileSizeBytes ?? 0,
      idempotencyKey,
      ...(isSandboxSimulatorEnabled && simulateTimeout ? { simulateTimeout: true } : {}),
    };

    const parsed = kycSubmissionSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(toKycFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    await onSubmit(payload);
  };

  return (
    <Card className="p-5 lg:p-8">
      <button
        type="button"
        onClick={onBackToInfo}
        disabled={isSubmitting}
        className="-ml-2 mb-3 inline-flex min-h-[48px] items-center gap-1.5 rounded-orca-input px-2 text-xs font-semibold text-orca-status-info hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:opacity-60"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        {M.backToInfoButton}
      </button>

      <h2 className="font-heading text-xl font-bold text-orca-ink-heading">
        {M.formTitle}
      </h2>

      <DummyDataDisclaimer context="kyc" className="mt-4" />

      {duplicateWarning && (
        <div
          role="alert"
          className="mt-4 flex gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{duplicateWarning}</p>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mt-4 flex gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{serverError}</p>
        </div>
      )}

      <form onSubmit={handleFormSubmit} noValidate className="mt-6 space-y-5">
        <Input
          label={M.fullNameLabel}
          isRequired
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            clearError('fullName');
          }}
          placeholder={M.fullNamePlaceholder}
          disabled={isSubmitting}
          errorMessage={fieldErrors.fullName}
          autoComplete="name"
        />

        <Input
          label={M.nikLabel}
          isRequired
          inputMode="numeric"
          maxLength={16}
          value={nik}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/\D/g, '').slice(0, 16);
            setNik(cleaned);
            clearError('nik');
          }}
          placeholder={M.nikPlaceholder}
          disabled={isSubmitting}
          errorMessage={fieldErrors.nik}
          helperText="NIK hanya digunakan untuk verifikasi oleh mitra dan selalu disamarkan di tampilan status."
          className="tabular-nums tracking-wider"
        />

        <Input
          label={M.dobLabel}
          type="date"
          isRequired
          value={dateOfBirth}
          onChange={(e) => {
            setDateOfBirth(e.target.value);
            clearError('dateOfBirth');
          }}
          disabled={isSubmitting}
          errorMessage={fieldErrors.dateOfBirth}
          className="tabular-nums"
        />

        {/* Area Unggah / Simulasi Dokumen Identitas (KTP) */}
        <div className="space-y-2">
          <label className="block text-[14px] font-semibold text-orca-ink-heading">
            {M.documentLabel} <span className="text-orca-status-error">*</span>
          </label>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            onChange={handleFileChange}
            disabled={isSubmitting}
            className="sr-only"
            aria-label={M.documentLabel}
          />

          <div
            className={`rounded-orca-btn border-2 border-dashed p-5 text-center transition-colors ${
              fieldErrors.documentFile
                ? 'border-orca-status-error bg-orca-status-error-bg'
                : docDraft
                  ? 'border-orca-status-success bg-orca-status-success-bg/50'
                  : 'border-orca-border bg-orca-surface-canvas'
            }`}
          >
            {docDraft && !fieldErrors.documentFile ? (
              <div className="flex flex-col items-center gap-1.5">
                <CheckCircle2
                  className="h-8 w-8 text-orca-status-success"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-orca-ink-heading">
                  {docDraft.fileName}
                </p>
                <p className="text-xs text-orca-ink-muted tabular-nums">
                  {docDraft.mimeType.toUpperCase()} • {formatFileSizeKb(docDraft.fileSizeBytes)}
                  {docDraft.isSimulatedSample ? ' (Dokumen Simulasi)' : ''}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <UploadCloud
                  className="h-8 w-8 text-orca-ink-muted"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-orca-ink-heading">
                  {docDraft ? docDraft.fileName : M.uploadPrompt}
                </p>
                <p className="text-xs text-orca-ink-muted">{M.uploadHelper}</p>
              </div>
            )}

            <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting}
                leftIcon={<FileImage className="h-4 w-4" strokeWidth={2} />}
                onClick={() => fileInputRef.current?.click()}
              >
                {docDraft ? 'Ganti Foto Dokumen' : M.uploadPrompt}
              </Button>

              {isSandboxSimulatorEnabled && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={handleUseSimulatedDocument}
                >
                  {M.useSimulatedDocButton}
                </Button>
              )}
            </div>
          </div>

          {fieldErrors.documentFile && (
            <p className="flex items-center text-[12px] font-medium text-orca-status-error" role="alert">
              <AlertCircle className="mr-1.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              {fieldErrors.documentFile}
            </p>
          )}
        </div>

        {/* Opsi uji timeout mitra khusus sandbox */}
        {isSandboxSimulatorEnabled && (
          <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas px-4 py-2 text-xs text-orca-ink-body">
            <input
              type="checkbox"
              checked={simulateTimeout}
              onChange={(e) => setSimulateTimeout(e.target.checked)}
              disabled={isSubmitting}
              className="h-4 w-4 accent-orca-primary"
            />
            <span>
              Mode Uji Sandbox: simulasikan layanan mitra tidak tersedia / timeout saat pengiriman
              (status tetap Menunggu, bukan Berhasil).
            </span>
          </label>
        )}

        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Button
            type="submit"
            className="sm:min-w-[180px]"
            isLoading={isSubmitting}
            loadingText={M.submittingButton}
            disabled={isSubmitting}
          >
            {M.submitButton}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="sm:min-w-[140px]"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            {M.cancelButton}
          </Button>
        </div>
      </form>
    </Card>
  );
}
