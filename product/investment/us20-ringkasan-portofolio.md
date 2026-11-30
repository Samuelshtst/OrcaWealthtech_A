# User Story: Ringkasan Portofolio — PB-20

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-20 — Ringkasan Portofolio
- **Urutan:** 20
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan atau customer individu yang telah bertransaksi melalui partner berizin
- **Tujuan:** Menampilkan ringkasan portofolio berdasarkan data yang disediakan partner agar pengguna dapat memantau perkembangan investasinya.

## 2. User Story
As a karyawan atau customer individu yang telah bertransaksi melalui partner berizin, I want to melihat ringkasan portofolio dari partner, so that saya dapat memantau perkembangan investasi saya.

## 3. Acceptance Criteria
1. Given data portofolio tersedia dan pengguna berhak, When membuka ringkasan, Then nilai dan komposisi sesuai data sumber ditampilkan.
2. Given data diperbarui pada waktu tertentu, When ringkasan ditampilkan, Then waktu pembaruan dicantumkan.
3. Given partner gagal menyediakan data, When halaman dibuka, Then data ditandai tidak tersedia dan nilai tidak dikarang.
4. Given admin perusahaan mencoba melihat portofolio individu, When permintaan diproses, Then akses ditolak.

## 4. Aturan Bisnis
- Ringkasan portofolio hanya dapat diakses oleh pemilik portofolio yang terautentikasi dan memiliki hak akses dari partner.
- Sumber utama nilai, komposisi, dan data kepemilikan adalah partner berizin yang menyediakan layanan investasi.
- Orca menampilkan data sesuai respons sumber dan tidak menghitung atau mengarang nilai ketika data sumber tidak tersedia.
- Setiap ringkasan harus mencantumkan waktu pembaruan data. Waktu sumber dan waktu penerimaan di Orca perlu dibedakan jika keduanya tersedia.
- Jika partner gagal menyediakan data, sistem menandai data tidak tersedia atau menampilkan data terakhir dengan label waktu yang jelas sesuai kebijakan kesegaran data.
- Admin perusahaan tidak berhak melihat portofolio individual karyawan melalui dashboard perusahaan.
- Informasi portofolio bersifat informasional, bukan rekomendasi investasi personal atau jaminan imbal hasil.
- Orca tidak menyimpan atau mengelola dana investasi dan tidak melakukan eksekusi pembelian/penjualan unit.

## 5. Batasan Ruang Lingkup
**Termasuk:** mengambil dan menampilkan ringkasan nilai portofolio serta komposisi sesuai data partner, informasi produk/posisi yang tersedia, waktu pembaruan, status ketersediaan data, dan empty state bila pengguna belum memiliki data portofolio.

**Tidak termasuk:** pembukaan rekening investasi, pembelian/penjualan atau redemption unit, pengelolaan dana, perhitungan nilai investasi yang menggantikan partner, rekomendasi beli/jual personal, jaminan imbal hasil, serta akses portofolio individual oleh admin perusahaan.

## 6. Ketergantungan Fitur
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-08:** pendaftaran customer individu dan jenis akun.
- **PB-15:** master informasi produk RDPU dan partner berizin.
- **PB-17:** instruksi investasi berkala jika portofolio berasal dari program Orca Stream.
- **PB-19:** status dan riwayat instruksi/transaksi yang dapat menjadi referensi aktivitas.
- **Partner berizin:** sumber data kepemilikan, nilai, komposisi, dan waktu pembaruan portofolio.
- **PB-25:** keamanan, privasi, dan audit akses data portofolio.

## 7. Catatan Implementasi
- Identitas pengguna diambil dari sesi server; jangan menerima `user_id` bebas dari browser sebagai dasar otorisasi.
- Ambil data portofolio dari API/kanal partner sesuai kontrak integrasi dan hak akses yang disepakati.
- Simpan snapshot/cache hanya jika dibutuhkan untuk performa, audit, atau penanganan kegagalan; data snapshot harus memiliki sumber dan timestamp.
- Bedakan waktu valuasi dari partner (`source_as_of`) dan waktu data diterima Orca (`received_at`).
- Jika partner gagal, jangan mengganti nilai dengan estimasi. Jika data terakhir ditampilkan, beri label data terakhir dan timestamp dengan jelas sesuai batas kesegaran yang disepakati.
- Komposisi portofolio harus mengikuti klasifikasi dan nilai sumber partner; jangan membuat klasifikasi yang tidak disediakan atau tidak disepakati.
- Jangan menduplikasi ledger transaksi PB-19 atau katalog produk PB-15.
- Database PB-20 merupakan akses/persistensi data ringkasan bila diperlukan; schema Prisma dan migration disusun terpusat, bukan per fitur.
