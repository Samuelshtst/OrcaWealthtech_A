# User Flow: Profil dan Pengaturan Akun (PB-09)

## 1. Informasi Fitur
- Produk: Orca Wealthtech
- Product Backlog: PB-09 — Profil dan Pengaturan Akun
- Prioritas: Medium
- Kategori MVP: MVP - Should Have
- Kebutuhan Database: Perlu
- Aktor: Pengguna terdaftar (Karyawan, Admin Perusahaan, Customer Individu)

## 2. User Story
As a pengguna terdaftar (karyawan, admin perusahaan, atau customer individu), I want to melihat dan memperbarui informasi profil yang diizinkan untuk peran saya, so that data akun saya tetap akurat.

## 3. Precondition
1. Pengguna telah login melalui PB-02.
2. Sesi pengguna masih valid.
3. Data profil terhubung dengan akun pengguna.
4. Sistem mengetahui peran dan hak akses pengguna dari data akun di server.

## 4. Main Flow
1. Pengguna membuka menu Profil.
2. Sistem memverifikasi sesi dan identitas pengguna.
3. Sistem mengambil data profil milik pengguna yang sedang login.
4. Sistem memeriksa jenis akun dan hak akses.
5. Sistem menampilkan informasi profil yang boleh dilihat oleh peran tersebut.
6. Pengguna memilih opsi Edit Profil.
7. Sistem menampilkan field yang diizinkan untuk diubah.
8. Pengguna memperbarui satu atau beberapa field.
9. Pengguna menekan Simpan.
10. Sistem memvalidasi kelengkapan, format, dan aturan perubahan field.
11. Sistem memeriksa apakah perubahan memerlukan verifikasi tambahan.
12. Jika tidak memerlukan verifikasi, sistem menyimpan perubahan pada data profil.
13. Jika memerlukan verifikasi, sistem membuat permintaan perubahan dengan status menunggu verifikasi dan tidak langsung menerapkan nilai baru pada data aktif.
14. Sistem menampilkan konfirmasi sesuai hasil penyimpanan atau pengajuan verifikasi.
15. Alur selesai.

## 5. Alternative Flow dan Error Flow

### AF-01 — Pengguna hanya melihat profil
1. Pengguna membuka menu Profil.
2. Sistem menampilkan data profil milik pengguna sesuai peran dan hak akses.
3. Pengguna tidak melakukan perubahan dan keluar dari halaman.

### AF-02 — Perubahan tidak memerlukan verifikasi
1. Pengguna mengubah field yang diizinkan.
2. Sistem memvalidasi data.
3. Sistem menyimpan perubahan langsung.
4. Sistem menampilkan konfirmasi bahwa profil berhasil diperbarui.

### AF-03 — Perubahan memerlukan verifikasi
1. Pengguna mengubah field yang ditandai memerlukan verifikasi.
2. Sistem menyimpan permintaan perubahan sebagai menunggu verifikasi.
3. Sistem menampilkan status pengajuan dan instruksi proses verifikasi.
4. Nilai profil aktif tidak diganti sebelum verifikasi berhasil.

### EF-01 — Pengguna belum login atau sesi tidak valid
1. Pengguna membuka menu Profil dengan sesi tidak valid.
2. Sistem menolak akses dan mengarahkan pengguna ke Login PB-02.

### EF-02 — Data profil gagal dimuat
1. Sistem gagal mengambil data profil dari database.
2. Sistem menampilkan pesan gangguan dan opsi memuat ulang.
3. Sistem tidak menampilkan data profil yang tidak berhasil diambil.

### EF-03 — Data perubahan tidak valid
1. Pengguna mengirim perubahan dengan field wajib kosong atau format salah.
2. Sistem menolak penyimpanan dan menandai field yang perlu diperbaiki.
3. Pengguna memperbaiki data dan mengirim ulang.

### EF-04 — Pengguna mencoba mengakses profil orang lain
1. Pengguna mengubah parameter identitas pada permintaan profil atau membuka profil pengguna lain.
2. Server memeriksa kepemilikan data dan hak akses.
3. Sistem menolak permintaan dan tidak mengirimkan data profil tersebut.

### EF-05 — Penyimpanan gagal
1. Pengguna mengirim perubahan yang valid.
2. Database atau layanan penyimpanan tidak tersedia.
3. Sistem menampilkan kegagalan dan opsi mencoba kembali.
4. Sistem tidak menampilkan konfirmasi berhasil.

