import * as React from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { Button } from './button';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  loadingText?: string;
  onConfirm?: () => void;
  isDestructive?: boolean;
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  confirmText,
  cancelText = 'Batal',
  loadingText,
  onConfirm,
  isDestructive = false,
  isLoading = false,
  icon,
}: ModalProps) {
  const handleClose = React.useCallback(() => {
    if (!isLoading) {
      onClose();
    }
  }, [isLoading, onClose]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-busy={isLoading}
    >
      {/* Overlay Scrim gelap transparan 55% */}
      <div
        className="fixed inset-0 bg-[#0B192C]/55 backdrop-blur-[2px] transition-opacity animate-in fade-in"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div className="relative z-50 w-full max-w-lg rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-modal animate-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={handleClose}
          disabled={isLoading}
          className="absolute right-4 top-4 rounded-lg p-2 text-orca-ink-muted hover:bg-orca-surface-muted hover:text-orca-ink-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Tutup dialog"
        >
          <X className="h-5 w-5" strokeWidth={2} />
        </button>

        <div className="flex items-start gap-4 pr-8">
          {icon ? (
            <div className="flex-shrink-0">{icon}</div>
          ) : isDestructive ? (
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-orca-status-error-bg text-orca-status-error">
              <AlertTriangle className="h-6 w-6" strokeWidth={2} />
            </div>
          ) : null}

          <div className="flex-1 text-left">
            <h3 className="font-heading text-[18px] font-semibold text-orca-ink-heading">
              {title}
            </h3>
            {description && (
              <p className="mt-1 text-[14px] text-orca-ink-body">{description}</p>
            )}
          </div>
        </div>

        {children && <div className="mt-4">{children}</div>}

        {(confirmText || cancelText) && (
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {cancelText && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleClose}
                disabled={isLoading}
                className="w-full sm:w-auto"
              >
                {cancelText}
              </Button>
            )}
            {confirmText && (
              <Button
                type="button"
                variant={isDestructive ? 'destructive' : 'primary'}
                onClick={onConfirm}
                isLoading={isLoading}
                loadingText={loadingText}
                className="w-full sm:w-auto"
              >
                {confirmText}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
