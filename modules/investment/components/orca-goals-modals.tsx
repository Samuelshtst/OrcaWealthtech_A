'use client';

import * as React from 'react';
import { AlertCircle } from 'lucide-react';
import { Modal } from '@/shared/components/ui';
import { ORCA_GOALS_COPY as C } from '../constants/orca-goals';

interface DeleteGoalModalProps {
  isOpen: boolean;
  goalName: string;
  isDeleting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteGoalModal({
  isOpen,
  goalName,
  isDeleting,
  errorMessage,
  onClose,
  onConfirm,
}: DeleteGoalModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={C.deleteModalTitle}
      description={`Tujuan “${goalName}” akan dihapus dari daftar Anda.`}
      confirmText={C.deleteConfirmButton}
      loadingText={C.deletingButton}
      cancelText={C.cancelButton}
      isDestructive
      isLoading={isDeleting}
      onConfirm={onConfirm}
    >
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-orca-status-error bg-orca-status-error-bg p-3.5 text-sm text-orca-ink-heading"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{errorMessage}</p>
        </div>
      )}
    </Modal>
  );
}

interface DiscardGoalFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDiscard: () => void;
}

export function DiscardGoalFormModal({
  isOpen,
  onClose,
  onConfirmDiscard,
}: DiscardGoalFormModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={C.discardTitle}
      description={C.discardDescription}
      confirmText={C.discardConfirm}
      cancelText={C.discardCancel}
      isDestructive
      onConfirm={onConfirmDiscard}
    />
  );
}
