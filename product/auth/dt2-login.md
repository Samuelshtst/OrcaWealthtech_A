# DT2: Data Login

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **ID Product Backlog:** PB-02
- **Fitur:** Login
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Pengguna terdaftar — Karyawan, Admin Perusahaan, atau Customer Individu

## 2. Tujuan Data
PB-02 membutuhkan database untuk menemukan akun, memverifikasi kredensial, memeriksa kelayakan akun, membaca jenis akun, dan mempertahankan sesi autentikasi setelah login berhasil.

Dokumen ini mendeskripsikan kebutuhan data fitur. Ini bukan skema Prisma final dan bukan file migrasi SQL. Mengikuti panduan Vibe Coding Lanjutan, seluruh kebutuhan data fitur nantinya dinormalisasi ke dalam **satu** `db/schema.prisma` bersama; jangan membuat schema atau migrasi terpisah per fitur.

## 3. Data yang Dibutuhkan
| Kebutuhan | Data | Kegunaan |
|---|---|---|
| Identifikasi akun | ID pengguna, email | Mencari akun berdasarkan email |
| Verifikasi kredensial | Hash password | Membandingkan password input secara aman |
| Pemetaan peran | Jenis akun | Menentukan kelompok dashboard dan akses |
| Pemeriksaan kelayakan | Status akun, status verifikasi email | Menentukan apakah login diizinkan |
| Mempertahankan autentikasi | ID sesi, pemilik sesi, hash token sesi | Mengidentifikasi sesi tanpa menyimpan token aktif secara terbuka |
| Validitas sesi | Waktu dibuat, kedaluwarsa, pencabutan, terakhir digunakan | Memvalidasi apakah sesi masih berlaku |

## 4. Rancangan Entitas dan Field

### 4.1 `users` — entitas akun bersama
Entitas akun digunakan bersama oleh PB-02 Login dan PB-04 Register. PB-02 **tidak** membuat tabel akun baru. Field berikut merupakan kebutuhan gabungan yang perlu diselaraskan dengan dokumen data PB-04.

| Field | Tipe konseptual | Aturan |
|---|---|---|
| `id` | UUID | Primary key; dibuat otomatis dan unik |
| `email` | String | Wajib, unik, dinormalisasi (trim dan lowercase) |
| `password_hash` | String | Wajib; menyimpan hash, bukan password asli |
| `account_type` | String/Enum | Salah satu dari `employee`, `company_admin`, `individual`; nilai final konsisten dengan PB-04 |
| `account_status` | String/Enum | Status akun, minimal membedakan pending/belum aktif, active, dan disabled sesuai kebijakan PB-04 |
| `email_verified` | Boolean | Menandai status verifikasi email |
| `created_at` | DateTime | Waktu akun dibuat |
| `updated_at` | DateTime | Waktu terakhir akun diperbarui |

**Primary key:** `users.id`.

**Aturan integritas:**
- `email` harus unik dan pencarian dilakukan atas email yang telah dinormalisasi.
- `password_hash` tidak boleh menyimpan plaintext.
- `account_type` dan `account_status` dikelola/ditetapkan server berdasarkan proses akun, bukan dipercayakan pada pilihan bebas saat Login.
- Status akun dan verifikasi harus konsisten dengan PB-04.

### 4.2 `user_sessions` — catatan sesi autentikasi
Mencatat sesi yang dibuat setelah autentikasi berhasil. Jika implementasi teknologi autentikasi menyediakan penyimpanan sesi lain, bentuk fisiknya dapat disesuaikan, tetapi kebutuhan validitas dan pencabutan sesi tetap harus dipenuhi.

| Field | Tipe konseptual | Aturan |
|---|---|---|
| `id` | UUID | Primary key sesi |
| `user_id` | UUID | Foreign key ke `users.id`; wajib |
| `session_token_hash` | String | Hash/representasi aman token sesi; bukan token aktif dalam bentuk terbuka |
| `created_at` | DateTime | Waktu sesi dibuat |
| `expires_at` | DateTime | Waktu kedaluwarsa sesi |
| `revoked_at` | DateTime nullable | Waktu sesi dicabut; null jika belum dicabut |
| `last_seen_at` | DateTime nullable | Waktu sesi terakhir digunakan |

