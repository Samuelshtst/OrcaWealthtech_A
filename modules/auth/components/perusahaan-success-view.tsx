import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, Info } from 'lucide-react';
import { PERUSAHAAN_MESSAGES as M } from '../constants/perusahaan';
import type { PerusahaanRegistrationSuccess } from '../types/perusahaan';

interface PerusahaanSuccessViewProps {
  data: PerusahaanRegistrationSuccess;
}

export function PerusahaanSuccessView({ data }: PerusahaanSuccessViewProps) {
  const isVerified = data.registrationStatus === 'verified';
  const isActive = data.programStatus === 'active';

  return (
    <div>
      <div className="text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#ECFDF5]">
          <CheckCircle2
            className="h-6 w-6 text-[#10B981]"
            strokeWidth={2}
            aria-hidden="true"
          />
        </span>

        <h2 className="mt-4 font-heading text-[20px] font-bold leading-7 tracking-[-0.01em] text-[#0F172A] sm:text-[24px] sm:leading-8">
          {isVerified ? 'Perusahaan Terverifikasi' : M.successHeading}
        </h2>

        <span
          className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            isVerified
              ? 'bg-[#ECFDF5] text-[#047857]'
              : 'bg-[#FFFBEB] text-[#334155]'
          }`}
        >
          {isVerified ? (
            <CheckCircle2
              className="h-4 w-4 text-[#10B981]"
              strokeWidth={2}
              aria-hidden="true"
            />
          ) : (
            <Clock
              className="h-4 w-4 text-[#F59E0B]"
              strokeWidth={2}
              aria-hidden="true"
            />
          )}
          <span>{isVerified ? 'Terverifikasi' : M.successBadge}</span>
        </span>

        <p className="mt-4 text-sm leading-5 text-[#334155]">{data.message}</p>
      </div>

      {/* Ringkasan Pengajuan */}
      <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
        <h3 className="font-heading text-[18px] font-semibold leading-6 text-[#0F172A]">
          Ringkasan Pengajuan
        </h3>
        <dl className="mt-3 space-y-2">
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-[#64748B]">Perusahaan</dt>
            <dd className="font-semibold text-[#0F172A]">{data.legalName}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-[#64748B]">Nomor Registrasi</dt>
            <dd className="tabular-nums font-medium text-[#0F172A]">
              {data.registrationNumber}
            </dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-[#64748B]">Email Perusahaan</dt>
            <dd className="font-medium text-[#0F172A]">{data.companyEmail}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-[#64748B]">Kontak Perwakilan</dt>
            <dd className="font-medium text-[#0F172A]">{data.contactName}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-[#64748B]">Status Program</dt>
            <dd className="font-medium text-[#334155]">
              {isActive ? 'Aktif' : 'Menunggu Aktivasi'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Info Langkah Selanjutnya */}
      <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-[#F0F9FF] p-3 text-xs leading-4 text-[#0284C7]">
        <Info className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>
          {isActive
            ? 'Program investasi perusahaan Anda sudah aktif dan siap digunakan setelah masuk ke akun admin.'
            : M.infoProgramActiveNotice}
        </span>
      </div>

      {/* Navigasi Lanjutan */}
      <div className="mt-6 flex flex-col gap-3">
        <Link
          href="/login"
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border-[1.5px] border-[#0B192C] bg-[#0B192C] px-6 font-heading text-base font-semibold text-white transition-all hover:border-[#162B47] hover:bg-[#162B47] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"
        >
          Masuk
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border-[1.5px] border-[#CBD5E1] bg-white px-6 font-heading text-sm font-semibold text-[#0B192C] transition-all hover:border-[#0B192C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#48CFCB]/25"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
