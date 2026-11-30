'use client';

import * as React from 'react';
import Link from 'next/link';
import { Lock, ShieldCheck } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { BodyDefault, Heading2 } from '@/shared/components/ui/typography';
import { DASHBOARD_ROUTES } from '../constants/login';
import { LOGIN_PATH } from '../constants/register';
import { SECURITY_COPY as M } from '../constants/security';
import type { AccountType } from '../types/register';

interface SecurityStatusScreenProps {
  kind: 'session_expired' | 'forbidden';
  accountType?: AccountType;
  message?: string;
  onBackToOwnActivity?: () => void;
}

/**
 * Layar status penuh AF-01 (Sesi Berakhir) dan AF-02 (Akses Dibatasi)
 * sesuai wf25 & mo25.
 */
export function SecurityStatusScreen({
  kind,
  accountType,
  message,
  onBackToOwnActivity,
}: SecurityStatusScreenProps) {
  const isSessionExpired = kind === 'session_expired';
  const Icon = isSessionExpired ? Lock : ShieldCheck;
  const title = isSessionExpired ? M.sessionExpiredTitle : M.forbiddenTitle;
  const description =
    message ?? (isSessionExpired ? M.sessionExpiredMessage : M.forbiddenMessage);
  const dashboardHref = accountType ? DASHBOARD_ROUTES[accountType].path : '/';

  return (
    <Card className="mx-auto max-w-[520px] py-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orca-status-error-bg">
        <Icon className="h-6 w-6 text-orca-status-error" strokeWidth={2} aria-hidden="true" />
      </div>
      <Heading2 className="mt-4">{title}</Heading2>
      <BodyDefault className="mt-2 mb-6">{description}</BodyDefault>

      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
        {isSessionExpired ? (
          <Link
            href={`${LOGIN_PATH}?reason=session_expired`}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40 sm:w-auto"
          >
            {M.sessionExpiredAction}
          </Link>
        ) : (
          <>
            {onBackToOwnActivity && (
              <Button
                type="button"
                variant="primary"
                onClick={onBackToOwnActivity}
                className="w-full sm:w-auto"
              >
                Kembali ke Aktivitas Saya
              </Button>
            )}
            <Link
              href={dashboardHref}
              className={`inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn px-5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/40 sm:w-auto ${
                onBackToOwnActivity
                  ? 'border-[1.5px] border-orca-border bg-white text-orca-primary hover:bg-orca-surface-muted'
                  : 'bg-orca-primary text-white hover:bg-orca-primary-hover'
              }`}
            >
              {M.forbiddenAction}
            </Link>
          </>
        )}
      </div>
    </Card>
  );
}
