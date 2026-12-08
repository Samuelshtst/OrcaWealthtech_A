'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  CreditCard,
  FlaskConical,
  Info,
  Landmark,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Star,
  Trash2,
} from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { InvestmentShell } from '@/modules/investment/components/investment-shell';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Modal } from '@/shared/components/ui/modal';
import {
  deleteBankAccountAction,
  setPrimaryBankAccountAction,
  simulateBankAccountVerificationAction,
} from '../actions/bank-account-action';
import {
  BANK_STATUS_META,
  BANK_VERIFICATION_STATUS_LABELS,
  PB30_COPY as C,
} from '../constants/bank-account';
import { BankAccountForm } from '../components/bank-account-form';
import { PaymentMethodPanel } from '../components/payment-method-panel';
import type {
  BankAccountHandoffOrder,
  BankAccountWorkspaceInitialState,
  UserBankAccountSummary,
} from '../types/bank-account';

interface BankAccountViewProps {
  initialState: BankAccountWorkspaceInitialState;
}

/**
 * Tampilan lengkap PB-30 (/pembayaran-rekening) sesuai wf30:
 * - Tab Pembayaran: pilihan kanal aktif (VA/QRIS/E-Wallet), instruksi pembayaran, cek status.
 * - Tab Rekening Utama: rekening utama aktif, CRUD rekening bank dengan validasi nama KYC,
 *   penetapan rekening utama atomik, dan proteksi snapshot pencairan berjalan.
 */
