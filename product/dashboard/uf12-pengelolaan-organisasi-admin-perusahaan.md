# User Flow: Pengelolaan Organisasi dan Admin Perusahaan (PB-12)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-12 — Pengelolaan Organisasi dan Admin Perusahaan
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Admin perusahaan
- **Tujuan:** Memungkinkan admin mengelola profil organisasi dan menetapkan admin perusahaan yang berwenang agar akses pengelolaan program dapat dikendalikan.

## 2. User Story
As a admin perusahaan, I want to mengelola profil organisasi dan menetapkan admin perusahaan yang berwenang, so that akses pengelolaan program dapat dikendalikan.

## 3. Precondition
1. Pengguna telah memiliki akun dan login melalui PB-02.
2. Pengguna telah ditetapkan sebagai admin perusahaan yang aktif dan berwenang.
3. Organisasi telah terdaftar pada master `companies` melalui PB-07.
4. Sistem dapat mengakses database untuk membaca dan memperbarui data organisasi, mengelola relasi admin, dan membuat undangan.
5. Mekanisme pencatatan aktivitas tersedia sesuai rancangan audit bersama PB-25.

## 4. Main Flow
1. Admin perusahaan membuka menu Pengaturan Organisasi.
2. Sistem memeriksa validitas sesi login.
3. Server membaca identitas admin dari sesi terautentikasi.
4. Server memvalidasi peran dan status admin.
5. Server mengambil daftar organisasi yang berada dalam cakupan kewenangan admin.
6. Sistem menampilkan profil organisasi dan daftar admin yang terkait sesuai hak akses.
7. Admin memilih tindakan: melihat data, memperbarui profil organisasi, atau mengundang admin lain.

### 4.1 Melihat Data Organisasi
1. Admin memilih bagian profil organisasi.
2. Sistem menampilkan data organisasi yang boleh dilihat oleh admin.
3. Sistem tidak menampilkan organisasi di luar cakupan kewenangan.
4. Alur selesai.

### 4.2 Memperbarui Profil Organisasi
1. Admin memilih tindakan ubah profil organisasi.
2. Sistem menampilkan field yang diizinkan untuk diubah.
3. Admin memperbarui data organisasi.
4. Admin menyimpan perubahan.
5. Server memvalidasi kelengkapan, format, dan hak edit field.
6. Jika data valid, server memperbarui record pada `companies`.
7. Sistem mencatat aktivitas perubahan melalui mekanisme audit bersama PB-25.
8. Sistem menampilkan konfirmasi bahwa perubahan berhasil disimpan.

### 4.3 Mengundang Admin Perusahaan
1. Admin memilih tindakan undang admin.
2. Sistem menampilkan formulir undangan admin.
3. Admin mengisi identitas calon admin sesuai field yang ditetapkan.
4. Admin mengirim undangan.
5. Server memvalidasi data undangan dan kewenangan pengundang.
6. Server membuat undangan yang terhubung dengan organisasi dan memiliki masa berlaku.
7. Sistem mengirim atau menampilkan informasi undangan sesuai mekanisme pengiriman yang ditetapkan.
8. Sistem menampilkan status undangan.

## 5. Alternative Flow dan Error Flow

### AF-01 — Sesi login tidak valid
1. Sistem mendeteksi sesi tidak valid atau kedaluwarsa.
2. Sistem tidak menampilkan data organisasi.
3. Sistem mengarahkan pengguna ke Login PB-02.

### AF-02 — Pengguna bukan admin perusahaan
1. Server memeriksa peran dan status pengguna.
2. Jika pengguna bukan admin perusahaan aktif, sistem menolak akses.
3. Sistem tidak menampilkan pengaturan organisasi.

### AF-03 — Admin tidak memiliki kewenangan atas organisasi
1. Admin meminta data organisasi tertentu.
2. Server memeriksa relasi kewenangan admin terhadap organisasi.
3. Jika tidak ditemukan kewenangan yang valid, sistem menolak akses dan tidak mengembalikan data organisasi.

### AF-04 — Data profil tidak valid
1. Admin mengubah field organisasi.
2. Server memvalidasi field yang diizinkan, kelengkapan, dan format.
3. Jika data tidak valid, sistem menampilkan pesan kesalahan.
4. Admin memperbaiki data dan mengirim ulang.

### AF-05 — Field tidak boleh diedit admin
1. Admin mengirim perubahan pada field yang tidak termasuk hak editnya.
2. Server menolak perubahan meskipun permintaan dikirim langsung melalui API.
3. Data master tidak berubah.

### AF-06 — Undangan admin berhasil dibuat
1. Admin mengisi data calon admin.
2. Server memvalidasi kewenangan pengundang dan data undangan.
3. Server membuat undangan dengan masa berlaku.
4. Sistem menampilkan status undangan yang berhasil dibuat.

### EF-01 — Database gagal
1. Sistem mendeteksi kegagalan saat membaca atau menyimpan data.
2. Sistem menampilkan pesan bahwa proses belum berhasil.
3. Sistem tidak menampilkan konfirmasi penyimpanan jika transaksi gagal.

### EF-02 — Pengiriman undangan gagal
1. Undangan telah dibuat tetapi layanan pengiriman tidak berhasil.
2. Sistem menampilkan status pengiriman gagal atau tertunda sesuai hasil layanan.
3. Sistem tidak menyatakan undangan telah diterima calon admin.

### EF-03 — Undangan kedaluwarsa
1. Calon admin membuka undangan setelah masa berlaku berakhir.
2. Sistem memvalidasi masa berlaku.
3. Sistem menolak penggunaan undangan kedaluwarsa dan meminta admin perusahaan membuat undangan baru.

