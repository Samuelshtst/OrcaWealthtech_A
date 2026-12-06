'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Button, Modal } from '@/shared/components/ui';
import { formatRupiah } from '@/shared/lib/format';
import { RECONCILIATION_COPY as C } from '../constants/reconciliation';
import type {
  FailedTransactionIncidentItem,
  ReconciliationResolutionActionType,
} from '../types/reconciliation';

interface ReconciliationResolutionModalProps {
  isOpen: boolean;
  incident: FailedTransactionIncidentItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    incidentId: string;
    reconciliationItemId?: string;
    actionType: ReconciliationResolutionActionType;
    resolutionNotes: string;
    sourceOfTruthConfirmed: boolean;
    manualFinalOutcome?:
      | 'CONFIRM_MATCHED_RESOLVED'
      | 'KEEP_FAILED_CLOSED'
      | 'ESCALATE_WAITING_PARTNER';
  }) => Promise<void>;
}

export function ReconciliationResolutionModal({
  isOpen,
  incident,
  isSubmitting,
  onClose,
  onSubmit,
}: ReconciliationResolutionModalProps) {
  const [actionType, setActionType] =
    React.useState<ReconciliationResolutionActionType>('retry');
  const [resolutionNotes, setResolutionNotes] = React.useState('');
  const [sourceOfTruthConfirmed, setSourceOfTruthConfirmed] = React.useState(false);
  const [manualFinalOutcome, setManualFinalOutcome] = React.useState<
    'CONFIRM_MATCHED_RESOLVED' | 'KEEP_FAILED_CLOSED' | 'ESCALATE_WAITING_PARTNER'
  >('CONFIRM_MATCHED_RESOLVED');
  const [notesError, setNotesError] = React.useState<string | null>(null);
  const [confirmError, setConfirmError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen && incident) {
      setActionType(
        incident.failureCategory === 'SETTLEMENT_DISCREPANCY'
          ? 'manual_resolve'
          : 'retry'
      );
      setResolutionNotes('');
      setSourceOfTruthConfirmed(false);
      setManualFinalOutcome('CONFIRM_MATCHED_RESOLVED');
      setNotesError(null);
      setConfirmError(null);
    }
  }, [isOpen, incident]);

  if (!incident) return null;

  const handleConfirm = async () => {
    const trimmedNotes = resolutionNotes.trim();
    let hasError = false;

    if (trimmedNotes.length < 10) {
      setNotesError(C.notesRequiredError);
      hasError = true;
    } else {
      setNotesError(null);
    }

    if (actionType === 'manual_resolve' && !sourceOfTruthConfirmed) {
      setConfirmError(C.sourceConfirmationRequiredError);
      hasError = true;
    } else {
      setConfirmError(null);
    }

    if (hasError) return;

    await onSubmit({
      incidentId: incident.id,
      reconciliationItemId: incident.latestReconciliationItem?.id,
      actionType,
      resolutionNotes: trimmedNotes,
      sourceOfTruthConfirmed:
        actionType === 'manual_resolve' ? sourceOfTruthConfirmed : true,
      manualFinalOutcome:
        actionType === 'manual_resolve' ? manualFinalOutcome : undefined,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Tindak Lanjut & Penyelesaian · ${incident.ticketCode}`}
      description="Pilih langkah tindak lanjut rekonsiliasi. Setiap keputusan wajib disertai catatan audit (PB-25) dan akan mengirim pemberitahuan ke pihak terkait (PB-24)."
      confirmText={
        actionType === 'retry'
          ? 'Jalankan Ulang Transaksi'
          : actionType === 'refund'
            ? 'Tandai Pengembalian Dana'
            : 'Simpan Penyelesaian Manual'
      }
      cancelText="Batal"
      loadingText={C.submittingResolution}
      onConfirm={handleConfirm}
      isLoading={isSubmitting}
      icon={
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orca-status-info-bg text-orca-secondary">
          <ClipboardCheck className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    >
      <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
        {/* Ringkasan Transaksi */}
        <div className="rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-orca-ink-heading">
              {incident.sourceTransactionLabel}
            </span>
            <Badge variant="warning" size="sm">
              {incident.failureCategoryLabel}
            </Badge>
          </div>
          <div className="mt-2 grid gap-1 text-orca-ink-body sm:grid-cols-2">
            <div>
              <span className="text-orca-ink-muted">Ref Orca: </span>
              <span className="font-semibold tabular-nums">
                {incident.internalReference ?? 'Tidak tersedia'}
              </span>
            </div>
            <div>
              <span className="text-orca-ink-muted">Nominal: </span>
              <span className="font-semibold tabular-nums">
                {incident.amountIdr != null
                  ? formatRupiah(incident.amountIdr)
                  : 'Tidak tersedia'}
              </span>
            </div>
          </div>
        </div>

        {/* Pilihan Tindak Lanjut */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-orca-ink-heading">
            Langkah Tindak Lanjut *
          </legend>

          <label
            className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-input border p-3 transition-colors ${
              actionType === 'retry'
                ? 'border-orca-secondary bg-orca-status-info-bg/50'
                : 'border-orca-border-subtle bg-white hover:bg-orca-surface-canvas'
            }`}
          >
            <input
              type="radio"
              name="resolutionAction"
              value="retry"
              checked={actionType === 'retry'}
              onChange={() => setActionType('retry')}
              disabled={isSubmitting}
              className="mt-1 h-4 w-4 accent-orca-primary"
            />
            <div className="flex-1 text-sm">
              <span className="flex items-center gap-1.5 font-semibold text-orca-ink-heading">
                <RefreshCw className="h-4 w-4 text-orca-secondary" strokeWidth={2} />
                Jalankan Ulang Transaksi (Retry)
              </span>
              <p className="mt-0.5 text-xs text-orca-ink-muted">
                Meneruskan ulang instruksi order mitra atau transfer pencairan pada mode simulasi.
              </p>
            </div>
          </label>

          <label
            className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-input border p-3 transition-colors ${
              actionType === 'refund'
                ? 'border-orca-secondary bg-orca-status-info-bg/50'
                : 'border-orca-border-subtle bg-white hover:bg-orca-surface-canvas'
            } ${!incident.refundEligible ? 'opacity-60' : ''}`}
          >
            <input
              type="radio"
              name="resolutionAction"
              value="refund"
              checked={actionType === 'refund'}
              onChange={() => setActionType('refund')}
              disabled={isSubmitting || !incident.refundEligible}
              className="mt-1 h-4 w-4 accent-orca-primary"
            />
            <div className="flex-1 text-sm">
              <span className="flex items-center gap-1.5 font-semibold text-orca-ink-heading">
                <RotateCcw className="h-4 w-4 text-orca-status-warning" strokeWidth={2} />
                Tandai Pengembalian Dana (Refund)
              </span>
              <p className="mt-0.5 text-xs text-orca-ink-muted">
                {incident.refundEligible
                  ? `${C.orcaRoleDisclaimer(incident.providerOrPartnerName ?? 'penyedia terkait')} ${C.refundSeparatedNote}`
                  : incident.refundIneligibleReason ?? C.refundNotEligiblePrefix}
              </p>
            </div>
          </label>

          <label
            className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-orca-input border p-3 transition-colors ${
              actionType === 'manual_resolve'
                ? 'border-orca-secondary bg-orca-status-info-bg/50'
                : 'border-orca-border-subtle bg-white hover:bg-orca-surface-canvas'
            }`}
          >
            <input
              type="radio"
              name="resolutionAction"
              value="manual_resolve"
              checked={actionType === 'manual_resolve'}
              onChange={() => setActionType('manual_resolve')}
              disabled={isSubmitting}
              className="mt-1 h-4 w-4 accent-orca-primary"
            />
            <div className="flex-1 text-sm">
              <span className="flex items-center gap-1.5 font-semibold text-orca-ink-heading">
                <CheckCircle2 className="h-4 w-4 text-orca-status-success" strokeWidth={2} />
                Selesaikan Selisih Secara Manual
              </span>
              <p className="mt-0.5 text-xs text-orca-ink-muted">
                Catat keputusan pemeriksaan setelah menerima bukti konfirmasi resmi dari sumber berwenang.
              </p>
            </div>
          </label>
        </fieldset>

        {/* Opsi Keputusan Manual */}
        {actionType === 'manual_resolve' && (
          <div className="space-y-3 rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-3">
            <div>
              <label
                htmlFor="manual-outcome-select"
                className="block text-xs font-semibold text-orca-ink-heading"
              >
                Keputusan Hasil Pemeriksaan
              </label>
              <select
                id="manual-outcome-select"
                value={manualFinalOutcome}
                onChange={(e) =>
                  setManualFinalOutcome(
                    e.target.value as
                      | 'CONFIRM_MATCHED_RESOLVED'
                      | 'KEEP_FAILED_CLOSED'
                      | 'ESCALATE_WAITING_PARTNER'
                  )
                }
                disabled={isSubmitting}
                className="mt-1 min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
              >
                <option value="CONFIRM_MATCHED_RESOLVED">
                  Terkonfirmasi Cocok &amp; Selesai (Perbarui Riwayat PB-19)
                </option>
                <option value="KEEP_FAILED_CLOSED">
                  Tetap Gagal &amp; Ditutup Sesuai Bukti Sumber
                </option>
                <option value="ESCALATE_WAITING_PARTNER">
                  Tahan &amp; Eskalasi Menunggu Bukti Tambahan Mitra
                </option>
              </select>
            </div>

            <label className="flex min-h-[48px] cursor-pointer items-start gap-2.5 text-xs text-orca-ink-body">
              <input
                type="checkbox"
                checked={sourceOfTruthConfirmed}
                onChange={(e) => {
                  setSourceOfTruthConfirmed(e.target.checked);
                  if (e.target.checked) setConfirmError(null);
                }}
                disabled={isSubmitting}
                className="mt-0.5 h-5 w-5 shrink-0 accent-orca-primary"
              />
              <span>
                Saya memastikan keputusan ini didukung oleh bukti/konfirmasi dari penyedia pembayaran atau mitra investasi yang berwenang (bukan penyamaan status sepihak).
              </span>
            </label>
            {confirmError && (
              <p className="text-xs font-medium text-orca-status-error">{confirmError}</p>
            )}
          </div>
        )}

        {/* Catatan Audit Wajib */}
        <div>
          <label
            htmlFor="resolution-audit-notes"
            className="block text-sm font-semibold text-orca-ink-heading"
          >
            Catatan Pemeriksaan &amp; Audit *
          </label>
          <textarea
            id="resolution-audit-notes"
            rows={3}
            value={resolutionNotes}
            onChange={(e) => {
              setResolutionNotes(e.target.value);
              if (e.target.value.trim().length >= 10) setNotesError(null);
            }}
            disabled={isSubmitting}
            placeholder="Tuliskan hasil pemeriksaan, referensi bukti mitra, dan alasan tindak lanjut..."
            className={`mt-1 w-full rounded-orca-input border-[1.5px] bg-white p-3 text-sm text-orca-ink-heading focus:outline-none focus:ring-4 ${
              notesError
                ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/20'
                : 'border-orca-border focus:border-orca-accent focus:ring-orca-accent/25'
            }`}
          />
          {notesError ? (
            <p className="mt-1 text-xs font-medium text-[#EF4444]">{notesError}</p>
          ) : (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-orca-ink-muted">
              <ShieldCheck className="h-4 w-4 text-orca-secondary" strokeWidth={2} />
              Tersimpan permanen pada Audit Log (PB-25) &amp; mengirim notifikasi PB-24.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}

interface UserRefundModalProps {
  isOpen: boolean;
  incident: FailedTransactionIncidentItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: { incidentId: string; reasonDetail?: string }) => Promise<void>;
}

export function UserRefundRequestModal({
  isOpen,
  incident,
  isSubmitting,
  onClose,
  onSubmit,
}: UserRefundModalProps) {
  const [reasonDetail, setReasonDetail] = React.useState('');

  React.useEffect(() => {
    if (isOpen) {
      setReasonDetail('');
    }
  }, [isOpen]);

  if (!incident) return null;

  const providerName = incident.providerOrPartnerName ?? 'penyedia pembayaran terkait';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ajukan Pengembalian Dana (Refund)"
      description={C.orcaRoleDisclaimer(providerName)}
      confirmText="Ya, Ajukan Refund"
      cancelText="Batalkan"
      loadingText={C.submittingRefund}
      onConfirm={() =>
        onSubmit({
          incidentId: incident.id,
          reasonDetail: reasonDetail.trim() || undefined,
        })
      }
      isLoading={isSubmitting}
      icon={
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
          <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-3.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-orca-ink-muted">Referensi Transaksi</span>
            <span className="font-semibold text-orca-ink-heading tabular-nums">
              {incident.internalReference ?? incident.ticketCode}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-orca-ink-muted">Nominal</span>
            <span className="font-semibold text-orca-ink-heading tabular-nums">
              {incident.amountIdr != null
                ? formatRupiah(incident.amountIdr)
                : 'Sesuai catatan penyedia'}
            </span>
          </div>
        </div>

        <p className="text-xs text-orca-ink-body">
          {C.refundSeparatedNote} Pengembalian dana diproses sesuai ketentuan {providerName} dan bukan merupakan dana yang ditampung oleh Orca.
        </p>

        <div>
          <label
            htmlFor="user-refund-reason"
            className="block text-sm font-semibold text-orca-ink-heading"
          >
            Keterangan Tambahan (Opsional)
          </label>
          <textarea
            id="user-refund-reason"
            rows={2}
            value={reasonDetail}
            onChange={(e) => setReasonDetail(e.target.value)}
            disabled={isSubmitting}
            placeholder="Contoh: Dana sudah terdebet namun pesanan gagal diproses."
            className="mt-1 w-full rounded-orca-input border-[1.5px] border-orca-border bg-white p-3 text-sm text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25"
          />
        </div>
      </div>
    </Modal>
  );
}
