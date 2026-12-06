# User Story: Pemrosesan Pesanan dan Konfirmasi Investasi (PB-31)

## 1. Informasi Fitur
- **ID Product Backlog:** PB-31
- **Nama Fitur:** Pemrosesan Pesanan dan Konfirmasi Investasi
- **Aktor:** Pengguna (karyawan dan customer individu), sistem Orca, dan mitra investasi
- **Prioritas:** High
- **Kategori MVP:** Must Have
- **Kebutuhan Database:** Perlu
- **Cakupan:** Pemrosesan order pembelian langsung dan instruksi investasi payroll yang telah memenuhi prasyarat

## 2. User Story
As a pengguna yang telah menyelesaikan pembayaran atau memiliki instruksi payroll yang telah diselesaikan, I want to melihat pesanan diteruskan dan diproses oleh mitra investasi, so that saya memperoleh status pemrosesan dan konfirmasi hasil investasi.

## 3. Acceptance Criteria
1. Given pembayaran telah dikonfirmasi atau penyelesaian payroll telah diterima, When order memenuhi prasyarat pemrosesan, Then sistem meneruskan instruksi pesanan ke layanan mitra simulasi.
2. Given mitra menerima pesanan, When respons pemrosesan diterima, Then status order diperbarui sesuai respons mitra.
3. Given mitra mengonfirmasi alokasi unit, When data alokasi diterima dan tervalidasi, Then sistem menyimpan jumlah unit, harga/NAB terkait, tanggal transaksi, dan referensi mitra yang tersedia.
4. Given mitra menolak atau gagal memproses pesanan, When respons diterima, Then status gagal/ditolak dicatat dan sistem tidak memperbarui portofolio sebagai investasi berhasil.
5. Given respons mitra diterima lebih dari sekali, When event duplikat diproses, Then sistem mencegah pemrosesan ganda.
6. Given mitra telah mengonfirmasi investasi berhasil dan data alokasi telah tervalidasi, When pembaruan transaksi diselesaikan, Then riwayat PB-19 dan portofolio PB-20 diperbarui dengan data investasi yang dikonfirmasi.
7. Given portofolio telah diperbarui, When pengguna membuka dashboard sesuai jenis akunnya, Then ringkasan investasi yang menjadi hak akses pengguna dapat ditampilkan atau diakses melalui bagian portofolio.
8. Given mitra belum mengonfirmasi keberhasilan atau alokasi unit belum tervalidasi, When dashboard dan portofolio ditampilkan, Then sistem tidak menampilkan transaksi tersebut sebagai investasi berhasil atau menambahkan unit ke portofolio.

## 4. Aturan Bisnis
- Pemrosesan hanya dapat dimulai jika sumber dana telah memiliki konfirmasi penyelesaian yang sah:
  - Pembelian langsung: pembayaran order PB-29 telah dikonfirmasi melalui PB-30.
  - Investasi payroll: penyelesaian dana dari PB-33 telah dikonfirmasi.
