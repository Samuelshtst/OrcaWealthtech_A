# User Flow: Status dan Riwayat Instruksi/Transaksi — PB-19

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-19 — Status dan Riwayat Instruksi/Transaksi
- **Urutan:** 19
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan peserta program; pengguna individu yang memiliki transaksi melalui partner berizin sesuai hak akses
- **Sistem pendukung:** Data instruksi PB-17, permintaan perubahan PB-18, sumber status HRIS/payroll, data transaksi dan status partner berizin, serta layanan autentikasi/otorisasi
- **Tujuan:** Memungkinkan pengguna melihat perkembangan instruksi dan transaksi, termasuk status terakhir, waktu pembaruan, dan tindak lanjut jika tertunda atau gagal.

## 2. Precondition
1. Pengguna telah login melalui PB-02 dan sesi masih valid.
2. Pengguna memiliki instruksi PB-17 atau transaksi partner yang terkait dengan akun dan berhak diakses.
3. Identitas pemilik data dapat dipastikan dari sesi terautentikasi server.
4. Data instruksi dan perubahan tersedia dari PB-17/PB-18.
5. Integrasi/sumber status partner telah dikonfigurasi. Jika data belum tersedia, sistem tetap dapat menampilkan riwayat internal yang tersimpan beserta keterbatasan pembaruannya.
6. Pemetaan status eksternal ke status tampilan Orca telah ditetapkan dan disepakati dengan pemilik integrasi.
7. Hak akses pengguna individu dan admin perusahaan telah ditentukan; admin perusahaan tidak otomatis berhak melihat transaksi individual karyawan.

## 3. Main Flow

### 3.1 Membuka Daftar Riwayat
1. Pengguna membuka menu **Status dan Riwayat**.
2. Sistem memvalidasi sesi, status akun, peran, dan hak akses.
3. Server mengambil instruksi milik pengguna dari PB-17 serta permintaan perubahan/penonaktifan dari PB-18.
4. Server mengambil data transaksi dan event status yang telah diterima dari sistem pemroses/partner.
5. Server menyusun data berdasarkan tanggal kejadian atau waktu pembaruan yang relevan.
6. Sistem menampilkan tanggal, nominal bila tersedia, produk, status, dan waktu pembaruan terakhir.
7. Jika data berasal dari sumber eksternal, sistem menampilkan informasi status sesuai respons terakhir yang berhasil diterima.

### 3.2 Melihat Detail Riwayat
1. Pengguna memilih salah satu instruksi atau transaksi.
2. Server memeriksa ulang kepemilikan dan hak akses terhadap record tersebut.
3. Sistem mengambil detail instruksi/transaksi, riwayat event status, sumber status, dan waktu pembaruan.
4. Sistem menampilkan kronologi status yang tersedia.
5. Jika status tertunda atau gagal, sistem menampilkan penjelasan dan langkah tindak lanjut yang tersedia dari sumber resmi.
6. Jika belum ada konfirmasi partner, sistem memberi label belum terkonfirmasi/menunggu pembaruan dan tidak menyatakan transaksi berhasil.

### 3.3 Pembaruan Status
1. Sistem menerima pembaruan status melalui mekanisme integrasi yang disepakati, misalnya webhook atau sinkronisasi terjadwal.
2. Server memvalidasi sumber, referensi instruksi/transaksi, dan keaslian respons sesuai kontrak integrasi.
3. Server memeriksa apakah event sudah pernah diterima untuk mencegah duplikasi.
4. Server menyimpan event baru beserta status mentah, status normalisasi, waktu sumber, waktu diterima, dan referensi eksternal.
5. Sistem memperbarui status terkini berdasarkan aturan urutan/transisi status yang telah disepakati, tanpa menghapus event sebelumnya.
6. Riwayat menampilkan status terakhir yang benar-benar diterima.

