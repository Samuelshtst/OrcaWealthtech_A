'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  inviteCompanyAdminAction,
  loadOrganizationSettingsAction,
  resendCompanyAdminInvitationAction,
  revokeCompanyAdminAction,
  revokeCompanyAdminInvitationAction,
  updateOrganizationProfileAction,
} from '../actions/organization-management-action';
import { OrganizationAdminListCard } from '../components/organization-admin-list-card';
import {
  type InviteAdminFormValues,
  OrganizationInviteAdminForm,
} from '../components/organization-invite-admin-form';
import { OrganizationProfileCard } from '../components/organization-profile-card';
import {
  OrganizationProfileEditForm,
  type OrganizationProfileEditValues,
} from '../components/organization-profile-edit-form';
import {
  OrganizationRevokeAdminModal,
  OrganizationRevokeInvitationModal,
} from '../components/organization-revoke-admin-modal';
import { OrganizationStatusScreen } from '../components/organization-status-screen';
import { CompanyDashboardShell } from '../components/company-dashboard-shell';
import { ORGANIZATION_COPY as C } from '../constants/organization-management';
import {
  inviteCompanyAdminSchema,
  toInviteAdminFieldErrors,
  toOrganizationProfileFieldErrors,
  updateOrganizationProfileSchema,
} from '../schemas/organization-management-schema';
import type {
  CompanyAdminRole,
  InviteAdminFieldErrors,
  InviteAdminFieldName,
  OrganizationAdminInvitationItem,
  OrganizationAdminItem,
  OrganizationProfileFieldErrors,
  OrganizationProfileFieldName,
  OrganizationSettingsData,
  OrganizationSettingsInitialState,
} from '../types/organization-management';

type ViewMode = 'main' | 'edit' | 'invite';

interface BannerState {
  tone: 'success' | 'error' | 'warning' | 'info';
  message: string;
  canRetry?: boolean;
  invitationPath?: string;
}

function OrganizationBanner({
  banner,
  onRetry,
}: {
  banner: BannerState | null;
  onRetry?: () => void;
}) {
  if (!banner) return null;

  const styles = {
    success: {
      Icon: CheckCircle2,
      iconColor: 'text-orca-status-success',
      box: 'border-orca-status-success bg-orca-status-success-bg',
      role: 'status' as const,
    },
    error: {
      Icon: AlertCircle,
      iconColor: 'text-orca-status-error',
      box: 'border-orca-status-error bg-orca-status-error-bg',
      role: 'alert' as const,
    },
    warning: {
      Icon: AlertTriangle,
      iconColor: 'text-orca-status-warning',
      box: 'border-orca-status-warning bg-orca-status-warning-bg',
      role: 'status' as const,
    },
    info: {
      Icon: Info,
      iconColor: 'text-orca-status-info',
      box: 'border-orca-status-info bg-orca-status-info-bg',
      role: 'status' as const,
    },
  }[banner.tone];

  const { Icon, iconColor, box, role } = styles;

  return (
    <div
      role={role}
      className={`mt-4 flex items-start gap-3 rounded-orca-btn border p-4 text-sm text-orca-ink-body ${box}`}
    >
      <Icon className={`h-5 w-5 shrink-0 ${iconColor}`} strokeWidth={2} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p>{banner.message}</p>
        {banner.invitationPath && (
          <p className="mt-2 break-all text-xs text-orca-ink-muted">
            Tautan undangan:{' '}
            <code className="rounded bg-white/80 px-1.5 py-0.5 text-orca-primary">
              {banner.invitationPath}
            </code>
          </p>
        )}
        {banner.canRetry && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex min-h-[48px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-border bg-white px-5 text-sm font-semibold text-orca-primary transition-colors hover:border-orca-primary focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25"
          >
            Coba Lagi
          </button>
        )}
      </div>
    </div>
  );
}