- Status instruksi payroll aktif atau hasil pemotongan payroll saja belum cukup untuk meneruskan investasi; sistem harus menerima status penyelesaian dana.
- Sebelum pengiriman ke mitra, sistem memvalidasi referensi order/instruksi, pengguna, akun investor PB-28, produk, nominal, status pembayaran/penyelesaian, dan status proses sebelumnya.
- Setiap instruksi yang dikirim ke mitra memiliki ID internal dan idempotency key/referensi unik agar pengiriman ulang tidak membuat transaksi ganda.
- Status pemrosesan mengikuti respons mitra yang tervalidasi. Status menunggu/diterima/diproses tidak boleh dianggap sebagai investasi berhasil.
- Data alokasi unit hanya disimpan sebagai hasil investasi final setelah konfirmasi mitra diterima dan validasi data berhasil. Data yang dapat disimpan mencakup jumlah unit, NAB/harga terkait, tanggal transaksi, dan referensi mitra yang tersedia.
- Jika mitra menolak atau gagal memproses, sistem mencatat status dan alasan yang tersedia. Portofolio tidak ditambah dan riwayat tidak boleh menampilkan investasi berhasil.
- Callback/webhook duplikat atau respons berulang harus diproses secara idempoten.
- Pembaruan status transaksi, catatan alokasi, PB-19, dan PB-20 harus konsisten. Gunakan transaksi database/outbox atau mekanisme pemrosesan andal agar pembaruan tidak terpisah.
- PB-19 menampilkan riwayat dan status sesuai data sumber. PB-20 hanya memasukkan alokasi yang telah dikonfirmasi dan tervalidasi.
- Dashboard karyawan/customer individu hanya menampilkan data portofolio milik pengguna terkait. Admin perusahaan hanya memperoleh metrik agregat sesuai kewenangan dan tidak dapat melihat portofolio individu.
- Orca berperan sebagai perantara teknologi. Pengiriman dan eksekusi instruksi investasi dilakukan melalui mitra berwenang; Orca tidak mengelola dana atau menjamin hasil investasi.
- Untuk prototipe, respons mitra boleh disimulasikan tetapi harus diberi label simulasi dan tidak boleh diklaim sebagai transaksi investasi riil.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Memvalidasi prasyarat pembayaran atau penyelesaian dana payroll.
- Meneruskan instruksi pembelian ke layanan mitra investasi.
- Menerima dan memvalidasi respons/status pemrosesan mitra.
- Menyimpan referensi pemrosesan dan data alokasi unit yang telah dikonfirmasi.
- Menangani penolakan, kegagalan, respons tertunda, dan event duplikat.
- Memperbarui status/riwayat PB-19 dan portofolio PB-20 setelah konfirmasi yang valid.
- Menyediakan data investasi yang telah terkonfirmasi ke dashboard sesuai hak akses.

**Tidak termasuk:**
- Pembuatan order pembelian langsung (PB-29).
- Pembuatan instruksi pembayaran (PB-30).
- Pemrosesan siklus dan pemotongan payroll (PB-32).
- Penyaluran dan penyelesaian dana payroll (PB-33).
- Pengajuan redemption (PB-34).
- Rekonsiliasi, refund, dan penanganan sengketa secara menyeluruh (PB-35).
- Penetapan NAB atau keputusan investasi oleh Orca.
- Pengelolaan dana atau eksekusi investasi oleh Orca sendiri.

## 6. Asumsi dan Klarifikasi
- PB-31 merupakan tahapan pemrosesan setelah sumber dana terkonfirmasi, bukan tahap untuk menerima pembayaran atau melakukan pemotongan payroll.
- Sumber pemrosesan dapat berupa order pembelian langsung PB-29 atau instruksi investasi payroll yang telah selesai penyelesaian dananya melalui PB-33.
- Mitra mengembalikan status dan data transaksi sesuai kontrak integrasi. Field alokasi yang tidak disediakan mitra tidak boleh dikarang.
- Status internal Orca perlu dipetakan dari status spesifik mitra, tanpa menghilangkan status sumber dan referensi aslinya.
- Untuk prototipe, gunakan simulator mitra dengan skenario accepted, processing, allocated/confirmed, rejected, failed, timeout, dan duplicate callback.
- Waktu transaksi, NAB/harga, dan unit mengikuti data yang dikonfirmasi mitra; jangan menghitung atau mengasumsikan hasil investasi final dari nominal order saja.
- Struktur data harus menyesuaikan skema yang telah ada dan menggunakan kembali entitas order, investor, produk, riwayat, portofolio, dan audit.

## 7. Referensi dan Dependensi
- **PB-15:** Informasi Produk Reksa Dana Pasar Uang.
- **PB-19:** Status dan Riwayat Instruksi/Transaksi.
- **PB-20:** Ringkasan Portofolio.
- **PB-24:** Notifikasi dan Pusat Pemberitahuan.
- **PB-25:** Keamanan Akun, Privasi, dan Audit Aktivitas.
- **PB-28:** Pembukaan dan Pengaitan Akun Investor.
- **PB-29:** Pemesanan Produk Investasi.
- **PB-30:** Pengelolaan Metode Pembayaran dan Rekening Bank Utama.
- **PB-32:** Pemrosesan Siklus Investasi Payroll.
- **PB-33:** Penyaluran dan Penyelesaian Dana Payroll.
- **PB-35:** Penanganan Transaksi Gagal dan Rekonsiliasi.
- Mitra investasi berwenang dan layanan integrasinya.
