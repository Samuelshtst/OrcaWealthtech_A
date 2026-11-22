'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Modal } from '@/shared/components/ui/modal';
import { registerAction } from '../actions/register-action';
import { AccountTypePicker } from '../components/account-type-picker';
import { AuthShell } from '../components/auth-shell';
import { FormAlert } from '../components/form-alert';
import { RegisterForm, type BlurValidatedField } from '../components/register-form';
import { RegisterSuccess } from '../components/register-success';
import { getAccountTypeOption } from '../constants/account-types';
import { LOGIN_PATH, REGISTER_ALERTS, REGISTER_MESSAGES } from '../constants/register';
import {
  emailSchema,
  phoneSchema,
  registerSchema,
  toFieldErrors,
} from '../schemas/register-schema';
import type {
  AccountStatus,
  AccountType,
  RegisterFailureCode,
  RegisterFieldErrors,
  RegisterFormValues,
} from '../types/register';

type Step = 'pick' | 'form' | 'done';

const EMPTY_VALUES: RegisterFormValues = {
  fullName: '',
  phoneNumber: '',
  email: '',
  password: '',
  companyName: '',
  jobTitle: '',
  acceptTerms: false,
  acceptPrivacy: false,
};

/** Hanya kirim field yang relevan untuk jenis akun terpilih (UF4 A1). */
function buildPayload(accountType: AccountType, v: RegisterFormValues) {
  const base = {
    accountType,
    fullName: v.fullName,
    phoneNumber: v.phoneNumber,
    email: v.email,
    password: v.password,
    acceptTerms: v.acceptTerms,
    acceptPrivacy: v.acceptPrivacy,
  };
  return accountType === 'company_admin'
    ? { ...base, companyName: v.companyName, jobTitle: v.jobTitle }
    : base;
}

const isDirty = (v: RegisterFormValues) => Object.values(v).some((x) => x !== '' && x !== false);

const linkClass =
  'rounded-orca-input focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45';

function LoginLink() {
  return (
    <Link
      href={LOGIN_PATH}
      className={`mt-4 flex min-h-[48px] items-center justify-center text-sm text-orca-ink-body ${linkClass}`}
    >
      Sudah punya akun?&nbsp;
      <span className="font-semibold text-orca-secondary underline underline-offset-2">
        Masuk ke Akun
      </span>
    </Link>
  );
}

const headingClass =
  'font-heading text-xl font-bold leading-7 tracking-[-0.01em] text-orca-ink-heading sm:text-2xl sm:leading-8';

