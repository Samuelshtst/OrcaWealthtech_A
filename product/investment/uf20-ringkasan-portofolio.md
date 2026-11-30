# User Flow: Ringkasan Portofolio — PB-20

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-20 — Ringkasan Portofolio
- **Urutan:** 20
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan atau customer individu yang telah bertransaksi melalui partner berizin
- **Sistem pendukung:** Autentikasi PB-02, katalog produk/partner PB-15, data transaksi PB-19, dan layanan portofolio partner berizin
- **Tujuan:** Menampilkan nilai dan komposisi portofolio berdasarkan data partner, dengan waktu pembaruan dan penanganan kegagalan data.

## 2. Precondition
1. Pengguna telah login melalui PB-02 dan sesi masih valid.
2. Jenis akun pengguna adalah karyawan atau customer individu.
3. Pengguna telah memiliki investasi/transaksi pada partner berizin dan memiliki hak akses terhadap data portofolio tersebut.
4. Partner menyediakan layanan atau kanal data portofolio sesuai kontrak integrasi.
5. Relasi identitas pengguna Orca dengan identitas akun pada partner telah tervalidasi.
6. Master produk dan partner tersedia melalui data PB-15 atau sumber terpusat yang disepakati.
7. Pengguna bukan admin perusahaan yang mencoba mengakses portofolio pribadi karyawan lain.

## 3. Main Flow

### 3.1 Membuka Ringkasan Portofolio
1. Pengguna memilih menu **Portofolio**.
2. Sistem memvalidasi sesi dan tipe akun pengguna.
3. Server mengambil identitas pengguna dari sesi terautentikasi.
4. Server memeriksa relasi akun partner dan hak akses pengguna.
5. Jika pengguna berhak, sistem meminta data portofolio kepada partner melalui kanal integrasi yang tersedia.

### 3.2 Menerima dan Menampilkan Data
1. Partner mengirimkan respons data portofolio.
2. Server memvalidasi sumber respons, identitas pemilik, struktur data, dan timestamp sumber.
3. Sistem mengambil nilai portofolio serta komposisi sesuai field yang benar-benar disediakan partner.
4. Jika diperlukan, server menyimpan snapshot/cache beserta sumber, waktu valuasi, waktu penerimaan, dan referensi data.
5. Sistem menampilkan nilai dan komposisi sesuai data sumber.
6. Sistem mencantumkan waktu pembaruan agar pengguna mengetahui kapan data terakhir diperbarui.

### 3.3 Menangani Data Tidak Tersedia
1. Jika partner gagal merespons atau data tidak tersedia, sistem memeriksa apakah terdapat snapshot terakhir.
2. Jika snapshot tidak tersedia, sistem menampilkan status data tidak tersedia tanpa menampilkan nilai perkiraan.
3. Jika snapshot tersedia dan masih layak ditampilkan menurut kebijakan kesegaran data, sistem menampilkan snapshot tersebut dengan label bahwa data merupakan pembaruan terakhir dan mencantumkan timestamp.
4. Jika snapshot terlalu lama atau tidak memenuhi kebijakan, sistem menandainya tidak tersedia dan tidak menampilkan nilai seolah-olah terkini.

## 4. Alternative Flow dan Error Flow
- **AF-01 — Sesi tidak valid:** Sistem meminta pengguna login kembali.
- **AF-02 — Tipe akun tidak sesuai:** Sistem menolak akses ke fitur portofolio.
- **AF-03 — Pengguna belum memiliki portofolio:** Sistem menampilkan empty state yang menjelaskan bahwa data portofolio belum tersedia; sistem tidak membuat data kepemilikan.
- **AF-04 — Partner tidak mengembalikan data:** Sistem menandai data tidak tersedia dan tidak mengarang nilai.
- **AF-05 — Snapshot terakhir tersedia:** Sistem dapat menampilkan snapshot terakhir hanya jika kebijakan kesegaran mengizinkan, dengan label dan timestamp yang jelas.
- **AF-06 — Field tertentu tidak disediakan partner:** Sistem hanya menampilkan komponen yang tersedia dan tidak mengisi nilai yang hilang dengan asumsi.
- **EF-01 — Partner timeout/gangguan:** Sistem menampilkan status tidak tersedia atau snapshot terakhir yang layak; tidak menyatakan data terkini.
- **EF-02 — Respons partner tidak valid:** Sistem tidak menggunakan respons tersebut untuk memperbarui ringkasan.
- **EF-03 — Identitas pemilik tidak cocok:** Sistem menolak data dan tidak mengaitkannya dengan akun pengguna.
- **EF-04 — Timestamp sumber tidak tersedia:** Sistem menampilkan keterbatasan waktu pembaruan atau menandai data tidak lengkap sesuai kebijakan; jangan mengarang waktu valuasi.
- **EF-05 — Database/cache gagal:** Sistem tidak menyatakan snapshot berhasil disimpan; jika data langsung masih dapat ditampilkan dengan aman, tampilkan tanpa klaim persistensi.
- **EF-06 — Admin perusahaan mengakses portofolio individu:** Server menolak permintaan dan tidak mengungkap nilai, komposisi, maupun detail kepemilikan.

