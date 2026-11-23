'use client';

import * as React from 'react';
import { Lock, Pencil } from 'lucide-react';
import { ORGANIZATION_COPY as C } from '../constants/organization-management';
import type { OrganizationProfileData } from '../types/organization-management';

interface OrganizationProfileCardProps {
  profile: OrganizationProfileData;
  onStartEdit: () => void;
}

function ProfileFieldRow({
  label,
  value,
  locked = false,
}: {
  label: string;
  value: string;
  locked?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs text-orca-ink-muted">{label}</dt>
      <dd className="mt-1 flex items-center gap-2 text-base text-orca-ink-heading">
        <span className="break-words">{value || '-'}</span>
        {locked && (
          <Lock
            className="h-4 w-4 shrink-0 text-orca-ink-muted"
            strokeWidth={2}
            aria-label={C.lockedFieldHint}
          />
        )}
      </dd>
    </div>
  );
}

/**
 * Kartu Profil Organisasi (mode lihat) sesuai wf12 & mo12:
 * - Field terkunci ([Lock]): Nama Legal Perusahaan & Nomor Registrasi
 * - Field dapat diubah: Alamat Badan Usaha, Email Kontak, Nomor Telepon
 * - Tombol primer `Ubah Profil` (min-h-[48px])
 */
export function OrganizationProfileCard({
  profile,
  onStartEdit,
}: OrganizationProfileCardProps) {
  return (
    <section
      aria-labelledby="org-profile-heading"
      className="mt-6 rounded-orca-card border border-orca-border-subtle bg-orca-surface-card p-6 shadow-orca-card"
    >
      <h2
        id="org-profile-heading"
        className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
      >
        Profil Organisasi
      </h2>

      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <ProfileFieldRow label="Nama Legal Perusahaan" value={profile.legalName} locked />
        <ProfileFieldRow
          label="Nomor Registrasi"
          value={profile.registrationNumber}
          locked
        />
        <ProfileFieldRow label="Alamat Badan Usaha" value={profile.businessAddress} />
        <ProfileFieldRow label="Email Kontak" value={profile.contactEmail} />
        <ProfileFieldRow
          label="Nomor Telepon"
          value={profile.contactPhoneDisplay || profile.contactPhone}
        />
      </dl>

      <button
        type="button"
        onClick={onStartEdit}
        className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-orca-btn border-[1.5px] border-orca-primary bg-orca-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-orca-primary-hover focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 sm:w-auto"
      >
        <Pencil className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        <span>Ubah Profil</span>
      </button>
    </section>
  );
}
