# UF4: User Flow Register

**Produk:** Orca Wealthtech  
**Product Backlog:** PB-04 — Register  
**User Story:** US4 - Register  
**Prioritas:** High  
**Kategori MVP:** MVP - Must Have  
**Kebutuhan Database:** Perlu  
**Aktor:** Calon pengguna — Karyawan, Perwakilan Perusahaan/Admin Perusahaan, atau Customer Individu

## 1. Tujuan
Membantu calon pengguna membuat akun Orca Wealthtech dengan memilih jenis akun, mengisi data umum dan data pendaftaran sesuai perannya, memberikan persetujuan wajib, serta menerima konfirmasi dan langkah berikutnya.

## 2. Prakondisi
1. Calon pengguna dapat mengakses halaman publik Orca Wealthtech melalui browser.
2. Calon pengguna belum memiliki akun dengan email yang akan didaftarkan.
3. Halaman Register dapat diakses tanpa login.
4. Sistem menyediakan pilihan jenis akun Karyawan, Perusahaan, dan Customer Individu.
5. Layanan aplikasi dan database pendaftaran tersedia.

## 3. Alur Utama
1. Calon pengguna memilih tombol **Register** dari Landing Page (PB-01) atau halaman publik.
2. Sistem membuka halaman Register.
3. Sistem menampilkan pilihan jenis akun: **Karyawan**, **Perusahaan**, dan **Customer Individu**.
4. Calon pengguna memilih jenis akun yang sesuai.
5. Sistem menampilkan formulir pendaftaran berdasarkan pilihan:
   - **Karyawan:** data akun dan data dasar calon karyawan; keterkaitan perusahaan/kode undangan mengikuti PB-06.
   - **Perusahaan:** data akun perwakilan dan informasi awal organisasi/perusahaan.
   - **Customer Individu:** data akun dan data dasar customer individu.
6. Calon pengguna mengisi email, password, dan field pendaftaran yang ditampilkan.
7. Sistem memvalidasi field wajib, format email, dan kebijakan password.
8. Server menormalisasi email dan memeriksa keunikannya pada tabel `users`.
9. Sistem menampilkan syarat penggunaan dan pemberitahuan privasi yang berlaku.
10. Calon pengguna membaca dan memberikan persetujuan wajib.
11. Calon pengguna menekan tombol **Daftar**.
12. Server memvalidasi ulang seluruh data dan persetujuan.
13. Server membuat akun pada tabel `users` menggunakan `account_type` yang sesuai dan status awal yang ditetapkan.
14. Server menyimpan detail pendaftaran sesuai peran pada tabel terkait dan mencatat persetujuan pada `registration_consents`.
15. Seluruh penyimpanan dilakukan dalam satu transaksi database.
16. Sistem menampilkan konfirmasi pendaftaran dan langkah berikutnya sesuai jenis akun.
17. Alur PB-04 selesai.

## 4. Alur Alternatif dan Error

### A1 — Pengguna mengganti jenis akun
1. Calon pengguna berada pada formulir pendaftaran.
2. Calon pengguna memilih kembali navigasi jenis akun.
3. Sistem menampilkan pilihan jenis akun.
4. Calon pengguna memilih jenis akun yang berbeda.
5. Sistem menampilkan formulir sesuai pilihan terbaru.
6. Sistem tidak menggabungkan field khusus dari dua jenis akun yang berbeda; data yang tidak relevan dibuang atau diminta konfirmasi sebelum berpindah.

### A2 — Email sudah terdaftar
1. Server menemukan email yang telah digunakan pada tabel `users`.
2. Sistem menolak pembuatan akun duplikat.
3. Sistem menampilkan pesan bahwa email tidak dapat digunakan dan memberikan tautan ke Login (PB-02) atau bantuan akun sesuai kebijakan.
4. Tidak ada record akun baru yang dibuat.

### A3 — Persetujuan wajib belum diberikan
1. Calon pengguna belum memberikan satu atau lebih persetujuan wajib.
2. Calon pengguna menekan tombol Daftar.
3. Sistem menolak pengiriman.
4. Sistem menandai persetujuan yang belum diberikan dan meminta calon pengguna meninjau dokumen terkait.
5. Tidak ada akun/permintaan baru yang dibuat.

