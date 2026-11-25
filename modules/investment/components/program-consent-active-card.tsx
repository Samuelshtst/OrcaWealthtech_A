'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Edit3,
  ExternalLink,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Modal } from '@/shared/components/ui/modal';
import { ORCA_STREAM_PATH } from '../constants/orca-stream';
import {
  formatConsentExistingMessage,
  formatConsentRecordedMessage,
  formatContributionDisplay,
  PROGRAM_CONSENT_COPY as C,
  PROGRAM_CONSENT_FREQUENCY_LABELS,
  REVOKE_REASON_SUGGESTIONS,
} from '../constants/program-consent';
import { formatWibDateTime, INVESTMENT_CATALOG_PATH } from '../constants/rdpu-catalog';
import type {
  EmployeeProgramEligibility,
  ProgramConsentRecord,
} from '../types/program-consent';

interface ProgramConsentActiveCardProps {
  consent: ProgramConsentRecord;
  eligibility: EmployeeProgramEligibility;
  isJustRecorded?: boolean;
  isRevoking: boolean;
  revokeError?: string | null;
  onStartEdit: () => void;
  onRevokeConfirm: (payload: {
    consentId: string;
    revokeReason: string;
    confirmRevoke: true;
  }) => Promise<boolean>;
}

function DetailRow({
  label,
  value,
  isTabular = false,
}: {
  label: string;
  value: React.ReactNode;
  isTabular?: boolean;
}) {
  return (
    <div className="flex flex-wrap justify-between gap-3 border-t border-orca-border-subtle py-2.5 text-sm first:border-t-0 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-orca-ink-muted">{label}</dt>
      <dd
        className={`text-right font-medium text-orca-ink-heading ${isTabular ? 'tabular-nums' : ''}`}
      >
        {value}
      </dd>
    </div>
  );
}

/**
 * Kartu Ringkasan Persetujuan & Instruksi Aktif (AC-3 / AF-03)
 * lengkap dengan aksi Ubah Kontribusi/Produk dan Hentikan/Cabut Persetujuan.
 */
