'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  LifeBuoy,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { Button } from '@/shared/components/ui/button';
import { isPrototypeModeEnabled } from '@/shared/lib/prototype-mode';
import {
  generateRegistrationOtpAction,
  resendRegistrationOtpAction,
  verifyRegistrationOtpAction,
} from '../actions/otp-action';
import { OtpInputGroup } from '../components/otp-input-group';
import { HELP_PATH, REGISTER_PATH } from '../constants/login';
import { OTP_COPY as M } from '../constants/otp';
import { LOGIN_PATH } from '../constants/register';
import type {
  OtpChallengeState,
  OtpChannel,
  OtpPageInitialState,
} from '../types/otp';

interface OtpVerificationViewProps {
  initialState: OtpPageInitialState;
}

function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function secondsUntil(iso: string | null | undefined, nowMs: number): number {
  if (!iso) return 0;
  const target = Date.parse(iso);
  if (Number.isNaN(target)) return 0;
  return Math.max(0, Math.ceil((target - nowMs) / 1000));
}

function OtpLeftPanel() {
  const icons = [ShieldCheck, Clock, UserCheck];
  return (
    <aside className="hidden flex-col justify-between bg-orca-primary p-12 text-white lg:flex">
      <OrcaLogo variant="dark" href="/" showBadge />
      <div className="max-w-md">
        <h1 className="font-heading text-4xl font-bold leading-[44px] tracking-[-0.02em] text-white">
          {M.shellHeading}
        </h1>
        <p className="mt-3 text-base leading-6 text-white/80">{M.shellDescription}</p>
        <ul className="mt-8 space-y-4 text-sm text-white/90">
          {M.shellBullets.map((bullet, idx) => {
            const Icon = icons[idx] ?? ShieldCheck;
            return (
              <li key={bullet} className="flex items-center gap-3">
                <Icon className="h-5 w-5 shrink-0 text-orca-accent" strokeWidth={2} aria-hidden="true" />
                <span>{bullet}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <svg viewBox="0 0 320 120" className="w-full max-w-xs opacity-90" aria-hidden="true">
        <path d="M20 90l60-30 60 30-60 30z" fill="#1A5F7A" />
        <path d="M80 60l60-30 60 30-60 30z" fill="#48CFCB" />
        <path d="M140 90l60-30 60 30-60 30z" fill="#FFFFFF" fillOpacity=".9" />
        <path d="M200 30l60-30 60 30-60 30z" fill="#1A5F7A" />
      </svg>
    </aside>
  );
}

/**
 * Antarmuka Verifikasi OTP Registrasi (PB-26) sesuai wf26 & mo26.
 * Mendukung kirim awal, ganti kanal aktif, input 6 digit, hitung mundur masa berlaku & cooldown,
 * kode uji simulasi (khusus mode dev/sandbox), serta seluruh state A1–A9.
 */
export function OtpVerificationView({ initialState }: OtpVerificationViewProps) {
  const readyData = initialState.kind === 'ready' ? initialState.data : null;

  const [challenge, setChallenge] = React.useState<OtpChallengeState | null>(
    readyData?.activeChallenge ?? null
  );
  const [selectedChannel, setSelectedChannel] = React.useState<OtpChannel>(
    readyData?.activeChallenge?.channel ?? readyData?.availableChannels[0]?.channel ?? 'EMAIL'
  );
  const [code, setCode] = React.useState('');
  const [isInitialLoading, setIsInitialLoading] = React.useState(
    Boolean(readyData && !readyData.activeChallenge)
  );
  const [isVerifying, setIsVerifying] = React.useState(false);
  const [isResending, setIsResending] = React.useState(false);
  const [verifiedSuccess, setVerifiedSuccess] = React.useState<{
    nextPath: string;
  } | null>(
    initialState.kind === 'already_verified' ? { nextPath: LOGIN_PATH } : null
  );
  const [codeError, setCodeError] = React.useState<string | null>(null);
  const [banner, setBanner] = React.useState<{
    tone: 'warning' | 'error' | 'info';
    message: string;
    showRetry?: boolean;
  } | null>(
    readyData?.unverifiedWarning
      ? { tone: 'warning', message: M.a9UnverifiedWarning }
      : null
  );
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const [resendLimitReached, setResendLimitReached] = React.useState(
    Boolean(
      readyData?.activeChallenge &&
        readyData.activeChallenge.resendCount >= readyData.config.maxResends
    )
  );
  const [noChannelFallback, setNoChannelFallback] = React.useState(
    initialState.kind === 'no_channels'
  );
  const [invalidSessionFallback, setInvalidSessionFallback] = React.useState(
    initialState.kind === 'invalid_session'
  );
  const [nowMs, setNowMs] = React.useState(() => Date.now());

  const initialIssuedRef = React.useRef(false);

  // Timer 1 detik untuk masa berlaku OTP dan cooldown kirim ulang.
  React.useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-hide toast setelah 6 detik.
  React.useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 6000);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Kirim OTP otomatis pada kunjungan pertama bila belum ada tantangan aktif.
  React.useEffect(() => {
    if (!readyData || readyData.activeChallenge || initialIssuedRef.current) return;
    initialIssuedRef.current = true;

    const firstChannel = readyData.availableChannels[0]?.channel ?? 'EMAIL';
    setIsInitialLoading(true);
    void generateRegistrationOtpAction({ channel: firstChannel })
      .then((res) => {
        if (res.ok) {
          setChallenge(res.challenge);
          setSelectedChannel(res.challenge.channel);
          setResendLimitReached(res.challenge.resendCount >= res.challenge.maxResends);
          return;
        }
        if (res.code === 'INVALID_SESSION') {
          setInvalidSessionFallback(true);
        } else if (res.code === 'NO_CHANNEL_AVAILABLE') {
          setNoChannelFallback(true);
        } else if (res.code === 'ALREADY_VERIFIED') {
          setVerifiedSuccess({ nextPath: LOGIN_PATH });
        } else {
          setBanner({
            tone: 'error',
            message: res.message,
            showRetry: res.code === 'DELIVERY_FAILED' || res.code === 'SERVICE_UNAVAILABLE',
          });
        }
      })
      .catch(() => {
        setBanner({
          tone: 'error',
          message: M.a7NoChannelAvailable,
          showRetry: true,
        });
      })
      .finally(() => {
        setIsInitialLoading(false);
      });
  }, [readyData]);

  const expirySeconds = secondsUntil(challenge?.expiresAtIso, nowMs);
  const cooldownSeconds = secondsUntil(challenge?.cooldownUntilIso, nowMs);
  const isLocked = challenge?.status === 'LOCKED_MAX_ATTEMPTS';
  const isDeliveryFailed = challenge?.status === 'DELIVERY_FAILED';
  const isExpired =
    challenge !== null &&
    (challenge.status === 'EXPIRED' || (challenge.status === 'PENDING' && expirySeconds === 0));

  const currentChannelInfo = readyData?.availableChannels.find(
    (c) => c.channel === selectedChannel
  );
  const maskedDestination =
    challenge?.destinationMasked ?? currentChannelInfo?.destinationMasked ?? '***';

  const handleIssueOrSwitchChannel = async (
    channel: OtpChannel,
    asResend: boolean,
    simulateFailure = false
  ) => {
    setCodeError(null);
    setBanner(null);
    if (asResend) {
      setIsResending(true);
    } else {
      setIsInitialLoading(true);
    }

    try {
      const action = asResend ? resendRegistrationOtpAction : generateRegistrationOtpAction;
      const res = await action({
        channel,
        ...(simulateFailure ? { simulateProviderFailure: true } : {}),
      });

      if (res.ok) {
        setChallenge(res.challenge);
        setSelectedChannel(res.challenge.channel);
        setCode('');
        setResendLimitReached(res.challenge.resendCount >= res.challenge.maxResends);
        if (res.isResend) {
          setToastMessage(res.message);
        }
        return;
      }

      if (res.code === 'INVALID_SESSION') {
        setInvalidSessionFallback(true);
        return;
      }
      if (res.code === 'NO_CHANNEL_AVAILABLE') {
        setNoChannelFallback(true);
        return;
      }
      if (res.code === 'ALREADY_VERIFIED') {
        setVerifiedSuccess({ nextPath: LOGIN_PATH });
        return;
      }
      if (res.code === 'RESEND_LIMIT_REACHED') {
        setResendLimitReached(true);
        setBanner({ tone: 'warning', message: res.message });
        return;
      }
      if (res.code === 'COOLDOWN_ACTIVE') {
        setBanner({ tone: 'info', message: res.message });
        return;
      }
      if (res.code === 'DELIVERY_FAILED') {
        setChallenge((prev) =>
          prev ? { ...prev, status: 'DELIVERY_FAILED', deliveryStatus: 'FAILED' } : prev
        );
        setBanner({ tone: 'error', message: res.message, showRetry: true });
        return;
      }

      setBanner({ tone: 'error', message: res.message, showRetry: true });
    } catch {
      setBanner({ tone: 'error', message: M.a7NoChannelAvailable, showRetry: true });
    } finally {
      setIsInitialLoading(false);
      setIsResending(false);
    }
  };

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isVerifying || isResending || isLocked || isExpired || isDeliveryFailed) return;

    if (!/^\d{6}$/.test(code)) {
      setCodeError(M.codeFormatError);
      return;
    }

    setCodeError(null);
    setBanner(null);
    setIsVerifying(true);

    try {
      const res = await verifyRegistrationOtpAction({ code });
      if (res.ok) {
        setVerifiedSuccess({ nextPath: res.nextPath });
        return;
      }

      if (res.code === 'INVALID_SESSION') {
        setInvalidSessionFallback(true);
        return;
      }
      if (res.code === 'INVALID_CODE') {
        setCodeError(res.message);
        if (typeof res.remainingAttempts === 'number') {
          setChallenge((prev) =>
            prev ? { ...prev, remainingAttempts: res.remainingAttempts! } : prev
          );
        }
        return;
      }
      if (res.code === 'LOCKED_MAX_ATTEMPTS') {
        setChallenge((prev) =>
          prev
            ? {
                ...prev,
                status: 'LOCKED_MAX_ATTEMPTS',
                remainingAttempts: 0,
                cooldownUntilIso: res.cooldownUntilIso ?? prev.cooldownUntilIso,
              }
            : prev
        );
        setCodeError(null);
        setBanner({ tone: 'error', message: res.message });
        return;
      }
      if (res.code === 'EXPIRED') {
        setChallenge((prev) => (prev ? { ...prev, status: 'EXPIRED' } : prev));
        setCodeError(res.message);
        return;
      }

      setCodeError(res.message);
    } catch {
      setBanner({
        tone: 'error',
        message: 'Verifikasi belum dapat diproses saat ini. Silakan coba lagi.',
        showRetry: true,
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const inputsDisabled = isVerifying || isResending || isLocked || isDeliveryFailed || !challenge;
  const verifyDisabled =
    inputsDisabled || isExpired || code.length !== 6;
  const resendDisabled =
    isVerifying || isResending || isInitialLoading || resendLimitReached || cooldownSeconds > 0;

  return (
    <div className="min-h-screen bg-orca-surface-canvas font-sans text-orca-ink-body lg:grid lg:grid-cols-2">
      <OtpLeftPanel />

      {toastMessage && (
        <div
          role="status"
          className="fixed left-1/2 top-4 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 rounded-orca-btn border border-orca-status-success bg-orca-status-success-bg p-4 text-sm text-orca-ink-heading shadow-orca-modal"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="font-medium">{toastMessage}</p>
          </div>
        </div>
      )}

      <main className="flex min-h-screen flex-col">
        <header className="flex h-16 items-center border-b border-orca-border-subtle bg-white px-4 lg:hidden">
          <OrcaLogo href="/" showBadge />
        </header>

        <div className="flex flex-1 items-center justify-center p-4 lg:p-8">
          <section className="w-full max-w-[520px] rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card lg:p-8">
            {/* A8: Konteks registrasi tidak valid */}
            {invalidSessionFallback ? (
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <ShieldAlert
                  className="h-12 w-12 text-orca-status-error"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <h2 className="font-heading text-2xl font-bold text-orca-ink-heading">
                  {M.a8InvalidSessionTitle}
                </h2>
                <p className="text-sm text-orca-ink-body">{M.a8InvalidSessionMessage}</p>
                <Link
                  href={REGISTER_PATH}
                  className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  {M.backToRegisterButton}
                </Link>
              </div>
            ) : verifiedSuccess ? (
              /* AC-2: Kontak berhasil diverifikasi */
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <CheckCircle2
                  className="h-12 w-12 text-orca-status-success"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <h2 className="font-heading text-2xl font-bold text-orca-ink-heading">
                  {M.successTitle}
                </h2>
                <p className="text-sm text-orca-ink-body">{M.successSubtitle}</p>
                <Link
                  href={verifiedSuccess.nextPath}
                  className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-base font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                >
                  {M.continueButton}
                </Link>
              </div>
            ) : noChannelFallback ? (
              /* A7: Tidak ada kanal tersedia */
              <div>
                <h2 className="font-heading text-2xl font-bold leading-8 tracking-[-0.01em] text-orca-ink-heading">
                  {M.pageTitle}
                </h2>
                <div
                  role="alert"
                  className="mt-4 flex gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
                >
                  <AlertCircle
                    className="h-5 w-5 shrink-0 text-orca-status-error"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <p>{M.a7NoChannelAvailable}</p>
                </div>
                <div className="mt-5 grid gap-3">
                  <Button
                    type="button"
                    className="w-full"
                    onClick={() => window.location.reload()}
                  >
                    {M.retryButton}
                  </Button>
                  <Link
                    href={HELP_PATH}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-base font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                  >
                    <LifeBuoy className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                    {M.helpButton}
                  </Link>
                </div>
              </div>
            ) : isInitialLoading ? (
              /* Loading awal (skeleton #E2E8F0) */
              <div>
                <h2 className="font-heading text-2xl font-bold leading-8 tracking-[-0.01em] text-orca-ink-heading">
                  {M.pageTitle}
                </h2>
                <div className="mt-6 animate-pulse space-y-3" aria-busy="true">
                  <div className="h-5 w-3/4 rounded-lg bg-orca-border-subtle" />
                  <div className="h-12 rounded-lg bg-orca-border-subtle" />
                  <div className="h-12 rounded-lg bg-orca-border-subtle" />
                  <div className="h-12 rounded-lg bg-orca-border-subtle" />
                </div>
                <p className="mt-3 text-sm text-orca-ink-muted">{M.sendingInitial}</p>
              </div>
            ) : (
              /* Form Verifikasi OTP Utama */
              <form onSubmit={handleVerify} noValidate>
                <h2 className="font-heading text-2xl font-bold leading-8 tracking-[-0.01em] text-orca-ink-heading">
                  {M.pageTitle}
                </h2>
                <p className="mt-2 text-sm text-orca-ink-body">
                  {M.sentSubtitlePrefix}{' '}
                  <strong className="font-semibold text-orca-ink-heading">
                    {maskedDestination}
                  </strong>
                  .
                </p>

                {/* Petunjuk Mode Prototipe Sandbox (TANPA pernah menampilkan angka OTP statis di UI) */}
                {isPrototypeModeEnabled() && (
                  <div
                    role="note"
                    className="mt-4 flex items-start gap-3 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-xs leading-5 text-orca-ink-heading"
                  >
                    <Info
                      className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <p>{M.prototypeOtpInstruction}</p>
                  </div>
                )}

                {/* Banner Mode Simulasi Development/Sandbox (HANYA bila server mengembalikan kode simulasi dan BUKAN mode prototipe) */}
                {!isPrototypeModeEnabled() && readyData?.config.isSandboxSimulationAllowed && (
                  <div
                    role="status"
                    className="mt-4 rounded-orca-btn border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-heading"
                  >
                    <div className="flex items-start gap-3">
                      <Info
                        className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <div className="flex-1 space-y-2">
                        <p className="text-xs font-medium text-orca-ink-heading">
                          {M.simulationBanner}
                        </p>
                        {challenge?.simulatedOtpCode ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orca-status-info/30 bg-white px-3 py-2">
                            <div>
                              <span className="block text-[11px] font-medium text-orca-ink-muted">
                                Kode OTP Simulasi (Dev/Sandbox)
                              </span>
                              <span
                                data-testid="simulated-otp-code"
                                className="font-mono text-lg font-bold tracking-[0.2em] tabular-nums text-orca-primary"
                              >
                                {challenge.simulatedOtpCode}
                              </span>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="min-h-[48px]"
                              disabled={inputsDisabled}
                              onClick={() => {
                                setCode(challenge.simulatedOtpCode ?? '');
                                setCodeError(null);
                              }}
                            >
                              Isi Kode Uji
                            </Button>
                          </div>
                        ) : (
                          <p className="text-xs text-orca-ink-muted">
                            Klik &ldquo;Kirim Ulang Kode&rdquo; untuk menampilkan kode uji simulasi baru.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Banner A4 Limit / A5 Locked / A6 Provider Error / A9 Unverified */}
                {(banner || isLocked) && (
                  <div
                    role="alert"
                    className={`mt-4 flex gap-3 rounded-orca-btn border p-4 text-sm text-orca-ink-heading ${
                      isLocked || banner?.tone === 'error'
                        ? 'border-orca-status-error bg-orca-status-error-bg'
                        : banner?.tone === 'warning'
                          ? 'border-orca-status-warning bg-orca-status-warning-bg'
                          : 'border-orca-status-info bg-orca-status-info-bg'
                    }`}
                  >
                    {isLocked || banner?.tone === 'error' ? (
                      <AlertCircle
                        className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    ) : banner?.tone === 'warning' ? (
                      <AlertTriangle
                        className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-warning"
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
                      <p>
                        {isLocked && cooldownSeconds > 0 ? (
                          <>
                            {M.a5LockedPrefix}{' '}
                            <strong className="tabular-nums text-orca-ink-heading">
                              {formatMmSs(cooldownSeconds)}
                            </strong>
                            .
                          </>
                        ) : (
                          banner?.message ?? M.a5LockedGeneric
                        )}
                      </p>
                      {banner?.showRetry && (
                        <Button
                          type="button"
                          variant="secondary"
                          className="mt-3 w-full sm:w-auto"
                          onClick={() => handleIssueOrSwitchChannel(selectedChannel, true)}
                          isLoading={isResending}
                        >
                          {M.retryButton}
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Pemilih Kanal Aktif */}
                {readyData && readyData.availableChannels.length > 0 && (
                  <div className="mt-6">
                    <p className="mb-1.5 text-sm font-semibold text-orca-ink-heading">
                      {M.channelLabel}
                    </p>
                    <div
                      className="flex gap-1 rounded-orca-input bg-orca-surface-muted p-1"
                      role="group"
                      aria-label="Kanal pengiriman OTP"
                    >
                      {readyData.availableChannels.map((item) => {
                        const isActive = item.channel === selectedChannel;
                        return (
                          <button
                            key={item.channel}
                            type="button"
                            aria-pressed={isActive}
                            disabled={isVerifying || isResending}
                            onClick={() => {
                              if (item.channel !== selectedChannel) {
                                void handleIssueOrSwitchChannel(item.channel, true);
                              }
                            }}
                            className={`min-h-[48px] flex-1 rounded-md px-3 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-not-allowed disabled:opacity-60 ${
                              isActive
                                ? 'border border-orca-accent bg-white text-orca-primary shadow-sm'
                                : 'text-orca-ink-muted hover:text-orca-ink-heading'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Input 6 Digit OTP */}
                <div className="mt-5">
                  <p
                    id="otp-input-label"
                    className="mb-1.5 text-sm font-semibold text-orca-ink-heading"
                  >
                    {M.codeLabel} <span className="text-orca-status-error">*</span>
                  </p>
                  <OtpInputGroup
                    value={code}
                    onChange={(next) => {
                      setCode(next);
                      if (codeError) setCodeError(null);
                    }}
                    disabled={inputsDisabled}
                    hasError={Boolean(codeError || isExpired)}
                    labelledBy="otp-input-label"
                  />

                  <p className="mt-2 text-xs text-orca-ink-muted">
                    {isLocked ? (
                      M.codeDeactivated
                    ) : isExpired ? (
                      M.codeExpiredShort
                    ) : expirySeconds > 0 ? (
                      <>
                        Kode berlaku{' '}
                        <strong className="font-semibold tabular-nums text-orca-ink-heading">
                          {formatMmSs(expirySeconds)}
                        </strong>
                      </>
                    ) : (
                      M.codeExpiredShort
                    )}
                  </p>
                </div>

                {/* Error inline A1 / A2 / A3 / format */}
                {(codeError || isExpired) && !isLocked && (
                  <div
                    role="alert"
                    className="mt-4 flex gap-3 rounded-orca-btn border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
                  >
                    <AlertCircle
                      className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <p>{codeError || M.a2Expired}</p>
                  </div>
                )}

                {/* Tombol Aksi Utama */}
                <div className="mt-6 grid gap-3">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={verifyDisabled}
                    isLoading={isVerifying}
                    loadingText={M.verifyingButton}
                  >
                    {M.verifyButton}
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    disabled={resendDisabled}
                    isLoading={isResending}
                    loadingText={M.resendingButton}
                    onClick={() => handleIssueOrSwitchChannel(selectedChannel, true)}
                  >
                    {M.resendButton}
                  </Button>

                  <p className="text-center text-xs text-orca-ink-muted">
                    {isResending ? (
                      'Mengirim kode baru...'
                    ) : resendLimitReached ? (
                      'Batas pengiriman ulang tercapai.'
                    ) : cooldownSeconds > 0 ? (
                      <>
                        {M.a4CooldownPrefix}{' '}
                        <strong className="font-semibold tabular-nums text-orca-ink-heading">
                          {cooldownSeconds}
                        </strong>{' '}
                        detik
                      </>
                    ) : (
                      M.a4ReadyToResend
                    )}
                  </p>
                </div>

                <div className="mt-6 grid gap-3 border-t border-orca-border-subtle pt-4">
                  <Link
                    href={HELP_PATH}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-border bg-white px-4 text-base font-semibold text-orca-primary transition-colors hover:bg-orca-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
                  >
                    <LifeBuoy className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                    {M.helpButton}
                  </Link>
                </div>

                <p className="mt-4 flex items-start gap-2 text-xs text-orca-ink-muted">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-orca-status-info"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{M.verificationScopeNote}</span>
                </p>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
