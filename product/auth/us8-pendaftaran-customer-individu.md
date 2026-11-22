# User Story: Pendaftaran Customer Individu (PB-08)

## 1. Informasi Fitur
- Produk: Orca Wealthtech
- Product Backlog: PB-08 — Pendaftaran Customer Individu
- Prioritas: Medium
- Kategori MVP: MVP - Should Have
- Kebutuhan Database: Perlu
- Aktor: Customer Individu

## 2. User Story
**As a** customer individu, **I want to** membuat akun Orca tanpa afiliasi perusahaan, **so that** saya dapat mengakses informasi dan layanan yang tersedia untuk pengguna individu.

## 3. Acceptance Criteria
1. **Pendaftaran tanpa afiliasi perusahaan:** Given pengguna memilih Customer Individu, When mengisi data pendaftaran, Then kode perusahaan tidak diwajibkan.
2. **Akun berhasil dibuat:** Given data pendaftaran valid dan persetujuan wajib telah diberikan, When formulir dikirim, Then sistem membuat akun Customer Individu sesuai status verifikasi yang berlaku.
3. **Pembatasan layanan:** Given suatu fitur hanya tersedia melalui perusahaan mitra atau partner berizin, When Customer Individu yang tidak memenuhi syarat mencoba membukanya, Then sistem menjelaskan batasan dan tidak memberikan akses tersebut.

## 4. Catatan
- Akun Customer Individu menggunakan `account_type = individual`.
- Akun umum dan persetujuan pendaftaran menggunakan tabel bersama dari PB-04.
- Kode perusahaan bukan syarat pendaftaran.
- Nama lengkap dan nomor kontak mengikuti rancangan tabel detail individu PB-04; status wajib/opsional perlu ditetapkan sebelum implementasi.
- Status akun mengikuti kebijakan verifikasi bersama PB-04/PB-02.
