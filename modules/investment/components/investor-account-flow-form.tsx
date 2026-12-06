'use client';

import * as React from 'react';
import { AlertCircle, CheckCircle2, FlaskConical, Lock } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import {
  INVESTOR_ACCOUNT_COPY as C,
  INVESTOR_ACCOUNT_LINK_MODE_LABELS,
} from '../constants/investor-account';
import { investorAccountRequestSchema, toInvestorAccountFieldErrors } from '../schemas/investor-account-schema';
import type {
  InvestorAccountFieldErrors,
  InvestorAccountLinkMode,
  InvestorAccountWorkspaceData,
} from '../types/investor-account';

interface InvestorAccountFlowFormProps {
  workspace: InvestorAccountWorkspaceData;
  isSubmitting: boolean;
  serverError: string | null;
  serverFieldErrors?: InvestorAccountFieldErrors;
  onCancel?: () => void;
  onSubmit: (payload: {
    partnerId: string;
    requestType: InvestorAccountLinkMode;
    existingSidNumber?: string;
    consentAccepted: boolean;
    idempotencyKey: string;
    simulateTimeout?: boolean;
  }) => Promise<void>;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `inv-${crypto.randomUUID()}`;
  }
  return `inv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Formulir Langkah 2 PB-28 (Pilih Alur & Persetujuan) sesuai wf28 & mo28:
 * - Pilihan mitra investasi berizin (APERD / MI)
 * - Radio card OPEN_NEW / LINK_EXISTING (min-h-[48px])
 * - Input nomor SID saat LINK_EXISTING
 * - Ringkasan data yang dikirim dari KYC (tersamarkan)
 * - Checkbox persetujuan eksplisit wajib (min-h-[48px])
 */
export function InvestorAccountFlowForm({
  workspace,
  isSubmitting,
  serverError,
  serverFieldErrors,
  onCancel,
  onSubmit,
}: InvestorAccountFlowFormProps) {
  const activePartnerIds = React.useMemo(
    () => new Set(workspace.activeLinks.map((l) => l.partnerId)),
    [workspace.activeLinks]
  );

  const initialPartnerId =
    workspace.partners.find((p) => !activePartnerIds.has(p.id))?.id ??
    workspace.selectedPartnerId ??
    workspace.partners[0]?.id ??
    '';

  const [partnerId, setPartnerId] = React.useState(initialPartnerId);
  const [requestType, setRequestType] = React.useState<InvestorAccountLinkMode>('OPEN_NEW');
  const [existingSidNumber, setExistingSidNumber] = React.useState('');
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const [simulateTimeout, setSimulateTimeout] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<InvestorAccountFieldErrors>({});
  const idempotencyKeyRef = React.useRef<string>(createIdempotencyKey());

  const mergedErrors: InvestorAccountFieldErrors = {
    ...serverFieldErrors,
    ...fieldErrors,
  };

  const selectedPartner =
    workspace.partners.find((p) => p.id === partnerId) ?? workspace.partners[0] ?? null;
  const partnerName = selectedPartner?.name ?? 'Mitra Investasi Simulasi';
  const modeMeta = INVESTOR_ACCOUNT_LINK_MODE_LABELS[requestType];

  const handleSelectMode = (mode: InvestorAccountLinkMode) => {
    setRequestType(mode);
    setFieldErrors((prev) => ({ ...prev, requestType: undefined, existingSidNumber: undefined }));
    idempotencyKeyRef.current = createIdempotencyKey();
  };

  const handlePartnerChange = (nextPartnerId: string) => {
    setPartnerId(nextPartnerId);
    setFieldErrors((prev) => ({ ...prev, partnerId: undefined }));
    idempotencyKeyRef.current = createIdempotencyKey();
  };

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = {
      partnerId,
      requestType,
      existingSidNumber: requestType === 'LINK_EXISTING' ? existingSidNumber.trim() : undefined,
      consentAccepted,
      idempotencyKey: idempotencyKeyRef.current,
      simulateTimeout: workspace.isSandboxSimulatorEnabled ? simulateTimeout : false,
    };

    const parsed = investorAccountRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(toInvestorAccountFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    await onSubmit(payload);
  };

  return (
    <Card className="p-5 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
            {C.chooseHeading}
          </h2>
          <p className="mt-1 text-sm text-orca-ink-body">
            {C.chooseIntroPrefix}{' '}
            <strong className="font-semibold text-orca-ink-heading">{partnerName}</strong>.{' '}
            {C.chooseIntroSuffix}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-orca-ink-muted">Status KYC:</span>
          <Badge variant="success" className="gap-1 normal-case tracking-normal">
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Berhasil</span>
          </Badge>
        </div>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{serverError}</p>
        </div>
      )}

      <form onSubmit={handleFormSubmit} noValidate className="mt-6 space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Kolom Kiri: Pilih Mitra & Alur */}
          <div className="space-y-4">
            {workspace.partners.length > 1 && (
              <div>
                <label
                  htmlFor="investor-partner-select"
                  className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
                >
                  {C.partnerSelectLabel} <span className="text-orca-status-error">*</span>
                </label>
                <select
                  id="investor-partner-select"
                  value={partnerId}
                  disabled={isSubmitting}
                  onChange={(e) => handlePartnerChange(e.target.value)}
                  className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 text-sm font-medium text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-2 focus:ring-orca-accent/25 disabled:cursor-not-allowed disabled:bg-orca-surface-muted"
                >
                  {workspace.partners.map((partner) => {
                    const alreadyLinked = activePartnerIds.has(partner.id);
                    return (
                      <option key={partner.id} value={partner.id} disabled={alreadyLinked}>
                        {partner.name}
                        {alreadyLinked ? ' (Sudah Terhubung)' : ''}
                      </option>
                    );
                  })}
                </select>
                {mergedErrors.partnerId && (
                  <p className="mt-1 text-xs font-medium text-orca-status-error" role="alert">
                    {mergedErrors.partnerId}
                  </p>
                )}
              </div>
            )}

            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-orca-ink-heading">
                {C.flowLegend} <span className="text-orca-status-error">*</span>
              </legend>

              {(['OPEN_NEW', 'LINK_EXISTING'] as const).map((mode) => {
                const meta = INVESTOR_ACCOUNT_LINK_MODE_LABELS[mode];
                const isSelected = requestType === mode;
                const isSupported =
                  mode === 'OPEN_NEW'
                    ? (selectedPartner?.supportsOpenNew ?? true)
                    : (selectedPartner?.supportsLinkExisting ?? true);

                return (
                  <label
                    key={mode}
                    className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-btn border-[1.5px] p-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
                      !isSupported || isSubmitting
                        ? 'cursor-not-allowed border-orca-border-subtle bg-orca-surface-muted opacity-70'
                        : isSelected
                          ? 'border-orca-accent bg-[#F0FDFA]'
                          : 'border-orca-border bg-white hover:border-orca-secondary'
                    }`}
                  >
                    <input
                      type="radio"
                      name="investor-request-type"
                      value={mode}
                      checked={isSelected}
                      disabled={!isSupported || isSubmitting}
                      onChange={() => handleSelectMode(mode)}
                      className="mt-1 h-5 w-5 shrink-0 accent-orca-primary"
                    />
                    <span className="flex-1">
                      <span className="block text-sm font-semibold text-orca-ink-heading">
                        {meta.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-orca-ink-body">
                        {meta.description}
                      </span>
                      {!isSupported && (
                        <span className="mt-1 block text-xs font-medium text-orca-status-error">
                          {C.unsupportedFlowNote}
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            {requestType === 'LINK_EXISTING' && (
              <Input
                label={C.sidInputLabel}
                placeholder={C.sidInputPlaceholder}
                helperText={C.sidInputHelper}
                errorMessage={mergedErrors.existingSidNumber}
                value={existingSidNumber}
                disabled={isSubmitting}
                isRequired
                onChange={(e) => {
                  setExistingSidNumber(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, existingSidNumber: undefined }));
                }}
                className="font-mono uppercase tabular-nums"
              />
            )}
          </div>

          {/* Kolom Kanan: Ringkasan Data yang Dikirim ke Mitra */}
          <div className="rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4 lg:p-5">
            <h3 className="text-sm font-semibold text-orca-ink-heading">{C.sentDataHeading}</h3>
            <dl className="mt-3 divide-y divide-orca-border-subtle text-sm">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-orca-ink-muted">Mitra pemroses</dt>
                <dd className="text-right font-semibold text-orca-ink-heading">{partnerName}</dd>
              </div>
              {selectedPartner?.licenseAuthority && (
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-orca-ink-muted">Izin Otoritas</dt>
                  <dd className="text-right font-medium text-orca-ink-heading tabular-nums">
                    {selectedPartner.licenseAuthority}
                    {selectedPartner.licenseNumber ? ` · ${selectedPartner.licenseNumber}` : ''}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-orca-ink-muted">Nama sesuai KYC</dt>
                <dd className="text-right font-semibold text-orca-ink-heading">
                  {workspace.kyc.verifiedLegalName ?? workspace.sessionUser.fullName}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-orca-ink-muted">Nomor identitas</dt>
                <dd className="text-right font-mono font-semibold text-orca-ink-heading tabular-nums">
                  {workspace.kyc.maskedIdentityNumber ?? '••••••••'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-orca-ink-muted">Ref. Verifikasi KYC</dt>
                <dd className="text-right font-mono font-medium text-orca-ink-heading tabular-nums">
                  {workspace.kyc.referenceCode ?? '-'}
                </dd>
              </div>
            </dl>
            <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-orca-ink-muted">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{C.sentDataPrivacyNote}</span>
            </p>
          </div>
        </div>

        {/* Persetujuan Eksplisit Pemrosesan Data */}
        <div>
          <label
            className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-btn border-[1.5px] p-4 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
              mergedErrors.consentAccepted
                ? 'border-orca-status-error bg-orca-status-error-bg/40'
                : consentAccepted
                  ? 'border-orca-accent bg-[#F0FDFA]'
                  : 'border-orca-border bg-white'
            }`}
          >
            <input
              type="checkbox"
              checked={consentAccepted}
              disabled={isSubmitting}
              onChange={(e) => {
                setConsentAccepted(e.target.checked);
                if (e.target.checked) {
                  setFieldErrors((prev) => ({ ...prev, consentAccepted: undefined }));
                }
              }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-orca-primary"
            />
            <span className="text-sm leading-6 text-orca-ink-body">
              Saya menyetujui pemrosesan dan pengiriman data identitas saya yang diperlukan kepada{' '}
              <strong className="font-semibold text-orca-ink-heading">{partnerName}</strong> untuk
              keperluan {modeMeta.consentVerb} akun investor.
            </span>
          </label>
          {mergedErrors.consentAccepted && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-orca-status-error" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{mergedErrors.consentAccepted}</span>
            </p>
          )}
        </div>

        {/* Opsi uji gangguan teknis (khusus sandbox) */}
        {workspace.isSandboxSimulatorEnabled && (
          <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-orca-input border border-dashed border-orca-status-info/50 bg-orca-status-info-bg/60 px-4 py-2.5 text-xs text-orca-ink-body">
            <input
              type="checkbox"
              checked={simulateTimeout}
              disabled={isSubmitting}
              onChange={(e) => setSimulateTimeout(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-orca-primary"
            />
            <FlaskConical
              className="h-4 w-4 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>
              <strong>Simulasi sandbox (UF28 G):</strong> uji skenario timeout / layanan mitra tidak
              dapat dihubungi saat mengirim pengajuan.
            </span>
          </label>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText={C.sendingLabel}
            className="w-full sm:w-auto sm:min-w-[230px]"
          >
            {modeMeta.submitLabel}
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onCancel}
              className="w-full sm:w-auto"
            >
              {C.backButton}
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
