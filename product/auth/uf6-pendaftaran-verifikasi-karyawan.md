# User Flow — PB-06 Pendaftaran dan Verifikasi Karyawan

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-06 — Pendaftaran dan Verifikasi Karyawan
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Calon karyawan dari perusahaan mitra

## 2. Tujuan
Menghubungkan akun dasar dari PB-04 dengan perusahaan tempat calon karyawan bekerja melalui identitas perusahaan atau kode undangan valid.

## 3. Precondition
1. Pengguna memilih Karyawan pada PB-05.
2. Akun dasar tersedia dari PB-04; PB-06 tidak membuat ulang kredensial.
3. Perusahaan mitra tersedia pada master data perusahaan.
4. Undangan, jika digunakan, telah diterbitkan melalui mekanisme PB-13.
5. Sistem dapat mengakses database perusahaan, program, dan undangan.

## 4. Main Flow
1. Calon karyawan membuka PB-06 setelah memilih Karyawan pada PB-05.
2. Sistem menampilkan formulir penghubungan ke perusahaan.
3. Sistem menyediakan metode identifikasi: identitas perusahaan atau kode undangan.
4. Pengguna memilih salah satu metode.
5. Sistem menampilkan field sesuai metode.
6. Pengguna memasukkan identifier atau kode undangan.
7. Pengguna mengirim permintaan verifikasi.
8. Sistem memvalidasi kelengkapan dan format input.
9. Server memeriksa database:
   - Identifier: mencari `company_identifier` pada master perusahaan.
   - Undangan: memverifikasi hash kode, perusahaan tujuan, status, masa berlaku, dan batas penggunaan.
10. Server memeriksa status aktif perusahaan/program.
11. Server memeriksa apakah akun telah memiliki keanggotaan pada perusahaan yang sama atau perusahaan lain.
12. Jika semua pemeriksaan lolos, sistem menyimpan hubungan akun karyawan dengan perusahaan dan status keanggotaan.
13. Jika kode undangan digunakan, sistem memperbarui `used_count` dalam transaksi yang sama.
14. Sistem menampilkan konfirmasi dan status keanggotaan.
15. Alur selesai.

## 5. Alternative Flow
### AF-01 — Identitas perusahaan
Pengguna memilih metode identitas perusahaan, memasukkan identifier, lalu server mencari kecocokan pada master perusahaan. Jika ditemukan dan program aktif, proses dilanjutkan. Jika tidak ditemukan, sistem menampilkan pesan bahwa identifier tidak valid dan pengguna dapat mencoba kembali.

### AF-02 — Kode undangan
Pengguna memilih kode undangan, memasukkan kode, lalu server memverifikasi data undangan secara aman. Jika kode valid, belum kedaluwarsa/dicabut, dan belum mencapai batas penggunaan, server mengidentifikasi perusahaan tujuan. Jika perusahaan/program aktif, proses dilanjutkan.

## 6. Error Flow
- **EF-01 Input tidak lengkap/format salah:** tampilkan validasi pada field terkait; permintaan tidak diproses.
- **EF-02 Identifier/kode tidak valid:** tolak permintaan dan tampilkan pesan kesalahan.
- **EF-03 Undangan kedaluwarsa/dicabut/limit tercapai:** tolak dan minta pengguna menghubungi perusahaan untuk memperoleh undangan valid.
- **EF-04 Perusahaan/program belum aktif:** jangan membuat keanggotaan aktif; tampilkan informasi program belum tersedia.
- **EF-05 Akun sudah terhubung:** jika perusahaan sama, tampilkan status lama tanpa duplikasi; jika perusahaan lain, tolak atau arahkan ke proses perpindahan sesuai kebijakan.
- **EF-06 Gangguan jaringan/database:** tampilkan pesan gangguan; jangan tampilkan status berhasil atau membuat keanggotaan parsial.