**Primary key:** `user_sessions.id`  
**Foreign key:** `user_sessions.user_id` → `users.id`  
**Relasi:** satu `users` dapat memiliki banyak `user_sessions` (one-to-many).

## 5. Diagram Relasi
```mermaid
erDiagram
    users ||--o{ user_sessions : memiliki
    users {
        uuid id PK
        string email UK
        string password_hash
        string account_type
        string account_status
        boolean email_verified
        datetime created_at
        datetime updated_at
    }
    user_sessions {
        uuid id PK
        uuid user_id FK
        string session_token_hash
        datetime created_at
        datetime expires_at
        datetime revoked_at
        datetime last_seen_at
    }
```

## 6. Alur Penggunaan Data saat Login
1. Pengguna mengirim email dan password melalui form Login.
2. Server menormalisasi email dan mencari akun pada `users.email`.
3. Server memverifikasi password input terhadap `users.password_hash`.
4. Server memeriksa `account_status` dan `email_verified` sesuai kebijakan PB-04.
5. Jika pemeriksaan gagal, server menolak login dan tidak membuat sesi yang dapat digunakan.
6. Jika pemeriksaan lolos, server membaca `account_type` dan hak akses.
7. Server membuat sesi autentikasi dan menyimpan catatan sesi sesuai rancangan `user_sessions`/mekanisme sesi yang dipilih.
8. Server mengarahkan pengguna ke dashboard sesuai peran.

## 7. Validasi dan Integritas Data
1. Primary key menggunakan UUID sesuai rancangan kebutuhan data proyek.
2. Email wajib unik, dinormalisasi sebelum pencarian.
3. Foreign key `user_sessions.user_id` harus merujuk ke `users.id`.
4. Sesi hanya valid jika belum kedaluwarsa dan belum dicabut.
5. Sesi hanya dibuat setelah password cocok dan akun memenuhi kebijakan login.
6. Akun yang belum aktif/belum diverifikasi sesuai kebijakan atau berstatus disabled tidak boleh memperoleh sesi yang dapat digunakan.
7. Jangan menyimpan password asli atau token sesi yang dapat langsung digunakan dalam bentuk terbuka.
8. Pesan untuk email tidak ditemukan dan password salah harus seragam.
9. Autentikasi, pemeriksaan status, dan otorisasi dilakukan di server.
10. Kegagalan database atau penyimpanan sesi tidak boleh menghasilkan status login berhasil.

## 8. Batasan dan Dependensi
- `users` adalah entitas akun bersama yang juga digunakan PB-04 Register; perubahan field harus disinkronkan dengan dokumen PB-04.
- PB-02 tidak memerlukan data saldo, portofolio, payroll, KYC, atau transaksi investasi.
- Catatan sesi bukan berarti PB-02 mengerjakan Logout; tindakan logout dan pengakhiran sesi oleh pengguna berada pada PB-03.
- Detail teknologi autentikasi dan implementasi fisik sesi mengikuti tech stack yang dipilih.
- Status akun, verifikasi, dan transisi status perlu dikonfirmasi bersama alur PB-04.
- Dokumen ini adalah kebutuhan data untuk proses normalisasi; bukan skema database yang sudah di-deploy.

## 9. Referensi
- Product Backlog Orca Wealthtech — PB-02 Login.
- Panduan Proyek Scrum: Materi Database, halaman 22–27 — tabel, kolom, baris, tipe data, UUID, foreign key, relasi, dan dokumentasi `.md`.
- Panduan Vibe Coding Lanjutan: dari Fitur ke Internet, halaman 3–4 dan 10–11 — pemisahan dokumen fitur dan kode, satu `db/schema.prisma` untuk seluruh fitur, normalisasi, serta migrasi terpusat.
- Rancangan PB-04 Register — entitas akun bersama `users`.
