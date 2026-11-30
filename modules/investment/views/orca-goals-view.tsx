'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Plus,
} from 'lucide-react';
import { LOGIN_PATH } from '@/modules/auth/constants/register';
import type { AuthSessionUser } from '@/modules/auth/types/login';
import { Button } from '@/shared/components/ui';
import {
  createFinancialGoalAction,
  deleteFinancialGoalAction,
  loadOrcaGoalsWorkspaceAction,
  updateFinancialGoalAction,
} from '../actions/orca-goals-action';
import { ORCA_GOALS_COPY as C, ORCA_GOALS_PATH } from '../constants/orca-goals';
import type {
  FinancialGoalItem,
  GoalCategory,
  GoalFieldErrors,
  GoalSimulationFrequency,
  OrcaGoalsWorkspaceData,
} from '../types/orca-goals';
import { InvestmentShell } from '../components/investment-shell';
import { OrcaGoalsDetail } from '../components/orca-goals-detail';
import {
  EMPTY_GOAL_FORM_VALUES,
  OrcaGoalsForm,
  type GoalFormValues,
} from '../components/orca-goals-form';
import { OrcaGoalsList } from '../components/orca-goals-list';
import {
  DeleteGoalModal,
  DiscardGoalFormModal,
} from '../components/orca-goals-modals';
import {
  OrcaGoalsStatusScreen,
  type OrcaGoalsStatusVariant,
} from '../components/orca-goals-status-screen';
import { OrcaGoalsSummaryStrip } from '../components/orca-goals-summary-strip';

export type OrcaGoalsInitialState =
  | {
      kind: 'ready';
      data: OrcaGoalsWorkspaceData;
      initialView?: 'list' | 'detail';
    }
  | {
      kind: OrcaGoalsStatusVariant;
      sessionUser: AuthSessionUser;
      message: string;
      reasonDetail?: string;
      actionHref?: string;
      actionLabel?: string;
    };

interface OrcaGoalsViewProps {
  initialState: OrcaGoalsInitialState;
}

function goalToFormValues(goal: FinancialGoalItem): GoalFormValues {
  return {
    goalId: goal.id,
    name: goal.name,
    category: goal.category,
    targetAmountDigits: String(goal.targetAmountIdr),
    targetDate: goal.targetDate,
    manualCurrentAmountDigits:
      goal.manualCurrentAmountIdr != null && goal.manualCurrentAmountIdr > 0
        ? String(goal.manualCurrentAmountIdr)
        : '',
    notes: goal.notes ?? '',
    simulationFrequency: 'MONTHLY',
  };
}

function isFormDirty(values: GoalFormValues, baseline: GoalFormValues): boolean {
  return (
    values.name.trim() !== baseline.name.trim() ||
    values.category !== baseline.category ||
    values.targetAmountDigits !== baseline.targetAmountDigits ||
    values.targetDate !== baseline.targetDate ||
    values.manualCurrentAmountDigits !== baseline.manualCurrentAmountDigits ||
    values.notes.trim() !== baseline.notes.trim()
  );
}

