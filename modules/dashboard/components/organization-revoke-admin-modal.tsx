'use client';

import * as React from 'react';
import { Modal } from '@/shared/components/ui/modal';
import type {
  OrganizationAdminInvitationItem,
  OrganizationAdminItem,
} from '../types/organization-management';

interface OrganizationRevokeAdminModalProps {
  targetAdmin: OrganizationAdminItem | null;
  reason: string;
  isLoading: boolean;
  onChangeReason: (reason: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Dialog konfirmasi pencabutan kewenangan admin perusahaan.
 */
export function OrganizationRevokeAdminModal({
  targetAdmin,
  reason,
  isLoading,
  onChangeReason,
  onClose,
  onConfirm,
}: OrganizationRevokeAdminModalProps) {
  return (
    <Modal
      isOpen={Boolean(targetAdmin)}
      onClose={onClose}
      title="Cabut kewenangan admin perusahaan?"
      description={
        targetAdmin
          ? `${targetAdmin.fullName} (${targetAdmin.email}) tidak lagi dapat mengakses dashboard maupun pengaturan organisasi ini.`
          : undefined
      }
      confirmText="Ya, Cabut Akses"
      cancelText="Batal"
      loadingText="Mencabut Akses..."
      isDestructive
      isLoading={isLoading}
      onConfirm={onConfirm}
    >
      <div>
        <label
          htmlFor="revoke-admin-reason"
          className="block text-sm font-semibold text-orca-ink-heading"
        >
          Alasan pencabutan (opsional)
        </label>
        <input
          id="revoke-admin-reason"
          type="text"
          maxLength={300}
          value={reason}
          onChange={(e) => onChangeReason(e.target.value)}
          disabled={isLoading}
          placeholder="Contoh: Pergantian penanggung jawab HR"
          className="mt-2 min-h-[48px] w-full rounded-orca-input border-[1.5px] border-orca-border bg-white px-4 text-sm text-orca-ink-heading outline-none placeholder:text-orca-ink-muted focus:border-orca-accent focus:ring-4 focus:ring-orca-accent/25 disabled:bg-orca-surface-muted"
        />
      </div>
    </Modal>
  );
}

interface OrganizationRevokeInvitationModalProps {
  targetInvitation: OrganizationAdminInvitationItem | null;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Dialog konfirmasi pembatalan undangan admin yang masih menunggu.
 */
export function OrganizationRevokeInvitationModal({
  targetInvitation,
  isLoading,
  onClose,
  onConfirm,
}: OrganizationRevokeInvitationModalProps) {
  return (
    <Modal
      isOpen={Boolean(targetInvitation)}
      onClose={onClose}
      title="Batalkan undangan admin?"
      description={
        targetInvitation
          ? `Undangan untuk ${targetInvitation.inviteeName} (${targetInvitation.inviteeEmail}) tidak lagi dapat digunakan.`
          : undefined
      }
      confirmText="Ya, Batalkan Undangan"
      cancelText="Kembali"
      loadingText="Membatalkan..."
      isDestructive
      isLoading={isLoading}
      onConfirm={onConfirm}
    />
  );
}