### E1 — Jenis akun belum dipilih
1. Calon pengguna mencoba melanjutkan tanpa memilih jenis akun.
2. Sistem meminta calon pengguna memilih salah satu jenis akun.
3. Calon pengguna kembali ke pilihan jenis akun.

### E2 — Data wajib kosong atau format tidak valid
1. Calon pengguna mengirim formulir dengan field wajib kosong atau format tidak sesuai.
2. Sistem menolak pengiriman dan menampilkan validasi pada field terkait.
3. Calon pengguna memperbaiki data.
4. Calon pengguna mengirim ulang formulir.

### E3 — Database/layanan pendaftaran tidak tersedia
1. Calon pengguna mengirim data yang valid.
2. Sistem gagal menghubungi database atau layanan pendaftaran.
3. Sistem menampilkan pesan bahwa pendaftaran belum dapat diproses dan menyediakan opsi mencoba kembali.
4. Sistem tidak menampilkan konfirmasi berhasil tanpa hasil transaksi yang terkonfirmasi.

### E4 — Penyimpanan transaksi gagal
1. Server memulai penyimpanan akun, detail peran, dan persetujuan.
2. Salah satu proses penyimpanan gagal.
3. Server membatalkan transaksi (rollback).
4. Sistem menampilkan pesan kegagalan dan tidak meninggalkan record parsial.
5. Calon pengguna dapat mencoba kembali setelah masalah teratasi.

## 5. Diagram User Flow
Diagram menggunakan oval untuk Mulai/Selesai, persegi panjang untuk proses, dan belah ketupat untuk keputusan. File PNG terpisah tersedia sebagai `fc4-register.png`.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna memilih Register]
    B --> C[Sistem menampilkan pilihan jenis akun]
    C --> D{Jenis akun dipilih?}
    D -- Tidak --> E[Minta pengguna memilih jenis akun]
    E --> C
    D -- Ya --> F[Sistem menampilkan formulir sesuai peran]
    F --> G[Pengguna mengisi data akun dan data peran]
    G --> H{Field wajib dan format valid?}
    H -- Tidak --> I[Tampilkan validasi field]
    I --> G
    H -- Ya --> J[Server normalisasi email dan cek keunikan pada users]
    J --> K{Email tersedia?}
    K -- Tidak --> L[Tolak duplikasi dan tampilkan Login/bantuan]
    L --> Z([Selesai: pendaftaran tidak dibuat])
    K -- Ya --> M[Pengguna membaca dan memberi persetujuan wajib]
    M --> N{Semua persetujuan diberikan?}
    N -- Tidak --> O[Tandai persetujuan yang belum diberikan]
    O --> M
    N -- Ya --> P[Pengguna menekan Daftar]
    P --> Q[Server validasi ulang dan mulai transaksi database]
    Q --> R[Simpan users, detail peran, dan registration_consents]
    R --> S{Transaksi berhasil?}
    S -- Tidak --> T[Rollback dan tampilkan pesan gagal]
    T --> G
    S -- Ya --> U[Tetapkan status akun dan status permintaan]
    U --> V[Tampilkan konfirmasi dan langkah berikutnya]
    V --> W([Selesai: pendaftaran tercatat])
