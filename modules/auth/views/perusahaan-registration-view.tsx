'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, AlertTriangle, Info, RotateCw } from 'lucide-react';
import { Modal } from '@/shared/components/ui/modal';
import { registerPerusahaanAction } from '../actions/perusahaan-action';
import { AuthShell } from '../components/auth-shell';
import {
  PerusahaanRegistrationForm,
  type PerusahaanFieldRefs,
} from '../components/perusahaan-registration-form';
import { PerusahaanSuccessView } from '../components/perusahaan-success-view';
import {
  PERUSAHAAN_INITIAL_VALUES,
  PERUSAHAAN_MESSAGES as M,
} from '../constants/perusahaan';
import {
  perusahaanRegistrationSchema,
  toPerusahaanFieldErrors,
} from '../schemas/perusahaan-schema';
import type {
  PerusahaanFieldErrors,
  PerusahaanFieldName,
  PerusahaanFormValues,
  PerusahaanRegistrationSuccess,
} from '../types/perusahaan';

interface BannerAlertState {
  type: 'error' | 'info';
  message: string;
  isRetryable?: boolean;
}

const FIELD_ORDER: PerusahaanFieldName[] = [
  'legalName',
  'registrationNumber',
  'businessAddress',
  'companyEmail',
  'contactName',
  'contactPhone',
  'authorizedAgreement',
];

