'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { InvestmentShell } from '@/modules/investment/components/investment-shell';
import { buildInvestmentOrderDetailPath } from '@/modules/investment/constants/investment-order';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { formatRupiah } from '@/shared/lib/format';
import { BankAccountForm } from '../components/bank-account-form';
import type {
  BankAccountWorkspaceInitialState,
  UserBankAccountSummary,
} from '../types/bank-account';

interface BankAccountViewProps {
  initialState: BankAccountWorkspaceInitialState;
}

/**
 * Tampilan PB-30 (/pembayaran-rekening):
 * Pengelolaan Metode Pembayaran Pesanan & Rekening Bank Utama Pencairan.
 */
export function BankAccountView({ initialState }: BankAccountViewProps) {
  const readyData = initialState.kind === 'ready' ? initialState.data : null;

  const [primaryAccount, setPrimaryAccount] = React.useState<UserBankAccountSummary | null>(
    readyData?.primaryAccount ?? null
  );
  const [accounts, setAccounts] = React.useState<UserBankAccountSummary[]>(
    readyData?.accounts ?? []
  );
  const [isReplacing, setIsReplacing] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  if (initialState.kind === 'role_not_allowed') {
    const dashboardHref = DASHBOARD_ROUTES[initialState.sessionUser.accountType].path;
    return (
      <InvestmentShell user={initialState.sessionUser} activeNav="pembayaran-rekening">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <ShieldAlert
              className="h-12 w-12 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-2xl font-bold text-orca-ink-heading">
              Fitur Khusus Akun Investor
            </h1>
            <p className="max-w-md text-sm text-orca-ink-body">{initialState.message}</p>
            <Link
              href={dashboardHref}
              className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[200px]"
            >
              Kembali ke Dashboard
            </Link>
          </div>
        </Card>
      </InvestmentShell>
    );
  }

  if (initialState.kind === 'load_failed' || !readyData) {
    const fallbackUser =
      initialState.kind === 'load_failed'
        ? initialState.sessionUser
        : initialState.data.sessionUser;
    return (
      <InvestmentShell user={fallbackUser} activeNav="pembayaran-rekening">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <AlertCircle
              className="h-12 w-12 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-xl font-bold text-orca-ink-heading">
              Data Belum Dapat Dimuat
            </h1>
            <p className="text-sm text-orca-ink-body">
              {initialState.kind === 'load_failed'
                ? initialState.message
                : 'Terjadi kendala saat memuat data rekening bank.'}
            </p>
            <Button
              type="button"
              variant="primary"
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
              onClick={() => window.location.reload()}
              className="mt-2"
            >
              Coba Lagi
            </Button>
          </div>
        </Card>
      </InvestmentShell>
    );
  }

  const handleRegisterSuccess = (newAccount: UserBankAccountSummary, message: string) => {
    if (newAccount.isPrimary && newAccount.status === 'ACTIVE') {
      setPrimaryAccount(newAccount);
    }
    setAccounts((prev) => [newAccount, ...prev.filter((a) => a.id !== newAccount.id)]);
    setIsReplacing(false);
    setToastMessage(message);
  };

  return (
    <InvestmentShell user={readyData.sessionUser} activeNav="pembayaran-rekening">
      <div className="mx-auto max-w-[820px] space-y-6">
        <div>
          <p className="text-xs font-medium text-orca-ink-muted">
            Pembayaran & Pencairan <span className="mx-1">/</span>{' '}
            <span className="font-semibold text-orca-ink-heading">Rekening Bank Utama</span>
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
            Pembayaran & Rekening Bank Utama
          </h1>
          <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-orca-status-info">
            <FlaskConical className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>Mode simulasi: Orca tidak menampung dana investasi secara langsung.</span>
          </p>
        </div>

        {toastMessage && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-orca-btn border border-orca-status-success bg-orca-status-success-bg p-4 text-sm text-orca-ink-heading"
          >
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{toastMessage}</p>
          </div>
        )}

        {/* Konteks Handoff Pesanan PB-29 -> PB-31 */}
        {readyData.handoffOrder && (
          <Card className="border-orca-status-info bg-orca-status-info-bg/50 p-5 lg:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-orca-status-info">
                  Instruksi Pembayaran Pesanan
                </p>
                <h2 className="mt-1 font-heading text-lg font-bold text-orca-ink-heading">
                  {readyData.handoffOrder.referenceCode} · {readyData.handoffOrder.productName}
                </h2>
                <p className="mt-1 text-sm text-orca-ink-body tabular-nums">
                  Nominal pembayaran:{' '}
                  <strong className="font-semibold text-orca-ink-heading">
                    {formatRupiah(readyData.handoffOrder.orderAmountIdr)}
                  </strong>
                  {readyData.handoffOrder.preferredPaymentChannelName
                    ? ` melalui ${readyData.handoffOrder.preferredPaymentChannelName}`
                    : ''}
                </p>
              </div>
              <Link
                href={buildInvestmentOrderDetailPath(readyData.handoffOrder.id)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                <span>Buka Detail & Simulasi Settlement</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </Card>
        )}

        {/* Kartu Rekening Bank Utama Aktif */}
        {primaryAccount && !isReplacing ? (
          <Card className="p-5 lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
                <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                  Rekening Bank Utama Terdaftar
                </h2>
              </div>
              <Badge variant="success" className="gap-1.5 normal-case tracking-normal">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span>Terverifikasi & Aktif</span>
              </Badge>
            </div>

            <dl className="mt-4 divide-y divide-orca-border-subtle rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas px-4 text-sm">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-orca-ink-muted">Nama bank</dt>
                <dd className="text-right font-semibold text-orca-ink-heading">
                  {primaryAccount.bankName}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-orca-ink-muted">Nomor rekening</dt>
                <dd className="text-right font-mono font-semibold text-orca-ink-heading tabular-nums">
                  {primaryAccount.accountNumberMasked}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-orca-ink-muted">Nama pemilik</dt>
                <dd className="text-right font-medium text-orca-ink-heading">
                  {primaryAccount.verifiedHolderName ?? primaryAccount.accountHolderName}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-orca-ink-muted">
                Hanya satu rekening utama aktif yang digunakan sebagai tujuan pencairan investasi.
              </p>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsReplacing(true)}
              >
                Ganti Rekening Utama
              </Button>
            </div>
          </Card>
        ) : (
          <BankAccountForm
            defaultHolderName={readyData.sessionUser.fullName}
            isReplacing={isReplacing}
            onSuccess={handleRegisterSuccess}
            onCancelReplace={primaryAccount ? () => setIsReplacing(false) : undefined}
          />
        )}

        {/* Riwayat Rekening Nonaktif / Menunggu */}
        {accounts.filter((a) => a.id !== primaryAccount?.id).length > 0 && (
          <Card className="p-5 lg:p-6">
            <h3 className="font-heading text-base font-semibold text-orca-ink-heading">
              Riwayat Pengajuan Rekening
            </h3>
            <ul className="mt-3 divide-y divide-orca-border-subtle text-sm">
              {accounts
                .filter((a) => a.id !== primaryAccount?.id)
                .map((acc) => (
                  <li key={acc.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-medium text-orca-ink-heading">
                        {acc.bankName} ·{' '}
                        <span className="font-mono tabular-nums">{acc.accountNumberMasked}</span>
                      </p>
                      <p className="text-xs text-orca-ink-muted">{acc.accountHolderName}</p>
                    </div>
                    <Badge
                      variant={acc.status === 'PENDING_VERIFICATION' ? 'warning' : 'muted'}
                      size="sm"
                      className="normal-case tracking-normal"
                    >
                      {acc.status === 'PENDING_VERIFICATION'
                        ? 'Menunggu Verifikasi'
                        : acc.status === 'REPLACED'
                          ? 'Digantikan'
                          : acc.status}
                    </Badge>
                  </li>
                ))}
            </ul>
          </Card>
        )}
      </div>
    </InvestmentShell>
  );
}
