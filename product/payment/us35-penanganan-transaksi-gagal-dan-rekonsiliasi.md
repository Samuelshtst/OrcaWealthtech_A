# User Story: Penanganan Transaksi Gagal dan Rekonsiliasi (PB-35)

## 1. Informasi Fitur

- **ID Backlog:** PB-35
- **Nama Fitur:** Penanganan Transaksi Gagal dan Rekonsiliasi
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor Utama:** Pengguna dan admin operasional yang berwenang
- **Sistem Terkait:** Orca Wealthtech, penyedia pembayaran, mitra investasi, PB-19, PB-24, PB-25

## 2. User Story

As a pengguna dan admin operasional yang berwenang, I want to melihat penanganan transaksi gagal, pembatalan, refund, dan pencocokan data transaksi, so that status serta penyelesaian transaksi dapat dipastikan konsisten antara Orca dan layanan mitra.

## 3. Acceptance Criteria

1. Given pembayaran atau pesanan gagal, When status kegagalan diterima, Then sistem mencatat alasan, waktu, referensi, dan langkah tindak lanjut yang relevan.
2. Given transaksi memenuhi syarat pembatalan atau refund, When permintaan diproses, Then status permintaan dan hasil pemrosesan dicatat secara terpisah dari status investasi.
3. Given data transaksi Orca dan layanan pembayaran/mitra tersedia, When rekonsiliasi dijalankan, Then sistem membandingkan referensi, nominal, status, dan waktu transaksi.
4. Given ditemukan perbedaan data, When rekonsiliasi selesai, Then transaksi ditandai untuk pemeriksaan dan tidak diubah menjadi berhasil secara otomatis.
5. Given transaksi telah cocok dan penyelesaiannya dikonfirmasi, When hasil rekonsiliasi disimpan, Then riwayat transaksi dan audit aktivitas diperbarui.

## 4. Aturan Bisnis

1. Setiap transaksi yang gagal harus memiliki catatan alasan/status sumber, waktu kejadian, referensi internal, referensi penyedia/mitra jika tersedia, dan tindak lanjut.
2. Status transaksi, status pembatalan, dan status refund merupakan status yang berbeda. Permintaan refund tidak otomatis berarti refund berhasil atau investasi dibatalkan.
3. Pembatalan atau refund hanya dapat diajukan/diproses jika transaksi memenuhi ketentuan penyedia pembayaran atau mitra terkait.
4. Rekonsiliasi mencocokkan sekurang-kurangnya referensi transaksi, nominal, status, dan waktu transaksi berdasarkan data Orca dan data pihak eksternal.
5. Ketidaksesuaian data harus ditandai untuk pemeriksaan oleh petugas berwenang. Sistem tidak boleh mengubah transaksi menjadi berhasil hanya untuk menyamakan status.
6. Hasil rekonsiliasi yang cocok tetap memerlukan konfirmasi penyelesaian dari sumber yang berwenang sebelum status final diperbarui.
7. Perubahan status, keputusan pemeriksaan, pembatalan, dan refund harus memiliki jejak audit melalui PB-25.
8. Pengguna hanya dapat melihat transaksi miliknya sendiri dan tindak lanjut yang relevan. Admin operasional hanya dapat mengakses transaksi sesuai kewenangan.
9. Event/callback duplikat dari penyedia atau mitra tidak boleh menghasilkan pembatalan, refund, atau perubahan status ganda.
10. Orca berperan sebagai platform teknologi. Dana refund atau penyelesaian pembayaran dilakukan oleh penyedia/mitra yang berwenang, bukan ditampung oleh Orca.

## 5. Batasan Ruang Lingkup

**Termasuk:**
- Pencatatan kegagalan pembayaran, order pembelian, payroll settlement, pemrosesan investasi, dan redemption.
- Penyimpanan alasan, waktu, referensi, status, dan tindak lanjut kegagalan.
- Pencatatan permintaan pembatalan dan refund secara terpisah dari status investasi.
- Pencatatan hasil pembatalan/refund berdasarkan konfirmasi penyedia/mitra.
- Rekonsiliasi data transaksi Orca dengan data penyedia pembayaran/mitra.
- Penandaan perbedaan data untuk pemeriksaan admin operasional berwenang.
- Pembaruan riwayat transaksi PB-19 dan audit PB-25 setelah hasil dikonfirmasi.
- Notifikasi status yang relevan melalui PB-24.

**Tidak termasuk:**
- Orca melakukan transfer, menyimpan, atau mengembalikan dana secara langsung.
- Penentuan kebijakan refund atau pembatalan milik penyedia/mitra.
- Eksekusi investasi, alokasi unit, atau redemption (PB-31 dan PB-34).
- Perubahan manual menjadi berhasil tanpa bukti/konfirmasi sumber.
- Penggantian proses rekonsiliasi internal milik penyedia/mitra.

## 6. Asumsi dan Klarifikasi

1. Integrasi penyedia pembayaran dan mitra investasi pada prototype menggunakan simulator; status simulasi harus dibedakan dari transaksi riil.
2. Data pembanding dapat diperoleh melalui callback, API, file laporan, atau input operasional yang diotorisasi, bergantung kemampuan mitra.
3. Definisi status dan aturan refund/pembatalan mengikuti kontrak serta ketentuan penyedia/mitra, bukan ditetapkan sepihak oleh Orca.
4. Rekonsiliasi dapat berjalan terjadwal maupun manual oleh admin operasional yang memiliki hak akses.
5. Status seperti `matched`, `mismatch`, `needs_review`, `resolved`, dan `closed` merupakan usulan status internal dan harus diselaraskan dengan implementasi.
6. Dokumen DT35 bersifat konseptual. Skema final harus menggunakan ulang entitas transaksi, pembayaran, settlement, redemption, riwayat, dan audit yang sudah tersedia.

## 7. Referensi dan Dependensi

- **PB-19:** Status dan Riwayat Instruksi/Transaksi.
- **PB-24:** Notifikasi dan Pusat Pemberitahuan.
- **PB-25:** Keamanan Akun, Privasi, dan Audit Aktivitas.
- **PB-29:** Pemesanan Produk Investasi.
- **PB-30:** Metode Pembayaran dan Rekening Bank Utama.
- **PB-31:** Pemrosesan Pesanan dan Konfirmasi Investasi.
- **PB-32:** Pemrosesan Siklus Investasi Payroll.
- **PB-33:** Penyaluran dan Penyelesaian Dana Payroll.
- **PB-34:** Penjualan Kembali dan Pencairan Investasi.
- Penyedia pembayaran dan mitra investasi yang menyediakan referensi/status transaksi.
