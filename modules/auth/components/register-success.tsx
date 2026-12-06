import * as React from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import { getAccountTypeOption } from '../constants/account-types';
import {
  ACCOUNT_STATUS_LABELS,
  LOGIN_PATH,
  REGISTER_SUCCESS_COPY,
} from '../constants/register';
import { OTP_VERIFY_PATH } from '../constants/otp';
import type { AccountStatus, AccountType } from '../types/register';
import { FormAlert } from './form-alert';

interface RegisterSuccessProps {
  accountType: AccountType;
  accountStatus: AccountStatus;
  email: string;
}

/** Layar 3: konfirmasi pendaftaran, hanya setelah transaksi terkonfirmasi. */
export function RegisterSuccess({ accountType, accountStatus, email }: RegisterSuccessProps) {
  const copy = REGISTER_SUCCESS_COPY[accountType];
  const option = getAccountTypeOption(accountType);
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  React.useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="font-heading text-xl font-bold leading-7 tracking-[-0.01em] text-orca-ink-heading outline-none sm:text-2xl sm:leading-8"
      >
        Pendaftaran Berhasil
      </h1>

      <FormAlert tone="success" title={copy.title} className="mt-6">
        {copy.body}
      </FormAlert>

      <div className="mt-6 flex min-h-[48px] items-center justify-between gap-3 rounded-orca-input bg-orca-surface-canvas px-4 text-sm">
        <span>Status akun</span>
        <span className="inline-flex items-center gap-1 rounded-orca-pill bg-orca-status-warning-bg px-3 py-1 text-xs font-semibold text-orca-ink-heading ring-1 ring-orca-status-warning">
          <Clock className="h-4 w-4 text-orca-status-warning" strokeWidth={2} aria-hidden="true" />
          {ACCOUNT_STATUS_LABELS[accountStatus]}
        </span>
      </div>

      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt>Jenis akun</dt>
          <dd className="font-semibold text-orca-ink-heading">{option.label}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Email</dt>
          <dd className="break-all text-right font-semibold text-orca-ink-heading">{email}</dd>
        </div>
      </dl>

      <Link
        href={OTP_VERIFY_PATH}
        className="mt-6 flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-base font-semibold text-white hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45"
      >
        Lanjutkan
      </Link>

      <Link
        href={LOGIN_PATH}
        className="mt-2 flex min-h-[48px] w-full items-center justify-center rounded-orca-btn text-sm font-semibold text-orca-secondary underline underline-offset-2 hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/45"
      >
        Masuk ke Akun
      </Link>
    </div>
  );
}
