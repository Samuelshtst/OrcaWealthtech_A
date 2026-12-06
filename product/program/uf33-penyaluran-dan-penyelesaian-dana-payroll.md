# UF33 – Penyaluran dan Penyelesaian Dana Payroll

## 1. Informasi Fitur

- **ID:** PB-33
- **Nama Fitur:** Penyaluran dan Penyelesaian Dana Payroll
- **Aktor:** Sistem Orca, mitra investasi/layanan penyelesaian, admin perusahaan dan karyawan sebagai pihak pemantau sesuai hak akses
- **Tujuan:** Mencatat instruksi penyaluran kontribusi payroll yang telah dikonfirmasi, memvalidasi penerimaan dana, dan meneruskan status dana yang telah selesai ke proses investasi.
- **Kebutuhan Database:** Perlu

## 2. Precondition

1. Siklus payroll PB-32 telah menghasilkan kontribusi dengan status terkonfirmasi.
2. Kontribusi telah lolos validasi peserta, periode, instruksi, nominal, dan referensi sumber.
3. Tersedia layanan/mitra penyelesaian yang dikonfigurasi untuk lingkungan simulasi atau integrasi.
4. Sistem memiliki referensi siklus payroll dan kontribusi sumber yang dapat ditelusuri.
5. Pengguna yang melihat status telah terautentikasi dan memiliki hak akses sesuai perusahaan atau kepemilikan kontribusi.

## 3. Main Flow

1. Sistem mengambil kontribusi PB-32 yang telah dikonfirmasi dan belum memiliki penyelesaian dana yang berhasil.
2. Sistem memvalidasi ulang identitas kontribusi, siklus payroll, nominal, mata uang, dan status sumber.
3. Sistem membuat catatan penyaluran dengan ID internal dan referensi penyelesaian unik.
4. Sistem mengirim instruksi penyaluran simulasi ke mitra/layanan penyelesaian yang dikonfigurasi.
5. Sistem memperbarui status menjadi `processing` atau status ekuivalen dan menyimpan waktu pengiriman.
6. Mitra/layanan penyelesaian mengirim konfirmasi penerimaan dana.
7. Sistem mencocokkan referensi dan nominal konfirmasi dengan catatan penyaluran.
8. Jika cocok, sistem memperbarui status menjadi `received`, menyimpan waktu konfirmasi dan referensi eksternal.
9. Sistem mencatat riwayat status dan menampilkan status terbaru sesuai hak akses.
10. Sistem menyediakan penyelesaian yang telah dikonfirmasi diterima untuk diteruskan ke PB-31.

## 4. Alternative Flow dan Error Flow

### A. Kontribusi PB-32 belum terkonfirmasi
1. Sistem mendapati kontribusi masih pending, gagal, atau perlu pemeriksaan.
2. Sistem menolak pembuatan instruksi penyaluran.
3. Tidak ada penyelesaian yang diteruskan ke PB-31.

### B. Referensi konfirmasi tidak ditemukan
1. Sistem menerima konfirmasi dengan referensi yang tidak cocok dengan catatan penyaluran.
2. Sistem menandai event sebagai `needs_review`.
3. Sistem tidak mengubah status menjadi `received` dan tidak meneruskan transaksi ke PB-31.

### C. Nominal atau mata uang tidak cocok
1. Sistem membandingkan nilai konfirmasi dengan nilai penyaluran.
2. Jika berbeda, sistem mencatat nilai yang diterima dan alasan ketidaksesuaian secara aman.
3. Penyelesaian ditahan untuk pemeriksaan dan tidak dianggap selesai.

### D. Penyaluran masih tertunda
1. Mitra belum mengirim konfirmasi final.
2. Sistem mempertahankan status `processing` atau `pending`.
3. Status dan waktu pembaruan terakhir ditampilkan. Sistem tidak menganggap dana telah diterima.

### E. Penyaluran gagal
1. Mitra mengirim respons gagal atau sistem menerima kegagalan teknis.
2. Sistem menyimpan status gagal, kode/alasan jika tersedia, dan waktu pembaruan.
3. Proses tidak diteruskan ke PB-31 sebagai dana selesai.

### F. Konfirmasi diterima lebih dari sekali
1. Sistem memeriksa ID event eksternal atau idempotency key.
2. Jika event telah diproses, sistem mengabaikan pemrosesan ulang tanpa membuat penyelesaian baru.
3. Riwayat penyelesaian tidak digandakan.

### G. Respons mitra timeout
1. Sistem tidak menerima respons final dalam batas waktu integrasi.
2. Status tetap menunggu pemeriksaan atau inquiry; timeout tidak dianggap sebagai gagal final maupun diterima.
3. Pemeriksaan ulang menggunakan referensi yang sama agar tidak terjadi pengiriman ganda.

