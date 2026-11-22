'use client';

import * as React from 'react';
import { Button } from '@/shared/components/ui/button';
import {
  cancelPendingEmailChangeAction,
  getProfileAction,
  updateProfileAction,
} from '../actions/profile-action';
import { FormAlert, type AlertTone } from '../components/form-alert';
import { ProfileEditForm } from '../components/profile-edit-form';
import { ProfileShell } from '../components/profile-shell';
import {
  ProfileLoadingState,
  ProfileStatusScreen,
} from '../components/profile-status-screen';
import { ProfileViewCard } from '../components/profile-view-card';
import { PROFILE_MESSAGES as M } from '../constants/profile';
import {
  formatPhoneForDisplay,
  profileUpdateSchema,
  toProfileFieldErrors,
} from '../schemas/profile-schema';
import type { AuthSessionUser } from '../types/login';
import type {
  ProfileEditFormValues,
  ProfileFieldErrors,
  ProfileFieldName,
  UserProfileData,
} from '../types/profile';

export type ProfileInitialState =
  | {
      kind: 'ready';
      profile: UserProfileData;
    }
  | {
      kind: 'forbidden';
      sessionUser: AuthSessionUser;
      message?: string;
    }
  | {
      kind: 'load_failed';
      sessionUser: AuthSessionUser;
      message?: string;
    };

interface ProfileSettingsViewProps {
  initialState: ProfileInitialState;
}

interface BannerState {
  tone: AlertTone;
  title: string;
  body?: string;
  canRetry?: boolean;
}

function buildEditValues(profile: UserProfileData): ProfileEditFormValues {
  return {
    fullName: profile.fullName,
    phoneNumber: formatPhoneForDisplay(profile.phoneNumber),
    email: profile.email,
    department:
      profile.roleData.accountType === 'employee'
        ? (profile.roleData.department ?? '')
        : '',
    jobPosition:
      profile.roleData.accountType === 'employee'
        ? (profile.roleData.jobPosition ?? '')
        : '',
    submitterJobTitle:
      profile.roleData.accountType === 'company_admin'
        ? (profile.roleData.submitterJobTitle ?? '')
        : '',
  };
}

/**
 * Tampilan utama PB-09: Profil dan Pengaturan Akun.
 * Menangani mode Lihat, mode Edit, validasi klien & server, perubahan perlu verifikasi (AF-03),
 * pembaruan langsung (AF-02), dan seluruh skenario error (EF-01 s.d. EF-05).
 */
