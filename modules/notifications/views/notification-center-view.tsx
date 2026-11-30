'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Info } from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import { emitNotificationsUpdatedEvent } from '@/shared/components/notifications/header-notification-bell';
import {
  getNotificationsAction,
  markAllNotificationsAsReadAction,
  markNotificationAsReadAction,
  openNotificationDetailAction,
  updateNotificationPreferenceAction,
} from '../actions/notification-action';
import {
  buildNotificationDetailPath,
  NOTIFICATION_COPY as C,
} from '../constants/notification';
import type {
  NotificationCategory,
  NotificationCenterInitialState,
  NotificationItem,
  NotificationPreferenceState,
  NotificationReadFilter,
} from '../types/notification';
import { NotificationListCard } from '../components/notification-list-card';
import { NotificationPreferenceCard } from '../components/notification-preference-card';
import { NotificationShell } from '../components/notification-shell';
import {
  NotificationExternalFailureBanner,
  NotificationLoadErrorCard,
  NotificationStatusPageCard,
} from '../components/notification-status-screen';

interface NotificationCenterViewProps {
  initialState: NotificationCenterInitialState;
}

export function NotificationCenterView({ initialState }: NotificationCenterViewProps) {
  const router = useRouter();

  const initialData = initialState.kind === 'ready' ? initialState.data : null;

  const [items, setItems] = React.useState<NotificationItem[]>(initialData?.items ?? []);
  const [unreadCount, setUnreadCount] = React.useState<number>(initialData?.unreadCount ?? 0);
  const [categoryCounts, setCategoryCounts] = React.useState<Record<NotificationCategory, number>>(
    initialData?.categoryCounts ?? {
      ALL: 0,
      INVITATION: 0,
      INSTRUCTION: 0,
      TRANSACTION: 0,
      SECURITY: 0,
      PROGRAM_OTHER: 0,
    }
  );
  const [activeReadFilter, setActiveReadFilter] = React.useState<NotificationReadFilter>(
    initialData?.activeReadFilter ?? 'all'
  );
  const [activeCategory, setActiveCategory] = React.useState<NotificationCategory>(
    initialData?.activeCategory ?? 'ALL'
  );
  const [preference, setPreference] = React.useState<NotificationPreferenceState>(
    initialData?.preference ?? {
      nonEssentialInAppEnabled: true,
      nonEssentialEmailEnabled: false,
      nonEssentialPushEnabled: false,
      updatedAtIso: null,
    }
  );
  const [hasExternalFailure, setHasExternalFailure] = React.useState<boolean>(
    initialData?.hasExternalDeliveryFailure ?? false
  );

  const [isLoadingList, setIsLoadingList] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(
    initialState.kind === 'load_failed' ? initialState.message : null
  );
  const [isMarkingAll, setIsMarkingAll] = React.useState(false);
  const [markingReadId, setMarkingReadId] = React.useState<string | null>(null);
  const [openingDetailId, setOpeningDetailId] = React.useState<string | null>(null);

  const [isSavingPref, setIsSavingPref] = React.useState(false);
  const [prefError, setPrefError] = React.useState<string | null>(null);
  const [lastAttemptedPref, setLastAttemptedPref] = React.useState<boolean | null>(null);

  const [toast, setToast] = React.useState<{
    tone: 'success' | 'info';
    message: string;
  } | null>(null);

  const toastTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = React.useCallback((tone: 'success' | 'info', message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ tone, message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  React.useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const fetchList = React.useCallback(
    async (readFilter: NotificationReadFilter, category: NotificationCategory) => {
      setIsLoadingList(true);
      setLoadError(null);

      const res = await getNotificationsAction({
        readFilter,
        category,
        limit: 50,
      });

      setIsLoadingList(false);

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          router.push(`${LOGIN_PATH}?reason=session_expired`);
          return;
        }
        setLoadError(res.message);
        return;
      }

      setItems(res.data.items);
      setUnreadCount(res.data.unreadCount);
      setCategoryCounts(res.data.categoryCounts);
      setHasExternalFailure(res.data.hasExternalDeliveryFailure);
      emitNotificationsUpdatedEvent(res.data.unreadCount);
    },
    [router]
  );

  // Layar penuh A1: sesi berakhir
  if (initialState.kind === 'session_expired') {
    return (
      <div className="min-h-screen bg-orca-surface-canvas px-4 py-12">
        <NotificationStatusPageCard
          kind="session_expired"
          message={initialState.message}
        />
      </div>
    );
  }

  const sessionUser =
    initialState.kind === 'ready'
      ? initialState.data.sessionUser
      : initialState.sessionUser;
  const dashboardHref = DASHBOARD_ROUTES[sessionUser.accountType].path;

  const handleChangeReadFilter = (nextFilter: NotificationReadFilter) => {
    if (nextFilter === activeReadFilter && !loadError) return;
    setActiveReadFilter(nextFilter);
    void fetchList(nextFilter, activeCategory);
  };

  const handleChangeCategory = (nextCategory: NotificationCategory) => {
    if (nextCategory === activeCategory && !loadError) return;
    setActiveCategory(nextCategory);
    void fetchList(activeReadFilter, nextCategory);
  };

  const handleResetFilters = () => {
    setActiveReadFilter('all');
    setActiveCategory('ALL');
    void fetchList('all', 'ALL');
  };

  const handleMarkOneRead = async (notificationId: string) => {
    setMarkingReadId(notificationId);
    const res = await markNotificationAsReadAction({ notificationId });
    setMarkingReadId(null);

    if (!res.ok) {
      if (res.code === 'UNAUTHENTICATED') {
        router.push(`${LOGIN_PATH}?reason=session_expired`);
        return;
      }
      showToast('info', res.message);
      return;
    }

    setUnreadCount(res.unreadCount);
    emitNotificationsUpdatedEvent(res.unreadCount);
    setItems((prev) => {
      if (activeReadFilter === 'unread') {
        return prev.filter((item) => item.id !== notificationId);
      }
      return prev.map((item) =>
        item.id === notificationId
          ? { ...item, isRead: true, readAtIso: res.readAtIso }
          : item
      );
    });

    if (activeReadFilter === 'unread') {
      void fetchList(activeReadFilter, activeCategory);
    }
  };

  const handleMarkAllRead = async () => {
    setIsMarkingAll(true);
    const res = await markAllNotificationsAsReadAction({ category: activeCategory });
    setIsMarkingAll(false);

    if (!res.ok) {
      if (res.code === 'UNAUTHENTICATED') {
        router.push(`${LOGIN_PATH}?reason=session_expired`);
        return;
      }
      showToast('info', res.message);
      return;
    }

    setUnreadCount(res.unreadCount);
    emitNotificationsUpdatedEvent(res.unreadCount);
    showToast('success', 'Notifikasi telah ditandai sudah dibaca.');
    void fetchList(activeReadFilter, activeCategory);
  };

  const handleOpenDetail = async (item: NotificationItem) => {
    setOpeningDetailId(item.id);
    const res = await openNotificationDetailAction({ notificationId: item.id });

    if (res.ok) {
      setUnreadCount(res.unreadCount);
      emitNotificationsUpdatedEvent(res.unreadCount);
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, isRead: true } : entry
        )
      );
      router.push(res.redirectPath);
      return;
    }

    setOpeningDetailId(null);

    if (res.code === 'UNAUTHENTICATED') {
      router.push(`${LOGIN_PATH}?reason=session_expired`);
      return;
    }

    if (
      res.code === 'NOT_OWNER' ||
      res.code === 'ACCESS_DENIED' ||
      res.code === 'DETAIL_UNAVAILABLE'
    ) {
      router.push(buildNotificationDetailPath(item.id));
      return;
    }

    showToast('info', res.message);
  };

  const handleTogglePreference = async (nextEnabled: boolean) => {
    setLastAttemptedPref(nextEnabled);
    setIsSavingPref(true);
    setPrefError(null);

    const res = await updateNotificationPreferenceAction({
      nonEssentialInAppEnabled: nextEnabled,
    });

    setIsSavingPref(false);

    if (!res.ok) {
      if (res.code === 'UNAUTHENTICATED') {
        router.push(`${LOGIN_PATH}?reason=session_expired`);
        return;
      }
      setPrefError(res.message);
      return;
    }

    setPreference(res.preference);
    if (res.preference.nonEssentialInAppEnabled) {
      showToast('success', C.preferenceSavedToast);
    } else {
      showToast('info', C.preferenceDisabledNote);
    }
  };

  const handleRetryPreference = () => {
    const target = lastAttemptedPref ?? !preference.nonEssentialInAppEnabled;
    void handleTogglePreference(target);
  };

  return (
    <NotificationShell user={sessionUser} unreadCount={unreadCount}>
      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 top-20 z-[60] flex w-[calc(100%-32px)] max-w-md -translate-x-1/2 items-start gap-3 rounded-orca-card border-2 p-4 text-sm shadow-orca-modal ${
            toast.tone === 'success'
              ? 'border-orca-status-success bg-orca-status-success-bg text-orca-ink-heading'
              : 'border-orca-status-info bg-orca-status-info-bg text-orca-ink-heading'
          }`}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
          ) : (
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
          )}
          <p className="font-medium">{toast.message}</p>
        </div>
      )}

      {/* Header Halaman */}
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px]">
          {C.pageTitle}
        </h1>
        <p className="mt-1 text-sm text-orca-ink-body lg:hidden">{C.pageSubtitle}</p>
        <p className="mt-1 hidden text-sm text-orca-ink-body lg:block">
          {C.pageSubtitleDesktop}
        </p>
      </div>

      {/* Banner A6: Kanal eksternal gagal */}
      {hasExternalFailure && (
        <div className="mt-5">
          <NotificationExternalFailureBanner />
        </div>
      )}

      {initialState.kind === 'load_failed' && items.length === 0 && loadError ? (
        <div className="mt-6">
          <NotificationLoadErrorCard
            message={loadError}
            isRetrying={isLoadingList}
            onRetry={() => void fetchList(activeReadFilter, activeCategory)}
          />
        </div>
      ) : (
        <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_320px]">
          <NotificationListCard
            items={items}
            unreadCount={unreadCount}
            categoryCounts={categoryCounts}
            activeReadFilter={activeReadFilter}
            activeCategory={activeCategory}
            dashboardHref={dashboardHref}
            isLoadingList={isLoadingList}
            isMarkingAll={isMarkingAll}
            markingReadId={markingReadId}
            openingDetailId={openingDetailId}
            loadError={loadError}
            onChangeReadFilter={handleChangeReadFilter}
            onChangeCategory={handleChangeCategory}
            onMarkOneRead={handleMarkOneRead}
            onMarkAllRead={handleMarkAllRead}
            onOpenDetail={handleOpenDetail}
            onRetryLoad={() => void fetchList(activeReadFilter, activeCategory)}
            onResetFilters={handleResetFilters}
          />

          <aside className="order-first lg:order-none">
            <NotificationPreferenceCard
              preference={preference}
              isSaving={isSavingPref}
              errorMessage={prefError}
              onToggleNonEssential={(next) => void handleTogglePreference(next)}
              onRetrySave={handleRetryPreference}
            />
          </aside>
        </div>
      )}
    </NotificationShell>
  );
}
