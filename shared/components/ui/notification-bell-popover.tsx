'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Bell,
  Building2,
  CalendarClock,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  Radar,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';

export type NotificationBellIconKey =
  | 'bell'
  | 'users'
  | 'calendar-clock'
  | 'receipt'
  | 'shield-alert'
  | 'clock'
  | 'radar'
  | 'building';

export interface NotificationBellPreviewItem {
  id: string;
  title: string;
  body: string;
  relativeTimeLabel: string;
  categoryLabel: string;
  iconKey: NotificationBellIconKey;
  isRead: boolean;
}

export interface NotificationBellPopoverProps {
  unreadCount: number;
  items: NotificationBellPreviewItem[];
  isLoading?: boolean;
  isMarkingAll?: boolean;
  openingId?: string | null;
  errorMessage?: string | null;
  notificationsHref?: string;
  onOpenChange?: (open: boolean) => void;
  onItemClick?: (item: NotificationBellPreviewItem) => void;
  onMarkOneRead?: (notificationId: string) => void;
  onMarkAllRead?: () => void;
  onRetry?: () => void;
  className?: string;
}

function renderItemIcon(iconKey: NotificationBellIconKey) {
  const iconClass = 'h-5 w-5 shrink-0 text-orca-secondary';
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

/**
 * Komponen UI reusable ikon lonceng + popover ringkas untuk header/navbar aplikasi Orca Wealthtech.
 * Memenuhi target sentuh minimum 48px, angka unread `.tabular-nums`, dan aksesibilitas keyboard (Esc / klik luar).
 */
export function NotificationBellPopover({
  unreadCount,
  items,
  isLoading = false,
  isMarkingAll = false,
  openingId = null,
  errorMessage = null,
  notificationsHref = '/notifikasi',
  onOpenChange,
  onItemClick,
  onMarkOneRead,
  onMarkAllRead,
  onRetry,
  className,
}: NotificationBellPopoverProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const setOpenState = React.useCallback(
    (next: boolean) => {
      setIsOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange]
  );

  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenState(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenState(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, setOpenState]);

  const badgeText = unreadCount > 99 ? '99+' : String(Math.max(0, unreadCount));

  return (
    <div ref={containerRef} className={cn('relative inline-flex', className)}>
      <button
        type="button"
        onClick={() => setOpenState(!isOpen)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={
          unreadCount > 0
            ? `Pusat Pemberitahuan, ${unreadCount} notifikasi belum dibaca`
            : 'Pusat Pemberitahuan, tidak ada notifikasi belum dibaca'
        }
        className="relative inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-orca-btn border-2 border-orca-border-subtle bg-white text-orca-ink-heading transition-colors hover:border-orca-secondary hover:bg-orca-surface-canvas focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
      >
        <Bell className="h-5 w-5 text-orca-primary" strokeWidth={2} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="tabular-nums absolute -right-1 -top-1 inline-flex min-h-[20px] min-w-[20px] items-center justify-center rounded-orca-pill border-2 border-white bg-orca-status-error px-1 text-[11px] font-bold leading-none text-white"
          >
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Ringkasan Pusat Pemberitahuan"
          className="absolute right-0 top-full z-50 mt-2 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-orca-card border-2 border-orca-border-subtle bg-white shadow-orca-modal"
        >
          {/* Header Popover */}
          <div className="flex items-center justify-between gap-2 border-b border-orca-border-subtle px-4 py-3">
            <div className="min-w-0">
              <p className="font-heading text-sm font-bold text-orca-ink-heading">
                Notifikasi
              </p>
              <p className="tabular-nums text-xs text-orca-ink-muted">
                {unreadCount > 0
                  ? `${unreadCount} belum dibaca`
                  : 'Semua notifikasi sudah Anda baca'}
              </p>
            </div>
            {unreadCount > 0 && onMarkAllRead && (
              <button
                type="button"
                disabled={isMarkingAll}
                onClick={onMarkAllRead}
                className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-orca-input px-2.5 text-xs font-semibold text-orca-secondary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isMarkingAll ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <CheckCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                )}
                <span>Tandai semua</span>
              </button>
            )}
          </div>

          {/* Daftar Ringkas */}
          <div className="max-h-[360px] overflow-y-auto p-2">
            {isLoading ? (
              <div className="space-y-2 p-2" aria-live="polite">
                <p className="text-xs text-orca-ink-muted">Memuat notifikasi...</p>
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-16 animate-pulse rounded-xl bg-orca-border-subtle"
                  />
                ))}
              </div>
            ) : errorMessage ? (
              <div className="space-y-3 rounded-xl border border-orca-status-error/40 bg-orca-status-error-bg p-4 text-center">
                <p className="text-xs font-medium text-orca-ink-heading">{errorMessage}</p>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-orca-btn border-2 border-orca-border bg-white px-4 text-xs font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Coba Lagi</span>
                  </button>
                )}
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orca-status-info-bg text-orca-status-info">
                  <Bell className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </div>
                <p className="mt-3 font-heading text-sm font-semibold text-orca-ink-heading">
                  Belum ada notifikasi
                </p>
                <p className="mt-1 text-xs text-orca-ink-muted">
                  Pembaruan penting akun Anda akan muncul di sini.
                </p>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {items.map((item) => {
                  const isItemBusy = openingId === item.id;
                  return (
                    <li
                      key={item.id}
                      className={cn(
                        'rounded-xl border transition-colors',
                        item.isRead
                          ? 'border-transparent bg-white hover:border-orca-border-subtle hover:bg-orca-surface-canvas'
                          : 'border-orca-accent/40 bg-orca-status-info-bg/40 hover:border-orca-secondary'
                      )}
                    >
                      <div className="flex items-start gap-1">
                        <button
                          type="button"
                          disabled={Boolean(openingId)}
                          onClick={() => {
                            onItemClick?.(item);
                            setOpenState(false);
                          }}
                          className="flex min-h-[48px] min-w-0 flex-1 items-start gap-3 rounded-xl p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent disabled:opacity-70"
                        >
                          <span
                            className={cn(
                              'mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full',
                              item.isRead
                                ? 'border-2 border-orca-border bg-transparent'
                                : 'bg-orca-accent'
                            )}
                            aria-hidden="true"
                          />
                          <span className="mt-0.5 shrink-0">{renderItemIcon(item.iconKey)}</span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={cn(
                                'block truncate text-sm text-orca-ink-heading',
                                !item.isRead && 'font-semibold'
                              )}
                            >
                              {item.title}
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-xs text-orca-ink-body">
                              {item.body}
                            </span>
                            <span className="mt-1 flex items-center gap-2 text-[11px] text-orca-ink-muted">
                              {isItemBusy ? (
                                <span className="inline-flex items-center gap-1 font-medium text-orca-secondary">
                                  <Loader2
                                    className="h-3.5 w-3.5 animate-spin"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                  Membuka detail...
                                </span>
                              ) : (
                                <>
                                  <span>{item.relativeTimeLabel}</span>
                                  <span aria-hidden="true">•</span>
                                  <span>{item.categoryLabel}</span>
                                </>
                              )}
                            </span>
                          </span>
                        </button>

                        {!item.isRead && onMarkOneRead && (
                          <button
                            type="button"
                            onClick={() => onMarkOneRead(item.id)}
                            aria-label={`Tandai dibaca: ${item.title}`}
                            title="Tandai dibaca"
                            className="mr-1 mt-1 inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-lg text-orca-ink-muted transition-colors hover:bg-orca-surface-muted hover:text-orca-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
                          >
                            <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer Popover */}
          <div className="border-t border-orca-border-subtle bg-orca-surface-canvas px-3 py-2">
            <Link
              href={notificationsHref}
              onClick={() => setOpenState(false)}
              className="flex min-h-[48px] w-full items-center justify-center rounded-orca-btn text-sm font-semibold text-orca-secondary transition-colors hover:bg-white hover:text-orca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
            >
              Lihat Semua Notifikasi
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
