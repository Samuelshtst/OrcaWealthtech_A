'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck,
  Landmark,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import { INVESTMENT_ORDER_COPY as C } from '../constants/investment-order';
import type { OrderPrerequisiteItem } from '../types/investment-order';

interface InvestmentOrderPrerequisitesProps {
  items: OrderPrerequisiteItem[];
  blockingMessage: string | null;
}

function PrereqIcon({ itemKey }: { itemKey: OrderPrerequisiteItem['key'] }) {
  switch (itemKey) {
    case 'kyc':
      return <ShieldCheck className="h-6 w-6 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />;
    case 'investor_account':
      return <Landmark className="h-6 w-6 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />;
    default:
      return <FileCheck className="h-6 w-6 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />;
  }
}

/**
 * Kartu gerbang prasyarat PB-29 (A1 KYC, A2 Akun Investor, A3 Persetujuan Investasi)
 * sesuai wf29 G & mo29 vReq.
 */
export function InvestmentOrderPrerequisites({
  items,
  blockingMessage,
}: InvestmentOrderPrerequisitesProps) {
  return (
    <div className="space-y-4">
      {blockingMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{blockingMessage}</p>
        </div>
      )}

      <Card className="p-5 lg:p-8">
        <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
          {C.prereqHeading}
        </h2>
        <p className="mt-1 text-sm text-orca-ink-body">{C.prereqIntro}</p>

        <ul className="mt-5 grid gap-3">
          {items.map((item) => (
            <li
              key={item.key}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-orca-btn border p-4 ${
                item.isFulfilled
                  ? 'border-orca-border-subtle bg-white'
                  : 'border-orca-status-warning bg-orca-status-warning-bg/70'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <PrereqIcon itemKey={item.key} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-orca-ink-heading">{item.label}</p>
                  <p className="mt-0.5 text-xs leading-5 text-orca-ink-body">
                    {item.description}
                  </p>
                </div>
              </div>

              {item.isFulfilled ? (
                <Badge variant="success" className="gap-1 normal-case tracking-normal">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>{item.statusLabel}</span>
                </Badge>
              ) : (
                <Link
                  href={item.actionHref}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
                >
                  {item.actionLabel}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
