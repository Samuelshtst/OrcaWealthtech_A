'use client';

import * as React from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2, ChevronRight } from 'lucide-react';
import { Badge, Button, Card } from '@/shared/components/ui';
import {
  formatSonarDate,
  ORCA_SONAR_COPY as C,
  SONAR_CATEGORY_META,
  SONAR_CONTENT_TYPE_LABELS,
} from '../constants/orca-sonar';
import type { SonarContentItem } from '../types/orca-sonar';

interface OrcaSonarContentListProps {
  contents: SonarContentItem[];
  selectedSlug: string | null;
  dashboardHref: string;
  onSelectContent: (content: SonarContentItem) => void;
}

export function renderSonarSourceMeta(content: Pick<SonarContentItem, 'sourceName' | 'publishedAt'>) {
  const formattedDate = formatSonarDate(content.publishedAt);
  const hasSource = Boolean(content.sourceName?.trim());

  if (!hasSource && !formattedDate) {
    return (
      <>
        Sumber: <span className="italic text-orca-ink-muted">{C.sourceUnavailableLabel}</span>
      </>
    );
  }

  return (
    <>
      Sumber:{' '}
      {hasSource ? (
        content.sourceName
      ) : (
        <span className="italic text-orca-ink-muted">{C.sourceUnavailableLabel}</span>
      )}
      {formattedDate ? (
        <> · {formattedDate}</>
      ) : (
        <>
          {' '}
          · Tanggal:{' '}
          <span className="italic text-orca-ink-muted">{C.sourceUnavailableLabel}</span>
        </>
      )}
    </>
  );
}

/**
 * Daftar kartu materi edukasi & Empty State A1 sesuai wf22 & mo22.
 */
export function OrcaSonarContentList({
  contents,
  selectedSlug,
  dashboardHref,
  onSelectContent,
}: OrcaSonarContentListProps) {
  if (contents.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <BookOpen
          className="h-12 w-12 text-orca-secondary"
          strokeWidth={2}
          aria-hidden="true"
        />
        <h2 className="font-heading text-2xl font-bold text-orca-ink-heading">
          {C.emptyTitle}
        </h2>
        <p className="max-w-sm text-sm text-orca-ink-body">{C.emptyDescription}</p>
        <Link
          href={dashboardHref}
          className="mt-2 inline-flex min-h-[48px] w-full max-w-[320px] items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
        >
          {C.emptyBackCta}
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-3" aria-label="Daftar materi edukasi Orca Sonar">
      {contents.map((item) => {
        const isSelected = item.slug === selectedSlug;
        const categoryMeta = item.category ? SONAR_CATEGORY_META[item.category] : null;

        return (
          <Card
            key={item.id}
            isSelected={isSelected}
            className="p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant={categoryMeta?.badgeVariant ?? 'muted'} size="sm">
                {categoryMeta?.label ?? SONAR_CONTENT_TYPE_LABELS[item.contentType]}
              </Badge>
              {item.isRead ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-orca-status-success">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  {C.readBadgeLabel}
                </span>
              ) : (
                <Badge variant="info" size="sm">
                  {C.unreadBadgeLabel}
                </Badge>
              )}
            </div>

            <h3 className="mt-2 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
              {item.title}
            </h3>
            <p className="mt-1 text-xs text-orca-ink-muted">
              {renderSonarSourceMeta(item)}
            </p>
            {item.summary && (
              <p className="mt-2 line-clamp-2 text-sm text-orca-ink-body">{item.summary}</p>
            )}

            <Button
              type="button"
              variant="secondary"
              onClick={() => onSelectContent(item)}
              rightIcon={<ChevronRight className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
              className="mt-3 w-full"
            >
              {C.readActionButton}
            </Button>
          </Card>
        );
      })}
    </div>
  );
}
