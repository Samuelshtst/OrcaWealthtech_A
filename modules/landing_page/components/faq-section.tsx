'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus, Minus, ArrowRight } from 'lucide-react';
import { FAQ_ITEMS } from '../constants/landing-data';
import { Heading2, BodyDefault } from '@/shared/components/ui/typography';
import { cn } from '@/shared/lib/utils';

export function FAQSection() {
  // Simpan index item yang sedang terbuka (null jika semua tertutup)
  const [openIndex, setOpenIndex] = useState<number | null>(0); // Default item 1 terbuka

  const toggleAccordion = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section
      id="faq"
      className="scroll-mt-20 mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16 lg:px-8"
    >
      {/* Judul Seksi */}
      <Heading2 className="text-center text-orca-ink-heading">
        Pertanyaan Umum
      </Heading2>

      {/* Accordion List */}
      <div className="mx-auto mt-8 flex max-w-[760px] flex-col gap-3">
        {FAQ_ITEMS.map((item, index) => {
          const isOpen = openIndex === index;

          return (
            <div
              key={item.question}
              className={cn(
                'rounded-orca-btn border-[1.5px] bg-white transition-all duration-150',
                isOpen
                  ? 'border-orca-accent shadow-sm'
                  : 'border-orca-border hover:border-orca-secondary'
              )}
            >
              {/* Header Accordion Tombol Touch 48px */}
              <button
                type="button"
                onClick={() => toggleAccordion(index)}
                className="flex min-h-[48px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left font-heading text-[16px] font-semibold text-orca-ink-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent rounded-orca-btn"
                aria-expanded={isOpen}
              >
                <span>{item.question}</span>
                <span className="shrink-0 text-orca-secondary">
                  {isOpen ? (
                    <Minus className="h-5 w-5 stroke-[2]" />
                  ) : (
                    <Plus className="h-5 w-5 stroke-[2]" />
                  )}
                </span>
              </button>

              {/* Konten Jawaban Accordion */}
              {isOpen && (
                <div className="border-t border-orca-border-subtle px-5 pb-5 pt-3">
                  <BodyDefault className="text-sm leading-relaxed text-orca-ink-body">
                    {item.answer}
                  </BodyDefault>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tautan ke halaman FAQ Brand Guidelines */}
      <div className="mt-6 text-center">
        <Link
          href="/faq"
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-orca-secondary transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
        >
          <span>Lihat FAQ Brand Guidelines Orca Wealthtech</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
