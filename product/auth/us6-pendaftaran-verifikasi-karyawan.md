# User Story — PB-06 Pendaftaran dan Verifikasi Karyawan

## Informasi Fitur
- Product Backlog: PB-06
- Prioritas: High
- Kategori MVP: MVP - Must Have
- Kebutuhan Database: Perlu
- Aktor: Calon karyawan dari perusahaan mitra

## User Story
**As a** calon karyawan dari perusahaan mitra, **I want to** mendaftar atau menghubungkan akun dengan perusahaan tempat saya bekerja menggunakan identitas perusahaan atau undangan valid, **so that** akun saya terhubung ke program benefit investasi perusahaan yang benar.

## Deskripsi
Fitur ini menghubungkan akun dasar dari PB-04 dengan perusahaan mitra melalui identitas perusahaan atau kode undangan. Sistem memvalidasi input, status perusahaan/program, dan undangan, lalu mencatat hubungan akun dan status keanggotaan. PB-06 tidak membuat ulang akun/kredensial, tidak mendaftarkan perusahaan, dan tidak menerbitkan undangan.

## Preconditions
1. Pengguna memilih jenis akun Karyawan pada PB-05.
2. Akun dasar tersedia dari PB-04.
3. Perusahaan mitra tersedia pada master perusahaan.
4. Jika memakai kode undangan, undangan telah diterbitkan melalui mekanisme PB-13.
5. Sistem dapat mengakses database terkait.

## Acceptance Criteria (Given–When–Then)

### AC-01 — Pilihan metode identifikasi
- **Given** pengguna melanjutkan sebagai Karyawan,
- **When** halaman PB-06 ditampilkan,
- **Then** sistem menyediakan metode identitas perusahaan atau kode undangan.

### AC-02 — Identifier perusahaan valid
- **Given** pengguna memilih identitas perusahaan,
- **When** identifier terdaftar dikirim,
- **Then** server menemukan perusahaan, memeriksa status program, dan melanjutkan penghubungan jika perusahaan/program aktif.

### AC-03 — Kode undangan valid
- **Given** pengguna memilih kode undangan,
- **When** kode dikirim,
- **Then** server memverifikasi hash kode, perusahaan tujuan, status, masa berlaku, dan batas penggunaan undangan.

### AC-04 — Input tidak valid
- **Given** pengguna mengisi formulir,
- **When** input wajib kosong atau format salah,
- **Then** sistem menampilkan validasi dan tidak memproses permintaan.

### AC-05 — Identifier/kode tidak valid
- **Given** identifier tidak ditemukan atau kode tidak cocok,
- **When** permintaan dikirim,
- **Then** sistem menolak permintaan dan menampilkan pesan kesalahan.

### AC-06 — Undangan kedaluwarsa/dicabut/limit tercapai
- **Given** undangan tidak lagi dapat digunakan,
- **When** pengguna mencoba menggunakannya,
- **Then** sistem menolak dan meminta pengguna menghubungi perusahaan untuk memperoleh undangan valid.

### AC-07 — Perusahaan/program belum aktif
- **Given** perusahaan dikenali tetapi program belum aktif,
- **When** sistem memeriksa status,
- **Then** sistem tidak membuat keanggotaan aktif dan memberi informasi bahwa program belum tersedia.

### AC-08 — Akun sudah terhubung
- **Given** akun sudah memiliki keanggotaan pada perusahaan yang sama/berbeda,
- **When** permintaan penghubungan dikirim,
- **Then** sistem tidak membuat record duplikat; sistem menampilkan status yang ada atau menolak sesuai aturan perpindahan.

### AC-09 — Penghubungan berhasil
- **Given** identifikasi valid dan perusahaan/program aktif,
- **When** seluruh pemeriksaan berhasil,
- **Then** sistem menyimpan hubungan akun-perusahaan dan status keanggotaan, lalu menampilkan konfirmasi.

### AC-10 — Gangguan layanan/database
- **Given** layanan/database tidak tersedia,
- **When** permintaan dikirim,
- **Then** sistem menampilkan pesan gangguan, tidak menampilkan status berhasil, dan tidak menyimpan keanggotaan parsial.

## Aturan dan Batasan
- Jenis akun menggunakan nilai `employee`.
- Gunakan kembali `users` dan `employee_registration_details` dari PB-04.
- Status akun (`users.account_status`) berbeda dari status keanggotaan.
- Kode undangan tidak disimpan dalam bentuk plaintext.
- PB-06 memvalidasi undangan; penerbitan/pengelolaan berada pada PB-13.
- Master perusahaan disediakan PB-07 dan dikelola PB-12.
- Validasi dan pembuatan keanggotaan dilakukan di server.

## Di Luar Scope
Pembuatan akun (PB-04), pemilihan jenis akun (PB-05), pendaftaran perusahaan (PB-07), pendaftaran customer individu (PB-08), profil (PB-09), dashboard karyawan (PB-10), pengelolaan organisasi (PB-12), penerbitan undangan (PB-13), koneksi HRIS/Payroll (PB-14), KYC/e-KYC, investasi, dan pemotongan payroll.

## Asumsi yang Perlu Dikonfirmasi
1. Identifier perusahaan yang diterima dan apakah membutuhkan bukti/approval tambahan.
2. Apakah satu karyawan hanya boleh memiliki satu keanggotaan aktif.
3. Kebijakan perpindahan karyawan antarperusahaan.
4. Status final keanggotaan (`pending_verification`, `active`, `rejected`, `inactive`).