export function OrcaGoalsView({ initialState }: OrcaGoalsViewProps) {
  const router = useRouter();
  const formSectionRef = React.useRef<HTMLDivElement | null>(null);

  const sessionUser =
    initialState.kind === 'ready'
      ? initialState.data.sessionUser
      : initialState.sessionUser;
  const isEmployee = sessionUser.accountType === 'employee';

  const [workspace, setWorkspace] = React.useState<OrcaGoalsWorkspaceData | null>(
    initialState.kind === 'ready' ? initialState.data : null
  );
  const [errorState, setErrorState] = React.useState<{
    variant: OrcaGoalsStatusVariant;
    message: string;
    reasonDetail?: string;
    actionHref?: string;
    actionLabel?: string;
  } | null>(
    initialState.kind !== 'ready'
      ? {
          variant: initialState.kind,
          message: initialState.message,
          reasonDetail: initialState.reasonDetail,
          actionHref: initialState.actionHref,
          actionLabel: initialState.actionLabel,
        }
      : null
  );

  const [viewMode, setViewMode] = React.useState<'list' | 'detail' | 'form'>(
    initialState.kind === 'ready' &&
      initialState.initialView === 'detail' &&
      initialState.data.selectedGoalId
      ? 'detail'
      : 'list'
  );
  const [selectedGoalId, setSelectedGoalId] = React.useState<string | null>(
    initialState.kind === 'ready' ? initialState.data.selectedGoalId : null
  );

  // State formulir tambah/ubah
  const [formValues, setFormValues] = React.useState<GoalFormValues>(EMPTY_GOAL_FORM_VALUES);
  const [formBaseline, setFormBaseline] = React.useState<GoalFormValues>(EMPTY_GOAL_FORM_VALUES);
  const [fieldErrors, setFieldErrors] = React.useState<GoalFieldErrors>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  // State modal hapus & batal
  const [deleteTarget, setDeleteTarget] = React.useState<FinancialGoalItem | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = React.useState(false);

  // State reload & toast
  const [isReloading, setIsReloading] = React.useState(false);
  const [loadBannerError, setLoadBannerError] = React.useState<string | null>(null);
  const [successToast, setSuccessToast] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!successToast) return;
    const timer = window.setTimeout(() => setSuccessToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [successToast]);

  const goals = workspace?.goals ?? [];
  const selectedGoal = React.useMemo(
    () => goals.find((g) => g.id === selectedGoalId) ?? null,
    [goals, selectedGoalId]
  );

  const editingGoal = React.useMemo(
    () => (formValues.goalId ? goals.find((g) => g.id === formValues.goalId) ?? null : null),
    [goals, formValues.goalId]
  );

  const isBusy = isSaving || isDeleting || isReloading;

  async function handleReload() {
    setIsReloading(true);
    setLoadBannerError(null);
    try {
      const result = await loadOrcaGoalsWorkspaceAction();
      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          router.push(`${LOGIN_PATH}?reason=session_expired`);
          return;
        }
        if (workspace) {
          setLoadBannerError(result.message);
        } else {
          setErrorState({
            variant:
              result.code === 'ROLE_NOT_ALLOWED'
                ? 'forbidden_role'
                : result.code === 'INACTIVE_ACCOUNT'
                  ? 'inactive_account'
                  : 'unavailable',
            message: result.message,
            reasonDetail: result.reasonDetail,
            actionHref: result.actionHref,
            actionLabel: result.actionLabel,
          });
        }
        return;
      }

      setWorkspace(result.data);
      setErrorState(null);
    } catch {
      if (workspace) {
        setLoadBannerError(C.a7LoadError);
      } else {
        setErrorState({
          variant: 'unavailable',
          message: C.a7LoadError,
        });
      }
    } finally {
      setIsReloading(false);
    }
  }

  function openCreateForm() {
    setFormValues(EMPTY_GOAL_FORM_VALUES);
    setFormBaseline(EMPTY_GOAL_FORM_VALUES);
    setFieldErrors({});
    setSubmitError(null);
    setViewMode('form');
    window.setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }

  function openEditForm(goal: FinancialGoalItem) {
    const nextVals = goalToFormValues(goal);
    setSelectedGoalId(goal.id);
    setFormValues(nextVals);
    setFormBaseline(nextVals);
    setFieldErrors({});
    setSubmitError(null);
    setViewMode('form');
    window.setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }

  function openDetail(goal: FinancialGoalItem) {
    setSelectedGoalId(goal.id);
    setViewMode('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleBackToList() {
    setViewMode('list');
    setSelectedGoalId(null);
    if (
      typeof window !== 'undefined' &&
      window.location.pathname !== ORCA_GOALS_PATH
    ) {
      router.push(ORCA_GOALS_PATH);
    }
  }

  function handleRequestCancelForm() {
    if (isFormDirty(formValues, formBaseline)) {
      setIsDiscardModalOpen(true);
      return;
    }
    resetFormToList();
  }

  function resetFormToList() {
    setIsDiscardModalOpen(false);
    setFormValues(EMPTY_GOAL_FORM_VALUES);
    setFormBaseline(EMPTY_GOAL_FORM_VALUES);
    setFieldErrors({});
    setSubmitError(null);
    setViewMode('list');
  }

  async function handleSubmitForm(payload: {
    goalId: string | null;
    name: string;
    category: GoalCategory;
    targetAmountIdr: number;
    targetDate: string;
    manualCurrentAmountIdr: number | null;
    notes: string | null;
    simulationFrequency: GoalSimulationFrequency;
  }) {
    setIsSaving(true);
    setSubmitError(null);
    setFieldErrors({});

    try {
      const result =
        payload.goalId !== null
          ? await updateFinancialGoalAction({
              goalId: payload.goalId,
              name: payload.name,
              category: payload.category,
              targetAmountIdr: payload.targetAmountIdr,
              targetDate: payload.targetDate,
              manualCurrentAmountIdr: payload.manualCurrentAmountIdr,
              notes: payload.notes,
              simulationFrequency: payload.simulationFrequency,
            })
          : await createFinancialGoalAction({
              name: payload.name,
              category: payload.category,
              targetAmountIdr: payload.targetAmountIdr,
              targetDate: payload.targetDate,
              manualCurrentAmountIdr: payload.manualCurrentAmountIdr,
              notes: payload.notes,
              simulationFrequency: payload.simulationFrequency,
            });

      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          router.push(`${LOGIN_PATH}?reason=session_expired`);
          return;
        }
        if (result.code === 'FORBIDDEN_OWNER') {
          setErrorState({
            variant: 'forbidden_owner',
            message: result.message,
          });
          return;
        }
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setFieldErrors(result.fieldErrors);
        }
        setSubmitError(result.code === 'VALIDATION_ERROR' ? null : result.message);
        return;
      }

      setWorkspace(result.workspace);
      setFormValues(EMPTY_GOAL_FORM_VALUES);
      setFormBaseline(EMPTY_GOAL_FORM_VALUES);
      setFieldErrors({});
      setSubmitError(null);
      setSelectedGoalId(null);
      setViewMode('list');
      setSuccessToast(result.message);
    } catch {
      setSubmitError(C.a7SaveError);
    } finally {
      setIsSaving(false);
    }
  }

  function handleOpenDeleteModal(goal: FinancialGoalItem) {
    setDeleteTarget(goal);
    setDeleteError(null);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const result = await deleteFinancialGoalAction({
        goalId: deleteTarget.id,
        confirmDelete: true,
      });

      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          router.push(`${LOGIN_PATH}?reason=session_expired`);
          return;
        }
        if (result.code === 'FORBIDDEN_OWNER') {
          setDeleteTarget(null);
          setErrorState({
            variant: 'forbidden_owner',
            message: result.message,
          });
          return;
        }
        setDeleteError(result.message || C.a7DeleteError);
        return;
      }

      setWorkspace(result.workspace);
      setDeleteTarget(null);
      if (selectedGoalId === result.deletedGoalId) {
        setSelectedGoalId(null);
        setViewMode('list');
      }
      if (formValues.goalId === result.deletedGoalId) {
        setFormValues(EMPTY_GOAL_FORM_VALUES);
        setFormBaseline(EMPTY_GOAL_FORM_VALUES);
      }
      setSuccessToast(result.message);
    } catch {
      setDeleteError(C.a7DeleteError);
    } finally {
      setIsDeleting(false);
    }
  }

  const showInlineDesktopForm =
    Boolean(workspace) &&
    !errorState &&
    (viewMode === 'form' || (viewMode === 'list' && goals.length > 0));

  return (
    <InvestmentShell user={sessionUser} activeNav="orca-goals">
      <div className="space-y-4 lg:space-y-6">
        {/* Toast Sukses (AC-2, A4, A5) */}
        {successToast && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-3 rounded-xl border border-orca-status-success bg-orca-status-success-bg p-4 text-sm text-orca-ink-heading shadow-orca-card"
          >
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-success"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="flex-1">{successToast}</p>
          </div>
        )}

        {/* Header Halaman & Tombol + Tambah Tujuan (wf21 & mo21) */}
        <div>
          <p className="hidden text-sm text-orca-ink-muted lg:block">
            {isEmployee ? C.breadcrumbParentEmployee : C.breadcrumbParentIndividual}{' '}
            <span className="mx-1" aria-hidden="true">
              /
            </span>{' '}
            <span className="font-semibold text-orca-ink-heading">
              {C.breadcrumbCurrent}
            </span>
          </p>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-heading text-2xl font-bold leading-8 tracking-tight text-orca-ink-heading lg:text-[28px] lg:leading-9">
              {C.pageTitle}
            </h1>

            {!errorState && (
              <Button
                type="button"
                variant="primary"
                disabled={isBusy}
                leftIcon={<Plus className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
                onClick={openCreateForm}
                className={viewMode !== 'list' ? 'hidden lg:inline-flex' : 'w-auto'}
              >
                {C.addButton}
              </Button>
            )}
          </div>
        </div>

        {/* Disclaimer Informasional AC-5 (wf21 & mo21) */}
        {!errorState && (
          <div
            role="note"
            className={`flex items-start gap-3 rounded-xl border border-orca-status-info bg-orca-status-info-bg p-4 text-sm text-orca-ink-body ${
              viewMode === 'list' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-info"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{C.disclaimerMain}</p>
          </div>
        )}

        {/* Banner Gagal Memuat Ulang (A7) */}
        {loadBannerError && !errorState && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-orca-status-error bg-orca-status-error-bg p-4 text-sm text-orca-ink-heading"
          >
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-orca-status-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="flex-1">
              <p>{loadBannerError}</p>
              <button
                type="button"
                disabled={isReloading}
                onClick={handleReload}
                className="-mb-2 mt-1 inline-flex min-h-[48px] items-center rounded font-semibold text-orca-secondary underline underline-offset-4 hover:text-orca-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
              >
                {C.retryButton}
              </button>
            </div>
          </div>
        )}

        {/* Layar Status Penuh (A6, Role Forbidden, Inactive, Unavailable) */}
        {errorState && (
          <OrcaGoalsStatusScreen
            variant={errorState.variant}
            message={errorState.message}
            reasonDetail={errorState.reasonDetail}
            actionHref={errorState.actionHref}
            actionLabel={errorState.actionLabel}
            isRetrying={isReloading}
            onRetry={handleReload}
          />
        )}

        {/* Konten Utama Orca Goals */}
        {!errorState && workspace && (
          <div className="space-y-4 lg:space-y-6">
            {/* Ringkasan Progres Gabungan & Referensi Portofolio (tampil bila ada tujuan & pada tampilan list) */}
            {goals.length > 0 && viewMode === 'list' && (
              <OrcaGoalsSummaryStrip
                summary={workspace.summary}
                referenceContext={workspace.referenceContext}
                isEmployee={isEmployee}
              />
            )}

            {/* Daftar Tujuan (Mobile: hanya di mode list; Desktop: selalu tampil di atas form/detail) */}
            <div className={viewMode === 'list' ? 'block' : 'hidden lg:block'}>
              <OrcaGoalsList
                goals={goals}
                selectedGoalId={selectedGoalId}
                disabled={isBusy}
                onSelectDetail={openDetail}
                onEdit={openEditForm}
                onRequestDelete={handleOpenDeleteModal}
                onCreateFirst={openCreateForm}
              />
            </div>

            {/* Detail Tujuan (tampil saat mode detail) */}
            {viewMode === 'detail' && selectedGoal && (
              <OrcaGoalsDetail
                goal={selectedGoal}
                referenceContext={workspace.referenceContext}
                isEmployee={isEmployee}
                disabled={isBusy}
                onBack={handleBackToList}
                onEdit={openEditForm}
                onRequestDelete={handleOpenDeleteModal}
              />
            )}

            {/* Formulir Tambah / Ubah Tujuan (sesuai wf21 & mo21: tampil penuh di mobile mode form, dan kartu bawah di desktop) */}
            {showInlineDesktopForm && (
              <div
                ref={formSectionRef}
                className={viewMode === 'form' ? 'block' : 'hidden lg:block'}
              >
                <OrcaGoalsForm
                  values={formValues}
                  fieldErrors={fieldErrors}
                  submitError={submitError}
                  isSubmitting={isSaving}
                  activeMonthlyContributionIdr={
                    workspace.referenceContext.activeMonthlyContributionIdr
                  }
                  existingPortfolioShareIdr={
                    editingGoal?.progress.portfolioReferenceShareIdr ?? 0
                  }
                  onChange={setFormValues}
                  onFieldErrorsChange={setFieldErrors}
                  onSubmit={handleSubmitForm}
                  onCancel={handleRequestCancelForm}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Konfirmasi Hapus (A5) */}
      <DeleteGoalModal
        isOpen={Boolean(deleteTarget)}
        goalName={deleteTarget?.name ?? ''}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onClose={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        onConfirm={handleConfirmDelete}
      />

      {/* Modal Konfirmasi Batal Pengisian (A3) */}
      <DiscardGoalFormModal
        isOpen={isDiscardModalOpen}
        onClose={() => setIsDiscardModalOpen(false)}
        onConfirmDiscard={resetFormToList}
      />
    </InvestmentShell>
  );
}
