# User Flow: Pendaftaran Customer Individu (PB-08)

## 1. Informasi Fitur
- Produk: Orca Wealthtech
- Product Backlog: PB-08 — Pendaftaran Customer Individu
- Prioritas: Medium
- Kategori MVP: MVP - Should Have
- Kebutuhan Database: Perlu
- Aktor: Calon Customer Individu
- Tujuan: Memungkinkan customer individu membuat akun Orca tanpa afiliasi perusahaan agar dapat mengakses informasi dan layanan yang tersedia untuk pengguna individu.

## 2. User Story
As a customer individu, I want to membuat akun Orca tanpa afiliasi perusahaan, so that saya dapat mengakses informasi dan layanan yang tersedia untuk pengguna individu.

## 3. Precondition
1. Calon pengguna membuka proses Register dan memilih Customer Individu pada PB-05.
2. Formulir pendaftaran individu tersedia.
3. Sistem dapat mengakses database untuk memeriksa email dan menyimpan akun serta detail pendaftaran.
4. Informasi persetujuan dan batasan akses layanan tersedia.

## 4. Main Flow
1. Customer membuka tahap Pendaftaran Customer Individu setelah memilih jenis akun pada PB-05.
2. Sistem menampilkan formulir pendaftaran individu.
3. Sistem meminta data wajib sesuai formulir. Data akun dasar mengikuti PB-04; detail individu dapat mencakup nama lengkap dan nomor kontak jika diwajibkan.
4. Sistem tidak meminta kode perusahaan karena customer individu tidak memerlukan afiliasi perusahaan.
5. Customer mengisi data wajib.
6. Customer membaca dan memberikan persetujuan yang diwajibkan.
7. Customer menekan tombol Daftar.
8. Sistem memvalidasi kelengkapan, format data, dan persetujuan.
9. Server memeriksa apakah email sudah terdaftar pada tabel akun bersama.
10. Jika valid dan email belum digunakan, server membuat akun bertipe `individual`, menyimpan detail individu, dan mencatat persetujuan.
11. Sistem menetapkan status akun sesuai aturan verifikasi yang berlaku.
12. Sistem menampilkan konfirmasi pendaftaran dan langkah berikutnya.
13. Customer membuka informasi atau layanan yang tersedia untuk pengguna individu.
14. Sistem memeriksa hak akses terhadap layanan yang dipilih.
15. Jika layanan boleh diakses customer individu, sistem menampilkan layanan sesuai hak akses. Jika tidak, sistem menjelaskan batasan dan menolak akses.
16. Alur PB-08 selesai.

## 5. Alternative Flow dan Error Flow

### AF-01 — Tanpa kode perusahaan
1. Customer membuka formulir.
2. Kode perusahaan tidak ditampilkan sebagai field wajib.
3. Customer mengisi data individu dan melanjutkan pendaftaran tanpa afiliasi perusahaan.

### EF-01 — Data wajib kosong atau format tidak valid
1. Customer mengirim formulir dengan data tidak lengkap/tidak valid.
2. Sistem menolak pengiriman, menandai field, dan menampilkan pesan.
3. Customer memperbaiki data dan mengirim ulang.

### EF-02 — Email sudah terdaftar
1. Server menemukan email sudah digunakan pada tabel `users`.
2. Sistem menolak akun duplikat dan menampilkan pesan yang jelas.

### EF-03 — Persetujuan wajib belum diberikan
1. Customer mengirim formulir tanpa persetujuan wajib.
2. Sistem menolak pengiriman dan menunjukkan persetujuan yang harus dilengkapi.

### EF-04 — Layanan dibatasi untuk perusahaan mitra/partner berizin
1. Customer individu membuka layanan yang hanya tersedia melalui perusahaan mitra atau partner berizin.
2. Server memeriksa hak akses.
3. Sistem menjelaskan batasan dan tidak memberikan akses yang tidak berhak.

### EF-05 — Gangguan jaringan atau database
1. Server gagal memeriksa email atau menyimpan data.
2. Sistem menampilkan pesan gangguan dan opsi mencoba kembali.
3. Sistem tidak menampilkan konfirmasi berhasil jika data belum tersimpan.

### AF-02 — Customer membatalkan
1. Customer memilih kembali atau keluar sebelum mengirim formulir.
2. Sistem meminta konfirmasi jika terdapat data yang belum disimpan.
3. Jika dikonfirmasi, proses dihentikan tanpa membuat akun baru.

## 6. Diagram User Flow
Simbol mengikuti panduan: oval untuk awal/akhir, persegi untuk langkah/proses, dan belah ketupat untuk keputusan.

