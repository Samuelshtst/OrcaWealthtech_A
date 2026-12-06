# UF35 – Penanganan Transaksi Gagal dan Rekonsiliasi

## 1. Informasi Fitur

- **ID:** PB-35
- **Nama Fitur:** Penanganan Transaksi Gagal dan Rekonsiliasi
- **Aktor:** Pengguna, admin operasional berwenang, sistem Orca, penyedia pembayaran, mitra investasi
- **Tujuan:** Mencatat kegagalan, mengelola permintaan pembatalan/refund, membandingkan data transaksi Orca dengan data penyedia/mitra, dan memastikan status final hanya diperbarui berdasarkan hasil yang terkonfirmasi.
- **Kebutuhan Database:** Perlu

## 2. Precondition

1. Pengguna atau admin telah login dan lolos pemeriksaan hak akses PB-25.
2. Transaksi terkait telah tercatat pada sistem Orca, misalnya pembayaran PB-30, pemrosesan investasi PB-31, payroll settlement PB-33, atau redemption PB-34.
3. Referensi internal transaksi tersedia; referensi eksternal digunakan jika telah diterbitkan penyedia/mitra.
4. Data status atau laporan pembanding dari penyedia pembayaran/mitra tersedia untuk rekonsiliasi.
5. Admin operasional yang menjalankan rekonsiliasi memiliki kewenangan yang sesuai.

## 3. Main Flow

### A. Pencatatan kegagalan
1. Sistem menerima status gagal/ditolak/expired atau kegagalan teknis dari penyedia pembayaran atau mitra.
2. Sistem memvalidasi referensi transaksi dan sumber event.
3. Sistem mencatat jenis transaksi, alasan/kode kegagalan, waktu kejadian, referensi internal dan eksternal, serta status tindak lanjut.
4. Sistem memperbarui status transaksi sesuai respons sumber dan menyimpan riwayat perubahan.
5. Sistem menyampaikan informasi yang relevan kepada pengguna melalui PB-24 tanpa membuka data internal yang sensitif.

### B. Pembatalan atau refund
6. Pengguna atau admin berwenang membuka detail transaksi yang memenuhi syarat pembatalan/refund.
7. Sistem memeriksa status transaksi dan ketentuan penyedia/mitra.
8. Jika memenuhi syarat, sistem membuat permintaan pembatalan atau refund dengan ID unik.
9. Sistem meneruskan permintaan kepada penyedia/mitra melalui integrasi yang tersedia atau simulator.
10. Sistem mencatat status permintaan secara terpisah dari status investasi, misalnya requested, submitted, processing, approved, rejected, completed, atau failed.
11. Setelah menerima hasil dari penyedia/mitra, sistem menyimpan referensi, waktu, nominal refund jika tersedia, dan hasil pemrosesan.
12. Sistem memperbarui tampilan riwayat dan notifikasi berdasarkan hasil yang telah dikonfirmasi.

### C. Rekonsiliasi
13. Admin operasional membuka fungsi rekonsiliasi atau sistem menjalankan jadwal rekonsiliasi.
14. Sistem mengambil data transaksi Orca dan data pembanding dari penyedia pembayaran/mitra.
15. Sistem mencocokkan referensi, nominal, status, dan waktu transaksi.
16. Jika seluruh data cocok, sistem menandai hasil sebagai matched dan menunggu/menyimpan konfirmasi penyelesaian dari sumber berwenang.
17. Jika ada perbedaan atau data tidak lengkap, sistem menandai transaksi sebagai mismatch/needs_review dan menyimpan rincian perbedaannya.
18. Admin berwenang memeriksa bukti/data pendukung dan mencatat keputusan serta alasan penyelesaian.
19. Setelah hasil rekonsiliasi dan penyelesaian dikonfirmasi, sistem memperbarui riwayat PB-19 serta audit PB-25.
20. Pengguna melihat status akhir yang sesuai dengan hasil terkonfirmasi.

## 4. Alternative Flow dan Error Flow

### A. Referensi transaksi tidak ditemukan
1. Sistem menerima event atau baris data eksternal yang referensinya tidak ditemukan di Orca.
2. Sistem mencatat sebagai unmatched/needs_review.
3. Sistem tidak membuat transaksi investasi atau pembayaran baru secara otomatis.
4. Admin operasional dapat menelusuri data sesuai kewenangannya.

### B. Nominal berbeda
1. Sistem menemukan nominal internal dan eksternal tidak sama.
2. Sistem mencatat kedua nilai dan selisihnya.
3. Status ditandai mismatch/needs_review.
4. Status transaksi tidak diubah menjadi berhasil otomatis.