## 5. Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Ambil Kontribusi Terkonfirmasi dari PB-32]
    B --> C{Kontribusi Valid dan Terkonfirmasi?}
    C -- Tidak --> D[Tolak Penyaluran dan Catat Alasan]
    D --> Z([Selesai])
    C -- Ya --> E[Buat Referensi Penyaluran Unik]
    E --> F[Kirim Instruksi ke Mitra / Layanan Penyelesaian]
    F --> G[Perbarui Status Menjadi Processing]
    G --> H[Terima Konfirmasi Mitra]
    H --> I{Referensi dan Nominal Cocok?}
    I -- Tidak --> J[Tandai Needs Review]
    J --> Z
    I -- Ya --> K{Dana Dikonfirmasi Diterima?}
    K -- Tidak --> L[Catat Pending atau Failed]
    L --> Z
    K -- Ya --> M[Perbarui Status Received]
    M --> N[Simpan Riwayat dan Waktu Konfirmasi]
    N --> O[Teruskan ke PB-31]
    O --> Z
```

## 6. Postcondition

1. Setiap instruksi penyaluran memiliki referensi unik yang terhubung ke kontribusi dan siklus payroll sumber.
2. Status penyaluran dan waktu pembaruannya tersimpan.
3. Konfirmasi dengan referensi serta nominal yang cocok dapat ditetapkan sebagai diterima.
4. Konfirmasi yang tidak cocok ditandai untuk pemeriksaan dan tidak dianggap sebagai dana selesai.
5. Status pending atau gagal tetap terlihat dan tidak diteruskan ke PB-31 sebagai dana diterima.
6. Hanya penyelesaian berstatus diterima yang dapat diteruskan ke PB-31.
7. Event duplikat tidak menghasilkan pemrosesan ganda.

## 7. Acceptance Criteria

1. Given hasil pemotongan payroll telah dikonfirmasi, When proses penyaluran simulasi dimulai, Then sistem membuat referensi penyelesaian dana yang terkait dengan siklus payroll.
2. Given mitra atau layanan penyelesaian mengirim konfirmasi penerimaan, When referensi dan nominal cocok, Then status penyelesaian diperbarui menjadi diterima.
3. Given nominal atau referensi tidak cocok, When konfirmasi diproses, Then sistem menandai transaksi untuk pemeriksaan dan tidak meneruskannya sebagai dana selesai.
4. Given penyaluran masih tertunda atau gagal, When pengguna melihat status, Then status dan waktu pembaruan ditampilkan secara jelas.
5. Given dana telah dikonfirmasi diterima, When proses berlanjut, Then order/instruksi dapat diteruskan ke PB-31 untuk pemrosesan investasi.

## 8. Scope Boundary

**Termasuk:**
- Membuat referensi penyaluran yang terkait dengan kontribusi PB-32.
- Mengirim instruksi penyaluran melalui layanan/mitra simulasi.
- Mencocokkan referensi dan nominal konfirmasi.
- Menampilkan status serta waktu pembaruan.
- Menahan ketidaksesuaian untuk pemeriksaan.
- Meneruskan penyelesaian terkonfirmasi ke PB-31.

**Tidak termasuk:**
- Pemotongan payroll dan validasi kontribusi awal (PB-32).
- Orca menerima atau menyimpan dana.
- Eksekusi pembelian unit investasi (PB-31).
- Penanganan umum seluruh kegagalan dan rekonsiliasi (PB-35).

## 9. Dependencies

- **PB-32:** Sumber kontribusi payroll yang telah dikonfirmasi.
- **PB-14:** Koneksi payroll sandbox sebagai sumber konteks siklus payroll.
- **PB-19:** Riwayat status instruksi/transaksi.
- **PB-24:** Pemberitahuan status penyaluran kepada pihak terkait.
- **PB-25:** Audit aktivitas, keamanan, dan kontrol akses.
- **PB-31:** Menerima order/instruksi setelah dana dikonfirmasi diterima.
- **PB-35:** Penanganan transaksi gagal, ketidaksesuaian, dan rekonsiliasi.

## 10. Catatan Implementasi

1. Gunakan referensi internal dan eksternal yang unik serta idempotency key untuk mencegah instruksi atau event konfirmasi diproses dua kali.
2. Pisahkan status instruksi penyaluran, status respons mitra, dan status konfirmasi penerimaan dana.
3. Status `processing` atau `pending` tidak boleh dipetakan menjadi `received`.
4. Validasi referensi, nominal, mata uang, dan kontribusi sumber sebelum mengubah status menjadi diterima.
5. Jika konfirmasi tidak cocok, jangan melakukan koreksi otomatis; tandai untuk pemeriksaan sesuai alur PB-35.
6. Batasi data yang dikirim ke mitra sesuai kebutuhan penyelesaian. Orca tidak menjadi rekening penampung atau kustodian dana.
7. Untuk prototype, respons mitra dapat disimulasikan. UI dan dokumentasi harus menjelaskan bahwa status sandbox bukan bukti transfer dana riil.
8. PB-31 hanya boleh menerima order payroll setelah PB-33 mencatat penerimaan dana yang tervalidasi.
9. Struktur DT33 bersifat konseptual dan harus diselaraskan dengan tabel pembayaran, kontribusi, dan integrasi yang telah ada.
