# User Flow: Dashboard Perusahaan (PB-11)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-11 — Dashboard Perusahaan
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Admin perusahaan yang berwenang dan telah terverifikasi
- **Tujuan:** Memungkinkan admin perusahaan memantau operasional program dan partisipasi karyawan secara agregat tanpa mengakses informasi investasi pribadi karyawan.

## 2. User Story
As a admin perusahaan yang berwenang, I want to melihat dashboard operasional program dan ringkasan partisipasi karyawan secara agregat, so that saya dapat memantau program tanpa melihat informasi investasi pribadi karyawan.

## 3. Precondition
1. Admin perusahaan telah memiliki akun dan login melalui PB-02.
2. Status admin perusahaan telah terverifikasi.
3. Admin memiliki kewenangan terhadap organisasi/perusahaan yang akan dilihat; sumber penetapan kewenangan mengikuti PB-12.
4. Data perusahaan dan keanggotaan karyawan tersedia dari sumber data terkait.
5. Sistem dapat mengakses database dan layanan sumber data yang diperlukan.

## 4. Main Flow
1. Admin perusahaan membuka Dashboard Perusahaan.
2. Sistem memeriksa validitas sesi login.
3. Server membaca identitas admin dari sesi terautentikasi.
4. Server memvalidasi peran dan status verifikasi admin perusahaan.
5. Server mengambil cakupan organisasi yang boleh diakses admin dari data otorisasi PB-12.
6. Server memastikan admin berwenang atas organisasi yang diminta.
7. Sistem mengambil data program dan keanggotaan karyawan hanya dalam cakupan organisasi tersebut.
8. Sistem menghitung metrik partisipasi dalam bentuk agregat, misalnya jumlah peserta aktif.
9. Sistem menerapkan perlindungan privasi untuk kelompok data kecil dengan menyembunyikan atau menggabungkan kelompok yang berisiko mengidentifikasi individu.
10. Sistem menampilkan ringkasan operasional dan metrik agregat yang diizinkan.
11. Sistem menampilkan status/waktu pembaruan data apabila tersedia.
12. Admin memantau informasi operasional program melalui dashboard.

## 5. Alternative Flow dan Error Flow

### AF-01 — Sesi login tidak valid
1. Sistem mendeteksi sesi tidak valid atau kedaluwarsa.
2. Sistem tidak mengambil data dashboard.
3. Sistem mengarahkan admin ke Login PB-02.

### AF-02 — Admin tidak terverifikasi atau tidak berwenang
1. Sistem memeriksa peran, status verifikasi, dan cakupan organisasi.
2. Jika admin tidak terverifikasi atau tidak memiliki kewenangan, sistem menolak akses.
3. Sistem tidak menampilkan data organisasi.

### AF-03 — Kelompok data terlalu kecil
1. Sistem menghitung ukuran kelompok sebelum menampilkan metrik.
2. Jika kelompok berada di bawah ambang privasi yang ditetapkan, sistem menyembunyikan atau menggabungkan data.
3. Sistem tidak menampilkan rincian yang dapat mengarah pada identifikasi karyawan.

### AF-04 — Data program belum tersedia
1. Sistem memeriksa hasil pembacaan sumber data.
2. Jika belum ada data, sistem menampilkan keadaan kosong atau keterangan data belum tersedia.
3. Sistem tidak membuat atau memperkirakan angka partisipasi.

### EF-01 — Sumber data/database gagal
1. Sistem mendeteksi kegagalan akses database atau sumber data.
2. Sistem menampilkan bagian yang berhasil dimuat dan menandai bagian yang tidak tersedia.
3. Sistem tidak menampilkan angka seolah-olah valid jika sumbernya gagal.

### EF-02 — Admin mencoba mengakses saldo atau portofolio individu
1. Admin meminta informasi saldo/portofolio seorang karyawan.
2. Server memeriksa hak akses dan jenis data yang diminta.
3. Sistem menolak permintaan karena informasi investasi pribadi tidak termasuk kewenangan dashboard perusahaan.

### EF-03 — Percobaan akses lintas organisasi
1. Admin mengirim permintaan untuk organisasi di luar cakupan kewenangannya.
2. Server memvalidasi cakupan organisasi secara independen dari parameter permintaan.
3. Sistem menolak akses dan tidak mengembalikan data organisasi tersebut.

