'use client';

import * as React from 'react';
import Link from 'next/link';
import { BookOpen, ExternalLink, FileText, Mail, ShieldCheck } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';

const LEGAL_DOCUMENTS = [
  {
    href: '/kebijakan-privasi',
    title: 'Kebijakan Privasi',
    description:
      'Penjelasan data pribadi yang dikumpulkan, tujuan pemrosesan, keamanan, dan hak Anda sesuai UU PDP.',
    updatedAt: 'Diperbarui 7 Desember 2026',
    icon: ShieldCheck,
  },
  {
    href: '/syarat-ketentuan',
    title: 'Syarat & Ketentuan',
    description:
      'Ketentuan penggunaan platform, layanan Auto-Payroll, risiko investasi, biaya, dan penyelesaian sengketa.',
    updatedAt: 'Diperbarui 7 Desember 2026',
    icon: FileText,
  },
  {
    href: '/faq',
    title: 'FAQ Brand Guidelines',
    description:
      'Panduan resmi mengenai identitas brand, penggunaan logo, warna, dan kontak resmi Orca Wealthtech.',
    updatedAt: 'Edisi 2026',
    icon: BookOpen,
  },
] as const;

/**
 * Kartu referensi dokumen legal & panduan pada halaman Keamanan & Privasi (`/keamanan`).
 */
export function LegalDocumentsCard() {
  return (
    <Card>
      <CardHeader className="border-b border-orca-border-subtle pb-4">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orca-surface-muted text-orca-secondary"
          >
            <FileText className="h-5 w-5" strokeWidth={2} />
          </span>
          <div>
            <CardTitle>Dokumen Legal &amp; Hak Data Pribadi</CardTitle>
            <CardDescription className="mt-1">
              Tinjau kebijakan pelindungan data, syarat penggunaan layanan, serta panduan resmi Orca
              Wealthtech kapan saja.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <div className="grid gap-3 sm:grid-cols-3">
          {LEGAL_DOCUMENTS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-[48px] flex-col justify-between rounded-orca-input border border-orca-border-subtle bg-orca-surface-canvas/60 p-4 transition-all hover:border-orca-accent hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/35"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-orca-secondary shadow-xs border border-orca-border-subtle">
                      <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    </span>
                    <ExternalLink
                      className="h-4 w-4 text-orca-ink-muted transition-colors group-hover:text-orca-primary"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-3 font-heading text-sm font-bold text-orca-ink-heading group-hover:text-orca-primary">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-orca-ink-muted">
                    {item.description}
                  </p>
                </div>
                <p className="mt-3 text-[11px] font-medium text-orca-secondary">
                  {item.updatedAt}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-2 rounded-orca-input bg-orca-surface-canvas px-4 py-3 text-xs leading-5 text-orca-ink-body sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-orca-secondary" strokeWidth={2} aria-hidden="true" />
            <span>
              Untuk permintaan akses, pembaruan, atau penghapusan data pribadi sesuai UU PDP, hubungi
              kami di{' '}
              <a
                href="mailto:info@orcawealthtech.id"
                className="font-semibold text-orca-secondary underline underline-offset-2 hover:text-orca-primary"
              >
                info@orcawealthtech.id
              </a>
              .
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
