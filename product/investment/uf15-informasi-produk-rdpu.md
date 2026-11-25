# User Flow: Informasi Produk Reksa Dana Pasar Uang (PB-15)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-15 — Informasi Produk Reksa Dana Pasar Uang
- **Urutan:** 15
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan dan Customer Individu yang memiliki akses layanan investasi
- **Sistem pendukung:** Sistem katalog Orca dan sumber data partner berizin
- **Tujuan:** Menampilkan informasi produk RDPU yang faktual, terkini sesuai ketersediaan sumber, dan disertai informasi risiko/biaya serta tanggal pembaruan.

## 2. User Story
As a karyawan atau customer individu yang memiliki akses layanan investasi, I want to melihat informasi dasar produk RDPU dari partner berizin, so that saya memahami produk dan risikonya sebelum berpartisipasi.

## 3. Precondition
1. Pengguna telah login melalui PB-02.
2. Tipe akun pengguna adalah Karyawan atau Customer Individu.
3. Pengguna memiliki akses ke layanan informasi produk sesuai aturan akun.
4. Data katalog produk telah diterima dari partner/sumber berizin dan tersimpan pada database katalog.
5. Produk yang ditampilkan telah lolos validasi cakupan, status, dan kelengkapan data minimum.
6. Timestamp pembaruan dan status sumber data tersedia untuk ditampilkan.

## 4. Main Flow

### 4.1 Membuka Katalog Produk
1. Pengguna membuka menu **Produk Investasi** atau **Informasi Produk**.
2. Sistem memeriksa validitas sesi login.
3. Server membaca identitas dan tipe akun dari sesi terautentikasi.
4. Server memeriksa hak akses pengguna terhadap katalog.
5. Sistem mengambil produk yang berstatus aktif dan termasuk kategori RDPU serta layak ditampilkan pada MVP.
6. Sistem mengambil metadata partner/sumber, status data, dan waktu pembaruan terakhir.
7. Sistem menampilkan daftar produk RDPU beserta informasi ringkas yang tersedia.

### 4.2 Melihat Detail Produk
1. Pengguna memilih salah satu produk RDPU.
2. Sistem mengambil detail produk dari database katalog.
3. Sistem memastikan produk masih termasuk cakupan MVP, berstatus aktif, dan sumbernya terverifikasi.
4. Sistem menampilkan nama produk, nama partner, ringkasan, informasi risiko, biaya yang tersedia, serta tanggal pembaruan.
5. Sistem menampilkan sumber data/partner dan status pembaruan.
6. Sistem menyampaikan bahwa informasi bersifat informatif, bukan jaminan imbal hasil atau rekomendasi investasi personal.

### 4.3 Kembali ke Katalog
1. Pengguna memilih kembali ke daftar produk.
2. Sistem menampilkan katalog RDPU sesuai filter dan status produk yang berlaku.
3. Pengguna dapat memilih produk lain untuk melihat detailnya.

## 5. Alternative Flow dan Error Flow
- **AF-01 — Sesi tidak valid:** Sistem tidak menampilkan katalog privat dan mengarahkan pengguna untuk login kembali melalui PB-02.
- **AF-02 — Tipe akun tidak memiliki akses:** Sistem menolak akses ke katalog dan menampilkan informasi bahwa layanan tidak tersedia untuk tipe akun/status tersebut.
- **AF-03 — Katalog kosong:** Sistem menampilkan empty state bahwa produk RDPU belum tersedia, tanpa menampilkan produk di luar cakupan.
- **AF-04 — Produk tidak ditemukan/tidak aktif:** Sistem menampilkan pesan bahwa produk tidak tersedia dan mengarahkan pengguna kembali ke katalog.
- **AF-05 — Pembaruan sumber gagal:** Sistem tetap menampilkan data terakhir yang berhasil disimpan jika masih boleh ditampilkan, disertai status pembaruan gagal dan timestamp terakhir yang berhasil. Sistem tidak mengarang data terkini.
- **AF-06 — Data sumber tidak lengkap:** Sistem hanya menampilkan field yang tersedia dan valid. Field risiko/biaya yang tidak disediakan sumber ditandai tidak tersedia atau tidak ditampilkan; tidak diisi dengan perkiraan.
- **AF-07 — Produk di luar kategori RDPU:** Sistem mengecualikan produk tersebut dari katalog MVP.
- **AF-08 — Partner/sumber tidak dapat diverifikasi:** Sistem tidak menayangkan produk sebagai produk aktif sampai validasi sumber/partner terpenuhi.
- **EF-01 — Database katalog tidak tersedia:** Sistem menampilkan pesan bahwa katalog sementara tidak dapat dimuat dan tidak menampilkan data yang tidak dapat diverifikasi.
- **EF-02 — Kegagalan membaca detail:** Sistem menampilkan pesan gagal memuat detail dan mempertahankan akses kembali ke katalog.