## 6. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Admin perusahaan membuka Dashboard Perusahaan]
    B --> C{Sesi login valid?}
    C -- Tidak --> D[Arahkan ke Login PB-02]
    D --> Z([Selesai])
    C -- Ya --> E[Server membaca identitas admin dari sesi]
    E --> F{Peran admin perusahaan terverifikasi?}
    F -- Tidak --> G[Tolak akses dashboard]
    G --> Z
    F -- Ya --> H[Ambil cakupan organisasi dari data otorisasi PB-12]
    H --> I{Admin berwenang atas organisasi?}
    I -- Tidak --> J[Tolak akses dan catat percobaan]
    J --> Z
    I -- Ya --> K[Ambil data program dan keanggotaan dalam cakupan organisasi]
    K --> L[Hitung metrik partisipasi secara agregat]
    L --> M{Kelompok memenuhi ambang privasi?}
    M -- Tidak --> N[Sembunyikan atau gabungkan kelompok data kecil]
    M -- Ya --> O[Siapkan metrik agregat yang diizinkan]
    N --> P{Sumber data berhasil diakses?}
    O --> P
    P -- Tidak --> Q[Tampilkan bagian tersedia dan status data tidak tersedia]
    P -- Ya --> R[Tampilkan ringkasan operasional agregat]
    Q --> S[Tampilkan waktu pembaruan/status data bila tersedia]
    R --> T[Admin memilih bagian dashboard]
    S --> T
    T --> U{Meminta saldo/portofolio individu?}
    U -- Ya --> V[Tolak akses informasi investasi pribadi]
    V --> Z
    U -- Tidak --> W[Tetap tampilkan data agregat sesuai hak akses]
    W --> Z
```

## 7. Acceptance Criteria
1. Given admin perusahaan terverifikasi dan login, When membuka dashboard, Then hanya data organisasi dalam kewenangannya ditampilkan.
2. Given data program tersedia, When dashboard dimuat, Then metrik agregat seperti jumlah peserta aktif ditampilkan.
3. Given kelompok data terlalu kecil dan berisiko mengidentifikasi individu, When laporan dibuat, Then data disembunyikan atau digabung.
4. Given admin mencoba membuka saldo/portofolio individu, When permintaan diproses, Then akses ditolak.

## 8. Batasan Scope PB-11
**Termasuk:** dashboard operasional perusahaan; validasi sesi, peran, verifikasi, dan cakupan organisasi; ringkasan partisipasi karyawan secara agregat; perlindungan kelompok data kecil; status/waktu pembaruan jika tersedia; penolakan akses terhadap saldo/portofolio individu.

**Tidak termasuk:** pendaftaran perusahaan (PB-07); pengelolaan profil organisasi dan admin (PB-12); undangan dan pengelolaan peserta (PB-13); koneksi HRIS/Payroll (PB-14); dashboard pribadi karyawan (PB-10); akses saldo/portofolio individu (PB-20); serta perubahan instruksi investasi milik karyawan (PB-17/PB-18).

## 9. Handoff ke Role Tim
- **System Analyst:** menetapkan metrik operasional, definisi peserta aktif, sumber data resmi, ambang minimum kelompok untuk privasi, dan cakupan kewenangan admin bersama Product Owner.
- **UI/UX Designer:** merancang kartu metrik agregat, status program, waktu pembaruan, empty/loading/error state, dan pesan ketika data disembunyikan demi privasi.
- **Developer/Vibe Coder:** menerapkan otorisasi server-side berbasis admin dan organisasi, agregasi di sisi server, pembatasan data lintas organisasi, serta penolakan akses ke data investasi individu.
- **QA:** menguji admin valid/tidak valid, batas organisasi, kelompok kecil, data kosong/parsial, kegagalan sumber, dan upaya akses saldo/portofolio individu.

## 10. Asumsi dan Hal yang Perlu Dikonfirmasi
1. PB-11 hanya untuk admin perusahaan yang telah terverifikasi; sumber dan struktur relasi admin-organisasi dikelola melalui PB-12.
2. Definisi “peserta aktif” belum dijabarkan lebih lanjut dalam Product Backlog; perlu ditetapkan sebelum implementasi.
3. Ambang minimum kelompok untuk suppression/aggregation belum ditentukan. Nilainya tidak boleh diasumsikan oleh developer.
4. Backlog tidak menentukan metrik operasional lain selain contoh jumlah peserta aktif; metrik tambahan memerlukan persetujuan Product Owner.
5. Dashboard tidak menyimpan ulang data keanggotaan atau transaksi; data dibaca dan diagregasi dari sumber fitur pemiliknya.
6. Matriks `orca_wealthtech_database.xlsx` menetapkan PB-11 **perlu database**, Prioritas **High**, Kategori MVP **MVP - Must Have**.
7. Dokumen ini merupakan rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-11 Dashboard Perusahaan.
- `orca_wealthtech_database.xlsx` — PB-11: Database = perlu; Prioritas = High; Kategori MVP = MVP - Must Have.
- PB-07 — sumber master data perusahaan.
- PB-10 — pola pemisahan dashboard dan pembatasan data pribadi.
- PB-12 — sumber pengelolaan organisasi dan kewenangan admin perusahaan.
- PB-13 — sumber data undangan/partisipasi karyawan.
- PB-14 — sumber data integrasi HRIS/Payroll jika dibutuhkan.
- Panduan Proyek Scrum: Materi User Flow, halaman 17–21.