## 6. Diagram User Flow
Simbol mengikuti panduan: oval untuk awal/akhir, persegi untuk langkah, dan belah ketupat untuk keputusan. Satu user story utama menghasilkan satu user flow.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka menu Profil]
    B --> C{Sesi login valid?}
    C -- Tidak --> D[Arahkan ke Login PB-02]
    D --> Z([Selesai])
    C -- Ya --> E[Ambil data profil pengguna dari database]
    E --> F{Data profil berhasil dimuat?}
    F -- Tidak --> G[Tampilkan gangguan dan opsi muat ulang]
    G --> E
    F -- Ya --> H[Periksa peran dan hak akses]
    H --> I[Tampilkan profil sesuai hak akses]
    I --> J{Pengguna ingin mengubah profil?}
    J -- Tidak --> Z
    J -- Ya --> K[Tampilkan field yang boleh diedit]
    K --> L[Pengguna memperbarui data dan menekan Simpan]
    L --> M{Data valid?}
    M -- Tidak --> N[Tandai field dan tampilkan pesan]
    N --> K
    M -- Ya --> O{Perubahan perlu verifikasi?}
    O -- Tidak --> P[Simpan perubahan pada data profil]
    O -- Ya --> Q[Simpan permintaan perubahan: menunggu verifikasi]
    P --> R{Penyimpanan berhasil?}
    Q --> R
    R -- Tidak --> S[Tampilkan kegagalan dan opsi coba lagi]
    S --> L
    R -- Ya --> T[Tampilkan konfirmasi/status perubahan]
    T --> Z
```

## 7. Acceptance Criteria
1. Given pengguna login, When membuka Profil, Then data profil miliknya ditampilkan sesuai hak akses.
2. Given pengguna mengubah field yang dapat diedit, When menyimpan data valid, Then perubahan tersimpan dan konfirmasi tampil.
3. Given perubahan memerlukan verifikasi, When diajukan, Then sistem meminta proses verifikasi.
4. Given pengguna mencoba mengakses profil orang lain, When permintaan diproses, Then akses ditolak.

## 8. Batasan Scope PB-09
**Termasuk:** melihat profil sendiri; menampilkan data sesuai peran; mengedit field yang diizinkan; validasi; menyimpan perubahan; mengajukan verifikasi untuk perubahan tertentu; serta menolak akses profil orang lain.

**Tidak termasuk:** login/logout (PB-02/PB-03); pendaftaran akun (PB-04 sampai PB-08); pengelolaan organisasi/admin (PB-12); undangan peserta (PB-13); keamanan akun, privasi, dan audit aktivitas yang menjadi cakupan PB-25; serta perubahan data yang tidak diizinkan untuk peran pengguna.

## 9. Handoff ke Role Tim
- **System Analyst:** menetapkan field profil per peran, field yang boleh diedit, field yang memerlukan verifikasi, serta status dan pihak pemeriksa.
- **UI/UX Designer:** membuat halaman profil, mode lihat/edit, indikator field terkunci, validasi, status pengajuan verifikasi, dan pesan akses ditolak.
- **Developer/Vibe Coder:** mengambil data berdasarkan identitas sesi di server, menerapkan otorisasi, memvalidasi perubahan, menyimpan perubahan langsung atau permintaan verifikasi.
- **QA:** menguji tampilan profil per peran, edit field yang diizinkan, field tidak boleh diedit, verifikasi tambahan, akses profil pengguna lain, serta kegagalan database.

## 10. Asumsi dan Hal yang Perlu Dikonfirmasi
1. Akun dasar dan jenis akun disimpan pada tabel bersama `users` dari PB-04/PB-02.
2. Data detail profil karyawan dan customer individu menggunakan tabel detail bersama dari PB-04, bukan tabel duplikat.
3. Informasi organisasi perusahaan merujuk ke master `companies` yang digunakan PB-07 dan PB-06; PB-09 tidak membuat tabel perusahaan baru. Hubungan admin perusahaan dengan organisasi harus mengikuti relasi/otorisasi yang ditetapkan pada PB-12.
4. Backlog tidak merinci daftar field yang boleh diedit untuk setiap peran. Daftar field harus disepakati Product Owner/System Analyst sebelum implementasi.
5. Backlog tidak menentukan field mana yang memerlukan verifikasi, siapa pemeriksanya, atau metode verifikasi. Hal tersebut harus ditetapkan sebelum pengembangan.
6. Rancangan penyimpanan permintaan perubahan pada database dibuat untuk mendukung acceptance criteria verifikasi; tidak berarti verifikasi identitas/KYC penuh termasuk scope PB-09.
7. PB-25 tetap menjadi cakupan kontrol keamanan, privasi, dan audit aktivitas. PB-09 tidak membuat sistem audit terpisah.
8. Matriks database menetapkan PB-09 perlu database, prioritas Medium, kategori MVP - Should Have.
9. Dokumen ini adalah rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-09 Profil dan Pengaturan Akun.
- Product Backlog Orca Wealthtech — PB-04 Register, PB-02 Login, PB-07 Pendaftaran Perusahaan, PB-12 Pengelolaan Organisasi, dan PB-25 Keamanan Akun, Privasi, dan Audit Aktivitas.
- `orca_wealthtech_database.xlsx` — PB-09: Database = perlu; Prioritas = Medium; Kategori MVP = MVP - Should Have.
- Panduan Proyek Scrum: Materi User Flow, halaman 17–21.
