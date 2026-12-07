'use client';

import * as React from 'react';
import { AlertCircle, Building2, CheckCircle2, CreditCard, User } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { DummyDataDisclaimer } from '@/shared/components/ui/dummy-data-disclaimer';
import { Input } from '@/shared/components/ui/input';
import { registerPrimaryBankAccountAction } from '../actions/bank-account-action';
import {
  registerPrimaryBankAccountSchema,
  toBankAccountFieldErrors,
} from '../schemas/bank-account-schema';
import type {
  BankAccountFieldErrors,
  UserBankAccountSummary,
} from '../types/bank-account';

const SUPPORTED_BANKS = [
  { code: 'BCA', name: 'PT Bank Central Asia Tbk (BCA)' },
  { code: 'MANDIRI', name: 'PT Bank Mandiri (Persero) Tbk' },
  { code: 'BRI', name: 'PT Bank Rakyat Indonesia (Persero) Tbk' },
  { code: 'BNI', name: 'PT Bank Negara Indonesia (Persero) Tbk' },
  { code: 'BSI', name: 'PT Bank Syariah Indonesia Tbk' },
  { code: 'CIMB', name: 'PT Bank CIMB Niaga Tbk' },
  { code: 'PERMATA', name: 'PT Bank Permata Tbk' },
] as const;

interface BankAccountFormProps {
  defaultHolderName: string;
  isReplacing?: boolean;
  onSuccess: (account: UserBankAccountSummary, message: string) => void;
  onCancelReplace?: () => void;
}

/**
 * Formulir pendaftaran / penggantian Rekening Bank Utama (PB-30).
 * Memasang DummyDataDisclaimer untuk mengingatkan penguji agar tidak menggunakan nomor rekening asli.
 */
export function BankAccountForm({
  defaultHolderName,
  isReplacing = false,
  onSuccess,
  onCancelReplace,
}: BankAccountFormProps) {
  const [bankCode, setBankCode] = React.useState<string>(SUPPORTED_BANKS[0].code);
  const [accountNumber, setAccountNumber] = React.useState('');
  const [accountHolderName, setAccountHolderName] = React.useState(defaultHolderName);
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
      const res = await registerPrimaryBankAccountAction(payload);
      if (!res.ok) {
        setServerError(res.message);
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        }
        return;
      }

      setAccountNumber('');
      onSuccess(res.bankAccount, res.message);
    } catch {
      setServerError('Pengajuan rekening bank belum dapat diproses saat ini. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="p-5 lg:p-8">
      <h2 className="font-heading text-xl font-bold text-orca-ink-heading">
        {isReplacing ? 'Ganti Rekening Bank Utama' : 'Daftarkan Rekening Bank Utama'}
      </h2>
      <p className="mt-1 text-sm text-orca-ink-body">
        Rekening bank utama atas nama Anda digunakan sebagai tujuan tunggal pencairan hasil penjualan
        kembali (redemption) unit investasi.
      </p>

      <DummyDataDisclaimer context="bank" className="mt-4" />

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

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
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
              disabled={isSubmitting}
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
          label="Nomor Rekening (Gunakan Angka Dummy)"
          isRequired
          inputMode="numeric"
          maxLength={20}
          placeholder="Contoh dummy: 1234567890"
          value={accountNumber}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 20);
            setAccountNumber(digits);
            setFieldErrors((prev) => ({ ...prev, accountNumber: undefined }));
          }}
          disabled={isSubmitting}
          errorMessage={fieldErrors.accountNumber}
          helperText="Masukkan 8–20 digit angka tanpa spasi atau tanda baca."
          leftIcon={<CreditCard className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          className="tabular-nums tracking-wider"
        />

        <Input
          id="bank-account-holder"
          label="Nama Pemilik Rekening"
          isRequired
          placeholder="Sesuai nama identitas akun Anda"
          value={accountHolderName}
          onChange={(e) => {
            setAccountHolderName(e.target.value);
            setFieldErrors((prev) => ({ ...prev, accountHolderName: undefined }));
          }}
          disabled={isSubmitting}
          errorMessage={fieldErrors.accountHolderName}
          helperText="Nama pemilik rekening harus sesuai dengan identitas investor/KYC Anda."
          leftIcon={<User className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
        />

        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Memverifikasi Rekening..."
            leftIcon={<CheckCircle2 className="h-4 w-4" strokeWidth={2} />}
            className="w-full sm:w-auto"
          >
            {isReplacing ? 'Simpan & Ganti Rekening Utama' : 'Ajukan Verifikasi Rekening'}
          </Button>
          {isReplacing && onCancelReplace && (
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onCancelReplace}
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