## 6. Flowchart
Flowchart berikut menggambarkan alur pengguna dari membuka katalog hingga membaca detail produk. Alur pembaruan katalog dari partner merupakan proses pendukung di luar interaksi pengguna; PB-15 menampilkan status dan timestamp hasil pembaruan tersebut.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka menu Produk Investasi / Informasi Produk]
    B --> C{Sesi login valid?}
    C -- Tidak --> D[Arahkan ke Login PB-02]
    D --> Z([Selesai])
    C -- Ya --> E[Server membaca identitas dan tipe akun]
    E --> F{Akun Karyawan atau Customer Individu dan memiliki akses?}
    F -- Tidak --> G[Tolak akses katalog]
    G --> Z
    F -- Ya --> H[Ambil katalog produk aktif dari database]
    H --> I[Filter kategori RDPU dan produk yang layak tampil di MVP]
    I --> J{Ada produk RDPU yang dapat ditampilkan?}
    J -- Tidak --> K[Tampilkan katalog kosong; jangan tampilkan produk di luar cakupan]
    K --> Z
    J -- Ya --> L[Ambil metadata partner, status data, dan timestamp pembaruan]
    L --> M[Tampilkan daftar produk RDPU dan informasi ringkas]
    M --> N{Pengguna memilih produk?}
    N -- Tidak --> Z
    N -- Ya --> O[Ambil detail produk dari database katalog]
    O --> P{Produk masih aktif, RDPU, dan sumber terverifikasi?}
    P -- Tidak --> Q[Tampilkan produk tidak tersedia; kembali ke katalog]
    Q --> M
    P -- Ya --> R[Ambil ringkasan, risiko, biaya, sumber, dan timestamp yang tersedia]
    R --> S{Pembaruan data terakhir berhasil?}
    S -- Tidak --> T[Tampilkan data terakhir yang berhasil beserta status gagal/stale dan timestamp]
    S -- Ya --> U[Tampilkan status data dan timestamp pembaruan]
    T --> V[Tampilkan hanya field valid yang tersedia]
    U --> V
    V --> W[Tampilkan keterangan informatif; bukan jaminan hasil atau rekomendasi personal]
    W --> X{Pengguna ingin melihat produk lain?}
    X -- Ya --> M
    X -- Tidak --> Z
    subgraph Batas_PB15["Batas PB-15"]
      Y[Melihat informasi tidak membuat persetujuan PB-16 atau instruksi/transaksi PB-17–PB-19]
    end
    W -.-> Y

```

## 7. Postconditions
- Pengguna melihat informasi dasar produk RDPU yang tersedia dan sesuai hak akses.
- Data yang ditampilkan memiliki status dan timestamp pembaruan yang jelas.
- Produk di luar cakupan RDPU MVP tidak ditawarkan.
- Informasi risiko/biaya ditampilkan hanya jika tersedia dari sumber yang dapat ditelusuri.
- Tidak ada instruksi pembelian, penjualan, atau transaksi investasi yang dibuat oleh PB-15.
- Melihat informasi produk tidak dianggap sebagai persetujuan investasi PB-16.

## 8. Acceptance Criteria
1. Given katalog tersedia dari partner, When pengguna membuka detail produk, Then nama produk, partner, ringkasan, risiko/biaya yang tersedia, dan tanggal pembaruan ditampilkan.
2. Given data produk gagal diperbarui, When halaman dibuka, Then status data dan waktu pembaruan terakhir ditampilkan.
3. Given produk di luar cakupan RDPU MVP, When katalog MVP ditampilkan, Then produk tersebut tidak ditawarkan dalam alur MVP.
4. Given informasi produk ditampilkan, When dibaca pengguna, Then tidak ada janji imbal hasil pasti atau rekomendasi personal beli/jual.

## 9. Scope Boundary
**Termasuk:** katalog dan detail produk RDPU, informasi partner, ringkasan, risiko/biaya yang tersedia, status sumber, timestamp pembaruan, serta filter cakupan MVP.

**Tidak termasuk:** pembelian/penjualan, subscription/redemption, instruksi payroll, kepemilikan unit, portofolio, rekomendasi personal, dan jaminan imbal hasil.

## 10. Handoff / Ketergantungan
- **PB-02/PB-04:** autentikasi dan tipe akun.
- **PB-06/PB-08:** akun karyawan dan customer individu.
- **PB-14:** koneksi HRIS/payroll bukan sumber data katalog produk.
- **PB-16:** persetujuan eksplisit dilakukan setelah pengguna memahami informasi produk.
- **PB-17–PB-19:** instruksi dan status transaksi berada pada fitur lanjutan.
- **PB-20:** data portofolio berada pada fitur terpisah.
- **Partner berizin:** sumber informasi produk dan metadata resmi.

## 11. Asumsi dan Klarifikasi
1. Daftar partner/sumber data resmi belum ditetapkan secara rinci pada backlog.
2. API, format data, frekuensi pembaruan, dan mekanisme validasi perlu ditentukan.
3. Field minimum yang wajib tersedia untuk menayangkan produk perlu disepakati bersama partner.
4. Kebijakan penayangan data lama/stale dan batas usia data perlu ditentukan.
5. Definisi kategori RDPU dan status aktif/nonaktif harus mengacu pada sumber partner yang tervalidasi.
6. Perlu ditetapkan apakah customer individu mendapat akses katalog penuh atau katalog sesuai ketersediaan layanan/partner.

## 12. Referensi
- Product Backlog Orca Wealthtech — PB-15.
- Matriks 25 fitur Orca Wealthtech — PB-15: High, MVP - Must Have, database perlu.
- PRD Orca Wealthtech — fokus produk investasi awal RDPU dan batas peran mitra berizin.
- PB-02, PB-04, PB-06, PB-08, PB-14, PB-16–PB-20.
