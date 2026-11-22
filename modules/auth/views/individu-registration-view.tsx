'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, AlertTriangle, Info, RotateCw } from 'lucide-react';
import { Modal } from '@/shared/components/ui/modal';
import { registerCustomerAction } from '../actions/individu-action';
import { AuthShell } from '../components/auth-shell';
import {
  IndividuRegistrationForm,
  type IndividuFieldRefs,
} from '../components/individu-registration-form';
import { IndividuSuccessView } from '../components/individu-success-view';
import {
  INDIVIDU_INITIAL_VALUES,
  INDIVIDU_MESSAGES as M,
} from '../constants/individu';
import {
  individuRegistrationSchema,
  toIndividuFieldErrors,
} from '../schemas/individu-schema';
import type {
  IndividuFieldErrors,
  IndividuFieldName,
  IndividuFormValues,
  IndividuRegistrationSuccess,
} from '../types/individu';

interface BannerAlertState {
  type: 'error' | 'info';
  message: string;
  showLoginLink?: boolean;
  isRetryable?: boolean;
}

const FIELD_ORDER: IndividuFieldName[] = [
  'fullName',
  'email',
  'phoneNumber',
  'password',
  'agreedToTerms',
];

export function IndividuRegistrationView() {
  const router = useRouter();

  const [values, setValues] = React.useState<IndividuFormValues>(
    INDIVIDU_INITIAL_VALUES
  );
  const [fieldErrors, setFieldErrors] = React.useState<IndividuFieldErrors>({});
  const [bannerAlert, setBannerAlert] = React.useState<BannerAlertState | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [successData, setSuccessData] =
    React.useState<IndividuRegistrationSuccess | null>(null);
  const [showLeaveModal, setShowLeaveModal] = React.useState(false);

  const fullNameRef = React.useRef<HTMLInputElement>(null);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const phoneNumberRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);
  const agreedToTermsRef = React.useRef<HTMLInputElement>(null);

  const fieldRefs: IndividuFieldRefs = {
    fullName: fullNameRef,
    email: emailRef,
    phoneNumber: phoneNumberRef,
    password: passwordRef,
    agreedToTerms: agreedToTermsRef,
  };

  const focusFirstError = (errors: IndividuFieldErrors) => {
    const firstKey = FIELD_ORDER.find((key) => Boolean(errors[key]));
    if (firstKey) {
      fieldRefs[firstKey].current?.focus();
    }
  };

  const isDirty = React.useMemo(() => {
    return (
      values.agreedToTerms ||
      values.fullName.trim().length > 0 ||
      values.email.trim().length > 0 ||
      values.phoneNumber.trim().length > 0 ||
      values.password.length > 0
    );
  }, [values]);

  const handleFieldChange = <K extends keyof IndividuFormValues>(
    field: K,
    value: IndividuFormValues[K]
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

    const parsed = individuRegistrationSchema.safeParse(values);
    if (!parsed.success) {
      const errors = toIndividuFieldErrors(parsed.error);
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
      const result = await registerCustomerAction(values);

      if (result.ok) {
        setSuccessData(result);
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      if (result.code === 'EMAIL_TAKEN') {
        const nextErrors: IndividuFieldErrors = result.fieldErrors ?? {
          email: M.emailTakenInline,
        };
        setFieldErrors(nextErrors);
        setBannerAlert({
          type: 'error',
          message: result.message,
          showLoginLink: true,
        });
        emailRef.current?.focus();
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
      heading="Mulai berinvestasi secara mandiri, tanpa afiliasi perusahaan."
      description="Buat akun Customer Individu untuk mengakses informasi dan layanan yang tersedia bagi pengguna individu."
      securityNote="Data Anda aman."
    >
      {successData ? (
        <IndividuSuccessView data={successData} />
      ) : (
        <div>
          <h2 className="font-heading text-[20px] font-bold leading-7 tracking-[-0.01em] text-orca-ink-heading sm:text-[24px] sm:leading-8">
            Buat Akun Customer Individu
          </h2>
          <p className="mt-1 text-sm text-orca-ink-body">
            Daftar tanpa afiliasi perusahaan untuk mengakses layanan bagi
            pengguna individu.
          </p>

          {/* Dynamic Banner Alert (Empty, EF-02, EF-05) */}
          <div aria-live="polite">
            {bannerAlert && (
              <div
                role={bannerAlert.type === 'error' ? 'alert' : 'status'}
                className={`mt-4 flex items-start gap-3 rounded-xl border p-4 text-sm text-orca-ink-body ${
                  bannerAlert.type === 'error'
                    ? 'border-orca-status-error bg-orca-status-error-bg'
                    : 'border-orca-status-info bg-orca-status-info-bg'
                }`}
              >
                {bannerAlert.type === 'error' ? (
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                ) : (
                  <Info
                    className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}

                <div className="flex-1">
                  <p className="leading-5">{bannerAlert.message}</p>

                  {bannerAlert.showLoginLink && (
                    <Link
                      href="/login"
                      className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 font-heading text-sm font-semibold text-orca-primary transition hover:border-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                    >
                      Masuk
                    </Link>
                  )}

                  {bannerAlert.isRetryable && (
                    <button
                      type="button"
                      onClick={() => handleSubmit()}
                      className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-6 font-heading text-sm font-semibold text-orca-primary transition hover:border-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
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

          <IndividuRegistrationForm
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

      {/* Modal Dialog Konfirmasi Keluar (AF-02) */}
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
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-orca-status-warning-bg">
            <AlertTriangle
              className="h-6 w-6 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
        }
      />
    </AuthShell>
  );
}
