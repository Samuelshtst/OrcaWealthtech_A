# User Story: Status dan Riwayat Instruksi/Transaksi — PB-19

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-19 — Status dan Riwayat Instruksi/Transaksi
- **Urutan:** 19
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan peserta program; pengguna individu yang memiliki transaksi melalui partner berizin sesuai hak akses
- **Tujuan:** Menyediakan informasi status dan riwayat instruksi payroll serta pembaruan transaksi dari partner secara akurat dan dapat ditelusuri.

## 2. User Story
As a karyawan peserta program, I want to melihat status dan riwayat instruksi payroll serta pembaruan transaksi dari partner, so that saya mengetahui setiap tahap yang diproses, tertunda, atau gagal.

## 3. Acceptance Criteria
1. Given pengguna memiliki instruksi/transaksi, When membuka riwayat, Then tanggal, nominal bila tersedia, produk, dan status ditampilkan.
2. Given status berasal dari partner, When data ditampilkan, Then status dan waktu pembaruan mengikuti respons terakhir yang diterima.
3. Given instruksi gagal/tertunda, When detail dibuka, Then penjelasan dan langkah tindak lanjut tersedia.
4. Given tidak ada riwayat, When halaman dibuka, Then empty state informatif ditampilkan.
5. Given status belum dikonfirmasi partner, When ditampilkan, Then sistem tidak menyebut transaksi berhasil.

## 4. Aturan Bisnis
- Pengguna hanya dapat melihat instruksi dan transaksi miliknya sendiri atau data lain yang secara eksplisit menjadi kewenangannya.
- Riwayat harus membedakan status instruksi, status pemrosesan payroll, dan status transaksi investasi dari partner.
- Status eksternal mengikuti respons terakhir yang berhasil diterima dan disimpan, disertai sumber serta waktu pembaruan.
- Status yang belum dikonfirmasi tidak boleh ditampilkan sebagai berhasil/selesai.
- Nominal atau detail yang tidak tersedia dari sumber tidak boleh dikarang; tampilkan sebagai tidak tersedia.
- Status tertunda/gagal harus disertai penjelasan aman dan langkah tindak lanjut jika informasi tersebut tersedia.
- Data riwayat bersifat read-only bagi pengguna; koreksi status dilakukan melalui sinkronisasi/rekonsiliasi sumber berwenang dan dicatat.
- Admin perusahaan tidak otomatis memperoleh akses ke nominal, saldo, portofolio, atau riwayat transaksi individual karyawan.

## 5. Batasan Ruang Lingkup
**Termasuk:** daftar instruksi/transaksi, detail tanggal, nominal bila tersedia, produk, status, waktu pembaruan, sumber status, empty state, penjelasan status tertunda/gagal, serta pembacaan riwayat perubahan instruksi PB-18 dan pembaruan partner yang relevan.

**Tidak termasuk:** pembuatan instruksi (PB-17), perubahan/penonaktifan instruksi (PB-18), pemotongan payroll nyata oleh Orca, transfer/penampungan dana, eksekusi investasi oleh Orca, rekonsiliasi finansial operasional di luar data yang disediakan partner, dan ringkasan portofolio (PB-20).

## 6. Ketergantungan Fitur
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-06/PB-13:** status keanggotaan karyawan dan hak akses program.
- **PB-14:** metadata koneksi/sinkronisasi HRIS/payroll sandbox jika digunakan.
- **PB-16:** persetujuan eksplisit yang menjadi dasar instruksi.
- **PB-17:** data instruksi investasi berkala.
- **PB-18:** permintaan perubahan, penonaktifan, dan riwayat perubahan instruksi.
- **Partner berizin:** sumber status transaksi investasi dan referensi eksternal sesuai kontrak integrasi.
- **PB-20:** menggunakan data portofolio yang disediakan partner untuk ringkasan terpisah.
- **PB-24:** notifikasi perubahan status jika diaktifkan.
- **PB-25:** kontrol akses, privasi, dan audit aktivitas.

## 7. Catatan Implementasi
- Gunakan model baca/riwayat yang konsisten; jangan membuat ulang data master pengguna, instruksi, produk, atau program.
- Simpan status mentah dari partner beserta status normalisasi Orca, kode respons, sumber, dan waktu diterima.
- Simpan event status secara append-only agar perubahan status dapat ditelusuri; jangan hanya menimpa status terakhir.
- Bedakan `source_updated_at` (waktu dari sumber) dan `received_at` (waktu respons diterima Orca).
- Terapkan idempotency/deduplication berdasarkan event ID atau referensi partner agar webhook/sinkronisasi berulang tidak membuat duplikasi.
- Jika status partner terlambat atau koneksi gagal, tampilkan waktu pembaruan terakhir dan jangan menyimpulkan transaksi gagal/berhasil tanpa bukti.
- Pisahkan status instruksi, status payroll, dan status transaksi partner dalam UI maupun database.
- Batasi detail yang terlihat menurut pemilik data dan hak akses; admin perusahaan hanya melihat informasi agregat/operasional yang diizinkan.
- Data PB-19 menjadi masukan schema Prisma dan migration terpusat; tidak dibuat file SQL atau schema khusus per fitur.
