'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Info,
  Radar,
} from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import {
  dismissSonarReminderAction,
  markSonarContentReadAction,
} from '../actions/orca-sonar-action';
import {
  buildSonarDetailPath,
  ORCA_SONAR_COPY as C,
  ORCA_SONAR_PATH,
  SONAR_CATEGORY_META,
  SONAR_CONTENT_TYPE_LABELS,
} from '../constants/orca-sonar';
import type {
  OrcaSonarDashboardSummary,
  SonarBehavioralReminder,
  SonarContentItem,
} from '../types/orca-sonar';
import { renderSonarSourceMeta } from './orca-sonar-content-list';

interface OrcaSonarDashboardCardProps {
  initialSummary: OrcaSonarDashboardSummary;
}

/**
 * Kartu Orca Sonar terintegrasi pada Dashboard Karyawan (PB-10 + PB-22).
 * Menampilkan pengingat perilaku netral kontekstual (dapat ditutup langsung via Server Action
 * tanpa memblokir transaksi), ringkasan 3 materi edukasi singkat beserta status baca,
 * serta tautan langsung menuju detail /orca-sonar/[slug] dan pusat /orca-sonar.
 */
export function OrcaSonarDashboardCard({
  initialSummary,
}: OrcaSonarDashboardCardProps) {
  const [summary, setSummary] = React.useState<OrcaSonarDashboardSummary>(initialSummary);
  const [reminderDismissedNote, setReminderDismissedNote] = React.useState(false);
  const [isDismissingReminder, setIsDismissingReminder] = React.useState(false);
  const [markingContentId, setMarkingContentId] = React.useState<string | null>(null);
  const [inlineFeedback, setInlineFeedback] = React.useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  React.useEffect(() => {
    setSummary(initialSummary);
  }, [initialSummary]);

  const handleDismissReminder = async (reminder: SonarBehavioralReminder) => {
    if (isDismissingReminder) return;
    setIsDismissingReminder(true);
    setInlineFeedback(null);

    try {
      const result = await dismissSonarReminderAction({
        contentId: reminder.contentId,
        reminderLogId: reminder.reminderLogId,
        triggerContext: reminder.triggerContext,
      });

      if (!result.ok) {
        setInlineFeedback({
          tone: 'error',
          message: result.message,
        });
        return;
      }

      setSummary((prev) => ({
        ...prev,
        activeReminder: null,
      }));
      setReminderDismissedNote(true);
      setInlineFeedback({
        tone: 'success',
        message: result.message,
      });
    } catch {
      setInlineFeedback({
        tone: 'error',
        message: 'Pengingat belum dapat ditutup saat ini. Silakan coba lagi.',
      });
    } finally {
      setIsDismissingReminder(false);
    }
  };

  const handleMarkContentRead = async (content: SonarContentItem) => {
    if (content.isRead || markingContentId !== null) return;
    setMarkingContentId(content.id);
    setInlineFeedback(null);

    try {
      const result = await markSonarContentReadAction({
        contentId: content.id,
        reminderLogId:
          summary.activeReminder?.contentId === content.id
            ? summary.activeReminder.reminderLogId
            : null,
        triggerContext:
          summary.activeReminder?.contentId === content.id
            ? summary.activeReminder.triggerContext
            : 'PERIODIC_LITERACY',
      });

      if (!result.ok) {
        setInlineFeedback({
          tone: 'error',
          message: result.message,
        });
        return;
      }

      setSummary((prev) => {
        const nextContents = prev.featuredContents.map((item) =>
          item.id === content.id
            ? { ...item, isRead: true, readAt: result.readAt }
            : item
        );
        const readDelta = prev.featuredContents.some(
          (item) => item.id === content.id && !item.isRead
        )
          ? 1
          : 0;
        return {
          ...prev,
          featuredContents: nextContents,
          readCount: prev.readCount + readDelta,
          unreadCount: Math.max(0, prev.unreadCount - readDelta),
        };
      });

      setInlineFeedback({
        tone: 'success',
        message: result.message,
      });
    } catch {
      setInlineFeedback({
        tone: 'error',
        message: 'Status baca belum tersimpan. Silakan coba lagi.',
      });
    } finally {
      setMarkingContentId(null);
    }
  };

  const showPreferenceOffNote =
    summary.preference.status === 'known' &&
    summary.preference.sonarRemindersEnabled === false;
  const showPreferenceUnknownNote = summary.preference.status === 'unavailable';

  return (
    <section aria-labelledby="dashboard-sonar-heading" className="mt-6">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-orca-btn bg-orca-surface-muted text-orca-secondary">
              <Radar className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="dashboard-sonar-heading"
                  className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
                >
                  {C.dashboardCardTitle}
                </h2>
                {summary.status === 'ready' && (
                  <Badge variant="info" size="sm" className="tabular-nums">
                    {summary.unreadCount > 0
                      ? `${summary.unreadCount} Belum Dibaca`
                      : `${summary.totalPublishedCount} Materi Dibaca`}
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-sm text-orca-ink-muted">
                {C.dashboardCardSubtitle}
              </p>
            </div>
          </div>

          <Link
            href={ORCA_SONAR_PATH}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            <span>{C.dashboardOpenAllCta}</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>

        {/* Status preferensi nonaktif (A3) / gagal dipastikan (A7) */}
        {showPreferenceOffNote && (
          <div className="mt-4 flex gap-2.5 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg px-4 py-3 text-xs text-orca-ink-body">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{C.preferenceDisabledBanner}</p>
          </div>
        )}

        {showPreferenceUnknownNote && (
          <div className="mt-4 flex gap-2.5 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg px-4 py-3 text-xs text-orca-ink-body">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{C.preferenceUnavailableBanner}</p>
          </div>
        )}

        {inlineFeedback && (
          <div
            role="status"
            className={`mt-4 flex items-center gap-2.5 rounded-orca-btn border px-4 py-3 text-xs font-medium ${
              inlineFeedback.tone === 'success'
                ? 'border-orca-status-success bg-orca-status-success-bg text-orca-ink-heading'
                : 'border-orca-status-error bg-orca-status-error-bg text-orca-ink-heading'
            }`}
          >
            {inlineFeedback.tone === 'success' ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-orca-status-success"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="h-4 w-4 shrink-0 text-orca-status-error"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <span>{inlineFeedback.message}</span>
          </div>
        )}

        {/* Pengingat perilaku netral kontekstual (AC-2, AC-3, A4) */}
        {summary.activeReminder && (
          <div className="mt-4 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm">
            <div className="flex gap-3">
              <Bell
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                strokeWidth={2}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-orca-ink-heading">
                    {summary.activeReminder.title}
                  </p>
                  <Badge variant="info" size="sm">
                    {summary.activeReminder.badgeLabel}
                  </Badge>
                </div>
                <p className="mt-1 text-orca-ink-body">{summary.activeReminder.message}</p>
                <p className="mt-1.5 text-xs text-orca-ink-muted">
                  {summary.activeReminder.nonBlockingNote}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Link
                href={buildSonarDetailPath(summary.activeReminder.contentSlug)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                <span>{C.readActionButton}</span>
                <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </Link>
              <Button
                type="button"
                variant="secondary"
                isLoading={isDismissingReminder}
                loadingText="Menutup..."
                onClick={() => handleDismissReminder(summary.activeReminder!)}
                className="text-sm"
              >
                {C.dismissReminderButton}
              </Button>
            </div>
          </div>
        )}

        {reminderDismissedNote && !summary.activeReminder && (
          <div className="mt-4 flex gap-2.5 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-muted px-4 py-3 text-xs text-orca-ink-body">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-orca-secondary"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{C.reminderDismissedBanner}</p>
          </div>
        )}

        {/* Konten materi edukasi singkat */}
        {summary.status === 'unavailable' ? (
          <div className="mt-4 flex gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-body">
            <AlertTriangle
              className="h-5 w-5 shrink-0 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{summary.errorMessage ?? C.loadErrorBanner}</p>
          </div>
        ) : summary.status === 'empty' || summary.featuredContents.length === 0 ? (
          <div className="mt-4 flex flex-col items-center gap-2 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-muted/60 px-4 py-6 text-center">
            <BookOpen
              className="h-8 w-8 text-orca-secondary"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="font-heading text-base font-semibold text-orca-ink-heading">
              {C.emptyTitle}
            </p>
            <p className="text-xs text-orca-ink-muted">{C.emptyDescription}</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {summary.featuredContents.map((item) => {
              const categoryMeta = item.category ? SONAR_CATEGORY_META[item.category] : null;
              const isMarkingThis = markingContentId === item.id;

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={categoryMeta?.badgeVariant ?? 'muted'} size="sm">
                        {categoryMeta?.label ?? SONAR_CONTENT_TYPE_LABELS[item.contentType]}
                      </Badge>
                      {item.isRead ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orca-status-success">
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          {C.readBadgeLabel}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-orca-status-info">
                          {C.unreadBadgeLabel}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-heading text-base font-semibold leading-snug text-orca-ink-heading">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-orca-ink-muted">
                      {renderSonarSourceMeta(item)}
                    </p>
                    {item.summary && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-orca-ink-body">
                        {item.summary}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-col gap-2">
                    <Link
                      href={buildSonarDetailPath(item.slug)}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-3 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-secondary hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                    >
                      <span>{C.readActionButton}</span>
                      <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    </Link>

                    {!item.isRead && (
                      <Button
                        type="button"
                        variant="ghost"
                        isLoading={isMarkingThis}
                        loadingText="Menandai..."
                        onClick={() => handleMarkContentRead(item)}
                        className="w-full text-xs text-orca-secondary"
                      >
                        {C.markReadButton}
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <p className="mt-4 border-t border-orca-border-subtle pt-3 text-xs text-orca-ink-muted">
          {C.disclaimerBanner}
        </p>
      </Card>
    </section>
  );
}
