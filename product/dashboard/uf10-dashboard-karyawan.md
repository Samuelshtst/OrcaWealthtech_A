# User Flow: Dashboard Karyawan (PB-10)

## 1. Informasi Fitur
- Produk: Orca Wealthtech
- Product Backlog: PB-10 — Dashboard Karyawan
- Prioritas: High
- Kategori MVP: MVP - Must Have
- Kebutuhan Database: Perlu
- Aktor: Karyawan terdaftar yang terhubung dengan perusahaan mitra
- Tujuan: Menyediakan dashboard pribadi untuk melihat status program, ringkasan kontribusi, waktu pembaruan data, dan pintasan fitur.

## 2. User Story
As a karyawan yang terdaftar pada perusahaan mitra, I want to melihat dashboard pribadi berisi status program, ringkasan kontribusi, dan pintasan fitur, so that saya dapat memantau aktivitas finansial saya melalui satu tempat.

## 3. Precondition
1. Karyawan memiliki akun Orca dari PB-04.
2. Karyawan telah login melalui PB-02 dan sesi masih valid.
3. Jenis akun pada server adalah `employee`.
4. Akun karyawan telah terhubung dengan perusahaan melalui PB-06.
5. Database dan sumber data terkait tersedia. Jika belum ada kontribusi, dashboard tetap dapat menampilkan empty state.

## 4. Main Flow
1. Karyawan membuka Dashboard Karyawan setelah login atau memilih menu Dashboard.
2. Server memvalidasi sesi autentikasi.
3. Server memeriksa `account_type` dan memastikan peran adalah Karyawan.
4. Server mengambil identitas pengguna dari sesi, bukan dari parameter bebas pada browser.
5. Server mengambil keanggotaan perusahaan milik karyawan dari data PB-06.
6. Server memeriksa status keanggotaan dan status program perusahaan.
7. Server mengambil ringkasan instruksi/kontribusi/transaksi dari sumber resmi fitur terkait.
8. Server menyusun ringkasan hanya dari data yang tersedia dan berhak diakses karyawan.
9. Server mengambil waktu pembaruan terakhir dari sumber data.
10. Sistem menampilkan status keanggotaan/program, ringkasan kontribusi, waktu pembaruan, dan pintasan fitur yang diizinkan.
11. Karyawan memilih pintasan bila ingin membuka fitur terkait.
12. Endpoint tujuan memeriksa kembali hak akses di server.
13. Alur selesai.

## 5. Alternative Flow dan Error Flow

### AF-01 — Belum ada keanggotaan aktif
1. Server tidak menemukan keanggotaan aktif milik karyawan.
2. Sistem menampilkan status aktual seperti belum terhubung atau menunggu verifikasi.
3. Sistem tidak menampilkan data perusahaan atau kontribusi milik karyawan lain.
4. Sistem memberi arahan untuk menyelesaikan PB-06 bila relevan.

### AF-02 — Belum ada instruksi atau kontribusi
1. Data akun dan keanggotaan berhasil dimuat.
2. Tidak ditemukan instruksi atau catatan kontribusi yang dapat ditampilkan.
3. Sistem menampilkan empty state dan langkah awal yang tersedia, bukan angka yang menyesatkan.

### AF-03 — Data kontribusi belum diperbarui
1. Sumber data menunjukkan sinkronisasi tertunda atau timestamp lama.
2. Sistem menampilkan data terakhir yang valid beserta waktu pembaruannya.
3. Sistem tidak menyatakan transaksi berhasil jika belum dikonfirmasi sumber terkait.

### AF-04 — Sebagian sumber data tidak tersedia
1. Salah satu sumber ringkasan gagal diakses.
2. Sistem tetap menampilkan bagian dashboard yang berhasil dimuat.
3. Bagian yang gagal diberi pesan data sementara tidak tersedia dan opsi memuat ulang.
4. Sistem tidak mengarang atau memperkirakan nilai.

### EF-01 — Sesi tidak valid
1. Server menolak akses Dashboard Karyawan.
2. Sistem mengarahkan pengguna ke Login PB-02.

### EF-02 — Peran bukan Karyawan
1. Pengguna selain `employee` membuka endpoint Dashboard Karyawan.
2. Server menolak akses dan mengarahkan ke dashboard sesuai peran bila sesuai.

### EF-03 — Mencoba melihat data karyawan lain
1. Request mencoba menggunakan identitas pengguna lain.
2. Server menggunakan identitas dari sesi dan memeriksa kepemilikan data.
3. Sistem menolak permintaan dan tidak mengirim data pengguna lain.

### EF-04 — Database/layanan gagal
1. Server gagal mengambil data utama.
2. Sistem menampilkan pesan gangguan dan opsi mencoba kembali.
3. Sistem tidak menampilkan dashboard seolah seluruh data berhasil dimuat.

## 6. Diagram User Flow
Simbol: oval = awal/akhir, persegi = proses, belah ketupat = keputusan.