### C. Status berbeda
1. Data Orca dan penyedia/mitra menunjukkan status yang berbeda.
2. Sistem menyimpan status dari kedua sumber beserta waktu pengambilan.
3. Sistem menerapkan aturan sumber kebenaran yang telah disepakati; jika tidak dapat dipastikan, transaksi ditahan untuk pemeriksaan.
4. Sistem tidak mengasumsikan status berhasil hanya karena salah satu sumber menyatakan berhasil.

### D. Data waktu tidak konsisten
1. Sistem membandingkan waktu transaksi atau settlement.
2. Jika perbedaan berada di luar toleransi yang disepakati atau timezone tidak dapat diselaraskan, transaksi ditandai untuk pemeriksaan.
3. Waktu asli dari masing-masing sumber tetap disimpan.

### E. Permintaan pembatalan/refund tidak memenuhi syarat
1. Sistem memeriksa status transaksi dan aturan penyedia/mitra.
2. Jika tidak memenuhi syarat, sistem menolak permintaan dan menampilkan alasan.
3. Status investasi/transaksi asal tetap mengikuti status sumber yang berlaku.

### F. Refund masih diproses atau ditolak
1. Penyedia/mitra mengembalikan status pending/processing/rejected/failed.
2. Sistem menyimpan status permintaan refund dan waktu pembaruan.
3. Sistem tidak menampilkan refund selesai atau dana diterima sebelum konfirmasi yang sesuai.

### G. Event duplikat atau callback terlambat
1. Sistem menerima event dengan ID eksternal/idempotency key yang sudah diproses atau versi status lebih lama.
2. Sistem mencatat event dan memeriksa urutan serta identitas event.
3. Sistem mengabaikan pemrosesan ganda atau menahan event yang terlambat untuk evaluasi aturan status.
4. Riwayat transaksi tidak digandakan dan status final tidak diturunkan tanpa aturan eksplisit.

### H. Data pembanding tidak tersedia atau integrasi timeout
1. Sistem gagal mengambil data penyedia/mitra.
2. Proses rekonsiliasi ditandai incomplete/failed dan waktu percobaan dicatat.
3. Sistem tidak menyimpulkan transaksi cocok atau berhasil.
4. Rekonsiliasi dapat dijalankan ulang sesuai kebijakan retry.

### I. Admin tidak berwenang
1. Pengguna mencoba membuka detail operasional atau menyelesaikan mismatch tanpa hak akses.
2. Sistem menolak tindakan dan mencatat upaya akses sesuai kebijakan keamanan.
3. Data sensitif tidak ditampilkan.

## 5. Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Terima Status / Data Transaksi]
    B --> C{Ada Kegagalan?}
    C -- Ya --> D[Catat Alasan, Waktu, Referensi]
    D --> E[Perbarui Status dan Notifikasi]
    C -- Tidak --> F{Permintaan Batal / Refund?}
    E --> F
    F -- Ya --> G{Memenuhi Syarat Mitra?}
    G -- Tidak --> H[Tolak dan Catat Alasan]
    H --> I[Ambil Data Orca dan Data Mitra]
    G -- Ya --> J[Buat ID Permintaan dan Kirim]
    J --> K[Catat Status Refund / Pembatalan]
    K --> I
    F -- Tidak --> I
    I --> L{Data Pembanding Tersedia?}
    L -- Tidak --> M[Tandai Incomplete / Retry]
    M --> Z([Selesai])
    L -- Ya --> N[Cocokkan Referensi, Nominal, Status, Waktu]
    N --> O{Data Cocok?}
    O -- Tidak --> P[Tandai Mismatch / Needs Review]
    P --> Q[Pemeriksaan Admin Berwenang]
    Q --> R{Penyelesaian Terkonfirmasi?}
    O -- Ya --> R
    R -- Tidak --> S[Tahan Status Final]
    S --> Z
    R -- Ya --> T[Simpan Hasil Rekonsiliasi]
    T --> U[Perbarui Riwayat PB-19 dan Audit PB-25]
    U --> V[Tampilkan Status Terkonfirmasi]
    V --> Z
