# Prompt Execution Log: Orca Wealthtech

Format pencatatan sesi untuk menjamin transparansi perubahan arsitektur, basis kode, dan database.

---

## Sesi 1: 2026-11-23 — Standarisasi Arsitektur & Ekstraksi Design System (Tahap 1)

### 1. Perintah Pengguna
> Baca @GEMINI.md, @AGENTS.md, @product/general/tech-stack.md, dan @product/general/brand_guideline_orca_wealthtech.md.
> Tugas tahap 1:
> - Perbarui AGENTS.md (tanpa menghapus blok nextjs-agent-rules) dan product/general/tech-stack.md agar sesuai standar: app/ hanya rute tipis, kode fitur di modules/<fitur>/ berpasangan dengan product/<fitur>/, satu db/schema.prisma untuk semua fitur (schema-first), dan wajib mencatat ringkasan sesi ke project/prompt-log.md.
> - Ekstrak seluruh palet warna, tipografi, dan aturan styling dari brand_guideline_orca_wealthtech.md ke dalam konfigurasi Tailwind / globals.css dan komponen dasar di shared/ agar ke depan kita tidak perlu membaca file markdown guideline tersebut lagi.
> - Tampilkan rencana perubahan terlebih dahulu sebelum mengedit file.

### 2. Tindakan yang Dilakukan
1. **Pembaruan Aturan Agen & Arsitektur:**
   - Memperbarui `AGENTS.md` dengan menyematkan blok `<!-- nextjs-agent-rules -->`: mengunci prinsip *thin routes* pada `app/`, pengelompokan kode modular di `modules/<fitur>/` yang berpasangan 1:1 dengan `product/<fitur>/`, satu `db/schema.prisma` terpusat (*schema-first*), serta kewajiban pencatatan ke `project/prompt-log.md`.
   - Memperbarui `product/general/tech-stack.md` untuk mencerminkan App Router tipis, spesifikasi Prisma schema-first, Tailwind CSS, Google Fonts, serta aturan ergonomi sentuh minimum 48px.
2. **Setup Konfigurasi Next.js & Tailwind CSS:**
   - Membuat `package.json` dengan dependensi Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide React, clsx, dan tailwind-merge.
   - Membuat `tsconfig.json` dengan path alias `@/*`.
   - Membuat `tailwind.config.ts` mengekstrak seluruh palet warna Orca (Primary `#0B192C`, Secondary `#1A5F7A`, Accent `#48CFCB`, Surface, Border, Ink, dan Semantic Status), font `Plus Jakarta Sans` & `Inter`, bayangan kustom, serta radius sudut.
   - Membuat `postcss.config.mjs` dan `app/globals.css` dengan CSS variables `--orca-*`, utilitas `.tabular-nums`, dan `.touch-target`.
   - Membuat `app/layout.tsx` dengan konfigurasi Google Fonts teroptimasi Next.js.
3. **Penyediaan Design System & Komponen di `shared/`:**
   - `shared/constants/brand.ts`: Master token dictionary, kamus mikrocopy baku Bahasa Indonesia ("Masuk", "Daftar Gratis", "Keluar Akun", dll.), dan konstanta layout.
   - `shared/lib/utils.ts`: Helper `cn()`.
   - `shared/lib/format.ts`: Helper `formatRupiah()` dan `formatPercentage()`.
   - `shared/components/ui/button.tsx`: Tombol dengan standar min-height 48px, radius 12px, varian primary/secondary/destructive, dan status loading/disabled.
   - `shared/components/ui/input.tsx`: Input field min-height 48px, radius 8px, border 1.5px, focus ring teal, error state, dan helper text.
   - `shared/components/ui/card.tsx`: Komponen kartu konten, kartu peran dengan elevasi halus dan status terpilih.
   - `shared/components/ui/badge.tsx`: Lencana status dan aksen B2B2C.
   - `shared/components/ui/modal.tsx`: Dialog konfirmasi untuk aksi destruktif atau peringatan dengan backdrop scrim 55%.
   - `shared/components/ui/typography.tsx`: Komponen tipografi DisplayHero, H1-H3, BodyLarge, BodyDefault, dan Caption.
4. **Inisialisasi Berkas Log:**
   - Membuat `project/prompt-log.md` sebagai catatan riwayat proyek.

### 3. Status Verifikasi
- Struktur file telah lengkap dan tersinkronisasi.
- Pengujian kompilasi/typecheck akan divalidasi dengan `npm install` dan pemeriksaan tipe.


---

## Sesi 2: 2026-11-23 — Implementasi Komponen UI Landing Page (Tahap 2 / PB-01)