## 4. Alternative Flow dan Error Flow
- **AF-01 — Sesi tidak valid/akun tidak aktif:** Sistem meminta login kembali atau menolak akses.
- **AF-02 — Tidak ada riwayat:** Sistem menampilkan empty state informatif dan langkah yang relevan, tanpa membuat data transaksi fiktif.
- **AF-03 — Nominal/produk tidak tersedia:** Sistem menampilkan hanya informasi yang tersedia dan tidak mengisi nilai perkiraan.
- **AF-04 — Status belum dikonfirmasi partner:** Sistem menampilkan status menunggu/belum terkonfirmasi beserta waktu pembaruan terakhir; tidak menyebut transaksi berhasil.
- **AF-05 — Status tertunda:** Sistem menampilkan penjelasan dan langkah tindak lanjut yang diberikan sumber resmi jika tersedia.
- **AF-06 — Status gagal:** Sistem menampilkan informasi kegagalan yang aman dan instruksi tindak lanjut jika disediakan sumber.
- **AF-07 — Pengguna mencoba membuka data orang lain:** Server menolak akses dan tidak mengungkap detail data.
- **EF-01 — Integrasi/sinkronisasi gagal:** Sistem tetap menampilkan data terakhir yang tersimpan dengan label waktu pembaruan; status tidak diperbarui secara spekulatif.
- **EF-02 — Event duplikat:** Sistem mengenali event ID/referensi yang sama dan tidak membuat catatan ganda.
- **EF-03 — Respons tidak valid/tidak dikenal:** Sistem menyimpan log teknis yang diperlukan, mengarantina/menandai event untuk pemeriksaan, dan tidak mengubah status menjadi berhasil.
- **EF-04 — Urutan event terlambat/tidak berurutan:** Sistem mempertahankan kronologi berdasarkan timestamp sumber dan aturan transisi; event lama tidak boleh menimpa status lebih baru tanpa validasi.
- **EF-05 — Data transaksi tidak cocok dengan instruksi/pengguna:** Sistem tidak mengaitkan data dan menandainya untuk rekonsiliasi.
- **EF-06 — Database tidak tersedia:** Sistem menampilkan kegagalan memuat riwayat dan tidak menyatakan data terbaru berhasil disimpan.

## 5. Flowchart
Flowchart menggambarkan pembacaan riwayat milik pengguna, penampilan status dan detail, penanganan empty state/tertunda/gagal, serta pembaruan status berdasarkan event partner yang tervalidasi.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka menu Riwayat]
    B --> C{Sesi valid dan hak akses sesuai?}
    C -- Tidak --> D[Tolak akses / arahkan login]
    C -- Ya --> E[Ambil instruksi dan transaksi milik pengguna]
    E --> F[Ambil event status dan pembaruan partner terakhir]
    F --> G{Ada riwayat?}
    G -- Tidak --> H[Tampilkan empty state informatif]
    H --> Z([Selesai])
    G -- Ya --> I[Susun daftar berdasarkan tanggal]
    I --> J[Tampilkan tanggal, nominal bila tersedia, produk, status, dan waktu pembaruan]
    J --> K{Pengguna membuka detail?}
    K -- Tidak --> Z
    K -- Ya --> L[Ambil detail dan sumber status]
    L --> M{Status tertunda atau gagal?}
    M -- Ya --> N[Tampilkan penjelasan dan langkah tindak lanjut bila tersedia]
    M -- Tidak --> O[Tampilkan detail status terakhir]
    N --> P{Status telah dikonfirmasi partner?}
    O --> P
    P -- Tidak --> Q[Tampilkan belum terkonfirmasi; jangan sebut berhasil]
    P -- Ya --> R[Tampilkan status sesuai konfirmasi sumber]
    Q --> Z
    R --> Z

