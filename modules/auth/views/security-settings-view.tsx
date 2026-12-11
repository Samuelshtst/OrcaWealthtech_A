'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { BodyDefault, Heading1, Heading2 } from '@/shared/components/ui/typography';
import { ActivityAuditPanel } from '../components/activity-audit-panel';
import { LegalDocumentsCard } from '../components/legal-documents-card';
import { PrivacySettingsCard } from '../components/privacy-settings-card';
import { ProfileShell } from '../components/profile-shell';
import { SecurityPasswordCard } from '../components/security-password-card';
import { SecurityStatusScreen } from '../components/security-status-screen';
import { ACTIVITY_PATH, SECURITY_COPY as M } from '../constants/security';
import type { ActivityLogPage, SecurityOverview } from '../types/security';

interface SecuritySettingsViewProps {
  overview: SecurityOverview;
  initialActivity: ActivityLogPage;
}

/**
 * Halaman Keamanan & Privasi Akun (PB-25, rute `/keamanan`):
 * - Ubah Kata Sandi (verifikasi bcrypt + hash baru)
 * - Preferensi Privasi & Berbagi Data Agregat
 * - Ringkasan & tabel riwayat aktivitas terkini yang otomatis diperbarui
 */
export function SecuritySettingsView({
  overview,
  initialActivity,
}: SecuritySettingsViewProps) {
  const [sessionExpiredMsg, setSessionExpiredMsg] = React.useState<string | null>(null);
  const [activityRefreshKey, setActivityRefreshKey] = React.useState(0);

  const handleSessionExpired = React.useCallback((message?: string) => {
    setSessionExpiredMsg(message ?? M.sessionExpiredMessage);
  }, []);

  const handleActivityChanged = React.useCallback(() => {
    setActivityRefreshKey((prev) => prev + 1);
  }, []);

  return (
    <ProfileShell user={overview.user} activeNav="security">
      <div className="space-y-6">
        {/* Breadcrumb & Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="hidden text-sm text-orca-ink-muted lg:block">{M.securityBreadcrumb}</p>
            <Heading1 className="mt-1">{M.securityTitle}</Heading1>
            <BodyDefault className="mt-1">{M.securitySubtitle}</BodyDefault>
          </div>
          <Link
            href={ACTIVITY_PATH}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/35"
          >
            <ShieldCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>{M.activityLinkButton}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>

        {sessionExpiredMsg ? (
          <SecurityStatusScreen kind="session_expired" message={sessionExpiredMsg} />
        ) : (
          <>
            <SecurityPasswordCard
              initialLastChangedAt={overview.lastPasswordChangedAt}
              onSessionExpired={handleSessionExpired}
              onActivityChanged={handleActivityChanged}
            />

            <PrivacySettingsCard
              initialPrivacy={overview.privacy}
              onSessionExpired={handleSessionExpired}
              onActivityChanged={handleActivityChanged}
            />

            <LegalDocumentsCard />

            {/* Ringkasan Riwayat Aktivitas Akun */}
            <section aria-labelledby="recent-activity-heading" className="space-y-4 pt-2">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <Heading2 id="recent-activity-heading">{M.activityLinkTitle}</Heading2>
                  <BodyDefault className="mt-0.5">{M.activityLinkDescription}</BodyDefault>
                </div>
                <Link
                  href={ACTIVITY_PATH}
                  className="inline-flex min-h-[48px] items-center gap-1.5 text-sm font-semibold text-orca-secondary hover:text-orca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
                >
                  <span>Buka Halaman Aktivitas Penuh</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>

              <ActivityAuditPanel
                initialData={initialActivity}
                accountType={overview.user.accountType}
                onSessionExpired={handleSessionExpired}
                refreshKey={activityRefreshKey}
              />
            </section>
          </>
        )}
      </div>
    </ProfileShell>
  );
}
