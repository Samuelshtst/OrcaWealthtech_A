'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  ExternalLink,
  Info,
} from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import {
  ORCA_SONAR_COPY as C,
  SONAR_CATEGORY_META,
  SONAR_CONTENT_TYPE_LABELS,
} from '../constants/orca-sonar';
import type {
  SonarBehavioralReminder,
  SonarContentItem,
  SonarPreferenceState,
} from '../types/orca-sonar';
import { renderSonarSourceMeta } from './orca-sonar-content-list';

interface OrcaSonarContentDetailProps {
  content: SonarContentItem | null;
  unavailableRequestedContent: boolean;
  preference: SonarPreferenceState;
  activeReminder: SonarBehavioralReminder | null;
  reminderDismissedInSession: boolean;
  isMarkingRead: boolean;
  isDismissingReminder: boolean;
  onMarkRead: (content: SonarContentItem) => void;
  onDismissReminder: (reminder: SonarBehavioralReminder) => void;
  onBackToList: () => void;
}

/**
 * Panel Detail Materi + Kartu Pengingat Perilaku Netral PB-22 sesuai wf22 & mo22.
 * Menangani AC-1 (sumber/tanggal), A2 (tidak tersedia), AC-2 (pengingat netral),
 * AC-3/A4 (tutup pengingat tanpa blokir transaksi), dan A5 (materi tidak tersedia).
 */
export function OrcaSonarContentDetail({
  content,
  unavailableRequestedContent,
  preference,
  activeReminder,
  reminderDismissedInSession,
  isMarkingRead,
  isDismissingReminder,
  onMarkRead,
  onDismissReminder,
  onBackToList,
}: OrcaSonarContentDetailProps) {
  if (unavailableRequestedContent || !content) {
    return (
      <Card className="p-4 lg:p-6">
        <Button
          type="button"
          variant="secondary"
          onClick={onBackToList}
          leftIcon={<ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="mb-4 lg:hidden"
        >
          {C.backToListLabel}
        </Button>

        <div
          role="alert"
          className="flex gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-body"
        >
          <AlertTriangle
            className="h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.contentUnavailableBanner}</p>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={onBackToList}
          className="mt-4 w-full lg:w-auto"
        >
          {C.contentUnavailableCta}
        </Button>
      </Card>
    );
  }

  const categoryMeta = content.category ? SONAR_CATEGORY_META[content.category] : null;
  const canShowReminder =
    preference.status === 'known' &&
    preference.sonarRemindersEnabled === true &&
    activeReminder !== null &&
    activeReminder.status !== 'DISMISSED' &&
    !reminderDismissedInSession;

  const showDismissedInfo =
    preference.status === 'known' &&
    preference.sonarRemindersEnabled === true &&
    reminderDismissedInSession;

  return (
    <Card className="p-4 lg:p-6">
      <Button
        type="button"
        variant="secondary"
        onClick={onBackToList}
        leftIcon={<ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
        className="mb-4 lg:hidden"
      >
        {C.backToListLabel}
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={categoryMeta?.badgeVariant ?? 'muted'} size="sm">
            {categoryMeta?.label ?? SONAR_CONTENT_TYPE_LABELS[content.contentType]}
          </Badge>
          <Badge variant="muted" size="sm">
            {SONAR_CONTENT_TYPE_LABELS[content.contentType]}
          </Badge>
        </div>

        {content.isRead ? (
          <span className="inline-flex items-center gap-1.5 rounded-orca-pill border border-orca-status-success/30 bg-orca-status-success-bg px-3 py-1 text-xs font-semibold text-orca-status-success">
            <CheckCircle2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            {C.readBadgeLabel}
          </span>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="default"
            isLoading={isMarkingRead}
            loadingText="Menandai..."
            onClick={() => onMarkRead(content)}
            leftIcon={<CheckCircle2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />}
            className="text-sm"
          >
            {C.markReadButton}
          </Button>
        )}
      </div>

      <h2 className="mt-3 font-heading text-xl font-bold leading-7 text-orca-ink-heading lg:text-2xl">
        {content.title}
      </h2>
      <p className="mt-1 text-xs text-orca-ink-muted">{renderSonarSourceMeta(content)}</p>

      <div className="mt-5 space-y-3.5 text-sm leading-6 text-orca-ink-body">
        {content.bodyParagraphs.map((paragraph, index) => (
          <p key={`${content.id}-p-${index}`}>{paragraph}</p>
        ))}
      </div>

      {content.relatedProduct && (
        <div className="mt-5 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-muted p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-orca-ink-muted">
            Referensi Informasi Produk (Edukasi)
          </p>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-orca-ink-heading">{content.relatedProduct.name}</p>
              <p className="text-xs text-orca-ink-muted">
                Tautan ini bersifat informatif untuk membaca prospektus dan risiko produk, bukan
                rekomendasi transaksi.
              </p>
            </div>
            <Link
              href={`/produk/${content.relatedProduct.slug}`}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-sm font-semibold text-orca-primary transition-colors hover:bg-orca-surface-canvas focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              <span>Lihat Info Produk</span>
              <ExternalLink className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* Kartu Pengingat Perilaku Netral (AC-2, AC-3, A4) */}
      {canShowReminder && activeReminder && (
        <div className="mt-5 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm">
          <div className="flex gap-3">
            <Bell
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-orca-ink-heading">{activeReminder.title}</p>
                <Badge variant="info" size="sm">
                  {activeReminder.badgeLabel}
                </Badge>
              </div>
              <p className="mt-1.5 text-orca-ink-body">{activeReminder.message}</p>
              <p className="mt-2 text-xs text-orca-ink-muted">
                {activeReminder.nonBlockingNote}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              isLoading={isDismissingReminder}
              loadingText="Menutup..."
              onClick={() => onDismissReminder(activeReminder)}
              className="w-full lg:w-auto"
            >
              {C.dismissReminderButton}
            </Button>
          </div>
        </div>
      )}

      {showDismissedInfo && (
        <div
          role="status"
          className="mt-5 flex gap-3 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-body"
        >
          <Info
            className="h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.reminderDismissedBanner}</p>
        </div>
      )}

      <p className="mt-5 border-t border-orca-border-subtle pt-4 text-xs text-orca-ink-muted">
        {C.detailFooterDisclaimer}
      </p>
    </Card>
  );
}
