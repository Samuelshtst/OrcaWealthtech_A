# User Flow: Orca Pod - Dashboard Agregat Kesejahteraan Finansial (PB-23)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-23 — Orca Pod - Dashboard Agregat Kesejahteraan Finansial
- **Aktor:** Admin perusahaan yang berwenang dan telah terverifikasi
- **Prioritas:** Low
- **Kategori MVP:** MVP - Could Have
- **Kebutuhan Database:** Perlu

## 2. Precondition
1. Admin perusahaan telah memiliki akun dan berhasil login.
2. Status admin dan kewenangannya atas organisasi terkait masih valid.
3. Data sumber program tersedia untuk dihitung secara agregat.
4. Aturan ambang minimum privasi telah ditetapkan sebelum fitur digunakan.

## 3. Main Flow
1. Admin perusahaan membuka menu **Orca Pod**.
2. Sistem memvalidasi sesi login, status admin, dan cakupan organisasi yang boleh diakses.
3. Sistem mengambil data program yang relevan dari sumber resmi fitur terkait.
4. Sistem menghitung atau mengambil metrik agregat berdasarkan periode laporan.
5. Sistem menerapkan ambang privasi pada setiap kelompok/segmentasi yang akan ditampilkan.
6. Sistem menyembunyikan atau menggabungkan kelompok yang jumlah anggotanya di bawah ambang.
7. Sistem menampilkan insight agregat partisipasi dan indikator program yang lolos pemeriksaan privasi.
8. Sistem menampilkan periode laporan dan waktu pembaruan data.
9. Admin meninjau ringkasan agregat tanpa akses ke identitas, saldo, portofolio, atau transaksi individu.
10. Admin meninggalkan halaman Orca Pod.

## 4. Alternative Flow dan Error Flow
- **A1 — Sesi tidak valid:** Sistem meminta admin login kembali dan tidak memuat data dashboard.
- **A2 — Admin tidak berwenang:** Sistem menolak akses apabila admin tidak memiliki kewenangan atas organisasi yang diminta.
- **A3 — Data kelompok di bawah ambang:** Sistem menyembunyikan metrik atau menggabungkannya dengan kelompok lain yang relevan; nilai kelompok kecil tidak ditampilkan.
- **A4 — Filter berisiko mengidentifikasi individu:** Sistem menolak kombinasi filter atau menampilkan hasil yang telah disamarkan sesuai aturan privasi.
- **A5 — Data sumber belum tersedia/gagal diambil:** Sistem menampilkan status data tidak tersedia dan tidak membuat angka pengganti.
- **A6 — Data belum diperbarui:** Sistem tetap mencantumkan waktu pembaruan terakhir dan status kesegaran data.
- **A7 — Admin mencoba drill-down individu:** Sistem menolak permintaan dan tidak mengembalikan identitas, saldo, atau detail transaksi.
- **A8 — Gagal memuat metrik:** Sistem menampilkan pesan kegagalan dan opsi mencoba kembali; tampilan tidak boleh menyatakan data berhasil dimuat.

## 5. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Admin login dan membuka Orca Pod]
    B --> C[Validasi sesi, status admin, dan kewenangan organisasi]
    C --> D{Admin berwenang?}
    D -- Tidak --> E[Tolak akses]
    E --> Z([Selesai])
    D -- Ya --> F[Ambil data sumber program]
    F --> G{Data berhasil diperoleh?}
    G -- Tidak --> H[Tampilkan data tidak tersedia]
    H --> Z
    G -- Ya --> I[Hitung metrik agregat per periode/kelompok]
    I --> J[Terapkan ambang privasi dan pemeriksaan risiko identifikasi]
    J --> K{Kelompok memenuhi ambang?}
    K -- Tidak --> L[Sembunyikan atau gabungkan kelompok]
    K -- Ya --> M[Siapkan metrik agregat]
    L --> N[Gabungkan hasil yang aman]
    M --> N
    N --> O[Tampilkan metrik dan waktu pembaruan]
    O --> P{Admin meminta detail individu?}
    P -- Ya --> Q[Tolak drill-down dan jangan tampilkan data individu]
    Q --> O
    P -- Tidak --> R[Admin meninjau ringkasan agregat]
    R --> Z
```

## 6. Postconditions
- Admin yang berwenang dapat melihat metrik agregat sesuai cakupan organisasinya.
- Kelompok yang berisiko mengidentifikasi individu disembunyikan atau digabung.
- Waktu pembaruan data ditampilkan bersama laporan.
- Tidak ada identitas, saldo, portofolio, nominal investasi, atau transaksi individu yang diberikan kepada admin.
- Permintaan akses yang tidak sah atau drill-down individu ditolak.

## 7. Acceptance Criteria
1. Given data agregat memenuhi ambang privasi, When admin membuka Pod, Then metrik kelompok yang tidak mengidentifikasi individu ditampilkan.
2. Given kelompok data terlalu kecil, When laporan dibuat, Then kelompok disembunyikan atau digabung.
3. Given admin mencoba drill-down ke identitas/saldo/transaksi individu, When diproses, Then akses ditolak.
4. Given data belum diperbarui, When laporan ditampilkan, Then waktu pembaruan dicantumkan.

## 8. Scope Boundary
**Termasuk:** tampilan insight agregat partisipasi dan indikator program, pembatasan akses organisasi, perlindungan kelompok kecil, dan informasi waktu pembaruan.

**Tidak termasuk:** data personal/portofolio/transaksi individu, drill-down individu, rekomendasi investasi personal, pengelolaan peserta, dan pengiriman notifikasi.

## 9. Handoff / Ketergantungan
- **PB-02:** autentikasi admin.
- **PB-11/PB-12:** konteks organisasi serta validasi kewenangan admin.
- **PB-13:** data partisipasi karyawan.
- **PB-16/PB-17/PB-19:** calon sumber indikator program dalam bentuk agregat, jika definisi dan penggunaan datanya disepakati.
- **PB-25:** kontrol keamanan, privasi, dan audit aktivitas.

## 10. Asumsi dan Klarifikasi
1. Matriks `orca_wealthtech_database.xlsx` menetapkan PB-23 **perlu database**, Prioritas **Low**, Kategori MVP **MVP - Could Have**.
2. Aktor PB-23 adalah admin perusahaan, bukan karyawan atau customer individu.
3. Product Backlog belum menentukan nilai ambang minimum kelompok. Nilai tersebut wajib ditetapkan sebelum implementasi; dokumen ini tidak mengarang angka ambang.
4. Product Backlog belum merinci daftar indikator, rumus, periode, jadwal refresh, dan sumber data final. Hal tersebut perlu disepakati Product Owner.
5. Metrik agregat tidak boleh dipakai untuk menyimpulkan kondisi finansial seorang karyawan.
6. Dokumen ini merupakan rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-23 Orca Pod - Dashboard Agregat Kesejahteraan Finansial.
- `orca_wealthtech_database.xlsx` — PB-23: Database = perlu; Prioritas = Low; Kategori MVP = MVP - Could Have.
- PRD Orca Wealthtech.
- PB-11, PB-12, PB-13, PB-16, PB-17, PB-19, dan PB-25.
- Panduan Proyek Scrum: materi User Flow, simbol flowchart, dan sintaks Mermaid.
