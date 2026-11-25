'use client';

import * as React from 'react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { Card } from '@/shared/components/ui/card';
import { RDPU_COPY as C, RDPU_RISK_EDUCATION } from '../constants/rdpu-catalog';

/**
 * Bagian Edukasi Profil Risiko RDPU & Pemisahan Peran Platform (PB-15).
 * Disajikan secara faktual & netral tanpa rekomendasi beli/jual (AC-4).
 */
export function RdpuRiskEducationSection() {
  return (
    <section aria-labelledby="rdpu-education-heading" className="mt-8 space-y-4">
      <Card className="space-y-5">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orca-status-info-bg text-orca-secondary">
            <BookOpen className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <h2
              id="rdpu-education-heading"
              className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
            >
              {RDPU_RISK_EDUCATION.heading}
            </h2>
            <p className="mt-1 text-sm leading-6 text-orca-ink-body">
              {RDPU_RISK_EDUCATION.intro}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {RDPU_RISK_EDUCATION.riskPoints.map((point) => (
            <div
              key={point.id}
              className="rounded-xl border border-orca-border-subtle bg-orca-surface-canvas p-4"
            >
              <h3 className="font-heading text-sm font-semibold text-orca-ink-heading">
                {point.title}
              </h3>
              <p className="mt-1 text-xs leading-5 text-orca-ink-body">{point.summary}</p>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-orca-border-subtle bg-orca-surface-muted/60 p-4">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-secondary"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="space-y-1 text-xs leading-5 text-orca-ink-body">
            <p className="font-semibold text-orca-ink-heading">
              {RDPU_RISK_EDUCATION.roleSeparationTitle}
            </p>
            <p>{RDPU_RISK_EDUCATION.roleSeparationBody}</p>
            <p className="pt-1 font-medium text-orca-status-info">{C.boundaryNotice}</p>
          </div>
        </div>
      </Card>
    </section>
  );
}
