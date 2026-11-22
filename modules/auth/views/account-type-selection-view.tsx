'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2, RotateCw } from 'lucide-react';
import { AuthShell } from '../components/auth-shell';
import { AccountTypeCard } from '../components/account-type-card';
import { AccountTypeSummary } from '../components/account-type-summary';
import {
  ACCOUNT_TYPE_ERRORS,
  ACCOUNT_TYPE_OPTIONS,
  getAccountTypeOption,
  isValidAccountType,
} from '../constants/account-types';
import { accountTypeSelectionSchema } from '../schemas/account-type-schema';
import type { AccountType } from '../types/register';

interface AccountTypeSelectionViewProps {
  initialType?: string | null;
  /** Untuk kebutuhan simulasi atau testing error pemuatan data (EF-03) */
  simulateFail?: boolean;
}

/**
 * View Utama PB-05: Pemilihan dan Validasi Jenis Akun
 * Mengimplementasikan seluruh kriteria penerimaan US5, UF5, WF5, dan MO5.
 */
export function AccountTypeSelectionView({
  initialType,
  simulateFail = false,
}: AccountTypeSelectionViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Membaca nilai dari props atau query param (misal: /daftar/jenis-akun?type=employee)
  const queryType = searchParams?.get('type') ?? initialType;
  const querySimulateFail = searchParams?.get('error') === 'failed_load' || simulateFail;

  const [selectedType, setSelectedType] = React.useState<AccountType | null>(() => {
    if (queryType && isValidAccountType(queryType)) {
      return queryType;
    }
    return null;
  });

  const [hasFailedLoad, setHasFailedLoad] = React.useState<boolean>(querySimulateFail);
  const [fieldError, setFieldError] = React.useState<string | null>(null);
  const [bannerError, setBannerError] = React.useState<string | null>(() => {
    // EF-02: Jika query parameter diberi tipe yang tidak valid
    if (queryType && !isValidAccountType(queryType)) {
      return ACCOUNT_TYPE_ERRORS.INVALID_OPTION;
    }
    return null;
  });

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [successNotice, setSuccessNotice] = React.useState<string | null>(null);

  const cardRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  // Tangani penggantian pilihan (AF-02): bersihkan galat dan perbarui ringkasan
  const handleSelect = (type: AccountType) => {
    setSelectedType(type);
    setFieldError(null);
    setBannerError(null);
  };

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + step + ACCOUNT_TYPE_OPTIONS.length) % ACCOUNT_TYPE_OPTIONS.length;
    cardRefs.current[next]?.focus();
    handleSelect(ACCOUNT_TYPE_OPTIONS[next].value);
  };

  // Validasi dan konfirmasi pilihan (Alur Utama step 5-8, EF-01, EF-02)
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || successNotice) return;

    if (!selectedType) {
      setFieldError(ACCOUNT_TYPE_ERRORS.REQUIRED);
      setBannerError(null);
      cardRefs.current[0]?.focus();
      return;
    }

    // Validasi Zod
    const validation = accountTypeSelectionSchema.safeParse({ accountType: selectedType });
    if (!validation.success) {
      const issue = validation.error.issues[0];
      setBannerError(issue?.message ?? ACCOUNT_TYPE_ERRORS.INVALID_OPTION);
      return;
    }

    const option = getAccountTypeOption(selectedType);

    // Mulai alur submit & redirect visual
    setIsSubmitting(true);
    setFieldError(null);
    setBannerError(null);

    // Tampilkan notifikasi sukses pengalihan rute (mo5 / wf5 state)
    setTimeout(() => {
      setIsSubmitting(false);
      setSuccessNotice(option.redirectNotice);

      // Meneruskan pengguna ke rute pendaftaran yang sesuai
      setTimeout(() => {
        router.push(option.targetPath);
      }, 700);
    }, 600);
  };

  const handleRetryLoad = () => {
    setHasFailedLoad(false);
    setBannerError(null);
    setFieldError(null);
  };

  const selectedOption = selectedType ? getAccountTypeOption(selectedType) : null;
  const isBusy = isSubmitting || Boolean(successNotice);

  return (
    <AuthShell
      heading="Satu platform untuk karyawan, perusahaan, dan investor individu."
      description="Pilih jenis akun yang tepat agar Anda langsung mendapat hak akses yang sesuai."
      securityNote="Data Anda aman."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div>
          <h2 className="font-heading text-xl font-bold leading-7 tracking-[-0.01em] text-[#0F172A] sm:text-2xl sm:leading-8">
            Pilih Jenis Akun Anda
          </h2>
          <p className="mt-1 text-sm text-[#334155]">
            Pilih jenis akun yang sesuai agar Anda mendapat hak akses yang tepat.
          </p>
        </div>

        {/* Banner Area (EF-02 Galat atau Notifikasi Sukses Pengalihan) */}
        <div aria-live="polite">
          {bannerError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-[#EF4444] bg-[#FEF2F2] p-4 text-sm text-[#334155]"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]" strokeWidth={2} />
              <div className="flex-1">
                <p className="font-medium text-[#991B1B]">Pilihan Tidak Valid</p>
                <p className="mt-0.5 text-xs text-[#B91C1C]">{bannerError}</p>
              </div>
            </div>
          )}

          {successNotice && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-[#10B981] bg-[#ECFDF5] p-4 text-sm text-[#334155]"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" strokeWidth={2} />
              <div className="flex-1">
                <p className="font-medium text-[#065F46]">Jenis Akun Terpilih</p>
                <p className="mt-0.5 text-xs text-[#047857]">{successNotice}</p>
              </div>
              <Loader2 className="h-5 w-5 animate-spin text-[#10B981]" />
            </div>
          )}
        </div>

        {/* EF-03: Gangguan Saat Memuat Informasi */}
        {hasFailedLoad ? (
          <div className="rounded-2xl border-2 border-[#EF4444] bg-[#FEF2F2] p-6 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-[#EF4444]" strokeWidth={2} />
            <h3 className="mt-2 font-heading text-base font-semibold text-[#0F172A]">
              Terjadi Gangguan
            </h3>
            <p className="mt-1 text-sm text-[#334155]">{ACCOUNT_TYPE_ERRORS.FAILED_TO_LOAD}</p>
            <button
              id="retry-btn"
              type="button"
              onClick={handleRetryLoad}
              className="mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#0B192C] bg-white px-6 font-heading text-sm font-semibold text-[#0B192C] transition hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"
            >
              <RotateCw className="h-4 w-4" />
              Coba Lagi
            </button>
          </div>
        ) : (
          <>
            {/* Daftar Pilihan 3 Kartu Jenis Akun */}
            <div
              role="radiogroup"
              aria-label="Jenis akun"
              aria-describedby={fieldError ? 'account-type-error' : undefined}
              className="grid gap-3"
            >
              {ACCOUNT_TYPE_OPTIONS.map((option, index) => {
                const selected = selectedType === option.value;
                const tabbable = selected || (selectedType === null && index === 0);
                return (
                  <AccountTypeCard
                    key={option.value}
                    option={option}
                    selected={selected}
                    hasError={Boolean(fieldError)}
                    disabled={isBusy}
                    tabbable={tabbable}
                    cardRef={(node) => {
                      cardRefs.current[index] = node;
                    }}
                    onSelect={() => handleSelect(option.value)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                  />
                );
              })}
            </div>

            {/* EF-01: Pesan Galat di bawah Kartu saat Lanjutkan ditekan tanpa pilihan */}
            {fieldError && (
              <p
                id="account-type-error"
                role="alert"
                className="mt-2 flex items-center gap-1.5 text-xs font-medium leading-4 text-[#EF4444]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{fieldError}</span>
              </p>
            )}

            {/* Ringkasan Pilihan & Persyaratan Awal */}
            <div className="mt-6">
              <AccountTypeSummary
                selectedOption={selectedOption}
                onFocusOptions={() => cardRefs.current[0]?.focus()}
              />
            </div>

            {/* Tombol Aksi 'Lanjutkan' Touch Target min-h-[48px] */}
            <button
              id="submit-account-type-btn"
              type="submit"
              disabled={isBusy}
              className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B192C] text-base font-semibold text-white transition hover:bg-[#162B47] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#64748B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-white" />
                  <span>Memproses...</span>
                </>
              ) : successNotice ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-white" />
                  <span>Mengarahkan...</span>
                </>
              ) : (
                <span>Lanjutkan</span>
              )}
            </button>
          </>
        )}

        {/* Tautan Kembali ke Login */}
        <div className="pt-2 text-center">
          <Link
            href="/login"
            className="inline-flex min-h-[48px] items-center justify-center text-sm text-[#334155] transition hover:text-[#0B192C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"
          >
            Sudah punya akun?&nbsp;
            <span className="font-semibold text-[#1A5F7A] underline underline-offset-2">
              Masuk ke Akun
            </span>
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
