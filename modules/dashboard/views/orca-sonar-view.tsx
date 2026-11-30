'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import {
  dismissSonarReminderAction,
  markSonarContentReadAction,
  reloadOrcaSonarWorkspaceAction,
  updateSonarReminderPreferenceAction,
} from '../actions/orca-sonar-action';
import { OrcaSonarContentDetail } from '../components/orca-sonar-content-detail';
import { OrcaSonarContentList } from '../components/orca-sonar-content-list';
import {
  OrcaSonarPreferenceCard,
  OrcaSonarPreferenceSummaryMobile,
} from '../components/orca-sonar-preference-card';
import { OrcaSonarShell } from '../components/orca-sonar-shell';
import {
  OrcaSonarLoadingSkeleton,
  OrcaSonarStatusScreen,
  type OrcaSonarStatusScreenKind,
} from '../components/orca-sonar-status-screen';
import {
  buildSonarDetailPath,
  ORCA_SONAR_COPY as C,
  ORCA_SONAR_PATH,
} from '../constants/orca-sonar';
import type {
  OrcaSonarInitialState,
  OrcaSonarWorkspaceData,
  SonarBehavioralReminder,
  SonarContentItem,
} from '../types/orca-sonar';

interface OrcaSonarViewProps {
  initialState: OrcaSonarInitialState;
}

type MobileSubView = 'list' | 'detail' | 'prefs';

/**
 * Tampilan utama PB-22 Orca Sonar — Edukasi dan Pengingat Perilaku.
 * Mengikuti tata letak wf22 & mo22:
 * - Desktop: Kartu Preferensi Pengingat + grid 2 kolom (340px Daftar Materi | 1fr Detail Materi).
 * - Mobile: Alur Daftar Materi -> Detail Materi / Preferensi Pengingat.
 */
