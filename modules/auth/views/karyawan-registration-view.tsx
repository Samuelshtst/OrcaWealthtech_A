'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  RotateCw,
} from 'lucide-react';
import { Modal } from '@/shared/components/ui/modal';
import { verifyAndLinkKaryawanAction } from '../actions/karyawan-action';
import { AuthShell } from '../components/auth-shell';
import { KaryawanMembershipCard } from '../components/karyawan-membership-card';
import { KaryawanVerificationForm } from '../components/karyawan-verification-form';
import {
  KARYAWAN_IDENTIFIER_REGEX,
  KARYAWAN_INVITE_CODE_REGEX,
  KARYAWAN_MESSAGES,
} from '../constants/karyawan';
import type {
  KaryawanMembershipStatus,
  KaryawanStatusState,
  KaryawanVerificationMethod,
} from '../types/karyawan';

interface BannerAlertState {
  type: 'error' | 'warning' | 'info' | 'success';
  message: string;
  isRetryable?: boolean;
}

export function KaryawanRegistrationView() {
  const router = useRouter();

  const [method, setMethod] = React.useState<KaryawanVerificationMethod>('company_identifier');
  const [value, setValue] = React.useState('');
  const [fieldError, setFieldError] = React.useState<string | null>(null);
  const [bannerAlert, setBannerAlert] = React.useState<BannerAlertState | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isDone, setIsDone] = React.useState(false);
  const [showLeaveModal, setShowLeaveModal] = React.useState(false);

  const [membershipState, setMembershipState] = React.useState<KaryawanStatusState>({
    companyName: null,
    membershipStatus: null,
  });

  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleMethodChange = (newMethod: KaryawanVerificationMethod) => {
    setMethod(newMethod);
    setFieldError(null);
    setBannerAlert(null);
  };

  const handleValueChange = (val: string) => {
    setValue(val);
    if (fieldError || (bannerAlert && !isDone)) {
      setFieldError(null);
      setBannerAlert(null);
    }
  };

  const validateInput = (): boolean => {
    const trimmed = value.trim();
    if (!trimmed) {
      setFieldError(KARYAWAN_MESSAGES.required);
      inputRef.current?.focus();
      return false;
    }

    if (method === 'company_identifier') {
      if (!KARYAWAN_IDENTIFIER_REGEX.test(trimmed)) {
        setFieldError(
          trimmed.length < 4
            ? 'Identitas perusahaan minimal 4 karakter alfanumerik.'
            : KARYAWAN_MESSAGES.invalidFormat
        );
        inputRef.current?.focus();
        return false;
      }
    } else {
      if (!KARYAWAN_INVITE_CODE_REGEX.test(trimmed)) {
        setFieldError(
          trimmed.length < 6
            ? 'Kode undangan minimal 6 karakter alfanumerik.'
            : KARYAWAN_MESSAGES.invalidFormat
        );
        inputRef.current?.focus();
        return false;
      }
    }

    setFieldError(null);
    return true;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting || isDone) return;

    if (!validateInput()) return;

    setIsSubmitting(true);
    setBannerAlert(null);

    try {
      const res = await verifyAndLinkKaryawanAction({
        method,
        value: value.trim(),
      });

      if (res.ok) {
        setIsDone(true);
        setMembershipState({
          companyName: res.companyName,
          membershipStatus: res.membershipStatus,
        });

        if (res.isExisting) {
          // EF-05 Perusahaan Sama
          setBannerAlert({
            type: 'info',
            message: res.message,
          });
        } else {
          // Sukses AC-09
          setBannerAlert({
            type: 'success',
            message: res.message,
          });
        }
      } else {
        if (res.code === 'VALIDATION' && res.fieldErrors?.value) {
          setFieldError(res.fieldErrors.value);
          inputRef.current?.focus();
        } else if (res.code === 'PROGRAM_INACTIVE') {
          // EF-04 Program Belum Aktif
          setMembershipState({
            companyName: res.companyName ?? null,
            membershipStatus: (res.membershipStatus as KaryawanMembershipStatus) ?? 'unavailable',
          });
          setBannerAlert({
            type: 'warning',
            message: res.message,
          });
        } else if (res.code === 'SERVICE_UNAVAILABLE') {
          // EF-06 Gangguan Layanan dengan opsi Coba Lagi
          setBannerAlert({
            type: 'error',
            message: res.message,
            isRetryable: true,
          });
        } else {
          // EF-02 Tidak Ditemukan, EF-03 Undangan Tidak Berlaku, EF-05b Perusahaan Lain
          setBannerAlert({
            type: 'error',
            message: res.message,
          });
        }
      }
    } catch {
      // Tangani kegagalan jaringan yang tidak tertangkap
      setBannerAlert({
        type: 'error',
        message: KARYAWAN_MESSAGES.serviceUnavailable,
        isRetryable: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToAccountType = () => {
    if (value.trim().length > 0 && !isDone) {
      setShowLeaveModal(true);
    } else {
      router.push('/daftar/jenis-akun');
    }
  };

  const handleConfirmLeave = () => {
    setShowLeaveModal(false);
    router.push('/daftar/jenis-akun');
  };

  return (
    <AuthShell
      heading="Hubungkan akun Anda ke program benefit perusahaan."
      description="Gunakan identitas perusahaan atau kode undangan dari HR agar akun Anda terhubung ke perusahaan yang benar."
      securityNote="Data Anda aman."
    >
      <div className="space-y-6">
        <div>
          <h2 className="font-heading text-xl font-bold leading-7 text-[#0F172A] sm:text-2xl sm:leading-8">
            Hubungkan Akun ke Perusahaan
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Masukkan identitas perusahaan atau kode undangan dari HR Anda.
          </p>
        </div>

        {/* Dynamic Banner Alerts (EF-01 s/d EF-06, Sukses AC-09) */}
        <div aria-live="polite">
          {bannerAlert && (
            <div
              role={bannerAlert.type === 'error' ? 'alert' : 'status'}
              className={`flex items-start gap-3 rounded-xl border p-4 text-sm text-[#334155] ${
                bannerAlert.type === 'error'
                  ? 'border-[#EF4444] bg-[#FEF2F2]'
                  : bannerAlert.type === 'warning'
                  ? 'border-[#F59E0B] bg-[#FFFBEB]'
                  : bannerAlert.type === 'success'
                  ? 'border-[#10B981] bg-[#ECFDF5]'
                  : 'border-[#0284C7] bg-[#F0F9FF]'
              }`}
            >
              {bannerAlert.type === 'error' && (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]" strokeWidth={2} />
              )}
              {bannerAlert.type === 'warning' && (
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" strokeWidth={2} />
              )}
              {bannerAlert.type === 'success' && (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" strokeWidth={2} />
              )}
              {bannerAlert.type === 'info' && (
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7]" strokeWidth={2} />
              )}

              <div className="flex-1">
                <p className="leading-5">{bannerAlert.message}</p>
                {bannerAlert.isRetryable && (
                  <button
                    type="button"
                    onClick={() => handleSubmit()}
                    className="mt-3 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#CBD5E1] bg-white px-5 font-heading text-sm font-semibold text-[#0B192C] transition hover:border-[#0B192C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"
                  >
                    <RotateCw className="h-4 w-4" />
                    Coba Lagi
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Formulir Verifikasi Karyawan */}
        <KaryawanVerificationForm
          method={method}
          value={value}
          fieldError={fieldError}
          isSubmitting={isSubmitting}
          isDone={isDone}
          onMethodChange={handleMethodChange}
          onValueChange={handleValueChange}
          onSubmit={handleSubmit}
          onBack={handleBackToAccountType}
          inputRef={inputRef}
        />

        {/* Kartu Status Keanggotaan Karyawan */}
        <div className="pt-2">
          <KaryawanMembershipCard
            companyName={membershipState.companyName}
            membershipStatus={membershipState.membershipStatus}
            isLoading={isSubmitting}
            isEmpty={!membershipState.companyName && !membershipState.membershipStatus}
            onFocusForm={() => inputRef.current?.focus()}
          />
        </div>
      </div>

      {/* Modal Dialog Konfirmasi Ubah Jenis Akun */}
      <Modal
        isOpen={showLeaveModal}
        onClose={() => setShowLeaveModal(false)}
        title="Ubah jenis akun?"
        description="Data yang sudah Anda isi akan hilang."
        confirmText="Ya, Ubah"
        cancelText="Tetap di Sini"
        isDestructive
        onConfirm={handleConfirmLeave}
        icon={
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#FFFBEB]">
            <AlertTriangle className="h-6 w-6 text-[#F59E0B]" strokeWidth={2} aria-hidden="true" />
          </div>
        }
      />
    </AuthShell>
  );
}
