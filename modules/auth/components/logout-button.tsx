'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, LogOut } from 'lucide-react';
import { Modal } from '@/shared/components/ui/modal';
import { cn } from '@/shared/lib/utils';
import { logoutAction } from '../actions/logout-action';
import { LOGOUT_COPY } from '../constants/login';
import type { LogoutFailureCode } from '../types/login';
import { FormAlert } from './form-alert';

export interface LogoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Dialog konfirmasi Logout PB-03 (wf3-logout.md Layar 2).
 * Tidak menandai berhasil sebelum server mengonfirmasi sesi dicabut.
 */
export function LogoutConfirmModal({ isOpen, onClose }: LogoutConfirmModalProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorCode, setErrorCode] = React.useState<LogoutFailureCode | null>(null);

  React.useEffect(() => {
    if (!isOpen) {
      setErrorCode(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const handleClose = React.useCallback(() => {
    if (isSubmitting) return;
    setErrorCode(null);
    onClose();
  }, [isSubmitting, onClose]);

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setErrorCode(null);
    setIsSubmitting(true);

    try {
      const res = await logoutAction();
      if (res.ok) {
        router.replace(res.redirectTo);
        router.refresh();
        return;
      }

      setErrorCode(res.code);
      setIsSubmitting(false);
    } catch {
      setErrorCode('SERVICE_UNAVAILABLE');
      setIsSubmitting(false);
    }
  };

  const errorCopy = errorCode ? LOGOUT_COPY.errors[errorCode] : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={LOGOUT_COPY.modalTitle}
      description={LOGOUT_COPY.modalDescription}
      confirmText={errorCopy ? LOGOUT_COPY.retryLabel : LOGOUT_COPY.confirmLabel}
      cancelText={LOGOUT_COPY.cancelLabel}
      loadingText={LOGOUT_COPY.loadingLabel}
      isDestructive
      isLoading={isSubmitting}
      onConfirm={handleConfirm}
      icon={
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-orca-status-warning-bg text-orca-status-warning">
          <AlertTriangle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    >
      {errorCopy && (
        <FormAlert tone="error" title={errorCopy.title}>
          {errorCopy.body}
        </FormAlert>
      )}
    </Modal>
  );
}

export interface LogoutButtonProps {
  variant?: 'button' | 'menu-item';
  className?: string;
}

/**
 * Tombol aksi "Keluar Akun" siap pakai (PB-03) dengan dialog konfirmasi terintegrasi.
 */
export function LogoutButton({ variant = 'button', className }: LogoutButtonProps) {
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className={cn(
          'inline-flex min-h-[48px] items-center gap-2.5 text-sm font-semibold text-orca-status-error transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent',
          variant === 'menu-item'
            ? 'w-full rounded-orca-input px-3 text-left hover:bg-orca-status-error-bg'
            : 'justify-center rounded-orca-btn border-[1.5px] border-orca-status-error/30 bg-white px-4 hover:border-orca-status-error hover:bg-orca-status-error-bg',
          className
        )}
      >
        <LogOut className="h-5 w-5 shrink-0 text-orca-status-error" strokeWidth={2} aria-hidden="true" />
        <span>{LOGOUT_COPY.triggerLabel}</span>
      </button>

      <LogoutConfirmModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
