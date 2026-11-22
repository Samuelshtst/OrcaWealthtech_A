import React from 'react';
import Link from 'next/link';
import { Button } from '@/shared/components/ui/button';
import { DisplayHero, BodyLarge, Caption } from '@/shared/components/ui/typography';

export function HeroSection() {
  return (
    <section
      id="tentang"
      className="scroll-mt-20 mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16 lg:px-8"
    >
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Kolom Teks & Aksi */}
        <div className="flex flex-col items-start text-left">
          {/* Badge Kategori */}
          <span className="inline-flex items-center rounded-full bg-orca-secondary px-3.5 py-1 text-xs font-semibold text-white">
            Platform wealthtech B2B2C
          </span>

          {/* Judul Hero */}
          <DisplayHero className="mt-4 text-orca-ink-heading">
            Membangun Kesejahteraan Finansial Tanpa Friksi.
          </DisplayHero>

          {/* Deskripsi */}
          <BodyLarge className="mt-4 max-w-[520px] text-orca-ink-body">
            Orca menghubungkan perusahaan, karyawan, dan investor individu dalam satu
            platform kesejahteraan finansial.
          </BodyLarge>

          {/* Tombol Aksi Hero */}
          <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/auth/register" className="w-full sm:w-auto">
              <Button
                variant="primary"
                size="default"
                className="w-full sm:w-auto min-w-[160px]"
              >
                Daftar Gratis
              </Button>
            </Link>

            <a href="#layanan" className="w-full sm:w-auto">
              <Button
                variant="secondary"
                size="default"
                className="w-full sm:w-auto min-w-[160px]"
              >
                Pelajari Layanan
              </Button>
            </a>
          </div>

          {/* Microcopy Keterangan */}
          <Caption className="mt-3 text-orca-ink-muted">
            Jenis akun dipilih saat Anda mendaftar.
          </Caption>
        </div>

        {/* Kolom Visual Ilustrasi Isometrik Pertumbuhan Finansial */}
        <div className="flex flex-col items-center justify-center rounded-orca-card bg-orca-primary p-8 shadow-orca-card lg:p-12">
          {/* SVG 3D Isometric Financial Growth Bars */}
          <svg
            viewBox="0 0 200 190"
            className="w-full max-w-[260px] drop-shadow-md"
            aria-hidden="true"
          >
            {/* Bar 1 (Karyawan) */}
            <g>
              {/* Top diamond */}
              <path d="M20 110 l24 -12 l24 12 l-24 12 z" fill="#48CFCB" />
              {/* Left face */}
              <path d="M20 110 v35 l24 12 v-35 z" fill="#1A5F7A" />
              {/* Right face */}
              <path d="M68 110 v35 l-24 12 v-35 z" fill="#FFFFFF" opacity="0.9" />
            </g>

            {/* Bar 2 (Perusahaan) */}
            <g>
              {/* Top diamond */}
              <path d="M76 80 l24 -12 l24 12 l-24 12 z" fill="#48CFCB" />
              {/* Left face */}
              <path d="M76 80 v65 l24 12 v-65 z" fill="#1A5F7A" />
              {/* Right face */}
              <path d="M124 80 v65 l-24 12 v-65 z" fill="#FFFFFF" opacity="0.9" />
            </g>

            {/* Bar 3 (Investor Individu / Sinergi) */}
            <g>
              {/* Top diamond */}
              <path d="M132 50 l24 -12 l24 12 l-24 12 z" fill="#48CFCB" />
              {/* Left face */}
              <path d="M132 50 v95 l24 12 v-95 z" fill="#1A5F7A" />
              {/* Right face */}
              <path d="M180 50 v95 l-24 12 v-95 z" fill="#FFFFFF" opacity="0.9" />
            </g>

            {/* Garis tren dinamis di atas diagram */}
            <path
              d="M44 95 Q100 65 156 35"
              fill="none"
              stroke="#48CFCB"
              strokeWidth="3"
              strokeDasharray="4 4"
            />
            <circle cx="156" cy="35" r="4" fill="#48CFCB" />
          </svg>

          <p className="mt-6 text-center text-sm font-medium text-orca-border">
            Pertumbuhan finansial lewat kolaborasi perusahaan dan karyawan.
          </p>
        </div>
      </div>
    </section>
  );
}
