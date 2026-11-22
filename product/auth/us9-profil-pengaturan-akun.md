# User Story: Profil dan Pengaturan Akun (PB-09)

## 1. Informasi Fitur
- Produk: Orca Wealthtech
- Product Backlog: PB-09 — Profil dan Pengaturan Akun
- Prioritas: Medium
- Kategori MVP: MVP - Should Have
- Kebutuhan Database: Perlu
- Aktor: Karyawan, Admin Perusahaan, Customer Individu

## 2. User Story
**As a** pengguna terdaftar (karyawan, admin perusahaan, atau customer individu), **I want to** melihat dan memperbarui informasi profil yang diizinkan untuk peran saya, **so that** data akun saya tetap akurat.

## 3. Acceptance Criteria
1. **Melihat profil sendiri:** Given pengguna login, When membuka Profil, Then data profil miliknya ditampilkan sesuai hak akses.
2. **Memperbarui profil:** Given pengguna mengubah field yang dapat diedit, When menyimpan data valid, Then perubahan tersimpan dan konfirmasi tampil.
3. **Perubahan memerlukan verifikasi:** Given perubahan memerlukan verifikasi, When diajukan, Then sistem meminta proses verifikasi dan tidak langsung mengganti nilai profil aktif.
4. **Perlindungan profil:** Given pengguna mencoba mengakses profil orang lain, When permintaan diproses, Then akses ditolak.

## 4. Catatan
- Jenis akun: `employee`, `company_admin`, atau `individual`.
- Pengguna hanya dapat mengakses profilnya sendiri, sesuai hak akses yang ditentukan server.
- Daftar field yang boleh diedit dan field yang memerlukan verifikasi harus ditetapkan sebelum implementasi.
- Pengelolaan organisasi/perusahaan secara administratif tetap berada pada PB-12.
- Audit aktivitas dan kontrol keamanan komprehensif tetap berada pada PB-25.
