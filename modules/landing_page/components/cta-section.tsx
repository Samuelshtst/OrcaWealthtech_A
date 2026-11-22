import React from 'react';
import Link from 'next/link';
import { Heading2, BodyLarge } from '@/shared/components/ui/typography';

export function CTASection() {
  return (
    <section className="bg-orca-primary text-white">
      <div className="mx-auto max-w-[1200px] px-4 py-12 text-center sm:px-6 lg:py-16 lg:px-8">
        {/* Judul CTA */}
        <Heading2 className="text-white">
          Siap Mulai Bersama Orca?
        </Heading2>

        {/* Sub-judul CTA */}
        <BodyLarge className="mt-2 text-orca-border">
          Buat akun gratis atau masuk.
        </BodyLarge>

        {/* Tombol Aksi */}
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {/* Tombol Aksen Teal (Daftar Gratis) */}
          <Link href="/auth/register" className="w-full sm:w-auto">
            <button
              type="button"
              className="inline-flex min-h-[48px] w-full min-w-[160px] items-center justify-center rounded-orca-btn border-[1.5px] border-orca-accent bg-orca-accent px-6 py-3 font-sans text-[16px] font-semibold text-orca-primary transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:w-auto active:scale-[0.99]"
            >
              Daftar Gratis
            </button>
          </Link>

          {/* Tombol Outline Putih (Masuk) */}
          <Link href="/auth/login" className="w-full sm:w-auto">
            <button
              type="button"
              className="inline-flex min-h-[48px] w-full min-w-[160px] items-center justify-center rounded-orca-btn border-[1.5px] border-white/60 bg-transparent px-6 py-3 font-sans text-[16px] font-semibold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:w-auto active:scale-[0.99]"
            >
              Masuk
            </button>
          </Link>
        </div>
      </div>
    </section>
  );
}
