'use client';

import * as React from 'react';
import Link from 'next/link';
import { Shield } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { cn } from '@/shared/lib/utils';
import { updatePrivacySettingsAction } from '../actions/security-action';
import { PRIVACY_SETTING_FIELDS, SECURITY_COPY as M } from '../constants/security';
import type { PrivacySettingKey, PrivacySettingsState } from '../types/security';
import { FormAlert, type AlertTone } from './form-alert';

interface PrivacySettingsCardProps {
  initialPrivacy: PrivacySettingsState;
  onSessionExpired: (message?: string) => void;
  onActivityChanged?: () => void;
}

interface BannerState {
  tone: AlertTone;
  title: string;
  canRetry?: boolean;
}

/**
 * Kartu pengaturan preferensi privasi & berbagi data agregat (PB-25).
 * Setiap kontrol switch memenuhi target sentuh minimum 48px.
 */
export function PrivacySettingsCard({
  initialPrivacy,
  onSessionExpired,
  onActivityChanged,
}: PrivacySettingsCardProps) {
  const [savedPrivacy, setSavedPrivacy] = React.useState<PrivacySettingsState>(initialPrivacy);
  const [draftPrivacy, setDraftPrivacy] = React.useState<PrivacySettingsState>(initialPrivacy);
  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const hasChanges = PRIVACY_SETTING_FIELDS.some(
    (field) => draftPrivacy[field.key] !== savedPrivacy[field.key]
  );

  const toggleSetting = (key: PrivacySettingKey) => {
    setBanner(null);
    setDraftPrivacy((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setBanner(null);
    setIsSaving(true);

    try {
      const res = await updatePrivacySettingsAction(draftPrivacy);
      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          onSessionExpired(res.message);
          return;
        }
        setBanner({
          tone: 'error',
          title: res.message,
          canRetry: res.code === 'AUDIT_UNAVAILABLE' || res.code === 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      setSavedPrivacy(res.privacy);
      setDraftPrivacy(res.privacy);
      setBanner({
        tone: res.changed ? 'success' : 'info',
        title: res.message,
      });
      if (res.changed) {
        onActivityChanged?.();
      }
    } catch {
      setBanner({
        tone: 'error',
        title: M.auditUnavailable,
        canRetry: true,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-orca-border-subtle pb-4">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orca-surface-muted text-orca-secondary"
          >
            <Shield className="h-5 w-5" strokeWidth={2} />
          </span>
          <div>
            <CardTitle>{M.privacyCardTitle}</CardTitle>
            <CardDescription className="mt-1">
              {M.privacyCardDescription}{' '}
              <Link
                href="/kebijakan-privasi"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-orca-secondary underline underline-offset-2 hover:text-orca-primary"
              >
                Baca Kebijakan Privasi
              </Link>
              .
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {banner && (
          <FormAlert
            tone={banner.tone}
            title={banner.title}
            className="mb-5"
            action={
              banner.canRetry ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleSave()}
                  disabled={isSaving}
                  className="mt-3 min-h-[48px] px-4"
                >
                  {M.retryButton}
                </Button>
              ) : undefined
            }
          />
        )}

        <div className="divide-y divide-orca-border-subtle">
          {PRIVACY_SETTING_FIELDS.map((field) => {
            const enabled = draftPrivacy[field.key];
            const labelId = `privacy-label-${field.key}`;
            const descId = `privacy-desc-${field.key}`;

            return (
              <div
                key={field.key}
                className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1 pr-2">
                  <p id={labelId} className="text-sm font-semibold text-orca-ink-heading">
                    {field.title}
                  </p>
                  <p id={descId} className="mt-1 text-xs leading-5 text-orca-ink-muted">
                    {field.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-labelledby={labelId}
                  aria-describedby={descId}
                  disabled={isSaving}
                  onClick={() => toggleSetting(field.key)}
                  className="inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-end rounded-orca-input px-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/35 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span
                    className={cn(
                      'relative inline-flex h-7 w-12 items-center rounded-full border-2 transition-colors',
                      enabled
                        ? 'border-orca-primary bg-orca-primary'
                        : 'border-orca-border bg-orca-surface-muted'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
                        enabled ? 'translate-x-5' : 'translate-x-0.5'
                      )}
                    />
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-col items-stretch justify-between gap-3 border-t border-orca-border-subtle pt-4 sm:flex-row sm:items-center">
          <p className="text-xs text-orca-ink-muted">
            {hasChanges
              ? 'Ada perubahan preferensi yang belum disimpan.'
              : 'Seluruh preferensi privasi sudah tersimpan.'}
          </p>
          <Button
            type="button"
            variant="primary"
            disabled={!hasChanges || isSaving}
            isLoading={isSaving}
            loadingText={M.savingPrivacyButton}
            onClick={() => void handleSave()}
            className="w-full sm:w-auto"
          >
            {M.savePrivacyButton}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