```mermaid
flowchart TD
    A([Mulai]) --> B[Memilih Customer Individu pada PB-05]
    B --> C[Sistem menampilkan formulir pendaftaran individu]
    C --> D[Customer mengisi data wajib]
    D --> E[Kode perusahaan tidak diwajibkan]
    E --> F[Customer membaca dan memberikan persetujuan]
    F --> G[Customer menekan Daftar]
    G --> H{Data lengkap dan format valid?}
    H -- Tidak --> I[Tandai field dan tampilkan pesan]
    I --> D
    H -- Ya --> J{Persetujuan wajib diberikan?}
    J -- Tidak --> K[Tampilkan persetujuan yang harus dilengkapi]
    K --> F
    J -- Ya --> L[Server memeriksa email pada database users]
    L --> M{Email sudah terdaftar?}
    M -- Ya --> N[Tolak akun duplikat dan tampilkan pesan]
    N --> C
    M -- Tidak --> O[Simpan akun individual dan detail pendaftaran serta persetujuan]
    O --> P{Penyimpanan berhasil?}
    P -- Tidak --> Q[Tampilkan gangguan dan opsi coba lagi]
    Q --> G
    P -- Ya --> R[Tetapkan status akun sesuai aturan verifikasi]
    R --> S[Tampilkan konfirmasi dan langkah berikutnya]
    S --> T[Customer membuka informasi atau layanan]
    T --> U{Layanan boleh diakses customer individu?}
    U -- Ya --> V[Tampilkan layanan sesuai hak akses]
    U -- Tidak --> W[Jelaskan batasan akses dan tolak akses]
    V --> X([Selesai])
    W --> X
    C -. Pengguna membatalkan .-> Y{Konfirmasi keluar?}
    Y -- Tidak --> C
    Y -- Ya --> Z([Selesai: pendaftaran dibatalkan])
```

## 7. Acceptance Criteria
1. Given memilih Customer Individu, When mengisi data wajib, Then kode perusahaan tidak diwajibkan.
2. Given data valid dan persetujuan diberikan, When formulir dikirim, Then akun dibuat sesuai status verifikasi.
3. Given fitur hanya tersedia melalui perusahaan mitra atau partner berizin, When customer individu membukanya, Then batasan akses dijelaskan dan akses yang tidak berhak tidak diberikan.

## 8. Batasan Scope PB-08
**Termasuk:** pendaftaran Customer Individu; formulir data wajib; tidak mewajibkan kode/afiliasi perusahaan; validasi data dan persetujuan; pemeriksaan email duplikat; penyimpanan akun dan detail individu; status akun; serta pemeriksaan batasan akses layanan.

**Tidak termasuk:** pemilihan jenis akun (PB-05); akun umum dan persetujuan bersama (PB-04); login (PB-02); pendaftaran perusahaan (PB-07); penghubungan karyawan ke perusahaan (PB-06); pengelolaan profil setelah akun dibuat (PB-09); KYC, pembukaan rekening, atau transaksi investasi nyata yang tidak ditetapkan dalam PB-08.

## 9. Handoff ke Role Tim
- **System Analyst:** menetapkan field wajib individu, status akun, persetujuan, serta daftar layanan yang boleh/tidak boleh diakses.
- **UI/UX Designer:** membuat formulir individu, keterangan bahwa kode perusahaan tidak diperlukan, komponen persetujuan, pesan validasi, konfirmasi, dan layar batasan akses.
- **Developer/Vibe Coder:** menggunakan tabel akun bersama, menyimpan detail individu, memvalidasi data dan persetujuan di server, memeriksa email duplikat, serta menerapkan otorisasi layanan.
- **QA:** menguji pendaftaran tanpa kode perusahaan, data tidak valid, email duplikat, persetujuan kosong, penyimpanan berhasil/gagal, serta akses layanan yang diizinkan/dibatasi.

## 10. Asumsi dan Hal yang Perlu Dikonfirmasi
1. PB-04 menangani akun umum (`users`) dan persetujuan pendaftaran bersama. PB-08 menggunakan data tersebut, bukan membuat sistem terpisah.
2. PB-04 telah merancang tabel `individual_registration_details` dengan `user_id`, `full_name`, dan `contact_phone`. PB-08 menggunakan tabel yang sama; jangan membuat tabel individu kedua.
3. Backlog PB-08 tidak merinci seluruh field individu. Nama lengkap dan nomor kontak merupakan rancangan PB-04 dan perlu dikonfirmasi sebagai wajib atau opsional.
4. Kode perusahaan tidak diwajibkan. Jangan membuat `company_id` sebagai syarat pendaftaran Customer Individu.
5. Status akun mengikuti kebijakan verifikasi PB-04/PB-02.
6. Daftar layanan individu dan layanan yang dibatasi harus ditetapkan Product Owner; jangan mengarang layanan yang otomatis tersedia.
7. PB-08 membutuhkan database menurut matriks 25 fitur.
8. Prioritas PB-08 Medium dan kategori MVP - Should Have.
9. Dokumen ini merupakan rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-08 Pendaftaran Customer Individu.
- Product Backlog Orca Wealthtech — PB-04 Register (`users`, `individual_registration_details`, `registration_consents`).
- Product Backlog Orca Wealthtech — PB-05 Pemilihan dan Validasi Jenis Akun.
- `orca_wealthtech_database.xlsx` — PB-08: Database = perlu; Prioritas = Medium; Kategori MVP = MVP - Should Have.
- Panduan Proyek Scrum: Materi User Flow, halaman 17–21.
