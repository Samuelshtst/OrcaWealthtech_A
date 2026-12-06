# User Story: Penyaluran dan Penyelesaian Dana Payroll (PB-33)

## 1. Informasi Fitur

- **ID Backlog:** PB-33
- **Nama Fitur:** Penyaluran dan Penyelesaian Dana Payroll
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor Utama:** Sistem Orca dan mitra investasi/layanan penyelesaian
- **Pengguna terkait:** Karyawan peserta program dan admin perusahaan berwenang

## 2. User Story

As a sistem Orca dan mitra investasi, I want to mencatat penyaluran serta konfirmasi penerimaan dana yang berasal dari siklus payroll, so that instruksi payroll dapat dilanjutkan ke pemrosesan investasi berdasarkan status penyelesaian dana.

## 3. Acceptance Criteria

1. Given hasil pemotongan payroll telah dikonfirmasi, When proses penyaluran simulasi dimulai, Then sistem membuat referensi penyelesaian dana yang terkait dengan siklus payroll.
2. Given mitra atau layanan penyelesaian mengirim konfirmasi penerimaan, When referensi dan nominal cocok, Then status penyelesaian diperbarui menjadi diterima.
3. Given nominal atau referensi tidak cocok, When konfirmasi diproses, Then sistem menandai transaksi untuk pemeriksaan dan tidak meneruskannya sebagai dana selesai.
4. Given penyaluran masih tertunda atau gagal, When pengguna melihat status, Then status dan waktu pembaruan ditampilkan secara jelas.
5. Given dana telah dikonfirmasi diterima, When proses berlanjut, Then order/instruksi dapat diteruskan ke PB-31 untuk pemrosesan investasi.

## 4. Aturan Bisnis

1. Proses PB-33 hanya dapat dimulai dari kontribusi payroll PB-32 yang telah berstatus terkonfirmasi dan lolos validasi.
2. Setiap proses penyaluran harus memiliki referensi unik yang terhubung dengan siklus payroll dan kontribusi sumber.
3. Nominal dan referensi pada konfirmasi dari mitra/layanan penyelesaian harus cocok dengan data penyaluran yang dibuat.
4. Status diterima hanya boleh ditetapkan setelah konfirmasi penerimaan diterima dan tervalidasi. Permintaan yang dikirim atau berstatus diproses bukan bukti dana telah diterima.
5. Jika nominal atau referensi tidak cocok, transaksi harus ditahan untuk pemeriksaan dan tidak diteruskan ke PB-31 sebagai dana selesai.
6. Jika penyaluran tertunda atau gagal, status dan waktu pembaruan harus dicatat serta ditampilkan secara jelas sesuai hak akses.
7. Event atau konfirmasi yang diterima berulang tidak boleh menghasilkan penyelesaian ganda.
8. PB-33 mencatat dan mengorkestrasi status penyaluran melalui mitra/layanan yang berwenang. Orca tidak menampung atau menguasai dana payroll.
9. Hanya penyelesaian yang telah dikonfirmasi diterima yang dapat membuka proses lanjutan ke PB-31.
10. Seluruh perubahan status dan tindakan penting dicatat melalui mekanisme audit PB-25.

## 5. Batasan Ruang Lingkup

**Termasuk:**
- Membuat referensi penyaluran/penyelesaian yang terkait dengan siklus payroll PB-32.
- Mengirim instruksi penyaluran simulasi ke layanan/mitra yang dikonfigurasi.
- Menerima dan memvalidasi konfirmasi berdasarkan referensi dan nominal.
- Mencatat status diterima, tertunda, gagal, atau perlu pemeriksaan.
- Menampilkan status dan waktu pembaruan kepada pihak berwenang.
- Mencegah pemrosesan ganda dan meneruskan penyelesaian terkonfirmasi ke PB-31.

**Tidak termasuk:**
- Pemotongan gaji atau pemrosesan kontribusi payroll (PB-32).
- Orca menyimpan, menerima, atau mengelola dana pengguna.
- Eksekusi pembelian unit investasi dan konfirmasi alokasi (PB-31).
- Pengelolaan metode pembayaran pembelian langsung (PB-30).
- Penanganan seluruh jenis transaksi gagal dan rekonsiliasi lintas transaksi di luar lingkup penyaluran payroll (PB-35).

## 6. Asumsi dan Klarifikasi

1. Pada tahap prototype, penyaluran dan konfirmasi dapat menggunakan sandbox/simulator. Status simulasi harus dibedakan dari konfirmasi dana riil.
2. Mitra investasi atau penyedia layanan penyelesaian yang berwenang menjadi sumber konfirmasi penerimaan dana.
3. Referensi eksternal, nominal, mata uang, dan waktu konfirmasi tersedia sesuai kemampuan integrasi mitra.
4. Jika mitra tidak menyediakan konfirmasi otomatis, status tidak boleh diasumsikan diterima; mekanisme pemeriksaan/manual harus mengikuti otorisasi dan audit.
5. Status seperti `initiated`, `processing`, `received`, `failed`, dan `needs_review` merupakan usulan status teknis yang dapat diselaraskan dengan integrasi.
6. Rancangan DT33 bersifat konseptual dan perlu disesuaikan dengan skema database aplikasi yang sudah ada.

## 7. Referensi dan Dependensi

- **PB-14:** Koneksi HRIS/Payroll (Mode Sandbox).
- **PB-19:** Status dan Riwayat Instruksi/Transaksi.
- **PB-24:** Notifikasi dan Pusat Pemberitahuan.
- **PB-25:** Keamanan Akun, Privasi, dan Audit Aktivitas.
- **PB-31:** Pemrosesan Pesanan dan Konfirmasi Investasi.
- **PB-32:** Pemrosesan Siklus Investasi Payroll.
- **PB-35:** Penanganan Transaksi Gagal dan Rekonsiliasi.
