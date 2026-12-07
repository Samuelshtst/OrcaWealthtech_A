'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Receipt,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { DASHBOARD_ROUTES } from '@/modules/auth/constants/login';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Modal } from '@/shared/components/ui/modal';
import { formatRupiah } from '@/shared/lib/format';
import {
  createInvestmentOrderAction,
  simulateOrderSettlementAction,
} from '../actions/investment-order-action';
import { InvestmentOrderConfirmStep } from '../components/investment-order-confirm-step';
import { InvestmentOrderPrerequisites } from '../components/investment-order-prerequisites';
import { InvestmentOrderProductStep } from '../components/investment-order-product-step';
import { InvestmentOrderReceiptStep } from '../components/investment-order-receipt-step';
import {
  InvestmentOrderSonarStep,
  type TriAnswer,
} from '../components/investment-order-sonar-step';
import { InvestmentOrderStepIndicator } from '../components/investment-order-step-indicator';
import { InvestmentShell } from '../components/investment-shell';
import {
  buildInvestmentOrderDetailPath,
  INVESTMENT_ORDER_COPY as C,
  INVESTMENT_ORDER_PATH,
  INVESTMENT_ORDER_STATUS_META,
} from '../constants/investment-order';
import { createProductOrderSchema, toInvestmentOrderFieldErrors } from '../schemas/investment-order-schema';
import type {
  InvestmentOrderSummary,
  InvestmentOrderWorkspaceData,
  InvestmentOrderWorkspaceInitialState,
} from '../types/investment-order';

interface InvestmentOrderViewProps {
  initialState: InvestmentOrderWorkspaceInitialState;
}

function createOrderIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ord-${crypto.randomUUID()}`;
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Tampilan utama PB-29 (/pesan-investasi & /pesan-investasi/[orderId]) sesuai wf29 & mo29:
 * - Gerbang prasyarat KYC, Akun Investor Aktif, dan Persetujuan Investasi (A1-A3).
 * - Wizard 4 langkah: Produk & Nominal -> Refleksi Orca Sonar -> Konfirmasi -> Pesanan Dibuat (handoff PB-30).
 * - Daftar pesanan pembelian langsung milik pengguna.
 */
export function InvestmentOrderView({ initialState }: InvestmentOrderViewProps) {
  const initialData = initialState.kind === 'ready' ? initialState.data : null;

  const [workspace, setWorkspace] = React.useState<InvestmentOrderWorkspaceData | null>(initialData);
  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(
    initialData?.focusedOrder ? 4 : 1
  );
  const [selectedProductId, setSelectedProductId] = React.useState<string>(
    initialData?.preselectedProductId ?? ''
  );
  const [nominalDigits, setNominalDigits] = React.useState<string>('1000000');
  const [selectedChannelCode, setSelectedChannelCode] = React.useState<string>(
    initialData?.paymentChannels[0]?.code ?? ''
  );
  const [sonarAnswers, setSonarAnswers] = React.useState<[TriAnswer, TriAnswer, TriAnswer]>([
    null,
    null,
    null,
  ]);
  const [reminderAcknowledged, setReminderAcknowledged] = React.useState(false);
  const [purchaseTermsAccepted, setPurchaseTermsAccepted] = React.useState(false);
  const [activeOrder, setActiveOrder] = React.useState<InvestmentOrderSummary | null>(
    initialData?.focusedOrder ?? null
  );
  const [isCancelModalOpen, setIsCancelModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSimulatingSettlement, setIsSimulatingSettlement] = React.useState(false);
  const [settlementError, setSettlementError] = React.useState<string | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [termsError, setTermsError] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<{
    tone: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);

  const idempotencyKeyRef = React.useRef<string>(createOrderIdempotencyKey());

  React.useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Akses pesanan milik pengguna lain ditolak
  if (initialState.kind === 'forbidden') {
    return (
      <InvestmentShell user={initialState.sessionUser} activeNav="pesan-investasi">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <ShieldAlert
              className="h-12 w-12 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-2xl font-bold text-orca-ink-heading">
              {C.forbiddenTitle}
            </h1>
            <p className="max-w-md text-sm text-orca-ink-body">{initialState.message}</p>
            <Link
              href={INVESTMENT_ORDER_PATH}
              className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-orca-btn bg-orca-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto sm:min-w-[200px]"
            >
              {C.forbiddenBackCta}
            </Link>
          </div>
        </Card>
      </InvestmentShell>
    );
  }

  // Peran bukan karyawan/customer individu
  if (initialState.kind === 'role_not_allowed') {
    const dashboardHref = DASHBOARD_ROUTES[initialState.sessionUser.accountType].path;
    return (
      <InvestmentShell user={initialState.sessionUser} activeNav="pesan-investasi">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <ShieldAlert
              className="h-12 w-12 text-orca-status-warning"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-2xl font-bold text-orca-ink-heading">
              {C.roleNotAllowedTitle}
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

  // Gagal memuat data produk (A10)
  if (initialState.kind === 'load_failed' || !workspace) {
    const fallbackUser =
      initialState.kind === 'load_failed'
        ? initialState.sessionUser
        : initialState.data.sessionUser;
    return (
      <InvestmentShell user={fallbackUser} activeNav="pesan-investasi">
        <Card className="mx-auto max-w-xl p-6 text-center lg:p-8">
          <div className="mx-auto flex flex-col items-center gap-3">
            <AlertCircle
              className="h-12 w-12 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <h1 className="font-heading text-xl font-bold text-orca-ink-heading">
              Informasi Produk Belum Dapat Dimuat
            </h1>
            <p className="text-sm text-orca-ink-body">
              {initialState.kind === 'load_failed'
                ? initialState.message
                : C.productLoadFailedBanner}
            </p>
            <Button
              type="button"
              variant="primary"
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
              onClick={() => window.location.reload()}
              className="mt-2"
            >
              {C.retryButton}
            </Button>
          </div>
        </Card>
      </InvestmentShell>
    );
  }

  const selectedProduct =
    workspace.products.find((p) => p.id === selectedProductId) ?? workspace.products[0] ?? null;
  const selectedChannel =
    workspace.paymentChannels.find((ch) => ch.code === selectedChannelCode) ?? null;
  const numericNominal = nominalDigits ? Number(nominalDigits) : 0;
  const sonarNoCount = sonarAnswers.filter((a) => a === false).length;

  const resetDraft = () => {
    setStep(1);
    setSonarAnswers([null, null, null]);
    setReminderAcknowledged(false);
    setPurchaseTermsAccepted(false);
    setActiveOrder(null);
    setServerError(null);
    setTermsError(null);
    setSettlementError(null);
    idempotencyKeyRef.current = createOrderIdempotencyKey();
  };

  const handleSimulateSettlement = async (orderId: string) => {
    setSettlementError(null);
    setIsSimulatingSettlement(true);
    try {
      const res = await simulateOrderSettlementAction({ orderId });
      if (!res.ok) {
        setSettlementError(res.message);
        return;
      }
      setWorkspace(res.workspace);
      setActiveOrder(res.order);
      setToast({
        tone: res.idempotentHit ? 'info' : 'success',
        message: res.message,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSettlementError('Simulasi settlement belum dapat diproses saat ini. Silakan coba lagi.');
    } finally {
      setIsSimulatingSettlement(false);
    }
  };

  const handleConfirmOrder = async () => {
    if (!selectedProduct || !selectedProduct.minAmountIdr) {
      setServerError(C.productUnavailableBanner);
      return;
    }

    const payload = {
      productId: selectedProduct.id,
      orderAmount: numericNominal,
      investorAccountStatus: selectedProduct.hasActiveInvestorAccount ? 'ACTIVE' : 'INACTIVE',
      purchaseTermsAccepted,
      paymentChannelCode: selectedChannelCode || null,
      sonarReflection: {
        q1Answer: sonarAnswers[0],
        q2Answer: sonarAnswers[1],
        q3Answer: sonarAnswers[2],
        reminderAcknowledged,
      },
      idempotencyKey: idempotencyKeyRef.current,
    };

    const clientCheck = createProductOrderSchema({
      minAmountIdr: selectedProduct.minAmountIdr,
      maxAmountIdr: selectedProduct.maxAmountIdr,
      stepAmountIdr: selectedProduct.stepAmountIdr,
    }).safeParse(payload);

    if (!clientCheck.success) {
      const fErrors = toInvestmentOrderFieldErrors(clientCheck.error);
      setTermsError(fErrors.purchaseTermsAccepted ?? null);
      if (!fErrors.purchaseTermsAccepted) {
        setServerError(clientCheck.error.issues[0]?.message ?? C.saveFailedBanner);
      }
      return;
    }

    setTermsError(null);
    setServerError(null);
    setIsSubmitting(true);

    try {
      const res = await createInvestmentOrderAction(payload);
      if (!res.ok) {
        setServerError(res.message);
        if (res.fieldErrors?.purchaseTermsAccepted) {
          setTermsError(res.fieldErrors.purchaseTermsAccepted);
        }
        return;
      }

      setWorkspace(res.workspace);
      setActiveOrder(res.order);
      setStep(4);
      setToast({
        tone: res.idempotentHit ? 'info' : 'success',
        message: res.message,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const showPrerequisiteGate = !workspace.prerequisites.allFulfilled && !activeOrder;

  return (
    <InvestmentShell user={workspace.sessionUser} activeNav="pesan-investasi">
      <div className="mx-auto max-w-[820px]">
        {/* Breadcrumb */}
        <p className="text-xs font-medium text-orca-ink-muted">
          {C.breadcrumbRoot} <span className="mx-1">/</span>{' '}
          <span className="font-semibold text-orca-ink-heading">{C.breadcrumbCurrent}</span>
        </p>

        {/* Judul */}
        <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
          {C.pageTitle}
        </h1>

        {/* Mode Simulasi */}
        <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-orca-status-info">
          <FlaskConical className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{C.simulationNotice}</span>
        </p>

        {/* Indikator 4 Langkah */}
        <InvestmentOrderStepIndicator currentStep={showPrerequisiteGate ? 1 : step} />

        {/* Toast Feedback */}
        {toast && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-3 rounded-orca-btn border p-4 text-sm text-orca-ink-heading ${
              toast.tone === 'success'
                ? 'border-orca-status-success bg-orca-status-success-bg'
                : toast.tone === 'error'
                  ? 'border-orca-status-error bg-orca-status-error-bg'
                  : 'border-orca-status-info bg-orca-status-info-bg'
            }`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <p>{toast.message}</p>
          </div>
        )}

        {/* Konten Utama */}
        <div className="mt-5">
          {showPrerequisiteGate ? (
            <InvestmentOrderPrerequisites
              items={workspace.prerequisites.items}
              blockingMessage={workspace.prerequisites.blockingMessage}
            />
          ) : step === 1 ? (
            <InvestmentOrderProductStep
              accountType={workspace.sessionUser.accountType}
              products={workspace.products}
              paymentChannels={workspace.paymentChannels}
              selectedProductId={selectedProduct?.id ?? ''}
              nominalDigits={nominalDigits}
              selectedChannelCode={selectedChannelCode}
              onSelectProduct={(id) => {
                setSelectedProductId(id);
                idempotencyKeyRef.current = createOrderIdempotencyKey();
              }}
              onChangeNominalDigits={(digits) => {
                setNominalDigits(digits);
                idempotencyKeyRef.current = createOrderIdempotencyKey();
              }}
              onSelectChannel={(code) => {
                setSelectedChannelCode(code);
                idempotencyKeyRef.current = createOrderIdempotencyKey();
              }}
              onContinue={() => {
                setStep(2);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenCancelModal={() => setIsCancelModalOpen(true)}
            />
          ) : step === 2 ? (
            <InvestmentOrderSonarStep
              answers={sonarAnswers}
              reminderAcknowledged={reminderAcknowledged}
              onChangeAnswer={(index, value) => {
                setSonarAnswers((prev) => {
                  const next: [TriAnswer, TriAnswer, TriAnswer] = [...prev];
                  next[index] = value;
                  const stillHasNo = next.some((item) => item === false);
                  if (!stillHasNo) {
                    setReminderAcknowledged(false);
                  }
                  return next;
                });
              }}
              onChangeReminderAcknowledged={setReminderAcknowledged}
              onContinue={() => {
                setServerError(null);
                setTermsError(null);
                setStep(3);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onBack={() => setStep(1)}
            />
          ) : step === 3 && selectedProduct ? (
            <InvestmentOrderConfirmStep
              product={selectedProduct}
              orderAmountIdr={numericNominal}
              selectedChannel={selectedChannel}
              sonarNoCount={sonarNoCount}
              purchaseTermsAccepted={purchaseTermsAccepted}
              isSubmitting={isSubmitting}
              serverError={serverError}
              termsError={termsError}
              onChangePurchaseTerms={(checked) => {
                setPurchaseTermsAccepted(checked);
                if (checked) setTermsError(null);
              }}
              onConfirm={handleConfirmOrder}
              onEdit={() => setStep(2)}
              onOpenCancelModal={() => setIsCancelModalOpen(true)}
            />
          ) : activeOrder ? (
            <InvestmentOrderReceiptStep
              order={activeOrder}
              onCreateAnother={resetDraft}
              onSimulateSettlement={handleSimulateSettlement}
              isSimulatingSettlement={isSimulatingSettlement}
              settlementError={settlementError}
            />
          ) : null}
        </div>

        {/* Daftar Pesanan Pembelian Langsung Terbaru */}
        {workspace.recentOrders.length > 0 && (
          <Card className="mt-6 p-5 lg:p-6">
            <div className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
              <h2 className="font-heading text-base font-semibold text-orca-ink-heading">
                {C.recentOrdersHeading}
              </h2>
            </div>
            <ul className="mt-4 divide-y divide-orca-border-subtle">
              {workspace.recentOrders.map((ord) => {
                const stMeta = INVESTMENT_ORDER_STATUS_META[ord.orderStatus];
                return (
                  <li
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-orca-ink-heading tabular-nums">
                          {ord.referenceCode}
                        </span>
                        <Badge
                          variant={stMeta.badgeVariant}
                          size="sm"
                          className="normal-case tracking-normal"
                        >
                          {stMeta.badgeLabel}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-orca-ink-heading">
                        {ord.productName}
                      </p>
                      <p className="text-xs text-orca-ink-muted tabular-nums">
                        {formatRupiah(ord.orderAmountIdr)} · {ord.createdAtLabel}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={buildInvestmentOrderDetailPath(ord.id)}
                        className="inline-flex min-h-[48px] items-center rounded-orca-btn border border-orca-border bg-white px-4 text-xs font-semibold text-orca-primary hover:bg-orca-surface-muted"
                      >
                        Detail
                      </Link>
                      {ord.orderStatus === 'PENDING_PAYMENT' && (
                        <Link
                          href={ord.paymentHandoffUrl}
                          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-orca-btn bg-orca-primary px-4 text-xs font-semibold text-white hover:bg-orca-primary-hover"
                        >
                          <span>Bayar</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </div>

      {/* Modal Konfirmasi Pembatalan Sebelum Konfirmasi Akhir (A8) */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title={C.cancelModalTitle}
        description={C.cancelModalBody}
        confirmText={C.cancelModalConfirm}
        cancelText={C.cancelModalKeep}
        isDestructive
        onConfirm={() => {
          setIsCancelModalOpen(false);
          resetDraft();
        }}
      />
    </InvestmentShell>
  );
}
