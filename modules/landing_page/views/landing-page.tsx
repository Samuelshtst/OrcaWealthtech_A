import React from 'react';
import { LandingHeader } from '../components/landing-header';
import { HeroSection } from '../components/hero-section';
import { BenefitSection } from '../components/benefit-section';
import { WhySection } from '../components/why-section';
import { FAQSection } from '../components/faq-section';
import { CTASection } from '../components/cta-section';
import { LandingFooter } from '../components/landing-footer';

export function LandingPageView() {
  return (
    <div className="flex min-h-screen flex-col bg-orca-surface-canvas text-orca-ink-body">
      {/* 1. Header Sticky Navigasi */}
      <LandingHeader />

      {/* 2. Konten Utama */}
      <main className="flex-1">
        {/* Seksi Hero */}
        <HeroSection />

        {/* Seksi Manfaat 3 Peran */}
        <BenefitSection />

        {/* Seksi Mengapa Orca (4 Nilai Pilar) */}
        <WhySection />

        {/* Seksi Pertanyaan Umum (FAQ) */}
        <FAQSection />

        {/* Seksi CTA Akhir */}
        <CTASection />
      </main>

      {/* 3. Footer */}
      <LandingFooter />
    </div>
  );
}
