'use client';

import * as React from 'react';
import {
  Bell,
  Building2,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronRight,
  Clock,
  Loader2,
  Radar,
  Receipt,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/lib/utils';
import {
  NOTIFICATION_CATEGORY_META,
  NOTIFICATION_CATEGORY_ORDER,
  NOTIFICATION_COPY as C,
} from '../constants/notification';
import type {
  NotificationCategory,
  NotificationIconKey,
  NotificationItem,
  NotificationReadFilter,
} from '../types/notification';
import {
  NotificationEmptyStateCard,
  NotificationListSkeleton,
  NotificationLoadErrorCard,
} from './notification-status-screen';

interface NotificationListCardProps {
  items: NotificationItem[];
  unreadCount: number;
  categoryCounts: Record<NotificationCategory, number>;
  activeReadFilter: NotificationReadFilter;
  activeCategory: NotificationCategory;
  dashboardHref: string;
  isLoadingList: boolean;
  isMarkingAll: boolean;
  markingReadId: string | null;
  openingDetailId: string | null;
  loadError: string | null;
  onChangeReadFilter: (filter: NotificationReadFilter) => void;
  onChangeCategory: (category: NotificationCategory) => void;
  onMarkOneRead: (notificationId: string) => void;
  onMarkAllRead: () => void;
  onOpenDetail: (item: NotificationItem) => void;
  onRetryLoad: () => void;
  onResetFilters: () => void;
}

function renderNotificationIcon(iconKey: NotificationIconKey) {
  const iconClass = 'h-6 w-6 shrink-0 text-orca-secondary';
  switch (iconKey) {
    case 'users':
      return <Users className={iconClass} strokeWidth={2} aria-hidden="true" />;
    case 'calendar-clock':
      return <CalendarClock className={iconClass} strokeWidth={2} aria-hidden="true" />;
    case 'receipt':
      return <Receipt className={iconClass} strokeWidth={2} aria-hidden="true" />;
    case 'shield-alert':
      return <ShieldAlert className={iconClass} strokeWidth={2} aria-hidden="true" />;
    case 'clock':
      return <Clock className={iconClass} strokeWidth={2} aria-hidden="true" />;
    case 'radar':
      return <Radar className={iconClass} strokeWidth={2} aria-hidden="true" />;
    case 'building':
      return <Building2 className={iconClass} strokeWidth={2} aria-hidden="true" />;
    default:
      return <Bell className={iconClass} strokeWidth={2} aria-hidden="true" />;
  }
}

export function NotificationListCard({
  items,
  unreadCount,
  categoryCounts,
  activeReadFilter,
  activeCategory,
  dashboardHref,
  isLoadingList,
  isMarkingAll,
  markingReadId,
  openingDetailId,
  loadError,
  onChangeReadFilter,
  onChangeCategory,
  onMarkOneRead,
  onMarkAllRead,
  onOpenDetail,
  onRetryLoad,
  onResetFilters,
}: NotificationListCardProps) {
  const hasAnyUnreadInCurrentView =
    activeCategory === 'ALL'
      ? unreadCount > 0
      : items.some((item) => !item.isRead);

  return (
    <div className="space-y-4">
      {/* Baris Tab Semua / Belum Dibaca + Aksi Tandai Semua Dibaca */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter status baca notifikasi"
          className="grid w-full grid-cols-2 gap-1 rounded-orca-input bg-orca-surface-muted p-1 sm:max-w-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeReadFilter === 'all'}
            onClick={() => onChangeReadFilter('all')}
            className={cn(
              'min-h-[48px] rounded-orca-input border-2 px-3 text-sm font-semibold transition-colors focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25',
              activeReadFilter === 'all'
                ? 'border-orca-accent bg-white text-orca-primary shadow-sm'
                : 'border-transparent text-orca-ink-body hover:text-orca-primary'
            )}
          >
            {C.tabAll}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeReadFilter === 'unread'}
            onClick={() => onChangeReadFilter('unread')}
            className={cn(
              'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-input border-2 px-3 text-sm font-semibold transition-colors focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25',
              activeReadFilter === 'unread'
                ? 'border-orca-accent bg-white text-orca-primary shadow-sm'
                : 'border-transparent text-orca-ink-body hover:text-orca-primary'
            )}
          >
            <span>{C.tabUnread}</span>
            {unreadCount > 0 && (
              <span className="tabular-nums rounded-orca-pill bg-orca-primary px-2 py-0.5 text-[11px] font-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        {hasAnyUnreadInCurrentView && (
          <Button
            type="button"
            variant="secondary"
            isLoading={isMarkingAll}
            loadingText={C.markAllReadLoading}
            leftIcon={<CheckCheck className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
            onClick={onMarkAllRead}
            className="text-sm"
          >
            {C.markAllReadLabel}
          </Button>
        )}
      </div>

      {/* Filter Kategori */}
      <div
        role="group"
        aria-label="Filter kategori notifikasi"
        className="flex flex-wrap gap-2"
      >
        {NOTIFICATION_CATEGORY_ORDER.map((categoryKey) => {
          const meta = NOTIFICATION_CATEGORY_META[categoryKey];
          const isSelected = activeCategory === categoryKey;
          const count = categoryCounts[categoryKey] ?? 0;

          return (
            <button
              key={categoryKey}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChangeCategory(categoryKey)}
              className={cn(
                'inline-flex min-h-[48px] items-center gap-2 rounded-orca-btn border-2 px-3.5 text-sm font-semibold transition-colors focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25',
                isSelected
                  ? 'border-orca-accent bg-orca-primary text-white'
                  : 'border-orca-border-subtle bg-white text-orca-ink-body hover:border-orca-secondary hover:text-orca-primary'
              )}
            >
              <span>{meta.shortLabel}</span>
              <span
                className={cn(
                  'tabular-nums rounded-orca-pill px-2 py-0.5 text-xs font-semibold',
                  isSelected
                    ? 'bg-white/15 text-white'
                    : 'bg-orca-surface-muted text-orca-ink-muted'
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Konten Daftar Notifikasi */}
      {isLoadingList ? (
        <NotificationListSkeleton />
      ) : loadError ? (
        <NotificationLoadErrorCard
          message={loadError}
          isRetrying={isLoadingList}
          onRetry={onRetryLoad}
        />
      ) : items.length === 0 ? (
        <NotificationEmptyStateCard
          variant={
            activeCategory !== 'ALL'
              ? 'category'
              : activeReadFilter === 'unread'
                ? 'unread'
                : 'all'
          }
          dashboardHref={dashboardHref}
          onShowAll={onResetFilters}
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isOpeningThis = openingDetailId === item.id;
            const isAnyOpening = Boolean(openingDetailId);
            const isMarkingThis = markingReadId === item.id;

            return (
              <div
                key={item.id}
                className={cn(
                  'rounded-orca-card border-2 bg-white shadow-orca-card transition-colors',
                  item.isRead
                    ? 'border-orca-border-subtle hover:border-orca-secondary'
                    : 'border-orca-accent/70 hover:border-orca-secondary',
                  isAnyOpening && 'opacity-75'
                )}
              >
                <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start">
                  <button
                    type="button"
                    disabled={isAnyOpening}
                    onClick={() => onOpenDetail(item)}
                    className="flex min-h-[48px] min-w-0 flex-1 items-start gap-3 rounded-orca-input text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-wait"
                  >
                    {/* Indikator status dibaca ● / ○ */}
                    <span
                      className={cn(
                        'mt-2 h-2.5 w-2.5 shrink-0 rounded-full',
                        item.isRead
                          ? 'border-2 border-orca-border bg-transparent'
                          : 'bg-orca-accent'
                      )}
                    >
                      <span className="sr-only">
                        {item.isRead ? 'Sudah dibaca' : 'Belum dibaca'}
                      </span>
                    </span>

                    <span className="mt-0.5 shrink-0">
                      {renderNotificationIcon(item.iconKey)}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'text-base text-orca-ink-heading',
                            !item.isRead && 'font-semibold'
                          )}
                        >
                          {item.title}
                        </span>
                        <Badge variant="muted" size="sm">
                          {NOTIFICATION_CATEGORY_META[item.category].shortLabel}
                        </Badge>
                        {item.classification === 'ESSENTIAL' && (
                          <Badge variant="info" size="sm">
                            Penting
                          </Badge>
                        )}
                      </span>

                      <span className="mt-1 block text-sm text-orca-ink-body">
                        {item.body}
                      </span>

                      <span className="mt-2 flex flex-wrap items-center gap-2 text-xs text-orca-ink-muted">
                        {isOpeningThis ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-orca-secondary">
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            {C.openingDetailLabel}
                          </span>
                        ) : (
                          <>
                            <span>{item.relativeTimeLabel}</span>
                            <span aria-hidden="true">•</span>
                            <span className="inline-flex items-center gap-0.5 font-semibold text-orca-secondary">
                              <span>{C.openDetailLabel}</span>
                              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                            </span>
                          </>
                        )}
                      </span>
                    </span>
                  </button>

                  {!item.isRead && (
                    <div className="flex shrink-0 items-center justify-end sm:self-center">
                      <button
                        type="button"
                        disabled={isMarkingThis || isAnyOpening}
                        onClick={() => onMarkOneRead(item.id)}
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-orca-btn border-2 border-orca-border-subtle bg-orca-surface-canvas px-3 text-xs font-semibold text-orca-primary transition-colors hover:border-orca-secondary hover:bg-white focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isMarkingThis ? (
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        ) : (
                          <Check className="h-4 w-4 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
                        )}
                        <span>{C.markOneReadLabel}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <p className="pt-1 text-xs text-orca-ink-muted">{C.readStatusLegend}</p>
        </div>
      )}
    </div>
  );
}
