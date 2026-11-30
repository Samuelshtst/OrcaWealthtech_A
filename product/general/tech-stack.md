# Tech Stack & Arsitektur Sistem: Orca Wealthtech

## 1. Framework & Runtime
- **Framework:** Next.js (App Router) + TypeScript.
- **Runtime:** Node.js (v20+ / v26+).
- **Arsitektur Rute:**
  - `app/`: Hanya berisi rute tipis (*thin routes* / wrapper). File `page.tsx` atau `layout.tsx` hanya mendelegasikan rendering dan interaksi ke modul di `modules/<fitur>/`.
  - `modules/<fitur>/`: Tempat seluruh logika bisnis, state, skema validasi Zod, server actions, dan komponen UI spesifik fitur. Folder ini berpasangan 1:1 dengan `product/<fitur>/`.
  - `shared/`: Komponen antarmuka dasar (*design system*), utilitas pembantu, dan konstanta merek lintas fitur.

## 2. Database & ORM
- **Database Lokal:** SQLite (`file:./dev.db`).
- **Database Server / Produksi (Vercel):** PostgreSQL (Supabase).
- **Koneksi:** Hanya dikonfigurasi melalui variabel lingkungan `DATABASE_URL` (pastikan `.env` lokal juga disesuaikan apabila menjalankan aplikasi lokal dengan `provider = "postgresql"`).
- **ORM:** Prisma (*schema-first*):
  - Satu file skema terpusat: `db/schema.prisma` untuk seluruh fitur ekosistem (hindari atribut/tipe khusus SQLite agar tetap kompatibel dengan PostgreSQL).
  - **Alur Skema Lokal (SQLite):** Setiap perubahan struktur data dilakukan di `db/schema.prisma` terlebih dahulu, lalu dieksekusi via `npx prisma migrate dev --name <nama_migrasi>` dengan riwayat migrasi di `db/migrations/` (`migration_lock.toml` = `"sqlite"`).
  - **Alur Skema Produksi (Vercel/PostgreSQL):** Vercel menyinkronkan skema saat build dengan `npx prisma generate && npx prisma db push && npm run build`. Pastikan `db/schema.prisma` memakai `provider = "postgresql"` sebelum push ke branch `main`.
  - Agent menormalisasi entitas tabel secara mandiri berdasarkan referensi `product/*/dt*.md`.

## 3. Styling & Design System
- **Styling Engine:** Tailwind CSS v3 dengan token tema kustom Orca Wealthtech.
- **Variabel Global:** `app/globals.css` memetakan token warna HEX ke CSS variables (`--orca-primary`, `--orca-accent`, dll.).
- **Tipografi:** Google Fonts:
  - Font Judul / Display: **Plus Jakarta Sans** (`font-heading`, weight 600, 700).
  - Font Bodi, UI & Numerik: **Inter** (`font-sans`, weight 400, 500, 600).
  - Angka finansial wajib menggunakan `tabular-nums` (`font-variant-numeric: tabular-nums`).
- **Ikon:** Lucide Icons (`lucide-react`) dengan ukuran standar (16px, 20px, 24px) dan stroke width `2px`.
- **Standar Ergonomi:**
  - Area sentuh tombol, input, segmented control, dan kartu peran minimal **48px** (`min-h-[48px]`).
  - Radius sudut: Input/Tab (`8px`), Tombol (`12px`), Kartu/Modal (`16px`), Badge (`9999px` pill).
  - Shadow elevasi: Card shadow (`0 4px 20px -2px rgba(11, 25, 44, 0.06)`), Modal shadow (`0 20px 25px -5px rgba(11, 25, 44, 0.15)`).

## 4. Validasi & Keamanan
- **Validasi Data:** Zod pada sisi klien dan server.
- **Autentikasi:** JWT disimpan aman di cookie `httpOnly`, `secure`, dan `sameSite: "lax"`.
- **Keamanan Lingkungan:** Seluruh kredensial dan secret hanya diletakkan di file `.env` (tidak pernah di-*hardcode* ke repositori).

## 5. Dokumentasi & Log Sesi
- Setiap agen/developer yang menyelesaikan tugas atau instruksi wajib mencatat ringkasan eksekusi ke `project/prompt-log.md`.
