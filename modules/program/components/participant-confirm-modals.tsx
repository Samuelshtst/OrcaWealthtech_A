'use client';

import * as React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Input, Modal } from '@/shared/components/ui';
import { PARTICIPANT_COPY as C } from '../constants/participant-management';
import type {
  CompanyParticipantItem,
  EmployeeInvitationItem,
} from '../types/participant-management';

interface RevokeInvitationConfirmModalProps {
  target: EmployeeInvitationItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => Promise<void>;
}

export function RevokeInvitationConfirmModal({
  target,
  isSubmitting,
  onClose,
  onConfirm,
}: RevokeInvitationConfirmModalProps) {
  const [reason, setReason] = React.useState('');

  React.useEffect(() => {
    if (!target) setReason('');
  }, [target]);

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      title={C.revokeModalTitle}
      description={C.revokeModalDescription}
      cancelText={C.revokeModalCancel}
      confirmText={C.revokeModalConfirm}
      loadingText={C.revokingInvitationLabel}
      isDestructive
      isLoading={isSubmitting}
      onConfirm={() => {
        void onConfirm(reason.trim() || undefined);
      }}
      icon={
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orca-status-warning-bg text-orca-status-warning">
          <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    >
      {target && (
        <div className="space-y-3">
          <div className="rounded-orca-input bg-orca-surface-muted px-3 py-2 text-sm text-orca-ink-body">
            <p className="font-semibold text-orca-ink-heading tabular-nums">
              {target.maskedCode}
            </p>
            {target.inviteeEmail && (
              <p className="text-xs text-orca-ink-muted">{target.inviteeEmail}</p>
            )}
          </div>
          <Input
            id="revoke-invitation-reason"
            label="Alasan pencabutan (opsional)"
            placeholder="Contoh: Diganti kode undangan batch terbaru"
            value={reason}
            disabled={isSubmitting}
            maxLength={240}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      )}
    </Modal>
  );
}

interface DeactivateParticipantConfirmModalProps {
  target: CompanyParticipantItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => Promise<void>;
}

export function DeactivateParticipantConfirmModal({
  target,
  isSubmitting,
  onClose,
  onConfirm,
}: DeactivateParticipantConfirmModalProps) {
  const [reason, setReason] = React.useState('');

  React.useEffect(() => {
    if (!target) setReason('');
  }, [target]);

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      title={C.deactivateModalTitle}
      description={C.deactivateModalDescription}
      cancelText={C.deactivateModalCancel}
      confirmText={C.deactivateModalConfirm}
      loadingText={C.deactivatingParticipantLabel}
      isDestructive
      isLoading={isSubmitting}
      onConfirm={() => {
        void onConfirm(reason.trim() || undefined);
      }}
    >
      {target && (
        <div className="space-y-3">
          <div className="rounded-orca-input bg-orca-surface-muted px-3 py-2 text-sm text-orca-ink-body">
            <p className="font-semibold text-orca-ink-heading">{target.fullName}</p>
            <p className="text-xs text-orca-ink-muted">
              {target.department ?? 'Divisi tidak tersedia'}
            </p>
          </div>
          <Input
            id="deactivate-participant-reason"
            label="Alasan penonaktifan (opsional)"
            placeholder="Contoh: Karyawan tidak lagi aktif di organisasi"
            value={reason}
            disabled={isSubmitting}
            maxLength={240}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      )}
    </Modal>
  );
}
