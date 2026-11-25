'use client';

import * as React from 'react';
import { Unplug } from 'lucide-react';
import { Modal } from '@/shared/components/ui';
import { HRIS_COPY as C } from '../constants/hris-integration';
import type { HrisIntegrationItem } from '../types/hris-integration';

interface HrisDisconnectModalProps {
  target: HrisIntegrationItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => Promise<void>;
}

/**
 * Modal konfirmasi pemutusan koneksi HRIS/Payroll Mode Sandbox (AF-09).
 */
export function HrisDisconnectModal({
  target,
  isSubmitting,
  onClose,
  onConfirm,
}: HrisDisconnectModalProps) {
  const [reason, setReason] = React.useState('');

  React.useEffect(() => {
    if (!target) {
      setReason('');
    }
  }, [target]);

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      title={C.disconnectModalTitle}
      description={C.disconnectModalDescription}
      confirmText={C.disconnectModalConfirm}
      cancelText={C.cancelButton}
      loadingText={C.disconnectingButton}
      isDestructive
      isLoading={isSubmitting}
      icon={
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orca-status-error-bg text-orca-status-error">
          <Unplug className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
      onConfirm={() => {
        void onConfirm(reason.trim() || undefined);
      }}
    >
      {target && (
        <div className="space-y-3">
          <div className="rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas p-3 text-xs text-orca-ink-body">
            <p className="font-semibold text-orca-ink-heading">{target.name}</p>
            <p className="mt-0.5 text-orca-ink-muted">
              Penyedia: {target.providerName} • Mode Sandbox
            </p>
          </div>

          <div className="space-y-1.5 text-left">
            <label
              htmlFor="hris-disconnect-reason"
              className="block text-xs font-semibold text-orca-ink-heading"
            >
              Alasan pemutusan (opsional)
            </label>
            <input
              id="hris-disconnect-reason"
              type="text"
              maxLength={240}
              disabled={isSubmitting}
              placeholder="Contoh: Rotasi kredensial atau penghentian uji sementara"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 py-2 text-sm text-orca-ink-heading placeholder:text-orca-ink-muted focus:border-orca-accent focus:outline-none focus:ring-2 focus:ring-orca-accent/25"
            />
          </div>
        </div>
      )}
    </Modal>
  );
}
