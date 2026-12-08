'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  User,
} from 'lucide-react';
import { KYC_VERIFY_PATH } from '@/modules/auth/constants/kyc';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { DummyDataDisclaimer } from '@/shared/components/ui/dummy-data-disclaimer';
import { Input } from '@/shared/components/ui/input';
import {
  registerPrimaryBankAccountAction,
  updateBankAccountAction,
} from '../actions/bank-account-action';
import { PB30_COPY as C, SUPPORTED_BANKS } from '../constants/bank-account';
import {
  registerPrimaryBankAccountSchema,
  toBankAccountFieldErrors,
} from '../schemas/bank-account-schema';
import type {
  BankAccountFieldErrors,
  BankAccountKycContext,
  UserBankAccountSummary,
} from '../types/bank-account';

interface BankAccountFormProps {
  defaultHolderName: string;
  kycContext: BankAccountKycContext;
  isReplacing?: boolean;
  editingAccount?: UserBankAccountSummary | null;
  hasExistingPrimary?: boolean;
  onSuccess: (payload: {
    accounts: UserBankAccountSummary[];
    primaryAccount: UserBankAccountSummary | null;
    message: string;
    activeRedemptionNotice: string | null;
  }) => void;
  onCancel?: () => void;
}

/**
 * Formulir pendaftaran, perubahan, atau penggantian Rekening Bank Utama (PB-30).
 * - Memasang DummyDataDisclaimer untuk mengingatkan penguji agar tidak menggunakan nomor rekening asli.
 * - Menampilkan acuan nama legal terverifikasi KYC (PB-27) dan memvalidasi kecocokan nama.
 */
