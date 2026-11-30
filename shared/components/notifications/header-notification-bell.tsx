'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  getNotificationsAction,
  getUnreadNotificationCountAction,
  markAllNotificationsAsReadAction,
  markNotificationAsReadAction,
  openNotificationDetailAction,
} from '@/modules/notifications/actions/notification-action';
import {
  buildNotificationDetailPath,
  NOTIFICATION_CATEGORY_META,
  NOTIFICATIONS_PATH,
} from '@/modules/notifications/constants/notification';
import {
  NotificationBellPopover,
  type NotificationBellPreviewItem,
} from '@/shared/components/ui/notification-bell-popover';

export const NOTIFICATIONS_UPDATED_EVENT = 'orca:notifications-updated';

export function emitNotificationsUpdatedEvent(unreadCount?: number): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(NOTIFICATIONS_UPDATED_EVENT, {
      detail: { unreadCount },
    })
  );
}

export interface HeaderNotificationBellProps {
  /** Opsional: jumlah awal belum dibaca bila sudah dihitung dari server. */
  initialUnreadCount?: number;
  className?: string;
}

/**
 * Komponen siap pakai di header/navbar aplikasi untuk menampilkan ikon lonceng + badge unread
 * dan popover ringkas 5 notifikasi terbaru yang terhubung ke Server Actions PB-24.
 */
export function HeaderNotificationBell({
  initialUnreadCount = 0,
  className,
}: HeaderNotificationBellProps) {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = React.useState(initialUnreadCount);
  const [items, setItems] = React.useState<NotificationBellPreviewItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isMarkingAll, setIsMarkingAll] = React.useState(false);
  const [openingId, setOpeningId] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadUnreadCount = React.useCallback(async () => {
    const res = await getUnreadNotificationCountAction();
    if (res.ok) {
      setUnreadCount(res.unreadCount);
    }
  }, []);

  const loadPreviewList = React.useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const res = await getNotificationsAction({
      readFilter: 'all',
      category: 'ALL',
      limit: 5,
    });
    setIsLoading(false);

    if (!res.ok) {
      if (res.code === 'UNAUTHENTICATED') {
        setUnreadCount(0);
        setItems([]);
      }
      setErrorMessage(res.message);
      return;
    }

    setUnreadCount(res.data.unreadCount);
    setItems(
      res.data.items.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        relativeTimeLabel: item.relativeTimeLabel,
        categoryLabel: NOTIFICATION_CATEGORY_META[item.category].shortLabel,
        iconKey: item.iconKey,
        isRead: item.isRead,
      }))
    );
  }, []);

  React.useEffect(() => {
    void loadUnreadCount();
  }, [loadUnreadCount]);

  React.useEffect(() => {
    const handleUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<{ unreadCount?: number }>;
      if (typeof customEvent.detail?.unreadCount === 'number') {
        setUnreadCount(customEvent.detail.unreadCount);
      } else {
        void loadUnreadCount();
      }
    };

    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    return () => {
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    };
  }, [loadUnreadCount]);

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (open) {
        void loadPreviewList();
      }
    },
    [loadPreviewList]
  );

  const handleMarkOneRead = React.useCallback(async (notificationId: string) => {
    const res = await markNotificationAsReadAction({ notificationId });
    if (res.ok) {
      setUnreadCount(res.unreadCount);
      setItems((prev) =>
        prev.map((item) => (item.id === notificationId ? { ...item, isRead: true } : item))
      );
      emitNotificationsUpdatedEvent(res.unreadCount);
    }
  }, []);

  const handleMarkAllRead = React.useCallback(async () => {
    setIsMarkingAll(true);
    const res = await markAllNotificationsAsReadAction({ category: 'ALL' });
    setIsMarkingAll(false);
    if (res.ok) {
      setUnreadCount(res.unreadCount);
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      emitNotificationsUpdatedEvent(res.unreadCount);
    }
  }, []);

  const handleItemClick = React.useCallback(
    async (item: NotificationBellPreviewItem) => {
      setOpeningId(item.id);
      const res = await openNotificationDetailAction({ notificationId: item.id });
      setOpeningId(null);

      if (res.ok) {
        setUnreadCount(res.unreadCount);
        setItems((prev) =>
          prev.map((entry) => (entry.id === item.id ? { ...entry, isRead: true } : entry))
        );
        emitNotificationsUpdatedEvent(res.unreadCount);
        router.push(res.redirectPath);
        return;
      }

      if (res.code === 'UNAUTHENTICATED') {
        router.push('/login?reason=session_expired');
        return;
      }

      // Arahkan ke rute terverifikasi /notifikasi/[id] agar layar status A8/A9/A11 tampil konsisten
      router.push(buildNotificationDetailPath(item.id));
    },
    [router]
  );

  return (
    <NotificationBellPopover
      unreadCount={unreadCount}
      items={items}
      isLoading={isLoading}
      isMarkingAll={isMarkingAll}
      openingId={openingId}
      errorMessage={errorMessage}
      notificationsHref={NOTIFICATIONS_PATH}
      onOpenChange={handleOpenChange}
      onItemClick={handleItemClick}
      onMarkOneRead={handleMarkOneRead}
      onMarkAllRead={handleMarkAllRead}
      onRetry={() => void loadPreviewList()}
      className={className}
    />
  );
}
