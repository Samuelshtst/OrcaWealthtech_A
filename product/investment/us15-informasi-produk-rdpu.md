# User Story: Informasi Produk Reksa Dana Pasar Uang (PB-15)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-15 — Informasi Produk Reksa Dana Pasar Uang
- **Urutan:** 15
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan dan Customer Individu yang memiliki akses layanan investasi
- **Sumber informasi:** Mitra investasi/partner berizin

## 2. User Story
**As a** karyawan atau customer individu yang memiliki akses layanan investasi, **I want to** melihat informasi dasar produk RDPU dari partner berizin, **so that** saya memahami produk dan risikonya sebelum berpartisipasi.

## 3. Acceptance Criteria
1. **Menampilkan detail produk:** Given katalog produk tersedia dari partner berizin, When pengguna membuka detail produk RDPU, Then sistem menampilkan nama produk, partner, ringkasan, informasi risiko/biaya yang tersedia, serta tanggal pembaruan data.
2. **Menangani kegagalan pembaruan data:** Given proses pembaruan data produk gagal, When pengguna membuka katalog atau detail produk, Then sistem menampilkan status data dan waktu pembaruan terakhir yang berhasil tanpa mengarang data terbaru.
3. **Membatasi produk pada cakupan MVP:** Given katalog memuat produk di luar cakupan RDPU MVP, When katalog ditampilkan, Then produk di luar cakupan tidak ditawarkan pada katalog MVP.
4. **Menyampaikan informasi secara netral:** Given informasi produk ditampilkan kepada pengguna, When pengguna membaca detail produk, Then sistem menyajikan informasi faktual dan risiko tanpa menjanjikan imbal hasil pasti atau memberikan rekomendasi personal beli/jual.

## 4. Aturan Bisnis
- Katalog MVP hanya menampilkan produk Reksa Dana Pasar Uang (RDPU).
- Informasi produk harus berasal dari partner/sumber yang berwenang dan dapat ditelusuri.
- Nama produk, nama partner, ringkasan, risiko, biaya, dan tanggal pembaruan ditampilkan sesuai ketersediaan data sumber.
- Field yang tidak disediakan sumber tidak boleh diisi dengan perkiraan atau data rekaan.
- Data yang gagal diperbarui tetap harus diberi label status dan timestamp pembaruan terakhir yang berhasil.
- Informasi historis tidak boleh ditampilkan seolah-olah merupakan data terkini.
- Informasi produk bersifat informatif, bukan janji imbal hasil atau rekomendasi investasi personal.
- Karyawan dan Customer Individu hanya dapat melihat informasi yang diizinkan untuk tipe akun dan status aksesnya.
- Admin perusahaan tidak otomatis memperoleh akses ke informasi investasi personal karyawan.

## 5. Batasan Ruang Lingkup
**Termasuk:** daftar produk RDPU, detail informasi produk, identitas partner, ringkasan produk, informasi risiko dan biaya yang tersedia, status ketersediaan data, timestamp pembaruan, serta pembatasan katalog sesuai cakupan MVP.

**Tidak termasuk:** pembelian/penjualan unit, pemrosesan subscription/redemption, pencatatan kepemilikan unit, ringkasan portofolio, rekomendasi personal, prediksi imbal hasil, maupun eksekusi transaksi investasi. Proses tersebut berada pada fitur dan mitra yang berwenang.

## 6. Ketergantungan Fitur
- **PB-02/PB-04:** akun dan autentikasi pengguna.
- **PB-06/PB-08:** tipe akun karyawan dan customer individu.
- **PB-07/PB-12:** konteks perusahaan dan hak akses organisasi; admin perusahaan tidak mendapat akses portofolio individual.
- **PB-14:** integrasi HRIS/payroll sandbox terpisah dari sumber katalog produk.
- **PB-16:** persetujuan eksplisit program investasi; melihat informasi produk tidak berarti menyetujui investasi.
- **PB-17–PB-19:** pengaturan instruksi, perubahan, dan status transaksi tidak dilakukan oleh PB-15.
- **PB-20:** ringkasan portofolio berada pada fitur terpisah.

## 7. Catatan Implementasi
Daftar partner, API/sumber data, frekuensi pembaruan, definisi field risiko/biaya, serta aturan penayangan data kedaluwarsa perlu dikonfirmasi saat refinement. Informasi harus menampilkan sumber dan waktu pembaruan yang dapat dipertanggungjawabkan. Rancangan database merupakan usulan awal dan harus diselaraskan ke schema terpusat Orca Wealthtech.
