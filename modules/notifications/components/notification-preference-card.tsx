'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { NOTIFICATION_COPY as C } from '../constants/notification';
import type { NotificationPreferenceState } from '../types/notification';

interface NotificationPreferenceCardProps {
  preference: NotificationPreferenceState;
  isSaving: boolean;
  errorMessage: string | null;
  onToggleNonEssential: (nextEnabled: boolean) => void;
  onRetrySave: () => void;
}

/**
 * Kartu Preferensi Notifikasi sesuai wf24 & mo24:
 * - Toggle role="switch" min-h-[48px] untuk "Notifikasi non-esensial"
 * - Penegasan "Notifikasi penting tetap diterima."
 * - Info privasi A7: "Detail finansial hanya dibuka di dalam aplikasi setelah Anda masuk."
 * - Status A5 saat nonaktif & kotak error merah + tombol "Coba Lagi" saat gagal simpan.
 */
export function NotificationPreferenceCard({
  preference,
  isSaving,
  errorMessage,
  onToggleNonEssential,
  onRetrySave,
}: NotificationPreferenceCardProps) {
  const isEnabled = preference.nonEssentialInAppEnabled;

  return (
    <Card className="space-y-4 border-2 border-orca-border-subtle p-6">
      <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-orca-ink-heading">
        <Settings className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
        <span>{C.preferenceTitle}</span>
      </h2>

      <div className="flex items-center justify-between gap-3">
        <span
          id="notification-non-essential-label"
          className="text-sm font-semibold text-orca-ink-heading"
        >
          {C.preferenceToggleLabel}
        </span>

        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          aria-labelledby="notification-non-essential-label"
          disabled={isSaving}
          onClick={() => onToggleNonEssential(!isEnabled)}
          className="flex min-h-[48px] min-w-[56px] items-center justify-end rounded-orca-input border-2 border-transparent focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span
            className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${
              isEnabled ? 'justify-end bg-orca-secondary' : 'justify-start bg-orca-border'
            }`}
          >
            <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
          </span>
        </button>
      </div>

      <p className="text-xs text-orca-ink-muted">{C.preferenceEssentialNote}</p>

      {/* Status A5: Preferensi non-esensial nonaktif */}
      {!isEnabled && !errorMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-orca-card border-2 border-orca-status-warning bg-orca-status-warning-bg p-3.5 text-xs text-orca-ink-body"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.preferenceDisabledNote}</p>
        </div>
      )}

      {/* Status Gagal Simpan Preferensi */}
      {errorMessage && (
        <div className="space-y-2.5">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-orca-card border-2 border-orca-status-error bg-orca-status-error-bg p-3.5 text-xs text-orca-ink-body"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{errorMessage}</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            className="w-full text-sm"
            isLoading={isSaving}
            loadingText="Menyimpan..."
            onClick={onRetrySave}
          >
            {C.retryLabel}
          </Button>
        </div>
      )}

      <div className="border-t border-orca-border-subtle pt-3">
        <p className="flex items-start gap-2 text-xs text-orca-ink-muted">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{C.preferencePrivacyNote}</span>
        </p>
      </div>
    </Card>
  );
}