```

## 6. Hasil Akhir
- **Berhasil:** akun dan data pendaftaran sesuai peran tersimpan secara konsisten; persetujuan tercatat; status awal ditetapkan; pengguna menerima konfirmasi dan langkah berikutnya.
- **Email duplikat:** tidak ada akun baru yang dibuat dan pengguna diarahkan ke Login/bantuan.
- **Validasi gagal:** sistem menampilkan field atau persetujuan yang perlu diperbaiki.
- **Gangguan/penyimpanan gagal:** transaksi dibatalkan bila diperlukan; sistem tidak menyatakan pendaftaran berhasil dan tidak meninggalkan data parsial.

## 7. Aturan Bisnis dan Keamanan
1. Jenis akun yang diizinkan adalah `employee`, `company_admin`, dan `individual`, konsisten dengan PB-02 Login.
2. Email dinormalisasi (trim dan lowercase) dan dilindungi unique constraint pada database.
3. Password disimpan sebagai hash menggunakan algoritma hashing password yang aman; password asli tidak boleh disimpan atau dicatat di log.
4. Validasi wajib dilakukan di sisi server meskipun validasi antarmuka juga tersedia.
5. Persetujuan wajib harus tercatat dengan jenis dokumen, versi dokumen, dan waktu persetujuan.
6. Pembuatan `users`, detail pendaftaran, dan persetujuan harus bersifat transaksional.
7. Status akun (`users.account_status`) dibedakan dari status permintaan perusahaan (`company_registration_requests.request_status`).
8. Akun perusahaan yang dibuat tidak berarti organisasi otomatis disetujui.
9. Data hanya dapat diakses oleh pengguna dan petugas berwenang sesuai role; data akun dan password tidak boleh terlihat oleh admin perusahaan lain.
10. PB-04 tidak meminta atau menyimpan data KYC, rekening bank, saldo, maupun portofolio kecuali ada kebutuhan yang disetujui pada fitur terpisah.

## 8. Batasan Scope PB-04
**Termasuk:** pilihan jenis akun, formulir dinamis, validasi data, pemeriksaan email duplikat, pencatatan persetujuan, penyimpanan akun/detail pendaftaran, penetapan status awal, dan konfirmasi pendaftaran.

**Tidak termasuk:** autentikasi Login/sesi (PB-02), Logout (PB-03), validasi kelayakan jenis akun lebih lanjut (PB-05), verifikasi kode undangan (PB-06), pemeriksaan perusahaan lengkap (PB-07), persyaratan layanan Customer Individu lengkap (PB-08), profil/pengaturan akun (PB-09), reset password, MFA/OTP, KYC, dan transaksi investasi.

## 9. Handoff ke Role Tim
- **System Analyst:** memastikan field wajib tiap peran, status awal, persetujuan legal, dan aturan pendaftaran disepakati bersama Product Owner serta konsisten dengan PB-02.
- **UI/UX Designer:** merancang pilihan jenis akun, formulir dinamis, validasi field, persetujuan, loading, error, dan konfirmasi.
- **Developer/Vibe Coder:** membangun route Register, validasi client/server, pemeriksaan email unik, hashing password, transaksi database, serta penyimpanan detail peran dan persetujuan.
- **QA:** menguji ketiga jenis akun, perubahan jenis akun, field invalid, email duplikat, persetujuan kosong, keberhasilan transaksi, rollback, dan gangguan layanan.

## 10. Asumsi dan Hal yang Perlu Dikonfirmasi
1. Email digunakan sebagai identitas login awal sesuai PB-02.
2. Kode jenis akun menggunakan `employee`, `company_admin`, dan `individual`.
3. Field khusus peran yang ditulis pada dokumen database adalah rancangan awal; finalisasi mengikuti refinement PB-05 sampai PB-08.
4. Verifikasi email dan kebijakan aktivasi harus ditetapkan oleh Product Owner/fitur terkait. Flow ini mencatat status awal, tetapi tidak mengasumsikan seluruh proses verifikasi selesai di PB-04.
5. Pendaftaran perusahaan membuat permintaan pemeriksaan; persetujuan organisasi secara lengkap dilakukan pada PB-07.
6. Nama dan URL halaman konfirmasi serta Login belum ditetapkan dan bersifat konseptual.
7. Tidak ada proses KYC, investasi, atau pemotongan payroll pada PB-04.

## 11. Referensi
- Product Backlog Orca Wealthtech: PB-04 Register.
- User Story dan User Flow PB-01, PB-02, dan PB-03 untuk konsistensi navigasi dan format.
- Panduan Proyek Scrum: Materi User Flow, halaman 17–21.
- Panduan Proyek Scrum: Materi Database, halaman 22–26.
- Panduan Vibe Coding Lanjutan: struktur artefak fitur `us`, `uf`, dan flow.