```mermaid
flowchart TD
    A([Mulai]) --> B[Karyawan membuka Dashboard]
    B --> C{Sesi login valid?}
    C -- Tidak --> D[Arahkan ke Login PB-02]
    D --> Z([Selesai])
    C -- Ya --> E[Server membaca identitas dari sesi]
    E --> F{Peran = Karyawan?}
    F -- Tidak --> G[Tolak akses dan arahkan sesuai peran]
    G --> Z
    F -- Ya --> H[Ambil data keanggotaan PB-06]
    H --> I{Keanggotaan ditemukan dan aktif?}
    I -- Tidak --> J[Tampilkan status keanggotaan dan arahan PB-06]
    J --> Z
    I -- Ya --> K[Ambil status program dan data kontribusi]
    K --> L{Sumber data berhasil diakses?}
    L -- Tidak --> M[Tampilkan bagian tersedia dan pesan data tidak tersedia]
    M --> N[Tampilkan waktu pembaruan bila tersedia]
    L -- Ya --> O{Ada instruksi atau kontribusi?}
    O -- Tidak --> P[Tampilkan empty state dan langkah awal]
    O -- Ya --> Q[Susun ringkasan kontribusi dan status]
    P --> R[Tampilkan status program, ringkasan, waktu, pintasan]
    Q --> R
    N --> R
    R --> S{Karyawan memilih pintasan?}
    S -- Tidak --> Z
    S -- Ya --> T[Periksa hak akses fitur tujuan]
    T --> U{Akses diizinkan?}
    U -- Tidak --> V[Tampilkan akses ditolak]
    V --> Z
    U -- Ya --> W[Buka fitur terkait]
    W --> Z
```

## 7. Acceptance Criteria
1. Given karyawan login dan terhubung ke perusahaan, When membuka dashboard, Then status keanggotaan/program ditampilkan.
2. Given belum ada instruksi investasi, When dashboard dibuka, Then empty state dan langkah memulai ditampilkan.
3. Given data kontribusi tersedia, When dashboard dimuat, Then status dan waktu pembaruan data ditampilkan.
4. Given dashboard karyawan dibuka, When data ditampilkan, Then informasi pribadi tidak bercampur dengan data karyawan lain.

## 8. Batasan Scope PB-10
**Termasuk:** dashboard pribadi karyawan; pemeriksaan sesi dan peran; pembacaan status keanggotaan/program; ringkasan kontribusi dari sumber resmi; waktu pembaruan; empty state; pintasan fitur; pembatasan data hanya untuk karyawan yang sedang login.

**Tidak termasuk:** pendaftaran/verifikasi keanggotaan (PB-06); profil (PB-09); dashboard perusahaan (PB-11); pengelolaan organisasi/admin (PB-12); undangan peserta (PB-13); koneksi HRIS/Payroll (PB-14); katalog produk (PB-15); persetujuan dan instruksi investasi (PB-16–PB-18); status/riwayat transaksi (PB-19); portofolio (PB-20); serta pengelolaan notifikasi (PB-24). PB-10 hanya menampilkan ringkasan/pintasan, bukan menggantikan fitur tersebut.

## 9. Handoff ke Role Tim
- **System Analyst:** menetapkan definisi status program, metrik kontribusi, periode/agregasi, sumber data resmi, serta daftar pintasan dan hak akses.
- **UI/UX Designer:** membuat dashboard responsif, kartu status, ringkasan kontribusi, waktu pembaruan, empty/loading/error state, dan pintasan.
- **Developer/Vibe Coder:** membuat endpoint dashboard dengan identitas dari sesi, otorisasi server-side, query yang dibatasi pada pengguna aktif, dan penanganan data parsial.
- **QA:** menguji sesi invalid, peran salah, keanggotaan aktif/nonaktif, data kosong/terlambat, sumber gagal, pintasan, dan akses lintas akun.

## 10. Asumsi dan Hal yang Perlu Dikonfirmasi
1. PB-10 hanya untuk `account_type = employee`; dashboard peran lain berada di fitur berbeda.
2. Status keanggotaan dan program menggunakan sumber PB-06/PB-07; PB-10 tidak membuat master keanggotaan/perusahaan baru.
3. Ringkasan kontribusi dibaca dari sumber payroll/instruksi/transaksi milik fitur terkait (PB-14 dan PB-17–PB-19), bukan dicatat ulang sebagai ledger baru.
4. Backlog belum menetapkan metrik kontribusi, periode, mata uang, dan pembulatan; hal ini perlu diputuskan Product Owner/System Analyst.
5. Daftar pintasan final mengikuti fitur yang tersedia dan hak akses karyawan.
6. Matriks `orca_wealthtech_database.xlsx` menetapkan PB-10 perlu database, Prioritas High, Kategori MVP - Must Have.
7. Dokumen ini rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-10 Dashboard Karyawan.
- `orca_wealthtech_database.xlsx` — PB-10: Database = perlu; Prioritas = High; Kategori MVP = MVP - Must Have.
- `pb-06_userflow.md` dan `pb-06_database.md` — sumber status keanggotaan.
- `pb-09_userflow.md` — pola pembatasan akses data pribadi.
- Panduan Proyek Scrum: Materi User Flow, halaman 17–21.