interface OrganizationSettingsViewProps {
  initialState: OrganizationSettingsInitialState;
}

/**
 * Orkestrator antarmuka PB-12: Pengelolaan Organisasi dan Admin Perusahaan (`/organisasi`).
 * Menghubungkan mode Lihat, mode Ubah Profil, mode Undang Admin, kirim ulang/pembatalan
 * undangan, serta pencabutan kewenangan admin dengan seluruh Server Actions PB-12.
 */
export function OrganizationSettingsView({
  initialState,
}: OrganizationSettingsViewProps) {
  const [state, setState] = React.useState<OrganizationSettingsInitialState>(initialState);
  const [mode, setMode] = React.useState<ViewMode>('main');
  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [isSessionExpired, setIsSessionExpired] = React.useState(false);
  const [isRetryingLoad, setIsRetryingLoad] = React.useState(false);
  const [isSwitchingOrg, setIsSwitchingOrg] = React.useState(false);

  // State Mode Edit Profil
  const [editValues, setEditValues] = React.useState<OrganizationProfileEditValues>(() =>
    initialState.kind === 'ready'
      ? {
          businessAddress: initialState.data.profile.businessAddress,
          contactEmail: initialState.data.profile.contactEmail,
          contactPhone:
            initialState.data.profile.contactPhoneDisplay ||
            initialState.data.profile.contactPhone,
        }
      : { businessAddress: '', contactEmail: '', contactPhone: '' }
  );
  const [editErrors, setEditErrors] = React.useState<OrganizationProfileFieldErrors>({});
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);

  // State Mode Undang Admin
  const [inviteValues, setInviteValues] = React.useState<InviteAdminFormValues>({
    inviteeName: '',
    inviteeEmail: '',
    adminRole: 'admin',
  });
  const [inviteErrors, setInviteErrors] = React.useState<InviteAdminFieldErrors>({});
  const [isSendingInvite, setIsSendingInvite] = React.useState(false);

  // State Aksi Daftar Admin & Undangan
  const [resendingInvitationId, setResendingInvitationId] = React.useState<string | null>(
    null
  );
  const [revokingInvitationId, setRevokingInvitationId] = React.useState<string | null>(
    null
  );
  const [pendingRevokeInvitation, setPendingRevokeInvitation] =
    React.useState<OrganizationAdminInvitationItem | null>(null);
  const [pendingRevokeAdmin, setPendingRevokeAdmin] =
    React.useState<OrganizationAdminItem | null>(null);
  const [revokeReason, setRevokeReason] = React.useState('');
  const [isRevokingAdmin, setIsRevokingAdmin] = React.useState(false);

  const shellUser =
    state.kind === 'ready' ? state.data.user : state.sessionUser;

  const syncEditValuesFromData = React.useCallback((data: OrganizationSettingsData) => {
    setEditValues({
      businessAddress: data.profile.businessAddress,
      contactEmail: data.profile.contactEmail,
      contactPhone: data.profile.contactPhoneDisplay || data.profile.contactPhone,
    });
  }, []);

  const refreshOrganizationData = React.useCallback(
    async (targetCompanyId?: string) => {
      const res = await loadOrganizationSettingsAction(
        targetCompanyId ? { companyId: targetCompanyId } : undefined
      );

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setIsSessionExpired(true);
          return null;
        }
        if (res.code === 'FORBIDDEN_NON_ADMIN') {
          setState({
            kind: 'non_admin',
            sessionUser: shellUser,
            message: res.message,
            fallbackPath: res.fallbackPath,
            fallbackLabel: res.fallbackLabel,
          });
          return null;
        }
        if (res.code === 'FORBIDDEN_ORG_SCOPE') {
          setState({
            kind: 'cross_org_forbidden',
            sessionUser: shellUser,
            message: res.message,
          });
          return null;
        }
        return null;
      }

      setState({ kind: 'ready', data: res.data });
      syncEditValuesFromData(res.data);
      return res.data;
    },
    [shellUser, syncEditValuesFromData]
  );

  const handleRetryInitialLoad = async () => {
    setIsRetryingLoad(true);
    try {
      const res = await loadOrganizationSettingsAction();
      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setIsSessionExpired(true);
          return;
        }
        if (res.code === 'FORBIDDEN_NON_ADMIN') {
          setState({
            kind: 'non_admin',
            sessionUser: shellUser,
            message: res.message,
            fallbackPath: res.fallbackPath,
            fallbackLabel: res.fallbackLabel,
          });
          return;
        }
        if (res.code === 'FORBIDDEN_ORG_SCOPE') {
          setState({
            kind: 'cross_org_forbidden',
            sessionUser: shellUser,
            message: res.message,
          });
          return;
        }
        setState({
          kind: 'load_failed',
          sessionUser: shellUser,
          message: res.message,
        });
        return;
      }
      setState({ kind: 'ready', data: res.data });
      syncEditValuesFromData(res.data);
    } finally {
      setIsRetryingLoad(false);
    }
  };

  const handleSwitchOrganization = async (companyId: string) => {
    setIsSwitchingOrg(true);
    setBanner(null);
    setMode('main');
    try {
      await refreshOrganizationData(companyId);
    } finally {
      setIsSwitchingOrg(false);
    }
  };

  // --- Mode Ubah Profil Organisasi ---
  const handleStartEditProfile = () => {
    if (state.kind !== 'ready') return;
    syncEditValuesFromData(state.data);
    setEditErrors({});
    setBanner(null);
    setMode('edit');
  };

  const handleChangeEditField = (field: OrganizationProfileFieldName, value: string) => {
    setEditValues((prev) => ({ ...prev, [field]: value }));
    setEditErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const submitProfileUpdate = async () => {
    if (state.kind !== 'ready') return;
    const companyId = state.data.profile.companyId;

    const clientCheck = updateOrganizationProfileSchema.safeParse({
      companyId,
      businessAddress: editValues.businessAddress,
      contactEmail: editValues.contactEmail,
      contactPhone: editValues.contactPhone,
    });

    if (!clientCheck.success) {
      setEditErrors(toOrganizationProfileFieldErrors(clientCheck.error));
      setBanner(null);
      return;
    }

    setIsSavingProfile(true);
    setEditErrors({});
    setBanner(null);

    try {
      const res = await updateOrganizationProfileAction({
        companyId,
        businessAddress: editValues.businessAddress,
        contactEmail: editValues.contactEmail,
        contactPhone: editValues.contactPhone,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setIsSessionExpired(true);
          return;
        }
        if (res.code === 'FORBIDDEN_NON_ADMIN') {
          setState({
            kind: 'non_admin',
            sessionUser: shellUser,
            message: res.message,
            fallbackPath: res.fallbackPath,
            fallbackLabel: res.fallbackLabel,
          });
          return;
        }
        if (res.code === 'FORBIDDEN_ORG_SCOPE') {
          setState({
            kind: 'cross_org_forbidden',
            sessionUser: shellUser,
            message: res.message,
          });
          return;
        }
        if (res.code === 'VALIDATION_ERROR' || res.code === 'EMAIL_ALREADY_USED') {
          setEditErrors(res.fieldErrors);
          if (res.code === 'EMAIL_ALREADY_USED') {
            setBanner({ tone: 'error', message: res.message });
          }
          return;
        }
        if (res.code === 'FORBIDDEN_FIELD_EDIT') {
          setBanner({ tone: 'error', message: res.message });
          return;
        }
        setBanner({ tone: 'error', message: res.message, canRetry: true });
        return;
      }

      setState((prev) =>
        prev.kind === 'ready'
          ? {
              kind: 'ready',
              data: {
                ...prev.data,
                profile: res.profile,
                fetchedAt: new Date().toISOString(),
              },
            }
          : prev
      );
      setEditValues({
        businessAddress: res.profile.businessAddress,
        contactEmail: res.profile.contactEmail,
        contactPhone: res.profile.contactPhoneDisplay || res.profile.contactPhone,
      });
      setMode('main');
      setBanner({ tone: 'success', message: res.message });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSubmitProfileForm = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitProfileUpdate();
  };

  // --- Mode Undang Admin Perusahaan ---
  const handleStartInviteAdmin = () => {
    setInviteValues({ inviteeName: '', inviteeEmail: '', adminRole: 'admin' });
    setInviteErrors({});
    setBanner(null);
    setMode('invite');
  };

  const handleChangeInviteField = (field: InviteAdminFieldName, value: string) => {
    setInviteValues((prev) => ({
      ...prev,
      [field]: field === 'adminRole' ? (value as CompanyAdminRole) : value,
    }));
    setInviteErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const submitInviteAdmin = async () => {
    if (state.kind !== 'ready') return;
    const companyId = state.data.profile.companyId;

    const clientCheck = inviteCompanyAdminSchema.safeParse({
      companyId,
      inviteeName: inviteValues.inviteeName,
      inviteeEmail: inviteValues.inviteeEmail,
      adminRole: inviteValues.adminRole,
    });

    if (!clientCheck.success) {
      setInviteErrors(toInviteAdminFieldErrors(clientCheck.error));
      setBanner(null);
      return;
    }

    setIsSendingInvite(true);
    setInviteErrors({});
    setBanner(null);

    try {
      const res = await inviteCompanyAdminAction({
        companyId,
        inviteeName: inviteValues.inviteeName,
        inviteeEmail: inviteValues.inviteeEmail,
        adminRole: inviteValues.adminRole,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setIsSessionExpired(true);
          return;
        }
        if (res.code === 'FORBIDDEN_NON_ADMIN') {
          setState({
            kind: 'non_admin',
            sessionUser: shellUser,
            message: res.message,
            fallbackPath: res.fallbackPath,
            fallbackLabel: res.fallbackLabel,
          });
          return;
        }
        if (res.code === 'FORBIDDEN_ORG_SCOPE') {
          setState({
            kind: 'cross_org_forbidden',
            sessionUser: shellUser,
            message: res.message,
          });
          return;
        }
        if (res.code === 'VALIDATION_ERROR') {
          setInviteErrors(res.fieldErrors);
          return;
        }
        if (
          res.code === 'ALREADY_ADMIN' ||
          res.code === 'INVITATION_ALREADY_PENDING' ||
          res.code === 'FORBIDDEN_ROLE_ASSIGNMENT'
        ) {
          if (res.fieldErrors) setInviteErrors(res.fieldErrors);
          setBanner({ tone: 'error', message: res.message });
          return;
        }
        setBanner({ tone: 'error', message: res.message, canRetry: true });
        return;
      }

      setState((prev) => {
        if (prev.kind !== 'ready') return prev;
        const filtered = prev.data.invitations.filter(
          (item) => item.id !== res.invitation.id
        );
        return {
          kind: 'ready',
          data: {
            ...prev.data,
            invitations: [res.invitation, ...filtered],
          },
        };
      });
      setInviteValues({ inviteeName: '', inviteeEmail: '', adminRole: 'admin' });
      setMode('main');
      setBanner({
        tone: res.deliveryStatus === 'sent' ? 'success' : 'warning',
        message: res.message,
        invitationPath: res.invitationPath,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSendingInvite(false);
    }
  };

  const handleSubmitInviteForm = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitInviteAdmin();
  };

  // --- Kirim Ulang Undangan (EF-02 / EF-03) ---
  const handleResendInvitation = async (invitationId: string) => {
    if (state.kind !== 'ready') return;
    setResendingInvitationId(invitationId);
    setBanner({ tone: 'info', message: 'Mengirim ulang undangan...' });

    try {
      const res = await resendCompanyAdminInvitationAction({
        companyId: state.data.profile.companyId,
        invitationId,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setIsSessionExpired(true);
          return;
        }
        setBanner({ tone: 'error', message: res.message });
        return;
      }

      setState((prev) => {
        if (prev.kind !== 'ready') return prev;
        return {
          kind: 'ready',
          data: {
            ...prev.data,
            invitations: prev.data.invitations.map((item) =>
              item.id === res.invitation.id ? res.invitation : item
            ),
          },
        };
      });
      setBanner({
        tone: res.deliveryStatus === 'sent' ? 'success' : 'warning',
        message: res.message,
        invitationPath: res.invitationPath,
      });
    } finally {
      setResendingInvitationId(null);
    }
  };

  // --- Batalkan Undangan Admin ---
  const handleConfirmRevokeInvitation = async () => {
    if (state.kind !== 'ready' || !pendingRevokeInvitation) return;
    const targetId = pendingRevokeInvitation.id;
    setRevokingInvitationId(targetId);

    try {
      const res = await revokeCompanyAdminInvitationAction({
        companyId: state.data.profile.companyId,
        invitationId: targetId,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setPendingRevokeInvitation(null);
          setIsSessionExpired(true);
          return;
        }
        setBanner({ tone: 'error', message: res.message });
        setPendingRevokeInvitation(null);
        return;
      }

      setState((prev) => {
        if (prev.kind !== 'ready') return prev;
        return {
          kind: 'ready',
          data: {
            ...prev.data,
            invitations: prev.data.invitations.filter((item) => item.id !== targetId),
          },
        };
      });
      setPendingRevokeInvitation(null);
      setBanner({ tone: 'success', message: res.message });
    } finally {
      setRevokingInvitationId(null);
    }
  };

  // --- Cabut Kewenangan Admin Perusahaan ---
  const handleConfirmRevokeAdmin = async () => {
    if (state.kind !== 'ready' || !pendingRevokeAdmin) return;
    const companyId = state.data.profile.companyId;
    const targetAdmin = pendingRevokeAdmin;
    setIsRevokingAdmin(true);

    try {
      const res = await revokeCompanyAdminAction({
        companyId,
        companyAdminId: targetAdmin.id,
        reason: revokeReason.trim() || undefined,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHENTICATED') {
          setPendingRevokeAdmin(null);
          setIsSessionExpired(true);
          return;
        }
        setBanner({ tone: 'error', message: res.message });
        setPendingRevokeAdmin(null);
        setRevokeReason('');
        return;
      }

      setPendingRevokeAdmin(null);
      setRevokeReason('');
      await refreshOrganizationData(companyId);
      setBanner({ tone: 'success', message: res.message });
    } finally {
      setIsRevokingAdmin(false);
    }
  };

  return (
    <CompanyDashboardShell user={shellUser} activeNav="organization">
      {isSessionExpired ? (
        <OrganizationStatusScreen kind="session_expired" />
      ) : state.kind === 'non_admin' ? (
        <OrganizationStatusScreen
          kind="non_admin"
          message={state.message}
          fallbackPath={state.fallbackPath}
          fallbackLabel={state.fallbackLabel}
        />
      ) : state.kind === 'cross_org_forbidden' ? (
        <OrganizationStatusScreen kind="cross_org_forbidden" message={state.message} />
      ) : state.kind === 'load_failed' ? (
        <OrganizationStatusScreen
          kind="load_failed"
          message={state.message}
          isRetrying={isRetryingLoad}
          onRetry={handleRetryInitialLoad}
        />
      ) : (
        <div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-heading text-[24px] font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
                {mode === 'edit'
                  ? C.editProfileTitle
                  : mode === 'invite'
                    ? C.inviteAdminTitle
                    : C.pageTitle}
              </h1>
              <p className="mt-1 text-sm text-orca-ink-body">
                {mode === 'edit'
                  ? C.editProfileSubtitle
                  : mode === 'invite'
                    ? C.inviteAdminSubtitle
                    : C.pageSubtitle}
              </p>
            </div>

            {state.data.organizations.length > 1 && mode === 'main' && (
              <div className="w-full sm:w-auto">
                <label
                  htmlFor="org-scope-switcher"
                  className="mb-1 block text-xs font-semibold text-orca-ink-muted"
                >
                  Organisasi Aktif
                </label>
                <div className="flex min-h-[48px] items-center rounded-orca-input border-[1.5px] border-orca-border bg-white px-3 focus-within:border-orca-accent focus-within:ring-4 focus-within:ring-orca-accent/25">
                  <Building2
                    className="mr-2 h-4 w-4 shrink-0 text-orca-ink-muted"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <select
                    id="org-scope-switcher"
                    value={state.data.profile.companyId}
                    disabled={isSwitchingOrg}
                    onChange={(e) => void handleSwitchOrganization(e.target.value)}
                    className="min-h-[48px] bg-transparent text-sm font-semibold text-orca-ink-heading outline-none"
                  >
                    {state.data.organizations.map((org) => (
                      <option key={org.companyId} value={org.companyId}>
                        {org.legalName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <OrganizationBanner
            banner={banner}
            onRetry={
              mode === 'edit'
                ? () => void submitProfileUpdate()
                : mode === 'invite'
                  ? () => void submitInviteAdmin()
                  : undefined
            }
          />

          {mode === 'main' && (
            <>
              <OrganizationProfileCard
                profile={state.data.profile}
                onStartEdit={handleStartEditProfile}
              />
              <OrganizationAdminListCard
                admins={state.data.admins}
                invitations={state.data.invitations}
                resendingInvitationId={resendingInvitationId}
                revokingInvitationId={revokingInvitationId}
                onStartInvite={handleStartInviteAdmin}
                onResendInvitation={(id) => void handleResendInvitation(id)}
                onRequestRevokeInvitation={(inv) => setPendingRevokeInvitation(inv)}
                onRequestRevokeAdmin={(admin) => {
                  setRevokeReason('');
                  setPendingRevokeAdmin(admin);
                }}
              />
            </>
          )}

          {mode === 'edit' && (
            <OrganizationProfileEditForm
              profile={state.data.profile}
              values={editValues}
              fieldErrors={editErrors}
              isSaving={isSavingProfile}
              onChangeField={handleChangeEditField}
              onSubmit={handleSubmitProfileForm}
              onCancel={() => {
                setMode('main');
                setBanner(null);
                setEditErrors({});
                syncEditValuesFromData(state.data);
              }}
            />
          )}

          {mode === 'invite' && (
            <OrganizationInviteAdminForm
              currentAdminRole={state.data.currentAdminRole}
              values={inviteValues}
              fieldErrors={inviteErrors}
              isSubmitting={isSendingInvite}
              onChangeField={handleChangeInviteField}
              onSubmit={handleSubmitInviteForm}
              onCancel={() => {
                setMode('main');
                setBanner(null);
                setInviteErrors({});
              }}
            />
          )}

          <OrganizationRevokeAdminModal
            targetAdmin={pendingRevokeAdmin}
            reason={revokeReason}
            isLoading={isRevokingAdmin}
            onChangeReason={setRevokeReason}
            onClose={() => {
              setPendingRevokeAdmin(null);
              setRevokeReason('');
            }}
            onConfirm={() => void handleConfirmRevokeAdmin()}
          />

          <OrganizationRevokeInvitationModal
            targetInvitation={pendingRevokeInvitation}
            isLoading={Boolean(revokingInvitationId)}
            onClose={() => setPendingRevokeInvitation(null)}
            onConfirm={() => void handleConfirmRevokeInvitation()}
          />
        </div>
      )}
    </CompanyDashboardShell>
  );
}
