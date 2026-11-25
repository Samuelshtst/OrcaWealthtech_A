'use client';

import * as React from 'react';
import { Clock, FileCheck2, History } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import {
  formatContributionDisplay,
  PROGRAM_CONSENT_COPY as C,
  PROGRAM_CONSENT_FREQUENCY_SHORT_LABELS,
  PROGRAM_CONSENT_STATUS_META,
} from '../constants/program-consent';
import { formatWibDateTime } from '../constants/rdpu-catalog';
import type {
  ProgramConsentAuditItem,
  ProgramConsentRecord,
} from '../types/program-consent';

interface ProgramConsentHistoryListProps {
  history: ProgramConsentRecord[];
  auditTrail: ProgramConsentAuditItem[];
}

/**
 * Daftar Riwayat Persetujuan & Jejak Audit PB-16.
 * Menampilkan catatan kronologis setiap persetujuan baru, pembaruan (superseded), dan pencabutan.
 */
export function ProgramConsentHistoryList({
  history,
  auditTrail,
}: ProgramConsentHistoryListProps) {
  return (
    <section aria-labelledby="consent-history-heading" className="mt-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
          <h2
            id="consent-history-heading"
            className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
          >
            {C.historyHeading}
          </h2>
        </div>
        <span className="text-xs font-medium text-orca-ink-muted tabular-nums">
          {history.length} catatan persetujuan
        </span>
      </div>

      {history.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm text-orca-ink-muted">{C.historyEmptyText}</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {history.map((item) => {
            const statusMeta = PROGRAM_CONSENT_STATUS_META[item.status];
            const contributionText = formatContributionDisplay(
              item.contributionType,
              item.contributionAmountIdr,
              item.contributionPercentageBps
            );

            return (
              <li key={item.id}>
                <Card className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={statusMeta.tone} size="sm">
                          {statusMeta.label}
                        </Badge>
                        <span className="text-xs font-semibold text-orca-ink-muted tabular-nums">
                          Ketentuan v{item.termsVersion}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-heading text-base font-semibold text-orca-ink-heading">
                        {item.productName}
                      </h3>
                      <p className="mt-0.5 text-sm font-semibold text-orca-secondary tabular-nums">
                        {contributionText} •{' '}
                        {PROGRAM_CONSENT_FREQUENCY_SHORT_LABELS[item.frequency]}
                      </p>
                    </div>

                    <div className="text-left text-xs text-orca-ink-muted tabular-nums sm:text-right">
                      <p className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>Disetujui: {formatWibDateTime(item.consentedAt)}</span>
                      </p>
                      {item.revokedAt && (
                        <p className="mt-0.5 text-orca-status-error">
                          Dicabut: {formatWibDateTime(item.revokedAt)}
                        </p>
                      )}
                      <p className="mt-1 font-mono text-[11px] text-orca-ink-muted">
                        ID: {item.id.slice(0, 12)}…
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-orca-border-subtle pt-2.5 text-xs text-orca-ink-muted">
                    <span>
                      Pemroses: {item.payrollProcessorName} &amp; {item.investmentProcessorName}
                    </span>
                    {item.revokeReason && (
                      <span className="text-orca-status-error">
                        Alasan: {item.revokeReason}
                      </span>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {auditTrail.length > 0 && (
        <Card className="p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <FileCheck2
              className="h-4 w-4 text-orca-secondary"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h3 className="font-heading text-sm font-semibold text-orca-ink-heading">
              Log Aktivitas Audit Persetujuan
            </h3>
          </div>
          <ul className="mt-3 divide-y divide-orca-border-subtle">
            {auditTrail.slice(0, 10).map((log) => (
              <li
                key={log.id}
                className="flex flex-col justify-between gap-1 py-2 text-xs sm:flex-row sm:items-center"
              >
                <span className="text-orca-ink-body">{log.summary}</span>
                <span className="shrink-0 text-orca-ink-muted tabular-nums">
                  {formatWibDateTime(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