```

## 6. Postcondition

1. Kegagalan transaksi tersimpan dengan alasan, waktu, referensi, dan tindak lanjut yang relevan.
2. Permintaan pembatalan/refund memiliki status dan riwayat tersendiri, terpisah dari status investasi.
3. Hasil pencocokan data tersimpan dengan status matched, mismatch, needs_review, incomplete, atau status lain yang disepakati.
4. Ketidaksesuaian tidak otomatis mengubah transaksi menjadi berhasil.
5. Hanya penyelesaian yang telah dikonfirmasi sumber berwenang yang dapat memperbarui status final.
6. Riwayat PB-19 dan audit PB-25 diperbarui sesuai hasil terkonfirmasi.
7. Pengguna dan admin melihat informasi sesuai hak akses masing-masing.

## 7. Acceptance Criteria

1. Given pembayaran atau pesanan gagal, When status kegagalan diterima, Then sistem mencatat alasan, waktu, referensi, dan langkah tindak lanjut yang relevan.
2. Given transaksi memenuhi syarat pembatalan atau refund, When permintaan diproses, Then status permintaan dan hasil pemrosesan dicatat secara terpisah dari status investasi.
3. Given data transaksi Orca dan layanan pembayaran/mitra tersedia, When rekonsiliasi dijalankan, Then sistem membandingkan referensi, nominal, status, dan waktu transaksi.
4. Given ditemukan perbedaan data, When rekonsiliasi selesai, Then transaksi ditandai untuk pemeriksaan dan tidak diubah menjadi berhasil secara otomatis.
5. Given transaksi telah cocok dan penyelesaiannya dikonfirmasi, When hasil rekonsiliasi disimpan, Then riwayat transaksi dan audit aktivitas diperbarui.

## 8. Scope Boundary

**Termasuk:**
- Mencatat transaksi gagal beserta alasan, waktu, referensi, dan tindak lanjut.
- Mengelola status permintaan pembatalan/refund secara terpisah dari status investasi.
- Mencocokkan referensi, nominal, status, dan waktu antara Orca dengan penyedia/mitra.
- Menandai ketidaksesuaian untuk pemeriksaan admin berwenang.
- Menyimpan hasil rekonsiliasi dan memperbarui riwayat/audit setelah konfirmasi.

**Tidak termasuk:**
- Orca melakukan transfer atau menampung dana refund.
- Menetapkan kebijakan refund milik penyedia/mitra.
- Melakukan eksekusi investasi atau redemption.
- Mengubah transaksi menjadi berhasil tanpa bukti sumber.
- Menggantikan sistem rekonsiliasi internal milik mitra.

## 9. Dependencies

- **PB-19:** Menyimpan status dan riwayat transaksi.
- **PB-24:** Mengirim notifikasi status yang relevan.
- **PB-25:** Mengatur otorisasi, privasi, dan audit aktivitas.
- **PB-29/PB-30:** Sumber order dan pembayaran pembelian.
- **PB-31:** Sumber status pemrosesan investasi dan alokasi unit.
- **PB-32/PB-33:** Sumber siklus payroll dan penyelesaian dana payroll.
- **PB-34:** Sumber permintaan redemption dan hasil pencairan.
- **Penyedia pembayaran/mitra investasi:** Sumber referensi, status, laporan, dan konfirmasi eksternal.

## 10. Catatan Implementasi

1. Pisahkan tabel/entitas transaksi asal, permintaan pembatalan, permintaan refund, hasil refund, batch rekonsiliasi, dan item rekonsiliasi. Jangan mencampur status refund dengan status investasi.
2. Gunakan referensi internal dan eksternal yang unik serta idempotency key untuk menghindari pemrosesan ganda.
3. Simpan nilai, status, dan waktu dari kedua sumber untuk keperluan audit; jangan menimpa data sumber asli.
4. Tentukan source of truth, toleransi waktu, aturan pencocokan nominal, dan transisi status bersama mitra sebelum integrasi produksi.
5. Untuk data mismatch, gunakan status pemeriksaan dan mekanisme assignment/approval oleh petugas berwenang; hindari auto-correction yang mengubah hasil finansial.
6. Simpan bukti atau referensi file laporan dengan kontrol akses, checksum, dan kebijakan retensi jika diperlukan.
7. Refund dianggap selesai hanya setelah penyedia/mitra memberikan konfirmasi sesuai definisi status payout/refund.
8. Terapkan retry terkontrol untuk timeout, tetapi jangan mengirim permintaan refund berulang tanpa idempotency key.
9. Batasi data yang terlihat pengguna; informasi operasional dan data pihak lain hanya untuk admin yang berwenang.
10. Untuk prototype, gunakan data dan respons simulator. Jangan menyatakan uang telah dikembalikan atau transaksi finansial riil telah direkonsiliasi.
11. DT35 merupakan rancangan konseptual. Periksa dan gunakan kembali skema transaksi, pembayaran, settlement, redemption, riwayat, serta audit yang telah dibuat pada PB sebelumnya.