export function BankAccountView({ initialState }: BankAccountViewProps) {
  const readyData = initialState.kind === 'ready' ? initialState.data : null;

  const [activeTab, setActiveTab] = React.useState<'payment' | 'bank'>(
    readyData?.initialTab ?? 'payment'
  );
  const [primaryAccount, setPrimaryAccount] = React.useState<UserBankAccountSummary | null>(
    readyData?.primaryAccount ?? null
  );
  const [accounts, setAccounts] = React.useState<UserBankAccountSummary[]>(
    readyData?.accounts ?? []
  );
  const [orders, setOrders] = React.useState<BankAccountHandoffOrder[]>(
    readyData?.payableOrders ?? []
  );
  const [handoffOrder, setHandoffOrder] = React.useState<BankAccountHandoffOrder | null>(
    readyData?.handoffOrder ?? null
  );

  const [formMode, setFormMode] = React.useState<'closed' | 'create' | 'replace' | 'edit'>(() =>
    readyData && !readyData.primaryAccount ? 'create' : 'closed'
  );
  const [editingAccount, setEditingAccount] = React.useState<UserBankAccountSummary | null>(null);
  const [isReplaceModalOpen, setIsReplaceModalOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<UserBankAccountSummary | null>(null);

  const [busyAccountId, setBusyAccountId] = React.useState<string | null>(null);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const [snapshotNotice, setSnapshotNotice] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 6500);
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
                : 'Terjadi kendala saat memuat data pembayaran dan rekening bank.'}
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

  const handleOrderUpdated = (updated: BankAccountHandoffOrder, notice: string) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === updated.id);
      return exists ? prev.map((o) => (o.id === updated.id ? updated : o)) : [updated, ...prev];
    });
    if (handoffOrder?.id === updated.id) {
      setHandoffOrder(updated);
    }
    setToastMessage(notice);
  };

  const handleBankFormSuccess = (payload: {
    accounts: UserBankAccountSummary[];
    primaryAccount: UserBankAccountSummary | null;
    message: string;
    activeRedemptionNotice: string | null;
  }) => {
    setAccounts(payload.accounts);
    setPrimaryAccount(payload.primaryAccount);
    setFormMode('closed');
    setEditingAccount(null);
    setActionError(null);
    setToastMessage(payload.message);
    if (payload.activeRedemptionNotice) {
      setSnapshotNotice(payload.activeRedemptionNotice);
    }
  };

  const handleSetPrimary = async (accountId: string) => {
    setActionError(null);
    setBusyAccountId(accountId);
    try {
      const res = await setPrimaryBankAccountAction({ accountId });
      if (!res.ok) {
        setActionError(res.message);
        return;
      }
      setAccounts(res.accounts);
      setPrimaryAccount(res.primaryAccount);
      setToastMessage(res.message);
      if (res.activeRedemptionNotice) {
        setSnapshotNotice(res.activeRedemptionNotice);
      }
    } catch {
      setActionError('Penggantian rekening belum berhasil. Rekening utama lama Anda tetap aktif.');
    } finally {
      setBusyAccountId(null);
    }
  };

  const handleSimulateVerify = async (accountId: string) => {
    setActionError(null);
    setBusyAccountId(accountId);
    try {
      const res = await simulateBankAccountVerificationAction({
        accountId,
        outcome: 'VERIFIED',
        activateAsPrimary: !primaryAccount,
      });
      if (!res.ok) {
        setActionError(res.message);
        return;
      }
      setAccounts(res.accounts);
      setPrimaryAccount(res.primaryAccount);
      setToastMessage(res.message);
    } catch {
      setActionError('Simulasi verifikasi rekening belum dapat diproses saat ini.');
    } finally {
      setBusyAccountId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError(null);
    setBusyAccountId(deleteTarget.id);
    try {
      const res = await deleteBankAccountAction({ accountId: deleteTarget.id });
      if (!res.ok) {
        setActionError(res.message);
        return;
      }
      setAccounts(res.accounts);
      setPrimaryAccount(res.primaryAccount);
      setToastMessage(res.message);
      setDeleteTarget(null);
    } catch {
      setActionError('Penghapusan rekening belum dapat diproses saat ini.');
    } finally {
      setBusyAccountId(null);
    }
  };

  const secondaryAccounts = accounts.filter((a) => a.id !== primaryAccount?.id);

  return (
    <InvestmentShell user={readyData.sessionUser} activeNav="pembayaran-rekening">
      <div className="mx-auto max-w-[920px] space-y-5">
        {/* Header Halaman */}
        <div>
          <p className="text-xs font-medium text-orca-ink-muted">
            Pembayaran & Pencairan <span className="mx-1">/</span>{' '}
            <span className="font-semibold text-orca-ink-heading">{C.pageTitle}</span>
          </p>
          <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
        </div>

        {/* Banner Mode Simulasi */}
        <div
          role="status"
          className="flex items-start gap-3 rounded-orca-btn border border-orca-status-info/40 bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
        >
          <FlaskConical
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{C.simulationBanner}</p>
        </div>

        {/* Tab Pembayaran vs Rekening Utama (wf30) */}
        <div
          role="tablist"
          aria-label="Navigasi pembayaran dan rekening bank"
          className="grid grid-cols-2 gap-1 rounded-orca-btn bg-orca-surface-muted p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'payment'}
            onClick={() => setActiveTab('payment')}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-lg border-b-[3px] px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
              activeTab === 'payment'
                ? 'border-orca-accent bg-white text-orca-ink-heading shadow-sm'
                : 'border-transparent text-orca-ink-muted hover:text-orca-ink-heading'
            }`}
          >
            <CreditCard className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>{C.tabPayment}</span>
            {orders.filter((o) => o.orderStatus === 'PENDING_PAYMENT').length > 0 && (
              <Badge variant="warning" size="sm" className="tabular-nums">
                {orders.filter((o) => o.orderStatus === 'PENDING_PAYMENT').length}
              </Badge>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bank'}
            onClick={() => setActiveTab('bank')}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-lg border-b-[3px] px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 ${
              activeTab === 'bank'
                ? 'border-orca-accent bg-white text-orca-ink-heading shadow-sm'
                : 'border-transparent text-orca-ink-muted hover:text-orca-ink-heading'
            }`}
          >
            <Landmark className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>{C.tabBank}</span>
          </button>
        </div>

        {/* Toast & Notifikasi */}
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

        {snapshotNotice && (
          <div
            role="note"
            className="flex items-start gap-3 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
          >
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{snapshotNotice}</p>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
          >
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{actionError}</p>
          </div>
        )}

        {/* TAB 1: PEMBAYARAN PEMBELIAN */}
        {activeTab === 'payment' && (
          <PaymentMethodPanel
            orders={orders}
            initialOrder={handoffOrder}
            channels={readyData.paymentChannels}
            onOrderUpdated={handleOrderUpdated}
          />
        )}

        {/* TAB 2: REKENING BANK UTAMA & CRUD */}
        {activeTab === 'bank' && (
          <div className="space-y-5">
            {readyData.activeRedemptionCount > 0 && (
              <div
                role="note"
                className="flex items-start gap-3 rounded-orca-btn border border-orca-status-info/40 bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
              >
                <Info
                  className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <p>
                  Terdapat{' '}
                  <strong className="tabular-nums">{readyData.activeRedemptionCount}</strong>{' '}
                  permintaan penjualan kembali yang sedang berjalan. {C.activeRedemptionSnapshotInfo}
                </p>
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
              {/* Kolom Kiri: Kartu Rekening Utama Aktif */}
              <Card className="p-5 lg:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2
                      className="h-5 w-5 text-orca-secondary"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                      Rekening Utama Aktif
                    </h2>
                  </div>
                  {primaryAccount ? (
                    <Badge variant="success" className="gap-1.5 normal-case tracking-normal">
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Aktif</span>
                    </Badge>
                  ) : (
                    <Badge variant="muted" className="normal-case tracking-normal">
                      Belum Tersedia
                    </Badge>
                  )}
                </div>

                {primaryAccount ? (
                  <>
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
                      <div className="flex justify-between gap-4 py-3">
                        <dt className="text-orca-ink-muted">Verifikasi</dt>
                        <dd className="text-right font-medium text-orca-status-success">
                          {BANK_VERIFICATION_STATUS_LABELS[primaryAccount.verificationStatus]}
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-3 text-xs text-orca-ink-muted">
                      Hanya satu rekening utama aktif yang digunakan sebagai tujuan pencairan
                      penjualan kembali (redemption).
                    </p>

                    <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setIsReplaceModalOpen(true)}
                        className="w-full sm:w-auto"
                      >
                        Ganti Rekening Utama
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        leftIcon={<Plus className="h-4 w-4" strokeWidth={2} />}
                        onClick={() => {
                          setEditingAccount(null);
                          setFormMode('create');
                        }}
                        className="w-full sm:w-auto"
                      >
                        Tambah Rekening
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="mt-4 space-y-4">
                    <p className="text-sm text-orca-ink-body">{C.noBankMessage}</p>
                    <Button
                      type="button"
                      variant="primary"
                      leftIcon={<Plus className="h-4 w-4" strokeWidth={2} />}
                      onClick={() => {
                        setEditingAccount(null);
                        setFormMode('create');
                      }}
                      className="w-full sm:w-auto"
                    >
                      Tambah Rekening Utama
                    </Button>
                  </div>
                )}
              </Card>

              {/* Kolom Kanan: Formulir Verifikasi / Tambah / Edit / Ganti Rekening */}
              {formMode !== 'closed' ? (
                <BankAccountForm
                  key={`${formMode}-${editingAccount?.id ?? 'new'}`}
                  defaultHolderName={readyData.sessionUser.fullName}
                  kycContext={readyData.kycContext}
                  isReplacing={formMode === 'replace'}
                  editingAccount={formMode === 'edit' ? editingAccount : null}
                  hasExistingPrimary={Boolean(primaryAccount)}
                  onSuccess={handleBankFormSuccess}
                  onCancel={
                    primaryAccount
                      ? () => {
                          setFormMode('closed');
                          setEditingAccount(null);
                        }
                      : undefined
                  }
                />
              ) : (
                <Card className="p-5 lg:p-6">
                  <h2 className="font-heading text-lg font-semibold text-orca-ink-heading">
                    Ketentuan Rekening Bank Utama
                  </h2>
                  <ul className="mt-3 space-y-2.5 text-sm text-orca-ink-body">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-success"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>
                        Nama pemilik rekening wajib sesuai identitas terverifikasi KYC Anda.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-success"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>
                        Setiap akun hanya memiliki satu rekening bank utama aktif pada satu waktu.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-success"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>
                        Penggantian rekening utama dicatat pada riwayat aktivitas akun (PB-25) dan
                        tidak mengubah tujuan pencairan redemption yang sedang berjalan.
                      </span>
                    </li>
                  </ul>
                </Card>
              )}
            </div>

            {/* Daftar Rekening Bank Lainnya (CRUD) */}
            {secondaryAccounts.length > 0 && (
              <Card className="p-5 lg:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-semibold text-orca-ink-heading">
                    Daftar Rekening Bank Tersimpan ({secondaryAccounts.length})
                  </h2>
                  <p className="text-xs text-orca-ink-muted">
                    Pilih rekening terverifikasi untuk dijadikan utama, ubah, atau hapus.
                  </p>
                </div>

                <ul className="mt-3 divide-y divide-orca-border-subtle">
                  {secondaryAccounts.map((acc) => {
                    const statusMeta = BANK_STATUS_META[acc.status];
                    const isVerifiedMatch =
                      acc.verificationStatus === 'VERIFIED' && acc.nameMatchStatus === 'MATCHED';
                    const isBusy = busyAccountId === acc.id;

                    return (
                      <li
                        key={acc.id}
                        className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-orca-ink-heading">{acc.bankName}</p>
                            <Badge
                              variant={statusMeta.badgeVariant}
                              size="sm"
                              className="normal-case tracking-normal"
                            >
                              {statusMeta.label}
                            </Badge>
                          </div>
                          <p className="mt-0.5 font-mono text-sm text-orca-ink-body tabular-nums">
                            {acc.accountNumberMasked} · a.n. {acc.accountHolderName}
                          </p>
                          <p className="mt-0.5 text-xs text-orca-ink-muted">
                            {BANK_VERIFICATION_STATUS_LABELS[acc.verificationStatus]}
                            {acc.rejectionReasonSafe ? ` — ${acc.rejectionReasonSafe}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {isVerifiedMatch && (
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={isBusy}
                              isLoading={isBusy}
                              leftIcon={<Star className="h-4 w-4" strokeWidth={2} />}
                              onClick={() => handleSetPrimary(acc.id)}
                            >
                              Jadikan Utama
                            </Button>
                          )}
                          {acc.status === 'PENDING_VERIFICATION' && (
                            <Button
                              type="button"
                              variant="primary"
                              disabled={isBusy}
                              isLoading={isBusy}
                              onClick={() => handleSimulateVerify(acc.id)}
                            >
                              Simulasi Verifikasi
                            </Button>
                          )}
                          {!acc.hasActiveRedemption && (
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={isBusy}
                              leftIcon={<Pencil className="h-4 w-4" strokeWidth={2} />}
                              onClick={() => {
                                setEditingAccount(acc);
                                setFormMode('edit');
                              }}
                            >
                              Ubah
                            </Button>
                          )}
                          {!acc.hasActiveRedemption && (
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={isBusy}
                              leftIcon={
                                <Trash2
                                  className="h-4 w-4 text-orca-status-error"
                                  strokeWidth={2}
                                />
                              }
                              onClick={() => setDeleteTarget(acc)}
                            >
                              Hapus
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Modal Konfirmasi Ganti Rekening Utama (wf30) */}
      <Modal
        isOpen={isReplaceModalOpen}
        onClose={() => setIsReplaceModalOpen(false)}
        title={C.replaceConfirmTitle}
        description={C.replaceConfirmDescription}
      >
        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsReplaceModalOpen(false)}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setIsReplaceModalOpen(false);
              setEditingAccount(null);
              setFormMode('replace');
            }}
          >
            Lanjutkan
          </Button>
        </div>
      </Modal>

      {/* Modal Konfirmasi Hapus Rekening */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Rekening Bank?"
        description={
          deleteTarget
            ? `Rekening ${deleteTarget.bankName} (${deleteTarget.accountNumberMasked}) akan dihapus dari daftar rekening Anda.`
            : undefined
        }
      >
        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            isLoading={Boolean(deleteTarget && busyAccountId === deleteTarget.id)}
            onClick={handleConfirmDelete}
          >
            Ya, Hapus Rekening
          </Button>
        </div>
      </Modal>
    </InvestmentShell>
  );
}