export function ProfileSettingsView({ initialState }: ProfileSettingsViewProps) {
  const [statusScreen, setStatusScreen] = React.useState<
    'none' | 'loading' | 'session_expired' | 'load_failed' | 'access_denied'
  >(() => {
    if (initialState.kind === 'forbidden') return 'access_denied';
    if (initialState.kind === 'load_failed') return 'load_failed';
    return 'none';
  });

  const [statusMessage, setStatusMessage] = React.useState<string | undefined>(() => {
    if (initialState.kind === 'forbidden' || initialState.kind === 'load_failed') {
      return initialState.message;
    }
    return undefined;
  });

  const [profile, setProfile] = React.useState<UserProfileData | null>(
    initialState.kind === 'ready' ? initialState.profile : null
  );
  const [mode, setMode] = React.useState<'view' | 'edit'>('view');
  const [formValues, setFormValues] = React.useState<ProfileEditFormValues>(() =>
    initialState.kind === 'ready'
      ? buildEditValues(initialState.profile)
      : {
          fullName: '',
          phoneNumber: '',
          email: '',
          department: '',
          jobPosition: '',
          submitterJobTitle: '',
        }
  );
  const [fieldErrors, setFieldErrors] = React.useState<ProfileFieldErrors>({});
  const [banner, setBanner] = React.useState<BannerState | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isReloading, setIsReloading] = React.useState(false);
  const [isCancellingPendingEmail, setIsCancellingPendingEmail] = React.useState(false);

  const shellUser = React.useMemo(() => {
    if (profile) {
      return {
        fullName: profile.fullName,
        email: profile.email,
        accountType: profile.accountType,
      };
    }
    if (initialState.kind !== 'ready') {
      return {
        fullName: initialState.sessionUser.fullName,
        email: initialState.sessionUser.email,
        accountType: initialState.sessionUser.accountType,
      };
    }
    return {
      fullName: initialState.profile.fullName,
      email: initialState.profile.email,
      accountType: initialState.profile.accountType,
    };
  }, [profile, initialState]);

  const handleStartEdit = () => {
    if (!profile) return;
    setFormValues(buildEditValues(profile));
    setFieldErrors({});
    setBanner(null);
    setMode('edit');
  };

  const handleCancelEdit = () => {
    setMode('view');
    setFieldErrors({});
    setBanner(null);
  };

  const handleChangeField = (field: ProfileFieldName, value: string) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const submitChanges = async () => {
    if (!profile) return;

    const payload: Record<string, unknown> = {
      targetUserId: profile.id,
      fullName: formValues.fullName,
      phoneNumber: formValues.phoneNumber,
      email: formValues.email,
    };

    if (profile.roleData.accountType === 'employee' && profile.roleData.hasEmployeeProfile) {
      payload.department = formValues.department;
      payload.jobPosition = formValues.jobPosition;
    }

    if (
      profile.roleData.accountType === 'company_admin' &&
      profile.roleData.hasRegistrationRequest
    ) {
      payload.submitterJobTitle = formValues.submitterJobTitle;
    }

    // Validasi sisi klien terlebih dahulu untuk umpan balik inline cepat (EF-03)
    const clientParsed = profileUpdateSchema.safeParse(payload);
    if (!clientParsed.success) {
      const nextErrors = toProfileFieldErrors(clientParsed.error);
      setFieldErrors(nextErrors);
      setBanner(null);
      const firstErrorField = (
        [
          'fullName',
          'phoneNumber',
          'email',
          'department',
          'jobPosition',
          'submitterJobTitle',
        ] as ProfileFieldName[]
      ).find((key) => nextErrors[key]);
      if (firstErrorField) {
        document.getElementById(`profil-${firstErrorField}`)?.focus();
      }
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setBanner(null);

    try {
      const result = await updateProfileAction(payload);

      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          setStatusMessage(result.message);
          setStatusScreen('session_expired');
          return;
        }
        if (result.code === 'FORBIDDEN') {
          setStatusMessage(result.message);
          setStatusScreen('access_denied');
          return;
        }
        if (result.code === 'VALIDATION' || result.code === 'EMAIL_TAKEN') {
          setFieldErrors(result.fieldErrors ?? {});
          setBanner(
            result.code === 'EMAIL_TAKEN'
              ? {
                  tone: 'error',
                  title: 'Email tidak dapat digunakan',
                  body: result.message,
                }
              : null
          );
          return;
        }

        // EF-05: Gangguan penyimpanan / layanan
        setBanner({
          tone: 'error',
          title: 'Perubahan belum tersimpan',
          body: result.message || M.saveFailedMessage,
          canRetry: true,
        });
        return;
      }

      setProfile(result.profile);
      setFormValues(buildEditValues(result.profile));
      setMode('view');
      setFieldErrors({});
      setBanner(
        result.verificationRequired
          ? {
              tone: 'info',
              title: M.pendingVerificationBadge,
              body: result.message,
            }
          : {
              tone: 'success',
              title: result.message,
            }
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setBanner({
        tone: 'error',
        title: 'Perubahan belum tersimpan',
        body: M.saveFailedMessage,
        canRetry: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitChanges();
  };

  const handleReloadProfile = async () => {
    setIsReloading(true);
    setStatusScreen('loading');
    try {
      const result = await getProfileAction();
      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          setStatusMessage(result.message);
          setStatusScreen('session_expired');
        } else if (result.code === 'FORBIDDEN') {
          setStatusMessage(result.message);
          setStatusScreen('access_denied');
        } else {
          setStatusMessage(result.message);
          setStatusScreen('load_failed');
        }
        return;
      }

      setProfile(result.profile);
      setFormValues(buildEditValues(result.profile));
      setStatusScreen('none');
      setMode('view');
    } catch {
      setStatusMessage(M.loadFailedMessage);
      setStatusScreen('load_failed');
    } finally {
      setIsReloading(false);
    }
  };

  const handleCancelPendingEmail = async (requestId: string) => {
    setIsCancellingPendingEmail(true);
    setBanner(null);
    try {
      const result = await cancelPendingEmailChangeAction({ requestId });
      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          setStatusMessage(result.message);
          setStatusScreen('session_expired');
          return;
        }
        if (result.code === 'FORBIDDEN') {
          setStatusMessage(result.message);
          setStatusScreen('access_denied');
          return;
        }
        setBanner({
          tone: 'error',
          title: 'Pembatalan belum berhasil',
          body: result.message,
        });
        return;
      }

      setProfile(result.profile);
      setBanner({
        tone: 'info',
        title: result.message,
      });
    } catch {
      setBanner({
        tone: 'error',
        title: 'Pembatalan belum berhasil',
        body: M.saveFailedMessage,
      });
    } finally {
      setIsCancellingPendingEmail(false);
    }
  };

  return (
    <ProfileShell user={shellUser}>
      {statusScreen === 'loading' ? (
        <ProfileLoadingState />
      ) : statusScreen !== 'none' ? (
        <ProfileStatusScreen
          variant={statusScreen}
          message={statusMessage}
          isReloading={isReloading}
          onReload={handleReloadProfile}
        />
      ) : profile ? (
        <div>
          <h1 className="font-heading text-2xl font-bold leading-8 tracking-[-0.015em] text-orca-ink-heading lg:text-[28px] lg:leading-9">
            {mode === 'edit' ? M.editTitle : M.viewTitle}
          </h1>
          <p className="mt-1 text-sm text-orca-ink-body">
            {mode === 'edit' ? M.editSubtitle : M.viewSubtitle}
          </p>

          {banner && (
            <FormAlert
              tone={banner.tone}
              title={banner.title}
              className="mt-4"
              action={
                banner.canRetry ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void submitChanges()}
                    disabled={isSubmitting}
                    className="mt-3 w-full sm:w-auto"
                  >
                    {M.retryButton}
                  </Button>
                ) : undefined
              }
            >
              {banner.body}
            </FormAlert>
          )}

          {mode === 'edit' ? (
            <ProfileEditForm
              profile={profile}
              values={formValues}
              errors={fieldErrors}
              isSubmitting={isSubmitting}
              onChangeField={handleChangeField}
              onSubmit={handleFormSubmit}
              onCancel={handleCancelEdit}
            />
          ) : (
            <div className="mt-6">
              <ProfileViewCard
                profile={profile}
                isCancellingPendingEmail={isCancellingPendingEmail}
                onStartEdit={handleStartEdit}
                onCancelPendingEmail={(id) => void handleCancelPendingEmail(id)}
              />
            </div>
          )}
        </div>
      ) : (
        <ProfileStatusScreen
          variant="load_failed"
          message={M.loadFailedMessage}
          isReloading={isReloading}
          onReload={handleReloadProfile}
        />
      )}
    </ProfileShell>
  );
}
