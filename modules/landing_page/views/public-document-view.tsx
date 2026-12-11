import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, FileText, ShieldCheck } from 'lucide-react';
import { OrcaLogo } from '@/shared/components/brand/orca-logo';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/lib/utils';
import { LandingFooter } from '../components/landing-footer';
import { MarkdownDocument } from '../components/markdown-document';
import type { LoadedMarkdownDocument } from '../lib/markdown-loader';

export type PublicDocSlug = 'kebijakan-privasi' | 'syarat-ketentuan' | 'faq';

interface PublicDocumentViewProps {
  activeSlug: PublicDocSlug;
  badge: string;
  subtitle: string;
  doc: LoadedMarkdownDocument;
}

const DOC_TABS: ReadonlyArray<{
  slug: PublicDocSlug;
  href: string;
  label: string;
  icon: typeof ShieldCheck;
}> = [
  {
    slug: 'kebijakan-privasi',
    href: '/kebijakan-privasi',
    label: 'Kebijakan Privasi',
    icon: ShieldCheck,
  },
  {
    slug: 'syarat-ketentuan',
    href: '/syarat-ketentuan',
    label: 'Syarat & Ketentuan',
    icon: FileText,
  },
  {
    slug: 'faq',
    href: '/faq',
    label: 'FAQ Brand Guidelines',
    icon: BookOpen,
  },
];

export function PublicDocumentView({
  activeSlug,
  badge,
  subtitle,
  doc,
}: PublicDocumentViewProps) {
  return (
    <div className="flex min-h-screen flex-col bg-orca-surface-canvas font-sans text-orca-ink-body antialiased">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-orca-border-subtle bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-[64px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <OrcaLogo href="/" />
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden min-h-[48px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-orca-ink-body transition-colors hover:text-orca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent sm:inline-flex"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Beranda</span>
            </Link>
            <Link href="/login">
              <Button variant="secondary" size="default" className="text-sm">
                Masuk
              </Button>
            </Link>
            <Link href="/register" className="hidden sm:inline-flex">
              <Button variant="primary" size="default" className="text-sm">
                Daftar Gratis
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bg-orca-primary text-white">
        <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <span className="inline-flex items-center rounded-full border border-orca-accent/40 bg-orca-accent/15 px-3 py-1 text-xs font-semibold text-orca-accent">
            {badge}
          </span>
          <h1 className="mt-4 font-heading text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
            {doc.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
            {subtitle}
          </p>
          {doc.lastUpdated && (
            <p className="mt-4 text-xs font-medium text-white/70">
              Terakhir diperbarui: <span className="text-white">{doc.lastUpdated}</span>
            </p>
          )}

          {/* Switcher antar dokumen */}
          <nav
            aria-label="Navigasi dokumen legal dan panduan"
            className="mt-6 flex flex-wrap gap-2"
          >
            {DOC_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.slug === activeSlug;
              return (
                <Link
                  key={tab.slug}
                  href={tab.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-[48px] items-center gap-2 rounded-orca-btn border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent',
                    isActive
                      ? 'border-orca-accent bg-white text-orca-primary'
                      : 'border-white/20 bg-white/5 text-white/90 hover:bg-white/10 hover:text-white'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Main Content + Sticky TOC */}
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
          {/* Sidebar Daftar Isi */}
          {doc.toc.length > 0 && (
            <aside
              aria-label="Daftar isi dokumen"
              className="rounded-orca-card border border-orca-border-subtle bg-white p-5 shadow-orca-card lg:sticky lg:top-24"
            >
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-orca-ink-muted">
                Daftar Isi
              </p>
              <nav className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto pr-1">
                {doc.toc.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="flex min-h-[40px] items-center rounded-lg px-2.5 py-1.5 text-sm font-medium text-orca-ink-body transition-colors hover:bg-orca-surface-canvas hover:text-orca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent"
                  >
                    {item.title}
                  </a>
                ))}
              </nav>
            </aside>
          )}

          {/* Isi Dokumen */}
          <article className="min-w-0 rounded-orca-card border border-orca-border-subtle bg-white p-6 shadow-orca-card sm:p-8 lg:p-10">
            <MarkdownDocument markdown={doc.markdown} />
          </article>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