```

## 6. Postconditions
- **Riwayat tersedia:** Pengguna melihat instruksi/transaksi yang menjadi hak aksesnya beserta tanggal, nominal bila tersedia, produk, status, dan waktu pembaruan.
- **Tidak ada riwayat:** Empty state informatif ditampilkan tanpa membuat record transaksi.
- **Status belum terkonfirmasi:** Status ditampilkan sebagai menunggu/belum terkonfirmasi, bukan berhasil.
- **Status tertunda/gagal:** Penjelasan dan tindak lanjut ditampilkan jika disediakan sumber resmi.
- **Pembaruan diterima:** Event tersimpan secara dapat ditelusuri dan status terakhir mengikuti respons sumber yang tervalidasi.
- **Handoff:** Data yang relevan dapat digunakan PB-20 untuk ringkasan portofolio hanya jika tersedia dan sesuai kontrak partner.

## 7. Acceptance Criteria
1. Given pengguna memiliki instruksi/transaksi, When membuka riwayat, Then tanggal, nominal bila tersedia, produk, dan status ditampilkan.
2. Given status berasal dari partner, When data ditampilkan, Then status dan waktu pembaruan mengikuti respons terakhir yang diterima.
3. Given instruksi gagal/tertunda, When detail dibuka, Then penjelasan dan langkah tindak lanjut tersedia.
4. Given tidak ada riwayat, When halaman dibuka, Then empty state informatif ditampilkan.
5. Given status belum dikonfirmasi partner, When ditampilkan, Then sistem tidak menyebut transaksi berhasil.

## 8. Scope Boundary
**Termasuk:** daftar dan detail status/riwayat instruksi serta transaksi yang terkait dengan pengguna, tanggal, nominal bila tersedia, produk, status, waktu pembaruan, kronologi event, empty state, dan informasi tindak lanjut yang bersumber resmi.

**Tidak termasuk:** pembuatan instruksi (PB-17), perubahan/penonaktifan instruksi (PB-18), pemrosesan payroll atau investasi oleh Orca, rekonsiliasi keuangan operasional di luar kontrak integrasi, ringkasan portofolio (PB-20), dan akses admin perusahaan ke detail finansial individu.

## 9. Handoff / Ketergantungan
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-06/PB-13:** keanggotaan karyawan dan hak akses program.
- **PB-14:** sumber metadata koneksi/sinkronisasi HRIS/payroll sandbox jika relevan.
- **PB-16:** referensi persetujuan yang menjadi dasar instruksi.
- **PB-17:** master instruksi investasi berkala.
- **PB-18:** permintaan perubahan, penonaktifan, dan riwayat versi instruksi.
- **Partner berizin:** sumber status transaksi dan referensi eksternal sesuai kontrak integrasi.
- **PB-20:** dapat menggunakan data partner yang relevan untuk ringkasan portofolio; tidak menggantikan sumber data PB-19.
- **PB-24:** notifikasi status bila diaktifkan.
- **PB-25:** keamanan, privasi, dan audit akses/pembaruan data.

## 10. Asumsi dan Klarifikasi
1. Kontrak integrasi partner, jenis event, webhook/API, autentikasi, dan format referensi eksternal perlu ditetapkan.
2. Pemetaan status mentah partner ke status standar Orca dan aturan transisinya perlu disepakati.
3. Perlu dipastikan apakah data payroll aktual dapat diterima pada MVP atau hanya status sandbox/simulasi PB-14.
4. Definisi tanggal yang ditampilkan (tanggal instruksi, tanggal payroll, tanggal transaksi, atau tanggal settlement) perlu ditetapkan per jenis record.
5. Nominal dapat tidak tersedia atau berbeda menurut sumber; aturan prioritas sumber data harus disepakati.
6. Penjelasan kegagalan dan langkah tindak lanjut bergantung pada kode/status yang disediakan partner.
7. Frekuensi sinkronisasi, strategi retry, idempotency, rekonsiliasi, dan penanganan event terlambat perlu ditetapkan.
8. Perlu ditentukan masa retensi riwayat, batas paging/filter, dan akses data untuk customer individu.
9. Status `success/completed` hanya boleh dipakai jika definisi dan konfirmasi sumber berwenang telah disepakati; status terkirim/diterima bukan bukti dana berhasil dipotong atau investasi berhasil.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-19.
- Matriks 25 fitur Orca Wealthtech — PB-19: High, MVP - Must Have, database perlu.
- PRD Orca Wealthtech — Orca Stream, batas peran Orca, dan pemisahan pemrosesan payroll/investasi.
- PB-14 — Koneksi HRIS/Payroll (Mode Sandbox).
- PB-16 — Persetujuan Eksplisit Program Investasi.
- PB-17 — Pengaturan Instruksi Investasi Berkala.
- PB-18 — Perubahan, Penonaktifan, dan Pembatalan Instruksi.
- PB-20 — Ringkasan Portofolio.
- PB-24 — Notifikasi dan Pusat Pemberitahuan.
- PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas.