/** View utama PB-04 Register: pilih jenis akun → formulir → konfirmasi. */
export function RegisterPageView() {
  const [step, setStep] = React.useState<Step>('pick');
  const [selectedType, setSelectedType] = React.useState<AccountType | null>(null);
  const [accountType, setAccountType] = React.useState<AccountType>('employee');
  const [pickError, setPickError] = React.useState<string>();
  const [pickFocusSignal, setPickFocusSignal] = React.useState(0);

  const [values, setValues] = React.useState<RegisterFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = React.useState<RegisterFieldErrors>({});
  const [focusSignal, setFocusSignal] = React.useState(0);
  const [alert, setAlert] = React.useState<RegisterFailureCode | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [showChangeDialog, setShowChangeDialog] = React.useState(false);
  const [result, setResult] = React.useState<{ accountStatus: AccountStatus; email: string } | null>(
    null
  );

  const alertRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (alert) alertRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [alert]);

  // ---- Layar 1: pilih jenis akun ------------------------------------------
  const handleSelectType = (type: AccountType) => {
    setSelectedType(type);
    setPickError(undefined);
  };

  const handleContinue = () => {
    if (!selectedType) {
      setPickError(REGISTER_MESSAGES.accountTypeRequired);
      setPickFocusSignal((n) => n + 1);
      return;
    }
    setAccountType(selectedType);
    setValues(EMPTY_VALUES);
    setErrors({});
    setAlert(null);
    setStep('form');
  };

  // ---- A1: ganti jenis akun -------------------------------------------------
  const resetToPick = () => {
    setShowChangeDialog(false);
    setValues(EMPTY_VALUES);
    setErrors({});
    setAlert(null);
    setSelectedType(null);
    setStep('pick');
  };

  const handleBack = () => (isDirty(values) ? setShowChangeDialog(true) : resetToPick());
  const closeChangeDialog = React.useCallback(() => setShowChangeDialog(false), []);

  // ---- Layar 2: formulir ----------------------------------------------------
  const handleFieldChange = <K extends keyof RegisterFormValues>(
    field: K,
    value: RegisterFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  /** Validasi format saat keluar field (hanya bila sudah diisi). */
  const handleFieldBlur = (field: BlurValidatedField) => {
    const raw = values[field];
    if (!raw.trim() || errors[field]) return;
    const schema = field === 'email' ? emailSchema : phoneSchema;
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      setErrors((prev) => ({ ...prev, [field]: parsed.error.issues[0]?.message }));
    }
  };

  const handleSubmit = async () => {
    const payload = buildPayload(accountType, values);
    const parsed = registerSchema.safeParse(payload);
    setAlert(null);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      setFocusSignal((n) => n + 1);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const res = await registerAction(payload);
      if (res.ok) {
        setResult({ accountStatus: res.accountStatus, email: res.email });
        setValues(EMPTY_VALUES);
        setStep('done');
        return;
      }
      if (res.code === 'VALIDATION') {
        setErrors(res.fieldErrors);
        setFocusSignal((n) => n + 1);
        return;
      }
      setAlert(res.code);
      if (res.code === 'SAVE_FAILED') {
        setValues((prev) => ({ ...prev, password: '' }));
      }
    } catch {
      // Server action tidak dapat dijangkau (jaringan/server mati).
      setAlert('SERVICE_UNAVAILABLE');
    } finally {
      setIsSubmitting(false);
    }
  };

  const option = getAccountTypeOption(accountType);
  const alertCopy = alert ? REGISTER_ALERTS[alert] : null;

  return (
    <AuthShell>
      {step === 'pick' && (
        <div>
          <h1 className={headingClass}>Buat Akun</h1>
          <p className="mt-2 text-sm leading-5">Pilih jenis akun yang sesuai dengan peran Anda.</p>
          <div className="mt-6">
            <AccountTypePicker
              value={selectedType}
              onChange={handleSelectType}
              error={pickError}
              focusSignal={pickFocusSignal}
            />
          </div>
          <Button type="button" className="mt-6 w-full" onClick={handleContinue}>
            Lanjutkan
          </Button>
          <LoginLink />
        </div>
      )}

      {step === 'form' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBack}
              disabled={isSubmitting}
              className={`-ml-2 inline-flex min-h-[48px] items-center gap-1 px-2 text-sm font-semibold text-orca-secondary disabled:cursor-not-allowed disabled:opacity-60 ${linkClass}`}
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              Ganti jenis akun
            </button>
            <span className="inline-flex items-center gap-1 rounded-orca-pill bg-orca-surface-muted px-3 py-1 text-xs font-semibold text-orca-primary">
              <option.icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              {option.label}
            </span>
          </div>

          <h1 className={`${headingClass} mt-2`}>Buat Akun {option.label}</h1>
          <p className="mt-2 text-sm leading-5">{option.subtitle}</p>

          {alertCopy && (
            <FormAlert
              ref={alertRef}
              tone="error"
              title={alertCopy.title}
              className="mt-6"
              action={
                alert === 'EMAIL_TAKEN' ? (
                  <Link
                    href={LOGIN_PATH}
                    className={`mt-1 inline-flex min-h-[48px] items-center font-semibold text-orca-secondary underline underline-offset-2 ${linkClass}`}
                  >
                    Masuk ke Akun
                  </Link>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    className="mt-3 w-full border-orca-primary sm:w-auto"
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                  >
                    Coba Lagi
                  </Button>
                )
              }
            >
              {alertCopy.body}
            </FormAlert>
          )}

          <RegisterForm
            accountType={accountType}
            values={values}
            errors={errors}
            emailTaken={alert === 'EMAIL_TAKEN'}
            isSubmitting={isSubmitting}
            focusSignal={focusSignal}
            onFieldChange={handleFieldChange}
            onFieldBlur={handleFieldBlur}
            onSubmit={handleSubmit}
          />
          <LoginLink />
        </div>
      )}

      {step === 'done' && result && (
        <RegisterSuccess
          accountType={accountType}
          accountStatus={result.accountStatus}
          email={result.email}
        />
      )}

      <Modal
        isOpen={showChangeDialog}
        onClose={closeChangeDialog}
        title="Ganti jenis akun?"
        description="Data khusus jenis akun sebelumnya akan dihapus."
        confirmText="Ya, Ganti"
        cancelText="Batal"
        isDestructive
        onConfirm={resetToPick}
        icon={
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-orca-status-warning-bg">
            <AlertTriangle className="h-6 w-6 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />
          </div>
        }
      />
    </AuthShell>
  );
}