export function BankAccountForm({
  defaultHolderName,
  kycContext,
  isReplacing = false,
  editingAccount = null,
  hasExistingPrimary = false,
  onSuccess,
  onCancel,
}: BankAccountFormProps) {
  const initialBankCode =
    editingAccount && SUPPORTED_BANKS.some((b) => b.code === editingAccount.bankCode)
      ? editingAccount.bankCode
      : SUPPORTED_BANKS[0].code;

  const [bankCode, setBankCode] = React.useState<string>(initialBankCode);
  const [accountNumber, setAccountNumber] = React.useState('');
  const [accountHolderName, setAccountHolderName] = React.useState(
    editingAccount?.accountHolderName ?? kycContext.verifiedLegalName ?? defaultHolderName
  );
  const [setAsPrimary, setSetAsPrimary] = React.useState<boolean>(
    isReplacing || !hasExistingPrimary || Boolean(editingAccount?.isPrimary)
  );
  const [fieldErrors, setFieldErrors] = React.useState<BankAccountFieldErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const selectedBank =
    SUPPORTED_BANKS.find((b) => b.code === bankCode) ?? SUPPORTED_BANKS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const payload = {
      bankCode: selectedBank.code,
      bankName: selectedBank.name,
      accountNumber: accountNumber.replace(/\D/g, ''),
      accountHolderName: accountHolderName.trim(),
      setAsPrimary,
    };

    const parsed = registerPrimaryBankAccountSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(toBankAccountFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setIsSubmitting(true);

    try {
      const res = editingAccount
        ? await updateBankAccountAction({ ...payload, accountId: editingAccount.id })
        : await registerPrimaryBankAccountAction(payload);

      if (!res.ok) {
        setServerError(res.message);
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        }
        return;
      }

      setAccountNumber('');
      onSuccess({
        accounts: res.accounts,
        primaryAccount: res.primaryAccount,
        message: res.message,
        activeRedemptionNotice: res.activeRedemptionNotice,
      });
    } catch {
      setServerError('Pengajuan rekening bank belum dapat diproses saat ini. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = editingAccount
    ? 'Perbarui Data Rekening Bank'
    : isReplacing
      ? 'Ganti Rekening Bank Utama'
      : hasExistingPrimary
        ? 'Tambah Rekening Bank'
        : 'Daftarkan Rekening Bank Utama';

  return (
    <Card className="p-5 lg:p-6">
      <h2 className="font-heading text-lg font-bold text-orca-ink-heading lg:text-xl">{title}</h2>
      <p className="mt-1 text-sm text-orca-ink-body">
        Rekening bank utama atas nama Anda digunakan sebagai tujuan tunggal pencairan hasil
        penjualan kembali (redemption) unit investasi.
      </p>

      <DummyDataDisclaimer context="bank" className="mt-4" />

      {!kycContext.isKycApproved ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-warning bg-orca-status-warning-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="flex-1">
            <p className="font-semibold">Verifikasi KYC Diperlukan</p>
            <p className="mt-1 text-orca-ink-body">{C.kycRequiredMessage}</p>
            <Link
              href={KYC_VERIFY_PATH}
              className="mt-3 inline-flex min-h-[48px] items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
            >
              Selesaikan Verifikasi KYC
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-success/40 bg-orca-status-success-bg p-3.5 text-xs text-orca-ink-heading">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-success"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>
            Nama terverifikasi KYC Anda:{' '}
            <strong className="font-semibold">{kycContext.verifiedLegalName}</strong>. Nama pemilik
            rekening wajib sesuai dengan nama tersebut.
          </p>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{serverError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <div>
          <label
            htmlFor="bank-code-select"
            className="mb-1.5 block text-sm font-semibold text-orca-ink-heading"
          >
            Nama Bank <span className="text-orca-status-error">*</span>
          </label>
          <div className="relative flex items-center">
            <Building2
              className="pointer-events-none absolute left-3.5 h-5 w-5 text-orca-ink-muted"
              strokeWidth={2}
              aria-hidden="true"
            />
            <select
              id="bank-code-select"
              value={bankCode}
              disabled={isSubmitting || !kycContext.isKycApproved}
              onChange={(e) => {
                setBankCode(e.target.value);
                setFieldErrors((prev) => ({ ...prev, bankCode: undefined, bankName: undefined }));
              }}
              className="min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white pl-11 pr-4 text-sm font-medium text-orca-ink-heading transition-colors focus:border-orca-accent focus:outline-none focus:ring-4 focus:ring-orca-accent/25 disabled:cursor-not-allowed disabled:bg-orca-surface-muted"
            >
              {SUPPORTED_BANKS.map((bank) => (
                <option key={bank.code} value={bank.code}>
                  {bank.name}
                </option>
              ))}
            </select>
          </div>
          {(fieldErrors.bankCode || fieldErrors.bankName) && (
            <p className="mt-1.5 text-xs font-medium text-orca-status-error" role="alert">
              {fieldErrors.bankCode ?? fieldErrors.bankName}
            </p>
          )}
        </div>

        <Input
          id="bank-account-number"
          label={
            editingAccount
              ? 'Nomor Rekening Baru (Gunakan Angka Dummy)'
              : 'Nomor Rekening (Gunakan Angka Dummy)'
          }
          isRequired
          inputMode="numeric"
          maxLength={20}
          placeholder="Contoh: 1234567890"
          value={accountNumber}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 20);
            setAccountNumber(digits);
            setFieldErrors((prev) => ({ ...prev, accountNumber: undefined }));
          }}
          disabled={isSubmitting || !kycContext.isKycApproved}
          errorMessage={fieldErrors.accountNumber}
          helperText="Hanya angka (8–20 digit), tanpa spasi atau tanda baca."
          leftIcon={<CreditCard className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="tabular-nums tracking-wider"
        />

        <Input
          id="bank-account-holder"
          label="Nama Pemilik Rekening"
          isRequired
          placeholder="Sesuai KTP/KYC Anda"
          value={accountHolderName}
          onChange={(e) => {
            setAccountHolderName(e.target.value);
            setFieldErrors((prev) => ({ ...prev, accountHolderName: undefined }));
          }}
          disabled={isSubmitting || !kycContext.isKycApproved}
          errorMessage={fieldErrors.accountHolderName}
          helperText="Nama harus sama dengan identitas terverifikasi KYC Anda."
          leftIcon={<User className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
        />

        {!editingAccount && hasExistingPrimary && !isReplacing && (
          <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-orca-btn border border-orca-border-subtle bg-orca-surface-canvas px-4 py-3 text-sm text-orca-ink-heading">
            <input
              type="checkbox"
              checked={setAsPrimary}
              onChange={(e) => setSetAsPrimary(e.target.checked)}
              disabled={isSubmitting}
              className="h-5 w-5 rounded border-orca-border text-orca-secondary focus:ring-orca-accent"
            />
            <span>Tetapkan langsung sebagai rekening bank utama setelah verifikasi berhasil</span>
          </label>
        )}

        <p className="text-xs text-orca-ink-muted">
          {isReplacing
            ? 'Rekening lama tetap aktif sampai rekening baru berhasil diverifikasi dan cocok dengan KYC.'
            : 'Rekening hanya aktif sebagai tujuan pencairan setelah nama cocok dengan KYC dan terverifikasi.'}
        </p>

        <div className="flex flex-col gap-3 pt-1 sm:flex-row">
          <Button
            type="submit"
            variant="primary"
            disabled={!kycContext.isKycApproved}
            isLoading={isSubmitting}
            loadingText="Memverifikasi Rekening..."
            leftIcon={<CheckCircle2 className="h-4 w-4" strokeWidth={2} />}
            className="w-full sm:w-auto"
          >
            {editingAccount
              ? 'Simpan Perubahan Rekening'
              : isReplacing
                ? 'Simpan & Ganti Rekening Utama'
                : 'Ajukan Verifikasi Rekening'}
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onCancel}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
