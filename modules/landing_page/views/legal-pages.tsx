import * as React from 'react';
import { loadGeneralMarkdownDocument } from '../lib/markdown-loader';
import { PublicDocumentView } from './public-document-view';

export function KebijakanPrivasiView() {
  const doc = loadGeneralMarkdownDocument('Kebijakan-Privasi-Orca-Wealthtech.md');
  return (
    <PublicDocumentView
      activeSlug="kebijakan-privasi"
      badge="Privasi & Pelindungan Data"
      subtitle="Penjelasan transparan mengenai data pribadi yang kami kumpulkan, cara kami melindunginya, dan hak Anda sesuai UU PDP."
      doc={doc}
    />
  );
}

export function SyaratKetentuanView() {
  const doc = loadGeneralMarkdownDocument('Syarat-dan-Ketentuan-Orca-Wealthtech.md');
  return (
    <PublicDocumentView
      activeSlug="syarat-ketentuan"
      badge="Ketentuan Layanan"
      subtitle="Ketentuan penggunaan situs web, aplikasi, layanan investasi Auto-Payroll, dan peran masing-masing pihak di ekosistem Orca Wealthtech."
      doc={doc}
    />
  );
}

export function BrandFaqView() {
  const doc = loadGeneralMarkdownDocument('FAQ-Orca-Wealthtech-Brand-Guidelines.md');
  return (
    <PublicDocumentView
      activeSlug="faq"
      badge="Panduan Identitas & FAQ"
      subtitle="Pertanyaan yang sering diajukan seputar identitas brand, palet warna, tipografi, aturan logo, dan elemen visual Orca Wealthtech."
      doc={doc}
    />
  );
}