## 7. Diagram User Flow
Simbol mengikuti panduan: oval untuk awal/akhir, persegi untuk proses, dan belah ketupat untuk keputusan.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pilih Karyawan pada PB-05]
    B --> C[Lanjutkan akun dasar dari PB-04]
    C --> D[Tampilkan formulir penghubungan perusahaan]
    D --> E{Pilih metode identifikasi}
    E -- Identitas perusahaan --> F[Masukkan identifier perusahaan]
    E -- Kode undangan --> G[Masukkan kode undangan]
    F --> H[Kirim permintaan verifikasi]
    G --> H
    H --> I{Input lengkap dan format valid?}
    I -- Tidak --> J[Tampilkan validasi input]
    J --> D
    I -- Ya --> K[Server memeriksa perusahaan atau undangan]
    K --> L{Identifier atau undangan valid?}
    L -- Tidak --> M[Tampilkan pesan kesalahan]
    M --> D
    L -- Ya --> N{Perusahaan/program aktif?}
    N -- Tidak --> O[Tampilkan program belum tersedia]
    O --> P([Selesai: belum terhubung])
    N -- Ya --> Q{Akun sudah memiliki keanggotaan?}
    Q -- Perusahaan sama --> R[Tampilkan status keanggotaan yang ada]
    R --> S([Selesai: status ditampilkan])
    Q -- Perusahaan lain --> T[Tolak / proses perpindahan sesuai kebijakan]
    T --> P
    Q -- Belum --> U[Simpan hubungan akun dan perusahaan]
    U --> V{Menggunakan kode undangan?}
    V -- Ya --> W[Perbarui used_count secara atomik]
    V -- Tidak --> X[Tampilkan konfirmasi dan status]
    W --> X
    X --> Y([Selesai: berhasil terhubung])
    H -. Gangguan layanan/database .-> Z[Tampilkan gangguan; jangan simpan data parsial]
    Z --> D
```

## 8. Acceptance Criteria
1. Sistem menyediakan metode identitas perusahaan atau kode undangan.
2. Identifier perusahaan valid mengarahkan pengguna ke perusahaan terkait.
3. Kode undangan diperiksa terhadap status, masa berlaku, dan batas penggunaan.
4. Perusahaan/program harus aktif untuk melanjutkan penghubungan.
5. Sistem mencegah duplikasi keanggotaan dan menampilkan status yang sudah ada.
6. Sistem menyimpan hubungan akun-perusahaan dan status keanggotaan setelah validasi berhasil.
7. Gangguan layanan/database tidak menghasilkan keanggotaan parsial atau status berhasil palsu.

## 9. Batasan Scope
**Termasuk:** pemilihan metode identifikasi; input identifier/kode undangan; validasi input; pemeriksaan master perusahaan/undangan; pemeriksaan status program; pemeriksaan duplikasi; pencatatan hubungan pengguna-perusahaan; pencatatan dan penampilan status keanggotaan; penanganan kesalahan.

**Tidak termasuk:** akun dasar (PB-04); pemilihan jenis akun (PB-05); pendaftaran perusahaan (PB-07); profil (PB-09); dashboard karyawan (PB-10); pengelolaan organisasi (PB-12); penerbitan undangan (PB-13); HRIS/Payroll (PB-14); proses investasi/payroll deduction.

## 10. Handoff
- **System Analyst:** tetapkan identifier, aturan keunikan, status program, kebijakan undangan, dan aturan perpindahan.
- **UI/UX Designer:** rancang pilihan metode, formulir, loading state, validasi, pesan program belum aktif, dan status keanggotaan.
- **Developer/Vibe Coder:** bangun validasi server-side, pencarian perusahaan, verifikasi undangan, pemeriksaan status, penyimpanan relasi, dan pencegahan duplikasi atomik.
- **QA:** uji identifier valid/tidak valid, undangan valid/tidak valid/kedaluwarsa/dicabut/limit, perusahaan aktif/nonaktif, duplikasi, dan gangguan database.

## 11. Asumsi dan Hal yang Perlu Dikonfirmasi
1. PB-04 menyediakan `users` dan `employee_registration_details`; PB-06 tidak membuat ulang data akun.
2. Master perusahaan disediakan PB-07 dan dikelola PB-12.
3. PB-06 memvalidasi undangan PB-13, bukan menerbitkannya.
4. Status keanggotaan yang diusulkan: `pending_verification`, `active`, `rejected`, `inactive`; status final perlu disepakati.
5. Apakah identifier cukup untuk verifikasi atau membutuhkan bukti/approval tambahan perlu diputuskan.
6. Aturan keanggotaan aktif ganda dan perpindahan perusahaan perlu diputuskan.
7. Status akun dan status keanggotaan merupakan hal berbeda.

## 12. Referensi
Product Backlog Orca Wealthtech PB-06; PB-04 database; PB-07; PB-12; PB-13; matriks database 25 fitur; Panduan Proyek Scrum materi User Flow dan Database.