## 6. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Admin membuka Pengaturan Organisasi]
    B --> C{Sesi login valid?}
    C -- Tidak --> D[Arahkan ke Login PB-02]
    D --> Z([Selesai])
    C -- Ya --> E[Server membaca identitas admin dari sesi]
    E --> F{Pengguna adalah admin perusahaan aktif?}
    F -- Tidak --> G[Tolak akses pengaturan organisasi]
    G --> Z
    F -- Ya --> H[Ambil daftar organisasi sesuai kewenangan]
    H --> I{Organisasi ditemukan dan berwenang?}
    I -- Tidak --> J[Tampilkan akses tidak tersedia]
    J --> Z
    I -- Ya --> K[Tampilkan profil organisasi dan daftar admin]
    K --> L{Pilih tindakan?}
    L -- Lihat --> M[Tampilkan data organisasi sesuai hak akses]
    M --> Z
    L -- Ubah profil --> N[Admin mengubah field yang diizinkan]
    N --> O{Data valid?}
    O -- Tidak --> P[Tampilkan kesalahan validasi]
    P --> N
    O -- Ya --> Q[Simpan perubahan pada companies]
    Q --> R[Catat aktivitas melalui audit PB-25]
    R --> S[Tampilkan konfirmasi perubahan]
    S --> Z
    L -- Undang admin --> T[Admin mengisi identitas calon admin]
    T --> U{Data undangan valid?}
    U -- Tidak --> V[Tampilkan kesalahan dan minta perbaikan]
    V --> T
    U -- Ya --> W[Buat undangan admin dengan masa berlaku]
    W --> X[Kirim atau tampilkan informasi undangan]
    X --> Y[Tampilkan status undangan]
    Y --> Z
```

## 7. Acceptance Criteria
1. Given admin terautentikasi, When membuka pengaturan organisasi, Then hanya data organisasi yang menjadi kewenangannya ditampilkan.
2. Given admin mengubah data yang diizinkan, When menyimpan data valid, Then perubahan tersimpan dan aktivitas dicatat.
3. Given admin mengundang admin lain, When undangan dikirim, Then undangan dengan masa berlaku dibuat.
4. Given pengguna bukan admin, When mengakses pengaturan organisasi, Then akses ditolak.

## 8. Batasan Scope PB-12
**Termasuk:** melihat profil organisasi sesuai kewenangan; memperbarui field organisasi yang diizinkan; mengelola penetapan admin perusahaan; membuat undangan admin dengan masa berlaku; memvalidasi peran dan cakupan organisasi; mencatat perubahan melalui mekanisme audit.

**Tidak termasuk:** pendaftaran awal perusahaan (PB-07); dashboard agregat perusahaan (PB-11); undangan dan pengelolaan peserta karyawan (PB-13); koneksi HRIS/Payroll (PB-14); pengelolaan profil pribadi pengguna (PB-09); serta implementasi audit dan keamanan komprehensif (PB-25).

## 9. Handoff ke Role Tim
- **System Analyst:** menetapkan field organisasi yang dapat diedit, role admin, aturan penetapan/pencabutan admin, masa berlaku undangan, cara penerimaan undangan, dan event audit.
- **UI/UX Designer:** merancang halaman profil organisasi, daftar admin, formulir edit, formulir undangan, status undangan, dan pesan validasi/error.
- **Developer/Vibe Coder:** menerapkan otorisasi server-side, relasi admin-organisasi, validasi field, pembaruan transaksi database, undangan ber-token aman dan kedaluwarsa, serta integrasi audit.
- **QA:** menguji akses lintas organisasi, non-admin, field terlarang, validasi data, undangan aktif/kedaluwarsa, kegagalan database/pengiriman, dan pencatatan audit.

## 10. Asumsi dan Hal yang Perlu Dikonfirmasi
1. `companies` merupakan master perusahaan bersama dari PB-07; PB-12 hanya mengelola data dan relasi admin, bukan membuat master perusahaan baru.
2. Struktur relasi admin-organisasi perlu menjadi sumber otorisasi PB-11 dan PB-12. Skema konseptual disediakan pada dokumen database PB-12.
3. Product Backlog belum merinci field organisasi yang boleh diedit oleh admin.
4. Product Backlog belum menentukan apakah calon admin harus sudah memiliki akun atau dapat diundang sebelum registrasi.
5. Durasi masa berlaku undangan, mekanisme pengiriman, penerimaan, dan pembatalan undangan perlu ditetapkan.
6. Pencatatan aktivitas perubahan menggunakan mekanisme audit bersama PB-25; PB-12 tidak membuat log audit duplikat.
7. Matriks `orca_wealthtech_database.xlsx` menetapkan PB-12 **perlu database**, Prioritas **Medium**, Kategori MVP **MVP - Should Have**.
8. Dokumen ini merupakan rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-12 Pengelolaan Organisasi dan Admin Perusahaan.
- `orca_wealthtech_database.xlsx` — PB-12: Database = perlu; Prioritas = Medium; Kategori MVP = MVP - Should Have.
- `dt7-pendaftaran-perusahaan.md` — master `companies` yang dibuat PB-07 dan dikelola PB-12.
- PB-11 — penggunaan relasi admin-organisasi sebagai sumber kewenangan dashboard.
- PB-13 — undangan dan pengelolaan peserta karyawan (fitur terpisah).
- PB-25 — mekanisme keamanan dan audit aktivitas.
- Panduan Proyek Scrum: Materi User Flow, halaman 17–21.