export function ProgramConsentActiveCard({
  consent,
  eligibility,
  isJustRecorded = false,
  isRevoking,
  revokeError,
  onStartEdit,
  onRevokeConfirm,
}: ProgramConsentActiveCardProps) {
  const [isRevokeModalOpen, setIsRevokeModalOpen] = React.useState(false);
  const [revokeReason, setRevokeReason] = React.useState('');
  const [confirmRevokeChecked, setConfirmRevokeChecked] = React.useState(false);
  const [localRevokeError, setLocalRevokeError] = React.useState<string | null>(null);

  const formattedTime = formatWibDateTime(consent.consentedAt);
  const contributionText = formatContributionDisplay(
    consent.contributionType,
    consent.contributionAmountIdr,
    consent.contributionPercentageBps
  );

  const openRevokeModal = () => {
    setRevokeReason('');
    setConfirmRevokeChecked(false);
    setLocalRevokeError(null);
    setIsRevokeModalOpen(true);
  };

  const handleConfirmRevoke = async () => {
    if (!confirmRevokeChecked) {
      setLocalRevokeError(
        'Centang konfirmasi pencabutan persetujuan sebelum menghentikan instruksi.'
      );
      return;
    }

    setLocalRevokeError(null);
    const success = await onRevokeConfirm({
      consentId: consent.id,
      revokeReason: revokeReason.trim(),
      confirmRevoke: true,
    });
    if (success) {
      setIsRevokeModalOpen(false);
    }
  };

  return (
    <>
      <Card className="space-y-5">
        {/* Header Status */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-orca-border-subtle pb-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-orca-status-success-bg text-orca-status-success">
              <CheckCircle2 className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-[20px] font-bold leading-7 text-orca-ink-heading">
                  {isJustRecorded ? C.successTitle : C.existingTitle}
                </h2>
                <Badge variant="success" size="sm">
                  {isJustRecorded ? C.successBadge : C.existingBadge}
                </Badge>
              </div>
              <p className="mt-1 text-sm leading-5 text-orca-ink-body">
                {isJustRecorded
                  ? formatConsentRecordedMessage(consent.termsVersion)
                  : formatConsentExistingMessage(consent.termsVersion, formattedTime)}
              </p>
            </div>
          </div>
        </div>

        {/* Ringkasan Instruksi Aktif */}
        <dl className="rounded-xl border border-orca-border-subtle bg-orca-surface-canvas px-4 py-3">
          <DetailRow
            label="Produk RDPU"
            value={
              consent.productSlug ? (
                <Link
                  href={`${INVESTMENT_CATALOG_PATH}/${consent.productSlug}`}
                  className="inline-flex items-center gap-1 font-semibold text-orca-secondary hover:underline"
                >
                  <span>{consent.productName}</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
              ) : (
                consent.productName
              )
            }
          />
          <DetailRow
            label={
              consent.contributionType === 'fixed_amount'
                ? 'Nominal Kontribusi'
                : 'Persentase Kontribusi'
            }
            value={contributionText}
            isTabular
          />
          <DetailRow
            label="Frekuensi Payroll"
            value={PROGRAM_CONSENT_FREQUENCY_LABELS[consent.frequency]}
          />
          <DetailRow
            label="Pemroses Payroll"
            value={consent.payrollProcessorName}
          />
          <DetailRow
            label="Mitra Investasi"
            value={consent.investmentProcessorName}
          />
          <DetailRow
            label="Perusahaan / Peserta"
            value={`${eligibility.companyName}${eligibility.employeeNumber ? ` (NIP: ${eligibility.employeeNumber})` : ''}`}
          />
          <DetailRow
            label="Versi Ketentuan"
            value={`Versi ${consent.termsVersion}`}
            isTabular
          />
          <DetailRow label="Waktu Persetujuan" value={formattedTime} isTabular />
          <DetailRow
            label="ID Bukti Audit"
            value={<span className="font-mono text-xs">{consent.id}</span>}
          />
        </dl>

        {/* Catatan Audit & Kontrol */}
        <div className="flex items-start gap-2.5 rounded-xl bg-orca-status-info-bg p-3.5 text-xs leading-5 text-orca-ink-body">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>
            Persetujuan ini diberikan secara eksplisit oleh Anda sendiri dan tersimpan sebagai
            bukti audit. Anda dapat mengubah kontribusi atau mencabut persetujuan kapan saja.
          </p>
        </div>

        {/* Tombol Pengelolaan & Lanjut ke Orca Stream (PB-17) */}
        <div className="space-y-3">
          <Link
            href={
              consent.productSlug
                ? `${ORCA_STREAM_PATH}?produk=${encodeURIComponent(consent.productSlug)}`
                : ORCA_STREAM_PATH
            }
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <CalendarClock className="h-4 w-4 text-orca-accent" strokeWidth={2} aria-hidden="true" />
            <span>Atur Instruksi Berkala di Orca Stream</span>
          </Link>

          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onStartEdit}
              leftIcon={<Edit3 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
              className="w-full"
            >
              {C.editButtonLabel}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={openRevokeModal}
              leftIcon={
                <XCircle
                  className="h-4 w-4 text-orca-status-error"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              }
              className="w-full border-orca-status-error/40 text-orca-status-error hover:border-orca-status-error hover:bg-orca-status-error-bg"
            >
              {C.revokeButtonLabel}
            </Button>
          </div>
        </div>
      </Card>

      {/* Modal Konfirmasi Hentikan / Cabut Persetujuan */}
      <Modal
        isOpen={isRevokeModalOpen}
        onClose={() => setIsRevokeModalOpen(false)}
        title={C.revokeModalTitle}
        description={C.revokeModalBody}
        confirmText={C.revokeSubmitLabel}
        loadingText={C.revokeSubmittingLabel}
        cancelText="Tetap Aktif"
        onConfirm={() => void handleConfirmRevoke()}
        isDestructive
        isLoading={isRevoking}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-3 text-xs leading-5 text-orca-ink-body">
            <p className="font-semibold text-orca-ink-heading">{consent.productName}</p>
            <p className="mt-0.5 tabular-nums">
              {contributionText} — {PROGRAM_CONSENT_FREQUENCY_LABELS[consent.frequency]}
            </p>
          </div>

          <div>
            <label
              htmlFor="revoke-reason-input"
              className="mb-1.5 block text-xs font-semibold text-orca-ink-heading"
            >
              Alasan Pencabutan (Opsional)
            </label>
            <textarea
              id="revoke-reason-input"
              rows={2}
              maxLength={280}
              value={revokeReason}
              onChange={(event) => setRevokeReason(event.target.value)}
              placeholder="Tuliskan alasan penghentian jika perlu..."
              className="w-full rounded-orca-input border-[1.5px] border-orca-border bg-white p-3 text-sm text-orca-ink-heading transition-colors focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {REVOKE_REASON_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setRevokeReason(suggestion)}
                  className="min-h-[48px] rounded-orca-pill border border-orca-border bg-white px-3 text-left text-xs font-medium text-orca-ink-body transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <label
            className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-input border-[1.5px] bg-white p-3.5 transition-colors focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25 ${
              localRevokeError || revokeError
                ? 'border-orca-status-error'
                : 'border-orca-border'
            }`}
          >
            <input
              type="checkbox"
              checked={confirmRevokeChecked}
              onChange={(event) => {
                setConfirmRevokeChecked(event.target.checked);
                if (event.target.checked) setLocalRevokeError(null);
              }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#EF4444]"
            />
            <span className="text-xs leading-5 text-orca-ink-heading">
              {C.revokeConfirmCheckbox}
            </span>
          </label>

          {(localRevokeError || revokeError) && (
            <p
              role="alert"
              className="flex items-start gap-1.5 text-xs leading-4 text-orca-status-error"
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{localRevokeError ?? revokeError}</span>
            </p>
          )}
        </div>
      </Modal>
    </>
  );
}