## 5. Flowchart
Flowchart menggambarkan validasi pengguna dan hak akses partner, pengambilan data portofolio, validasi respons, penyimpanan snapshot bila diperlukan, serta penanganan data tidak tersedia.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka Ringkasan Portofolio]
    B --> C{Sesi valid dan tipe akun diizinkan?}
    C -- Tidak --> D[Tolak akses / arahkan login]
    C -- Ya --> E[Validasi hak akses dan kepemilikan pada partner]
    E --> F{Pengguna berhak melihat portofolio?}
    F -- Tidak --> G[Tampilkan akses tidak tersedia]
    G --> Z([Selesai])
    F -- Ya --> H[Meminta data portofolio dari partner]
    H --> I{Data partner tersedia?}
    I -- Tidak --> J[Tandai data tidak tersedia]
    J --> K{Snapshot terakhir tersedia dan masih layak ditampilkan?}
    K -- Tidak --> L[Tampilkan data tidak tersedia tanpa nilai perkiraan]
    K -- Ya --> M[Tampilkan snapshot terakhir dengan timestamp dan label data lama]
    L --> Z
    M --> Z
    I -- Ya --> N[Validasi respons, pemilik, dan timestamp sumber]
    N --> O{Data valid?}
    O -- Tidak --> J
    O -- Ya --> P[Simpan snapshot bila diperlukan]
    P --> Q[Tampilkan nilai dan komposisi sesuai sumber]
    Q --> R[Tampilkan waktu pembaruan]
    R --> Z

```

## 6. Postconditions
- **Data tersedia dan valid:** Nilai serta komposisi portofolio ditampilkan sesuai respons partner.
- **Timestamp:** Waktu pembaruan sumber dan/atau waktu penerimaan ditampilkan sesuai data yang tersedia.
- **Partner gagal:** Data ditandai tidak tersedia; snapshot lama hanya ditampilkan jika memenuhi kebijakan kesegaran dan diberi label.
- **Data tidak valid:** Respons tidak digunakan untuk memperbarui ringkasan.
- **Tidak ada portofolio:** Empty state ditampilkan tanpa membuat nilai atau kepemilikan fiktif.
- **Akses tidak berhak:** Tidak ada data portofolio yang ditampilkan.

## 7. Acceptance Criteria
1. Given data portofolio tersedia dan pengguna berhak, When membuka ringkasan, Then nilai dan komposisi sesuai data sumber ditampilkan.
2. Given data diperbarui pada waktu tertentu, When ringkasan ditampilkan, Then waktu pembaruan dicantumkan.
3. Given partner gagal menyediakan data, When halaman dibuka, Then data ditandai tidak tersedia dan nilai tidak dikarang.
4. Given admin perusahaan mencoba melihat portofolio individu, When permintaan diproses, Then akses ditolak.

## 8. Scope Boundary
**Termasuk:** pengambilan dan tampilan nilai serta komposisi portofolio dari partner, timestamp pembaruan, status ketersediaan data, dan empty state.

**Tidak termasuk:** transaksi beli/jual/redemption, pemindahan dana, perhitungan valuasi pengganti partner, rekomendasi investasi personal, jaminan imbal hasil, dan akses admin perusahaan ke portofolio individual.

## 9. Handoff / Ketergantungan
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-08:** jenis akun customer individu.
- **PB-15:** master informasi produk RDPU dan partner.
- **PB-17:** instruksi investasi berkala jika relevan dengan asal investasi.
- **PB-19:** riwayat transaksi partner sebagai referensi aktivitas; bukan sumber pengganti valuasi portofolio.
- **Partner berizin:** sumber utama nilai, komposisi, posisi, dan waktu valuasi.
- **PB-25:** kontrol akses, privasi, dan audit akses data portofolio.

## 10. Asumsi dan Klarifikasi
1. Partner berizin yang menjadi sumber portofolio dan mekanisme autentikasi/API belum dirinci pada backlog.
2. Perlu dipastikan field portofolio yang tersedia: nilai total, posisi/produk, unit, NAB/NAV, harga, komposisi, mata uang, dan tanggal valuasi.
3. Perlu ditetapkan apakah ringkasan menampilkan satu partner atau dapat menggabungkan beberapa partner.
4. Jika beberapa partner digunakan, perlu disepakati cara penggabungan nilai, mata uang, dan waktu valuasi agar tidak mencampur data yang tidak sebanding.
5. Perlu ditentukan batas kesegaran data dan apakah snapshot terakhir boleh ditampilkan ketika partner sedang gagal.
6. Perlu dipastikan bagaimana identitas akun Orca dipetakan ke akun investasi pada partner dan bagaimana persetujuan akses diberikan.
7. Perlu ditetapkan apakah data disimpan sebagai snapshot/cache atau hanya diteruskan secara langsung; penyimpanan tidak boleh menjadi ledger investasi kedua.
8. Hak akses customer individu dan karyawan mengikuti kepemilikan data pada partner; admin perusahaan tidak boleh melihat portofolio individu.
9. Komposisi dan istilah tampilan harus mengikuti data/klasifikasi resmi yang disediakan partner.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-20.
- Matriks 25 fitur Orca Wealthtech — PB-20: Medium, MVP - Should Have, database perlu.
- PRD Orca Wealthtech — ringkasan portofolio dari partner berizin.
- PB-02 — Login.
- PB-08 — Pendaftaran Customer Individu.
- PB-15 — Informasi Produk Reksa Dana Pasar Uang.
- PB-17 — Pengaturan Instruksi Investasi Berkala.
- PB-19 — Status dan Riwayat Instruksi/Transaksi.
- PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas.
