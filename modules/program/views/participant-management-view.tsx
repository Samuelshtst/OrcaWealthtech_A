'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { CompanyDashboardShell } from '@/modules/dashboard/components/company-dashboard-shell';
import { Button } from '@/shared/components/ui';
import { cn } from '@/shared/lib/utils';
import {
  createEmployeeInvitationAction,
  deactivateParticipantAction,
  loadParticipantManagementAction,
  resendEmployeeInvitationAction,
  revokeEmployeeInvitationAction,
} from '../actions/participant-management-action';
import {
  CreateInvitationForm,
  type CreateInvitationFormValues,
} from '../components/create-invitation-form';
import { InvitationCodeModal } from '../components/invitation-code-modal';
import { InvitationListCard } from '../components/invitation-list-card';
import {
  DeactivateParticipantConfirmModal,
  RevokeInvitationConfirmModal,
} from '../components/participant-confirm-modals';
import { ParticipantListCard } from '../components/participant-list-card';
import {
  ParticipantLoadingSkeleton,
  ParticipantStatusScreen,
} from '../components/participant-status-screen';
import { ParticipantSummaryCard } from '../components/participant-summary-card';
import { PARTICIPANT_COPY as C } from '../constants/participant-management';
import type {
  CompanyParticipantItem,
  CreateEmployeeInvitationFieldErrors,
  CreateEmployeeInvitationFieldName,
  EmployeeInvitationItem,
  ParticipantManagementData,
  ParticipantManagementInitialState,
} from '../types/participant-management';

interface ParticipantManagementViewProps {
  initialState: ParticipantManagementInitialState;
}

type BannerTone = 'success' | 'error' | 'warning' | 'info';

interface BannerState {
  tone: BannerTone;
  message: string;
  canRetry?: boolean;
}

const BANNER_STYLES: Record<
  BannerTone,
  { Icon: typeof Info; iconColor: string; boxClass: string }
> = {
  success: {
    Icon: CheckCircle2,
    iconColor: 'text-orca-status-success',
    boxClass: 'border-orca-status-success bg-orca-status-success-bg',
  },
  error: {
    Icon: AlertCircle,
    iconColor: 'text-orca-status-error',
    boxClass: 'border-orca-status-error bg-orca-status-error-bg',
  },
  warning: {
    Icon: AlertTriangle,
    iconColor: 'text-orca-status-warning',
    boxClass: 'border-orca-status-warning bg-orca-status-warning-bg',
  },
  info: {
    Icon: Info,
    iconColor: 'text-orca-status-info',
    boxClass: 'border-orca-status-info bg-orca-status-info-bg',
  },
};

function recomputeSummary(
  invitations: EmployeeInvitationItem[],
  participants: CompanyParticipantItem[]
) {
  return {
    activeInvitationsCount: invitations.filter((item) => item.status === 'active').length,
    totalParticipantsCount: participants.length,
    activeParticipantsCount: participants.filter(
      (item) => item.membershipStatus === 'active'
    ).length,
    pendingParticipantsCount: participants.filter(
      (item) => item.membershipStatus === 'pending_verification'
    ).length,
  };
}

/**
 * Orkestrator tampilan utama PB-13 (Undangan dan Pengelolaan Peserta Karyawan)
 * sesuai wf13 & mo13.
 */
