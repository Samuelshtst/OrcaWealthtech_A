# UF5: User Flow Pemilihan dan Validasi Jenis Akun

## Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-05 — Pemilihan dan Validasi Jenis Akun
- **User Story:** US5 — Pemilihan dan Validasi Jenis Akun
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Data/Database:** Tidak perlu
- **Aktor:** Calon pengguna — Karyawan, Perwakilan Perusahaan, atau Customer Individu

## 1. Tujuan
Membantu calon pengguna memilih jenis akun yang benar dengan memahami deskripsi dan persyaratan dasar, memvalidasi pilihan, lalu meneruskan pengguna ke proses pendaftaran sesuai jenis akun.

## 2. Prakondisi
1. Calon pengguna telah memulai proses Register (PB-04).
2. Calon pengguna belum menyelesaikan pendaftaran.
3. Sistem menyediakan tiga pilihan: Karyawan, Perusahaan, dan Customer Individu.
4. Deskripsi dan persyaratan dasar tiap jenis akun tersedia.

## 3. Alur Utama
1. Calon pengguna memasuki tahap pemilihan jenis akun dari proses Register.
2. Sistem menampilkan tiga pilihan jenis akun beserta deskripsi dan persyaratan dasarnya.
3. Calon pengguna membaca informasi setiap jenis akun.
4. Calon pengguna memilih salah satu jenis akun.
5. Sistem memvalidasi bahwa pilihan telah ditentukan dan termasuk pilihan yang tersedia.
6. Sistem menampilkan ringkasan pilihan beserta persyaratan awal.
7. Calon pengguna mengonfirmasi pilihan.
8. Sistem meneruskan calon pengguna sesuai jenis akun:
   - **Karyawan (`employee`):** ke PB-06 Pendaftaran dan Verifikasi Karyawan; proses berikutnya meminta identitas perusahaan atau kode undangan.
   - **Perusahaan (`company_admin`):** ke PB-07 Pendaftaran Perusahaan; proses berikutnya meminta data organisasi dan kontak perwakilan.
   - **Customer Individu (`individual`):** ke PB-08 Pendaftaran Customer Individu; kode perusahaan tidak diwajibkan.
9. PB-05 selesai setelah pengguna diteruskan ke proses pendaftaran yang sesuai.

## 4. Alur Alternatif dan Error Flow

### AF-01 — Melihat penjelasan jenis akun
1. Calon pengguna membuka informasi salah satu jenis akun.
2. Sistem menampilkan deskripsi, manfaat, dan persyaratan dasar yang tersedia.
3. Calon pengguna kembali ke daftar pilihan.
4. Calon pengguna memilih jenis akun setelah memahami informasinya.

### AF-02 — Mengganti pilihan jenis akun
1. Calon pengguna telah memilih jenis akun tetapi belum mengonfirmasi.
2. Calon pengguna memilih jenis akun lain.
3. Sistem memperbarui penanda pilihan, ringkasan, dan persyaratan.
4. Calon pengguna mengonfirmasi pilihan terbaru.

### EF-01 — Jenis akun belum dipilih
1. Calon pengguna menekan Lanjutkan tanpa memilih jenis akun.
2. Sistem tidak meneruskan proses.
3. Sistem meminta calon pengguna memilih salah satu jenis akun.
4. Calon pengguna memilih jenis akun dan mencoba kembali.

### EF-02 — Pilihan jenis akun tidak valid
1. Sistem menerima nilai kosong, tidak dikenal, atau di luar tiga pilihan yang tersedia.
2. Sistem menolak nilai tersebut.
3. Sistem menampilkan pesan bahwa pilihan tidak valid.
4. Calon pengguna diminta memilih ulang.

### EF-03 — Informasi pilihan gagal dimuat
1. Calon pengguna membuka tahap pemilihan.
2. Sistem gagal memuat informasi jenis akun.
3. Sistem menampilkan pesan gangguan dan opsi coba lagi.
4. Calon pengguna mencoba memuat ulang informasi.

## 5. Diagram User Flow (Mermaid)

