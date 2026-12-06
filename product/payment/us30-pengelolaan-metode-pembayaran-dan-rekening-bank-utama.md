# User Story: Pengelolaan Metode Pembayaran dan Rekening Bank Utama (PB-30)

## 1. Informasi Fitur
- **ID Product Backlog:** PB-30
- **Nama Fitur:** Pengelolaan Metode Pembayaran dan Rekening Bank Utama
- **Aktor:** Karyawan dan customer individu
- **Prioritas:** High
- **Kategori MVP:** Must Have
- **Kebutuhan Database:** Perlu
- **Cakupan:** Metode pembayaran pembelian dan rekening bank utama untuk pencairan

## 2. User Story
As a karyawan atau customer individu yang memiliki pesanan investasi, I want to memilih metode pembayaran yang tersedia serta mendaftarkan satu rekening bank utama atas nama saya yang telah diverifikasi, so that saya dapat membayar pembelian melalui kanal yang didukung dan menerima hasil pencairan investasi ke rekening pribadi yang benar.

## 3. Acceptance Criteria
1. Given pengguna memiliki order yang menunggu pembayaran, When membuka pilihan pembayaran, Then sistem menampilkan metode yang sedang dikonfigurasi dan didukung oleh penyedia pembayaran/mitra, misalnya virtual account/transfer bank, QRIS, atau e-wallet yang tersedia.
2. Given pengguna memilih metode pembayaran, When mengonfirmasi pilihan, Then sistem membuat referensi pembayaran dan instruksi sesuai metode yang dipilih; metode pembayaran pembelian tidak harus sama dengan rekening bank utama untuk pencairan.
3. Given instruksi pembayaran telah dibuat, When pengguna membuka detail order, Then nominal, batas waktu, referensi, kanal pembayaran, dan status pembayaran ditampilkan.
4. Given metode pembayaran tidak tersedia atau gagal dibuat, When pengguna memilih metode tersebut, Then sistem menampilkan kegagalan dan tidak membuat status pembayaran berhasil.
5. Given instruksi pembayaran kedaluwarsa, When pengguna membuka order, Then status kedaluwarsa ditampilkan dan pengguna diarahkan ke langkah yang diizinkan.
6. Given pengguna belum memiliki rekening bank utama, When membuka pengaturan rekening bank, Then sistem menyediakan proses pendaftaran satu rekening bank atas nama pengguna dengan data bank, nomor rekening, nama pemilik, dan status verifikasi.
7. Given data rekening bank diajukan untuk verifikasi, When hasil verifikasi diterima, Then rekening hanya ditetapkan sebagai rekening bank utama setelah nama pemilik sesuai dengan identitas investor/KYC dan verifikasi dinyatakan berhasil.
8. Given pengguna telah memiliki rekening bank utama, When membuka pengaturan rekening, Then hanya satu rekening utama aktif yang ditampilkan dan digunakan sebagai rekening tujuan pencairan.
9. Given pengguna ingin mengganti rekening bank utama, When mengajukan rekening pengganti, Then rekening baru harus diverifikasi terlebih dahulu; setelah berhasil, rekening lama digantikan, perubahan dicatat dalam audit aktivitas, dan tidak ada dua rekening utama aktif secara bersamaan.
10. Given pengguna memilih kanal pembayaran pembelian yang tersedia, When menyelesaikan pembayaran, Then sistem memproses pembayaran melalui penyedia/mitra terkait tanpa menganggap rekening bank utama sebagai rekening penampungan dana investasi.