export function ParticipantManagementView({
  initialState,
}: ParticipantManagementViewProps) {
  const [screenState, setScreenState] =
    React.useState<ParticipantManagementInitialState>(initialState);
  const [activeTab, setActiveTab] = React.useState<'invitations' | 'participants'>(
    'invitations'
  );
  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [isMobileFormOpen, setIsMobileFormOpen] = React.useState(false);
  const [isCreating, setIsCreating] = React.useState(false);
  const [isReloading, setIsReloading] = React.useState(false);
  const [formResetSignal, setFormResetSignal] = React.useState(0);
  const [formServerErrors, setFormServerErrors] =
    React.useState<CreateEmployeeInvitationFieldErrors>({});

  const [generatedCodeModal, setGeneratedCodeModal] = React.useState<{
    rawCode: string;
    inviteeEmail?: string | null;
  } | null>(null);

  const [revokeTarget, setRevokeTarget] =
    React.useState<EmployeeInvitationItem | null>(null);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);
  const [resendingId, setResendingId] = React.useState<string | null>(null);

  const [deactivateTarget, setDeactivateTarget] =
    React.useState<CompanyParticipantItem | null>(null);
  const [deactivatingUserId, setDeactivatingUserId] = React.useState<string | null>(null);

  const [isSessionExpired, setIsSessionExpired] = React.useState(false);
  const lastCreateValuesRef = React.useRef<CreateInvitationFormValues | null>(null);

  const shellUser =
    screenState.kind === 'ready' ? screenState.data.user : screenState.sessionUser;

  const updateReadyData = React.useCallback(
    (updater: (prev: ParticipantManagementData) => ParticipantManagementData) => {
      setScreenState((prev) => {
        if (prev.kind !== 'ready') return prev;
        return { kind: 'ready', data: updater(prev.data) };
      });
    },
    []
  );

  const handleReload = React.useCallback(
    async (companyId?: string) => {
      setIsReloading(true);
      setBanner(null);

      try {
        const result = await loadParticipantManagementAction(
          companyId ? { companyId } : undefined
        );

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          if (result.code === 'FORBIDDEN_NON_ADMIN') {
            setScreenState({
              kind: 'non_admin',
              sessionUser: shellUser,
              message: result.message,
              fallbackPath: result.fallbackPath,
              fallbackLabel: result.fallbackLabel,
            });
            return;
          }
          if (result.code === 'FORBIDDEN_ORG_SCOPE') {
            setScreenState({
              kind: 'cross_org_forbidden',
              sessionUser: shellUser,
              message: result.message,
            });
            return;
          }
          if (screenState.kind === 'ready') {
            setBanner({
              tone: 'error',
              message: result.message,
              canRetry: true,
            });
          } else {
            setScreenState({
              kind: 'load_failed',
              sessionUser: shellUser,
              message: result.message,
            });
          }
          return;
        }

        setIsSessionExpired(false);
        setScreenState({ kind: 'ready', data: result.data });
      } finally {
        setIsReloading(false);
      }
    },
    [screenState.kind, shellUser]
  );

  const handleCreateInvitation = React.useCallback(
    async (values: CreateInvitationFormValues) => {
      if (screenState.kind !== 'ready') return;
      lastCreateValuesRef.current = values;
      setIsCreating(true);
      setFormServerErrors({});
      setBanner(null);

      try {
        const result = await createEmployeeInvitationAction({
          companyId: screenState.data.company.companyId,
          expiryDays: values.expiryDays,
          maxUses: values.maxUses,
          inviteeEmail: values.inviteeEmail,
          inviteeName: values.inviteeName,
          employeeNumber: values.employeeNumber,
          department: values.department,
          jobPosition: values.jobPosition,
        });

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          if (result.code === 'FORBIDDEN_ORG_SCOPE') {
            setScreenState({
              kind: 'cross_org_forbidden',
              sessionUser: shellUser,
              message: result.message,
            });
            return;
          }
          if (
            result.code === 'VALIDATION_ERROR' ||
            result.code === 'DUPLICATE_ACTIVE_INVITATION' ||
            result.code === 'ALREADY_PARTICIPANT'
          ) {
            if (result.fieldErrors) {
              setFormServerErrors(result.fieldErrors);
            }
            setBanner({
              tone: 'error',
              message: result.message,
            });
            return;
          }

          setBanner({
            tone: 'error',
            message: result.message,
            canRetry:
              result.code === 'SERVICE_UNAVAILABLE' || result.code === 'CREATE_FAILED',
          });
          return;
        }

        updateReadyData((prev) => {
          const nextInvitations = [result.invitation, ...prev.invitations];
          return {
            ...prev,
            invitations: nextInvitations,
            summary: recomputeSummary(nextInvitations, prev.participants),
          };
        });

        setActiveTab('invitations');
        setIsMobileFormOpen(false);
        setFormResetSignal((prev) => prev + 1);
        setBanner({
          tone: result.deliveryFailed ? 'warning' : 'success',
          message: result.message,
        });

        if (!result.deliveryFailed) {
          setGeneratedCodeModal({
            rawCode: result.rawInviteCode,
            inviteeEmail: result.invitation.inviteeEmail,
          });
        }
      } finally {
        setIsCreating(false);
      }
    },
    [screenState, shellUser, updateReadyData]
  );

  const handleResendInvitation = React.useCallback(
    async (invitation: EmployeeInvitationItem) => {
      if (screenState.kind !== 'ready') return;
      setResendingId(invitation.id);
      setBanner({ tone: 'info', message: 'Mengirim ulang undangan...' });

      try {
        const result = await resendEmployeeInvitationAction({
          companyId: screenState.data.company.companyId,
          invitationId: invitation.id,
        });

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setIsSessionExpired(true);
            return;
          }
          setBanner({ tone: 'error', message: result.message });
          return;
        }

        updateReadyData((prev) => {
          const nextInvitations = prev.invitations.map((item) =>
            item.id === result.invitation.id ? result.invitation : item
          );
          return {
            ...prev,
            invitations: nextInvitations,
            summary: recomputeSummary(nextInvitations, prev.participants),
          };
        });

        setBanner({
          tone: result.deliveryFailed ? 'warning' : 'success',
          message: result.message,
        });

        if (!result.deliveryFailed) {
          setGeneratedCodeModal({
            rawCode: result.rawInviteCode,
            inviteeEmail: result.invitation.inviteeEmail,
          });
        }
      } finally {
        setResendingId(null);
      }
    },
    [screenState, updateReadyData]
  );

  const handleConfirmRevoke = React.useCallback(
    async (reason?: string) => {
      if (screenState.kind !== 'ready' || !revokeTarget) return;
      const targetId = revokeTarget.id;
      setRevokingId(targetId);

      try {
        const result = await revokeEmployeeInvitationAction({
          companyId: screenState.data.company.companyId,
          invitationId: targetId,
          reason,
        });

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setRevokeTarget(null);
            setIsSessionExpired(true);
            return;
          }
          setRevokeTarget(null);
          setBanner({ tone: 'error', message: result.message });
          return;
        }

        updateReadyData((prev) => {
          const nextInvitations = prev.invitations.map((item) =>
            item.id === result.invitation.id ? result.invitation : item
          );
          return {
            ...prev,
            invitations: nextInvitations,
            summary: recomputeSummary(nextInvitations, prev.participants),
          };
        });

        setRevokeTarget(null);
        setBanner({ tone: 'success', message: result.message });
      } finally {
        setRevokingId(null);
      }
    },
    [revokeTarget, screenState, updateReadyData]
  );

  const handleConfirmDeactivate = React.useCallback(
    async (reason?: string) => {
      if (screenState.kind !== 'ready' || !deactivateTarget) return;
      const targetUserId = deactivateTarget.userId;
      setDeactivatingUserId(targetUserId);

      try {
        const result = await deactivateParticipantAction({
          companyId: screenState.data.company.companyId,
          userId: targetUserId,
          reason,
        });

        if (!result.ok) {
          if (result.code === 'UNAUTHENTICATED') {
            setDeactivateTarget(null);
            setIsSessionExpired(true);
            return;
          }
          setDeactivateTarget(null);
          setBanner({ tone: 'error', message: result.message });
          return;
        }

        updateReadyData((prev) => {
          const nextParticipants = prev.participants.map((item) =>
            item.userId === result.participant.userId ? result.participant : item
          );
          return {
            ...prev,
            participants: nextParticipants,
            summary: recomputeSummary(prev.invitations, nextParticipants),
          };
        });

        setDeactivateTarget(null);
        setBanner({ tone: 'success', message: result.message });
      } finally {
        setDeactivatingUserId(null);
      }
    },
    [deactivateTarget, screenState, updateReadyData]
  );

  const handleClearServerFieldError = React.useCallback(
    (field: CreateEmployeeInvitationFieldName) => {
      setFormServerErrors((prev) => {
        if (!prev[field]) return prev;
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    },
    []
  );

  if (isSessionExpired) {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="participants">
        <ParticipantStatusScreen kind="session_expired" />
      </CompanyDashboardShell>
    );
  }

  if (screenState.kind === 'non_admin') {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="participants">
        <ParticipantStatusScreen
          kind="non_admin"
          message={screenState.message}
          fallbackPath={screenState.fallbackPath}
          fallbackLabel={screenState.fallbackLabel}
        />
      </CompanyDashboardShell>
    );
  }

  if (screenState.kind === 'cross_org_forbidden') {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="participants">
        <ParticipantStatusScreen
          kind="cross_org_forbidden"
          message={screenState.message}
        />
      </CompanyDashboardShell>
    );
  }

  if (screenState.kind === 'load_failed') {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="participants">
        <ParticipantStatusScreen
          kind="load_failed"
          message={screenState.message}
          isRetrying={isReloading}
          onRetry={() => {
            void handleReload();
          }}
        />
      </CompanyDashboardShell>
    );
  }

  if (isReloading) {
    return (
      <CompanyDashboardShell user={shellUser} activeNav="participants">
        <ParticipantLoadingSkeleton />
      </CompanyDashboardShell>
    );
  }

  const { data } = screenState;
  const activeBanner =
    banner ??
    (activeTab === 'participants' && data.hasPartialParticipantData
      ? { tone: 'warning' as const, message: C.ef03PartialParticipantData }
      : data.company.programStatus === 'suspended'
        ? { tone: 'warning' as const, message: C.programInactiveError }
        : null);

  return (
    <CompanyDashboardShell user={data.user} activeNav="participants">
      {/* Header Halaman */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {C.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-orca-ink-body">
            {C.pageSubtitle}{' '}
            <span className="font-semibold text-orca-ink-heading">
              {data.company.legalName}
            </span>
          </p>
        </div>

        {/* Pemilih organisasi bila admin memiliki lebih dari 1 organisasi terverifikasi */}
        {data.organizations.length > 1 && (
          <div className="w-full sm:w-64">
            <label
              htmlFor="participant-org-selector"
              className="block text-xs font-semibold text-orca-ink-muted"
            >
              Organisasi
            </label>
            <select
              id="participant-org-selector"
              value={data.company.companyId}
              onChange={(e) => {
                void handleReload(e.target.value);
              }}
              className="mt-1 min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 text-sm font-medium text-orca-ink-heading focus:border-orca-accent focus:outline-none focus:ring-2 focus:ring-orca-accent/25"
            >
              {data.organizations.map((org) => (
                <option key={org.companyId} value={org.companyId}>
                  {org.legalName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Banner Status (Sukses / Peringatan AF-03 / EF-03 / Error EF-01) */}
      {activeBanner && (
        <div
          role={activeBanner.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'mt-4 flex items-start gap-3 rounded-orca-btn border p-4 text-sm text-orca-ink-body',
            BANNER_STYLES[activeBanner.tone].boxClass
          )}
        >
          {React.createElement(BANNER_STYLES[activeBanner.tone].Icon, {
            className: cn(
              'h-5 w-5 shrink-0',
              BANNER_STYLES[activeBanner.tone].iconColor
            ),
            strokeWidth: 2,
            'aria-hidden': true,
          })}
          <div className="flex-1">
            <p>{activeBanner.message}</p>
            {activeBanner.canRetry && (
              <Button
                type="button"
                variant="secondary"
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={2} />}
                onClick={() => {
                  if (lastCreateValuesRef.current) {
                    void handleCreateInvitation(lastCreateValuesRef.current);
                  } else {
                    void handleReload(data.company.companyId);
                  }
                }}
                className="mt-3 w-full sm:w-auto"
              >
                Coba Lagi
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Segmented Tabs (Undangan / Peserta) min-h-[48px] */}
      <div
        role="tablist"
        aria-label="Bagian halaman"
        className="mt-6 grid grid-cols-2 gap-1 rounded-orca-input bg-orca-surface-muted p-1"
      >
        {(
          [
            ['invitations', C.tabInvitations],
            ['participants', C.tabParticipants],
          ] as const
        ).map(([key, label]) => {
          const isSelected = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveTab(key);
                setBanner(null);
              }}
              className={cn(
                'min-h-[48px] rounded-orca-input border-2 px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25',
                isSelected
                  ? 'border-orca-accent bg-white text-orca-primary shadow-sm'
                  : 'border-transparent text-orca-ink-muted hover:text-orca-primary'
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Ringkasan */}
      <ParticipantSummaryCard summary={data.summary} />

      {/* Konten Tab Aktif */}
      {activeTab === 'invitations' ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px] lg:items-start">
          <div>
            {!isMobileFormOpen && (
              <Button
                type="button"
                variant="primary"
                leftIcon={<Plus className="h-5 w-5" strokeWidth={2} />}
                onClick={() => setIsMobileFormOpen(true)}
                className="mb-4 w-full lg:hidden"
              >
                {C.createInvitationButton}
              </Button>
            )}

            <h2 className="mb-3 font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading">
              {C.invitationsHeading}
            </h2>

            <InvitationListCard
              invitations={data.invitations}
              resendingId={resendingId}
              revokingId={revokingId}
              onOpenCreateForm={() => setIsMobileFormOpen(true)}
              onRequestRevoke={(item) => setRevokeTarget(item)}
              onResend={(item) => {
                void handleResendInvitation(item);
              }}
            />
          </div>

          <CreateInvitationForm
            isOpenOnMobile={isMobileFormOpen}
            isSubmitting={isCreating}
            serverFieldErrors={formServerErrors}
            resetSignal={formResetSignal}
            disabledByProgram={data.company.programStatus === 'suspended'}
            onCloseMobile={() => {
              setIsMobileFormOpen(false);
              setFormServerErrors({});
            }}
            onClearFieldError={handleClearServerFieldError}
            onSubmit={handleCreateInvitation}
          />
        </div>
      ) : (
        <ParticipantListCard
          participants={data.participants}
          deactivatingUserId={deactivatingUserId}
          onSwitchToInvitations={() => setActiveTab('invitations')}
          onRequestDeactivate={(participant) => setDeactivateTarget(participant)}
        />
      )}

      {/* Modal Kode Undangan Sekali Tampil */}
      <InvitationCodeModal
        rawInviteCode={generatedCodeModal?.rawCode ?? null}
        inviteeEmail={generatedCodeModal?.inviteeEmail}
        onClose={() => setGeneratedCodeModal(null)}
      />

      {/* Modal Konfirmasi Cabut Undangan */}
      <RevokeInvitationConfirmModal
        target={revokeTarget}
        isSubmitting={revokingId !== null}
        onClose={() => setRevokeTarget(null)}
        onConfirm={handleConfirmRevoke}
      />

      {/* Modal Konfirmasi Nonaktifkan Peserta */}
      <DeactivateParticipantConfirmModal
        target={deactivateTarget}
        isSubmitting={deactivatingUserId !== null}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleConfirmDeactivate}
      />
    </CompanyDashboardShell>
  );
}