```mermaid
flowchart TD
    A([Mulai]) --> B[Calon pengguna memulai Register - PB-04]
    B --> C[Sistem menampilkan tiga jenis akun beserta deskripsi dan persyaratan]
    C --> D{Informasi berhasil dimuat?}
    D -- Tidak --> E[Tampilkan pesan gangguan dan opsi coba lagi]
    E --> C
    D -- Ya --> F[Calon pengguna membaca penjelasan]
    F --> G[Calon pengguna memilih jenis akun]
    G --> H{Pilihan tersedia dan valid?}
    H -- Tidak --> I[Tampilkan pesan pilih jenis akun yang valid]
    I --> G
    H -- Ya --> J[Tampilkan ringkasan dan persyaratan pilihan]
    J --> K{Pengguna mengonfirmasi?}
    K -- Tidak, ubah pilihan --> G
    K -- Ya --> L{Jenis akun?}
    L -- Karyawan --> M[Arahkan ke PB-06 Pendaftaran dan Verifikasi Karyawan]
    L -- Perusahaan --> N[Arahkan ke PB-07 Pendaftaran Perusahaan]
    L -- Customer Individu --> O[Arahkan ke PB-08 Pendaftaran Customer Individu]
    M --> P([Selesai - PB-05])
    N --> P
    O --> P
```

## 6. Acceptance Criteria untuk Pengujian
1. **Pilihan tampil:** ketiga jenis akun tersedia.
2. **Deskripsi tampil:** masing-masing jenis akun memiliki deskripsi dan persyaratan dasar.
3. **Validasi pilihan:** pilihan kosong atau di luar daftar ditolak.
4. **Penggantian pilihan:** ringkasan dan persyaratan berubah sesuai pilihan terbaru.
5. **Rute Karyawan:** pilihan Karyawan diteruskan ke PB-06.
6. **Rute Perusahaan:** pilihan Perusahaan diteruskan ke PB-07.
7. **Rute Customer Individu:** pilihan Customer Individu diteruskan ke PB-08 dan tidak meminta kode perusahaan pada tahap pemilihan.
8. **Gangguan informasi:** sistem menyediakan pesan gangguan dan opsi mencoba kembali.

## 7. Batasan Scope
**Termasuk:** menampilkan pilihan, deskripsi dan persyaratan dasar; menerima dan memvalidasi pilihan; menampilkan ringkasan; meneruskan pengguna ke PB-06/PB-07/PB-08.

**Tidak termasuk:** pembuatan akun dan penyimpanan data pendaftaran; verifikasi karyawan; pendaftaran organisasi lengkap; pendaftaran customer individu lengkap; login; pengelolaan profil dan hak akses.

## 8. Handoff ke Tim
- **System Analyst:** memastikan definisi tiga jenis akun, persyaratan dasar, dan pemetaan ke PB-06/PB-07/PB-08.
- **UI/UX Designer:** merancang pilihan, deskripsi, penanda pilihan, ringkasan, dan pesan validasi. User flow bukan wireframe.
- **Developer/Vibe Coder:** mengimplementasikan pilihan, validasi, state pilihan sementara, dan navigasi.
- **QA:** menguji pilihan valid/tidak valid, penggantian pilihan, kegagalan pemuatan, dan seluruh jalur navigasi.

## 9. Asumsi dan Catatan
1. PB-05 merupakan tahap pemilihan dan validasi sebelum proses pendaftaran berdasarkan jenis akun.
2. Kode nilai yang digunakan konsisten dengan PB-02 dan PB-04: `employee`, `company_admin`, dan `individual`.
3. Pilihan hanya disimpan sementara dalam alur, bukan sebagai data persisten PB-05.
4. PB-05 tidak membutuhkan dokumen Data (`dt5-...md`), tabel baru, atau migration database.
5. Rincian field pendaftaran ditangani PB-06, PB-07, dan PB-08.
6. PB-04 menjadi pintu masuk Register; PB-05 menangani tahap pemilihan jenis akun dalam alur tersebut.

## 10. Referensi
- Product Backlog Orca Wealthtech — PB-05 Pemilihan dan Validasi Jenis Akun.
- PB-06 Pendaftaran dan Verifikasi Karyawan.
- PB-07 Pendaftaran Perusahaan.
- PB-08 Pendaftaran Customer Individu.
- Panduan Proyek Scrum — Materi User Flow, halaman 17–21.