## 4. Aturan Bisnis
- Metode pembayaran pembelian dan rekening bank utama pencairan merupakan dua data yang berbeda. Pengguna boleh membayar pesanan melalui kanal yang tersedia tanpa harus menggunakan rekening bank utama.
- Pilihan kanal pembayaran hanya ditampilkan jika sedang dikonfigurasi, aktif, dan didukung oleh penyedia pembayaran/mitra. Contohnya Virtual Account/transfer bank, QRIS, atau e-wallet yang tersedia.
- Instruksi pembayaran harus memiliki referensi unik, nominal, kanal, batas waktu bila ditentukan penyedia, dan status yang dapat ditelusuri.
- Status pembayaran hanya boleh berubah menjadi berhasil setelah menerima konfirmasi sah dari penyedia pembayaran/mitra. Instruksi yang dibuat atau halaman instruksi yang dibuka bukan bukti pembayaran berhasil.
- Instruksi pembayaran kedaluwarsa tidak boleh dianggap berhasil. Pengguna hanya dapat membuat instruksi baru jika status order dan aturan penyedia mengizinkan.
- Setiap pengguna yang akan menggunakan layanan investasi wajib memiliki satu rekening bank utama aktif atas nama pengguna sendiri dan telah diverifikasi.
- Nama pemilik rekening harus sesuai dengan identitas investor/KYC. Rekening yang belum diverifikasi atau tidak cocok tidak boleh ditetapkan sebagai rekening utama.
- Satu pengguna hanya boleh memiliki satu rekening bank utama aktif pada satu waktu.
- Penggantian rekening dilakukan dengan pola verifikasi rekening baru terlebih dahulu. Setelah berhasil, rekening baru diaktifkan sebagai utama dan rekening lama dinonaktifkan dalam satu proses yang konsisten.
- Perubahan rekening utama dicatat pada audit aktivitas PB-25.
- Jika redemption sedang diproses, tujuan pencairan yang telah diikat pada permintaan tersebut tidak otomatis berubah saat rekening utama diganti. Perubahan untuk redemption berjalan hanya melalui koreksi/konfirmasi resmi mitra.
- Orca tidak menjadi rekening penampungan dana. Aliran dana pembelian dan pencairan mengikuti mekanisme penyedia pembayaran, mitra investasi, dan Bank Kustodian sesuai kewenangannya.
- Status pembayaran tidak sama dengan status investasi berhasil. Pemrosesan pesanan dan konfirmasi alokasi investasi ditangani PB-31.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Menampilkan kanal pembayaran yang aktif dan didukung penyedia/mitra.
- Memilih kanal pembayaran untuk order yang menunggu pembayaran.
- Membuat dan menampilkan referensi serta instruksi pembayaran.
- Menampilkan nominal, kanal, batas waktu, referensi, dan status pembayaran.
- Menangani kegagalan pembuatan instruksi dan kedaluwarsa pembayaran.
- Mendaftarkan rekening bank utama atas nama pengguna.
- Memverifikasi kecocokan nama rekening dengan identitas investor/KYC.
- Menetapkan satu rekening utama aktif dan menggantinya setelah rekening baru terverifikasi.
- Mencatat perubahan rekening pada audit aktivitas.
- Mengikat snapshot rekening tujuan pada permintaan redemption yang sudah berjalan.

**Tidak termasuk:**
- Penerimaan atau penyimpanan dana investasi oleh Orca.
- Eksekusi pembelian unit investasi dan konfirmasi alokasi (PB-31).
- Pengelolaan instruksi investasi payroll (PB-32 dan PB-33).
- Pengajuan dan pemrosesan penjualan kembali (PB-34).
- Rekonsiliasi menyeluruh, refund, dan penyelesaian sengketa transaksi (PB-35).
- Verifikasi KYC utama pengguna (PB-27).
- Integrasi produksi penyedia pembayaran/bank sebelum kesiapan legal, keamanan, kontrak, dan operasional.

## 6. Asumsi dan Klarifikasi
- Fitur berlaku untuk karyawan dan customer individu yang memiliki pesanan investasi atau menggunakan layanan investasi Orca.
- Metode pembayaran yang benar-benar tersedia bergantung pada konfigurasi penyedia pembayaran dan mitra. Contoh kanal dalam backlog bukan jaminan bahwa seluruh kanal tersedia sekaligus.
- Untuk prototipe, pembuatan instruksi, verifikasi rekening, dan respons penyedia dapat disimulasikan. Tampilan harus membedakan simulasi dari transaksi riil.
- Verifikasi rekening dapat menggunakan layanan bank/penyedia verifikasi yang sah. Jika belum tersedia, status harus tetap menunggu verifikasi dan tidak boleh otomatis dianggap berhasil.
- Rekening utama merupakan rekening tujuan pencairan redemption, bukan sumber wajib pembayaran pembelian.
- Saat permintaan redemption dibuat, sistem perlu menyimpan snapshot referensi rekening tujuan yang digunakan pada permintaan tersebut agar perubahan rekening utama berikutnya tidak mengubah tujuan transaksi yang sedang berjalan.
- Kebijakan masa berlaku instruksi, retry, dan kanal pembayaran ditentukan berdasarkan kontrak/konfigurasi penyedia.
- Struktur data harus menggunakan kembali entitas pengguna, investor, order, persetujuan, dan audit yang telah ada.

## 7. Referensi dan Dependensi
- **PB-09:** Profil dan Pengaturan Akun.
- **PB-19:** Status dan Riwayat Instruksi/Transaksi.
- **PB-25:** Keamanan Akun, Privasi, dan Audit Aktivitas.
- **PB-27:** Verifikasi KYC melalui Mitra.
- **PB-28:** Pembukaan dan Pengaitan Akun Investor.
- **PB-29:** Pemesanan Produk Investasi.
- **PB-31:** Pemrosesan Pesanan dan Konfirmasi Investasi.
- **PB-34:** Penjualan Kembali dan Pencairan Investasi.
- **PB-35:** Penanganan Transaksi Gagal dan Rekonsiliasi.
- Penyedia pembayaran, bank, dan/atau mitra investasi yang berwenang.