export function OrcaSonarView({ initialState }: OrcaSonarViewProps) {
  const router = useRouter();

  const [data, setData] = React.useState<OrcaSonarWorkspaceData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [statusScreen, setStatusScreen] = React.useState<
    'none' | 'loading' | OrcaSonarStatusScreenKind
  >(() => {
    if (initialState.kind === 'ready') return 'none';
    return initialState.kind;
  });
  const [statusMessage, setStatusMessage] = React.useState<string | undefined>(() =>
    initialState.kind === 'ready' ? undefined : initialState.message
  );
  const [statusAction, setStatusAction] = React.useState<{
    href: string;
    label: string;
  } | null>(() => {
    if (
      initialState.kind === 'role_not_allowed' ||
      initialState.kind === 'inactive_account'
    ) {
      return {
        href: initialState.actionHref,
        label: initialState.actionLabel,
      };
    }
    return null;
  });

  const [mobileView, setMobileView] = React.useState<MobileSubView>(() =>
    initialState.kind === 'ready' ? initialState.initialView : 'list'
  );
  const [selectedSlug, setSelectedSlug] = React.useState<string | null>(() =>
    initialState.kind === 'ready' ? initialState.data.selectedSlug : null
  );
  const [unavailableRequested, setUnavailableRequested] = React.useState<boolean>(() =>
    initialState.kind === 'ready' ? initialState.data.unavailableRequestedContent : false
  );

  const [draftRemindersEnabled, setDraftRemindersEnabled] = React.useState<boolean>(() =>
    initialState.kind === 'ready'
      ? initialState.data.preference.sonarRemindersEnabled === true
      : true
  );
  const [isSavingPref, setIsSavingPref] = React.useState(false);
  const [prefSaveError, setPrefSaveError] = React.useState<string | null>(null);
  const [isRetryingLoad, setIsRetryingLoad] = React.useState(false);
  const [isMarkingRead, setIsMarkingRead] = React.useState(false);
  const [isDismissingReminder, setIsDismissingReminder] = React.useState(false);
  const [reminderDismissedInSession, setReminderDismissedInSession] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  const toastTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = React.useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 6000);
  }, []);

  React.useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const shellUser =
    data?.user ??
    (initialState.kind === 'ready' ? initialState.data.user : initialState.sessionUser);
  const dashboardHref = DASHBOARD_ROUTES[shellUser.accountType].path;

  const selectedContent = React.useMemo(() => {
    if (!data || !selectedSlug) return null;
    return data.contents.find((item) => item.slug === selectedSlug) ?? null;
  }, [data, selectedSlug]);

  // Tandai dibaca secara otomatis ringan saat pengguna membuka materi tertentu dari rute detail / klik materi.
  const markContentRead = React.useCallback(
    async (content: SonarContentItem, showFeedbackToast: boolean) => {
      if (content.isRead) return;
      setIsMarkingRead(true);
      try {
        const result = await markSonarContentReadAction({
          contentId: content.id,
          reminderLogId:
            data?.activeReminder?.contentId === content.id
              ? data.activeReminder.reminderLogId
              : null,
          triggerContext:
            data?.activeReminder?.contentId === content.id
              ? data.activeReminder.triggerContext
              : 'PERIODIC_LITERACY',
        });

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setStatusScreen('session_expired');
            setStatusMessage(result.message);
          }
          return;
        }

        setData((prev) => {
          if (!prev) return prev;
          const nextContents = prev.contents.map((item) =>
            item.id === content.id
              ? { ...item, isRead: true, readAt: result.readAt }
              : item
          );
          const readCount = nextContents.filter((item) => item.isRead).length;
          return {
            ...prev,
            contents: nextContents,
            readCount,
            unreadCount: Math.max(0, nextContents.length - readCount),
          };
        });

        if (showFeedbackToast) {
          showToast(result.message);
        }
      } finally {
        setIsMarkingRead(false);
      }
    },
    [data?.activeReminder, showToast]
  );

  // Jika masuk langsung via /orca-sonar/[slug] pada materi valid yang belum dibaca, tandai dibaca sekali.
  const autoMarkedSlugRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (
      initialState.kind === 'ready' &&
      initialState.initialView === 'detail' &&
      selectedContent &&
      !selectedContent.isRead &&
      autoMarkedSlugRef.current !== selectedContent.slug
    ) {
      autoMarkedSlugRef.current = selectedContent.slug;
      void markContentRead(selectedContent, false);
    }
  }, [initialState, selectedContent, markContentRead]);

  const handleSelectContent = (content: SonarContentItem) => {
    setUnavailableRequested(false);
    setSelectedSlug(content.slug);
    setMobileView('detail');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', buildSonarDetailPath(content.slug));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (!content.isRead) {
      void markContentRead(content, false);
    }
  };

  const handleBackToList = () => {
    setUnavailableRequested(false);
    setMobileView('list');
    if (data && data.contents.length > 0 && !selectedSlug) {
      setSelectedSlug(data.contents[0].slug);
    }
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', ORCA_SONAR_PATH);
    }
  };

  const handleRetryWorkspace = async () => {
    setIsRetryingLoad(true);
    setStatusScreen('loading');
    try {
      const result = await reloadOrcaSonarWorkspaceAction(selectedSlug);
      if (result.ok) {
        setData(result.data);
        setSelectedSlug(result.data.selectedSlug);
        setUnavailableRequested(result.data.unavailableRequestedContent);
        setDraftRemindersEnabled(result.data.preference.sonarRemindersEnabled === true);
        setStatusScreen('none');
        setStatusMessage(undefined);
        return;
      }

      if (result.code === 'UNAUTHENTICATED') {
        setStatusScreen('session_expired');
        setStatusMessage(result.message);
        return;
      }
      if (result.code === 'ROLE_NOT_ALLOWED') {
        setStatusScreen('role_not_allowed');
        setStatusMessage(result.message);
        setStatusAction({
          href: result.actionHref ?? dashboardHref,
          label: result.actionLabel ?? 'Kembali ke Dashboard',
        });
        return;
      }
      if (result.code === 'INACTIVE_ACCOUNT') {
        setStatusScreen('inactive_account');
        setStatusMessage(result.message);
        setStatusAction({
          href: result.actionHref ?? '/profil',
          label: result.actionLabel ?? 'Lihat Profil Saya',
        });
        return;
      }

      setStatusScreen('load_failed');
      setStatusMessage(result.message);
    } catch {
      setStatusScreen('load_failed');
      setStatusMessage(C.loadErrorBanner);
    } finally {
      setIsRetryingLoad(false);
    }
  };

  const handleSavePreference = async () => {
    if (!data || isSavingPref || data.preference.status === 'unavailable') return;
    setIsSavingPref(true);
    setPrefSaveError(null);

    try {
      const result = await updateSonarReminderPreferenceAction({
        sonarRemindersEnabled: draftRemindersEnabled,
      });

      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          setStatusScreen('session_expired');
          setStatusMessage(result.message);
          return;
        }
        setPrefSaveError(result.message);
        return;
      }

      // Muat ulang workspace jika pengingat diaktifkan kembali agar aturan pemicu dievaluasi ulang.
      if (result.preference.sonarRemindersEnabled) {
        const refreshed = await reloadOrcaSonarWorkspaceAction(selectedSlug);
        if (refreshed.ok) {
          setData(refreshed.data);
          setDraftRemindersEnabled(refreshed.data.preference.sonarRemindersEnabled === true);
          setReminderDismissedInSession(false);
        } else {
          setData((prev) => (prev ? { ...prev, preference: result.preference } : prev));
        }
      } else {
        setData((prev) =>
          prev
            ? {
                ...prev,
                preference: result.preference,
                activeReminder: null,
              }
            : prev
        );
        setReminderDismissedInSession(false);
      }

      setMobileView('list');
      showToast(result.message);
      router.refresh();
    } catch {
      setPrefSaveError(C.preferenceSaveError);
    } finally {
      setIsSavingPref(false);
    }
  };

  const handleCancelPreference = () => {
    if (data) {
      setDraftRemindersEnabled(data.preference.sonarRemindersEnabled === true);
    }
    setPrefSaveError(null);
    setMobileView('list');
  };

  const handleDismissReminder = async (reminder: SonarBehavioralReminder) => {
    if (isDismissingReminder) return;
    setIsDismissingReminder(true);
    try {
      const result = await dismissSonarReminderAction({
        contentId: reminder.contentId,
        reminderLogId: reminder.reminderLogId,
        triggerContext: reminder.triggerContext,
      });

      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          setStatusScreen('session_expired');
          setStatusMessage(result.message);
          return;
        }
        showToast(result.message);
        return;
      }

      setReminderDismissedInSession(true);
      setData((prev) => (prev ? { ...prev, activeReminder: null } : prev));
      showToast(result.message);
    } finally {
      setIsDismissingReminder(false);
    }
  };

  const renderContent = () => {
    if (statusScreen === 'loading') {
      return <OrcaSonarLoadingSkeleton />;
    }

    if (statusScreen !== 'none') {
      return (
        <OrcaSonarStatusScreen
          kind={statusScreen}
          message={statusMessage}
          actionHref={statusAction?.href}
          actionLabel={statusAction?.label}
          isRetrying={isRetryingLoad}
          onRetry={handleRetryWorkspace}
        />
      );
    }

    if (!data) {
      return (
        <OrcaSonarStatusScreen
          kind="load_failed"
          message={C.loadErrorBanner}
          isRetrying={isRetryingLoad}
          onRetry={handleRetryWorkspace}
        />
      );
    }

    const isEmpty = data.contents.length === 0 && !unavailableRequested;
    const isPrefUnknown =
      data.preference.status === 'unavailable' ||
      data.preference.sonarRemindersEnabled === null;
    const isPrefOff =
      data.preference.status === 'known' &&
      data.preference.sonarRemindersEnabled === false;

    return (
      <>
        {/* Disclaimer edukatif (mo22: terlihat di list mobile & selalu di desktop) */}
        <div
          role="note"
          className={`mt-3 flex gap-3 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-body ${
            mobileView === 'list' ? '' : 'hidden lg:flex'
          }`}
        >
          <Info
            className="h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.disclaimerBanner}</p>
        </div>

        {/* Banner A7 (gagal mengambil preferensi) atau A3 (preferensi nonaktif) */}
        {isPrefUnknown && (
          <div
            role="alert"
            className="mt-3 flex gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-body"
          >
            <AlertTriangle
              className="h-5 w-5 shrink-0 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="flex-1">
              <p>{C.preferenceUnavailableBanner}</p>
              <button
                type="button"
                onClick={handleRetryWorkspace}
                className="mt-1 inline-flex min-h-[48px] items-center font-semibold text-orca-secondary underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                {C.retryButton}
              </button>
            </div>
          </div>
        )}

        {isPrefOff && (
          <div
            role="status"
            className="mt-3 flex gap-3 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-body"
          >
            <Info
              className="h-5 w-5 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{C.preferenceDisabledBanner}</p>
          </div>
        )}

        <div className="mt-4 space-y-4 lg:space-y-6">
          {/* Ringkasan preferensi khusus mobile daftar materi */}
          {mobileView === 'list' && (
            <OrcaSonarPreferenceSummaryMobile
              preference={data.preference}
              onOpenPrefs={() => {
                setDraftRemindersEnabled(data.preference.sonarRemindersEnabled === true);
                setPrefSaveError(null);
                setMobileView('prefs');
                if (typeof window !== 'undefined') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
            />
          )}

          {/* Kartu Preferensi Pengingat (mobile view prefs & desktop selalu tampil) */}
          <OrcaSonarPreferenceCard
            preference={data.preference}
            draftEnabled={draftRemindersEnabled}
            isSaving={isSavingPref}
            saveError={prefSaveError}
            onToggleDraft={() => setDraftRemindersEnabled((prev) => !prev)}
            onSave={handleSavePreference}
            onCancel={handleCancelPreference}
            onBackMobile={handleCancelPreference}
            className={mobileView === 'prefs' ? '' : 'hidden lg:block'}
          />

          {/* Grid Daftar + Detail Materi */}
          <div
            className={`grid items-start gap-4 lg:gap-6 ${
              isEmpty ? 'lg:grid-cols-1' : 'lg:grid-cols-[340px_1fr]'
            }`}
          >
            <section
              className={mobileView === 'list' ? '' : 'hidden lg:block'}
              aria-label="Materi edukasi"
            >
              <OrcaSonarContentList
                contents={data.contents}
                selectedSlug={unavailableRequested ? null : selectedSlug}
                dashboardHref={dashboardHref}
                onSelectContent={handleSelectContent}
              />
            </section>

            {!isEmpty && (
              <section
                className={mobileView === 'detail' ? '' : 'hidden lg:block'}
                aria-label="Detail materi edukasi"
              >
                <OrcaSonarContentDetail
                  content={selectedContent}
                  unavailableRequestedContent={unavailableRequested}
                  preference={data.preference}
                  activeReminder={data.activeReminder}
                  reminderDismissedInSession={reminderDismissedInSession}
                  isMarkingRead={isMarkingRead}
                  isDismissingReminder={isDismissingReminder}
                  onMarkRead={(content) => {
                    void markContentRead(content, true);
                  }}
                  onDismissReminder={handleDismissReminder}
                  onBackToList={handleBackToList}
                />
              </section>
            )}
          </div>
        </div>
      </>
    );
  };

  return (
    <OrcaSonarShell user={shellUser}>
      {/* Toast sukses AC-4 & interaksi baca/tutup */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-4 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 shadow-orca-modal"
        >
          <div className="flex items-center gap-3 rounded-orca-btn border border-orca-status-success bg-orca-status-success-bg p-4 text-sm font-medium text-orca-ink-heading">
            <CheckCircle2
              className="h-5 w-5 shrink-0 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <header>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="font-heading text-2xl font-bold leading-8 tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
              {C.pageTitle}
            </h1>
            <p className="mt-1 text-sm text-orca-ink-muted">{C.pageSubtitle}</p>
          </div>

          {data && data.contents.length > 0 && statusScreen === 'none' && (
            <p className="tabular-nums text-xs font-medium text-orca-ink-muted">
              Dibaca {data.readCount} dari {data.contents.length} materi
            </p>
          )}
        </div>
      </header>

      {renderContent()}
    </OrcaSonarShell>
  );
}