export function PerusahaanRegistrationView() {
  const router = useRouter();

  const [values, setValues] = React.useState<PerusahaanFormValues>(
    PERUSAHAAN_INITIAL_VALUES
  );
  const [fieldErrors, setFieldErrors] = React.useState<PerusahaanFieldErrors>(
    {}
  );
  const [bannerAlert, setBannerAlert] = React.useState<BannerAlertState | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [successData, setSuccessData] =
    React.useState<PerusahaanRegistrationSuccess | null>(null);
  const [showLeaveModal, setShowLeaveModal] = React.useState(false);

  const legalNameRef = React.useRef<HTMLInputElement>(null);
  const registrationNumberRef = React.useRef<HTMLInputElement>(null);
  const businessAddressRef = React.useRef<HTMLInputElement>(null);
  const companyEmailRef = React.useRef<HTMLInputElement>(null);
  const contactNameRef = React.useRef<HTMLInputElement>(null);
  const contactPhoneRef = React.useRef<HTMLInputElement>(null);
  const authorizedAgreementRef = React.useRef<HTMLInputElement>(null);

  const fieldRefs: PerusahaanFieldRefs = {
    legalName: legalNameRef,
    registrationNumber: registrationNumberRef,
    businessAddress: businessAddressRef,
    companyEmail: companyEmailRef,
    contactName: contactNameRef,
    contactPhone: contactPhoneRef,
    authorizedAgreement: authorizedAgreementRef,
  };

  const focusFirstError = (errors: PerusahaanFieldErrors) => {
    const firstKey = FIELD_ORDER.find((key) => Boolean(errors[key]));
    if (firstKey) {
      fieldRefs[firstKey].current?.focus();
    }
  };

  const isDirty = React.useMemo(() => {
    return (
      values.authorizedAgreement ||
      values.legalName.trim().length > 0 ||
      values.registrationNumber.trim().length > 0 ||
      values.businessAddress.trim().length > 0 ||
      values.companyEmail.trim().length > 0 ||
      values.contactName.trim().length > 0 ||
      values.contactPhone.trim().length > 0
    );
  }, [values]);

  const handleFieldChange = <K extends keyof PerusahaanFormValues>(
    field: K,
    value: PerusahaanFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (bannerAlert) {
      setBannerAlert(null);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting || successData) return;

    const parsed = perusahaanRegistrationSchema.safeParse(values);
    if (!parsed.success) {
      const errors = toPerusahaanFieldErrors(parsed.error);
      setFieldErrors(errors);

      // Tampilkan banner panduan jika seluruh kolom masih kosong (Empty state)
      if (!isDirty) {
        setBannerAlert({
          type: 'info',
          message: M.emptyFormBanner,
        });
      } else {
        setBannerAlert(null);
      }

      focusFirstError(errors);
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setBannerAlert(null);

    try {
      const result = await registerPerusahaanAction(values);

      if (result.ok) {
        setSuccessData(result);
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      if (result.code === 'EMAIL_ALREADY_USED') {
        const nextErrors: PerusahaanFieldErrors = result.fieldErrors ?? {
          companyEmail: M.emailAlreadyUsedInline,
        };
        setFieldErrors(nextErrors);
        setBannerAlert({
          type: 'error',
          message: result.message,
        });
        companyEmailRef.current?.focus();
      } else if (result.code === 'VALIDATION') {
        const nextErrors = result.fieldErrors ?? {};
        setFieldErrors(nextErrors);
        focusFirstError(nextErrors);
      } else {
        setBannerAlert({
          type: 'error',
          message: result.message || M.serviceUnavailable,
          isRetryable: true,
        });
      }
    } catch {
      setBannerAlert({
        type: 'error',
        message: M.serviceUnavailable,
        isRetryable: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (isDirty && !successData) {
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
      heading="Daftarkan perusahaan Anda untuk program kesejahteraan finansial karyawan."
      description="Lengkapi data badan usaha dan kontak perwakilan. Tim Orca akan meninjau pengajuan Anda sebelum program aktif."
      securityNote="Data Anda aman."
    >
      {successData ? (
        <PerusahaanSuccessView data={successData} />
      ) : (
        <div>
          <h2 className="font-heading text-[20px] font-bold leading-7 tracking-[-0.01em] text-[#0F172A] sm:text-[24px] sm:leading-8">
            Daftarkan Perusahaan Anda
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Isi data badan usaha dan kontak perwakilan perusahaan Anda.
          </p>

          {/* Dynamic Banner Alert (Empty, EF-02, EF-03) */}
          <div aria-live="polite">
            {bannerAlert && (
              <div
                role={bannerAlert.type === 'error' ? 'alert' : 'status'}
                className={`mt-4 flex items-start gap-3 rounded-xl border p-4 text-sm text-[#334155] ${
                  bannerAlert.type === 'error'
                    ? 'border-[#EF4444] bg-[#FEF2F2]'
                    : 'border-[#0284C7] bg-[#F0F9FF]'
                }`}
              >
                {bannerAlert.type === 'error' ? (
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                ) : (
                  <Info
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}

                <div className="flex-1">
                  <p className="leading-5">{bannerAlert.message}</p>
                  {bannerAlert.isRetryable && (
                    <button
                      type="button"
                      onClick={() => handleSubmit()}
                      className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#CBD5E1] bg-white px-6 font-heading text-sm font-semibold text-[#0B192C] transition hover:border-[#0B192C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"
                    >
                      <RotateCw
                        className="h-4 w-4"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>Coba Lagi</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <PerusahaanRegistrationForm
            values={values}
            fieldErrors={fieldErrors}
            isSubmitting={isSubmitting}
            fieldRefs={fieldRefs}
            onFieldChange={handleFieldChange}
            onSubmit={handleSubmit}
            onBack={handleBack}
          />
        </div>
      )}

      {/* Modal Dialog Konfirmasi Keluar (EF-04) */}
      <Modal
        isOpen={showLeaveModal}
        onClose={() => setShowLeaveModal(false)}
        title={M.leaveModalTitle}
        description={M.leaveModalDescription}
        confirmText={M.leaveConfirmText}
        cancelText={M.leaveCancelText}
        isDestructive
        onConfirm={handleConfirmLeave}
        icon={
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#FFFBEB]">
            <AlertTriangle
              className="h-6 w-6 text-[#F59E0B]"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
        }
      />
    </AuthShell>
  );
}