### 1. Perintah Pengguna
> Baca @AGENTS.md dan seluruh dokumen di @product/landing_page/ (us1-landing page.md, uf1-landing page.md, wf1-landing page.md, mo1-Landing Page.html).
> Bangun komponen UI landing page di modules/landing_page/ dan hubungkan ke app/page.tsx menggunakan styling yang sudah diekstrak di shared/. Pastikan tampilan responsif di layar HP. Setelah selesai, jalankan npm run dev untuk memastikan tidak ada error, lalu catat aktivitas tahap 1 dan 2 ke project/prompt-log.md

### 2. Tindakan yang Dilakukan
1. **Analisis Kebutuhan & Dokumen Fitur PB-01:**
   - Membaca dan menelaah spesifikasi dari `product/landing_page/us1-landing-page.md`, `uf1-landing-page.md`, `wf1-landing-page.md`, dan `mo1-landing-page.html`.
   - Mengidentifikasi struktur seksi: Header (Sticky dengan mobile toggle & B2B2C badge), Hero Section (CTA "Daftar Gratis" & "Pelajari Layanan" + ilustrasi isometrik 3D finansial), Manfaat 3 Peran (Karyawan, Perusahaan, Customer Individu), Mengapa Orca (4 pilar: Terpercaya, Mudah Dijangkau, Ringkas, Transparan), Accordion FAQ (Pertanyaan Umum interaktif), CTA Akhir (Panel `#0B192C`), serta Footer.
2. **Pembangunan Komponen Modular di `modules/landing_page/`:**
   - `modules/landing_page/types/index.ts`: Definisi tipe data domain navigasi, manfaat, pilar, dan FAQ.
   - `modules/landing_page/constants/landing-data.ts`: Data teks dan konten landing page sesuai dokumen spesifikasi.
   - `modules/landing_page/components/orca-logo.tsx`: Komponen SVG resmi Logomark (paus Orca dinamis + 3 garis gelombang) dan Logotype (`orca WEALTHTECH` + pill badge `B2B2C`), mendukung mode terang dan gelap.
   - `modules/landing_page/components/landing-header.tsx`: Header sticky dengan navigasi responsif, tombol "Masuk" dan "Daftar Gratis" touch target minimal 48px, serta drawer menu navigasi mobile (< 1024px).
   - `modules/landing_page/components/hero-section.tsx`: Banner display hero, badge kategori, tombol aksi ganda, teks panduan pendaftaran akun, dan ilustrasi grafik isometrik 3D bertema palet merek.
   - `modules/landing_page/components/benefit-section.tsx`: Kartu manfaat interaktif 3 peran pengguna (`Briefcase`, `Building2`, `UserCheck`) dengan tautan anchor halus.
   - `modules/landing_page/components/why-section.tsx`: 4 kartu pilar merek dengan ikon Lucide (`ShieldCheck`, `Users`, `Route`, `Eye`).
   - `modules/landing_page/components/faq-section.tsx`: Accordion interaktif pertanyaan umum dengan kontrol sentuh minimal 48px, ikon toggle, serta fokus keyboard aksesibel.
   - `modules/landing_page/components/cta-section.tsx`: Panel CTA kontras bertema `#0B192C` dengan tombol "Daftar Gratis" aksen `#48CFCB` dan "Masuk" border putih.
   - `modules/landing_page/components/landing-footer.tsx`: Footer lengkap dengan logo reverse, tautan cepat, dan hak cipta.
   - `modules/landing_page/views/landing-page.tsx`: Penggabung seluruh seksi menjadi satu view landing page yang padu.
   - `modules/landing_page/index.ts`: Barrel export untuk modul landing page.
3. **Penyambungan ke Thin Route `app/page.tsx`:**
   - Membuat `app/page.tsx` sebagai entrypoint tipis yang mendelegasikan render ke `LandingPageView` dari `@/modules/landing_page`.
4. **Optimalisasi Font & Layout:**
   - Menyesuaikan `app/layout.tsx` dan `tailwind.config.ts` untuk memuat font Google secara elegan via stylesheet `@import` di `app/globals.css` dengan fallback sans-serif sistem agar kompatibel penuh pada environment terisolasi / build offline.

### 3. Status Verifikasi
- `npm run type-check`: Lolos tanpa kesalahan TypeScript (`tsc --noEmit` exit code 0).
- `npm run build`: Lolos 100% dengan Next.js 14.2.24 (halaman `/` ter-prerender statis sempurna).
- `npm run dev`: Teruji berjalan mulus (`Ready in 1879ms`) pada port lokal tanpa galat runtime.
