# User Story: Pemesanan Produk Investasi (PB-29)

## 1. Informasi Fitur
- **ID Product Backlog:** PB-29
- **Nama Fitur:** Pemesanan Produk Investasi
- **Aktor:** Karyawan dan customer individu
- **Prioritas:** High
- **Kategori MVP:** Must Have
- **Kebutuhan Database:** Perlu
- **Jenis Transaksi:** Pembelian langsung (one-off purchase)
- **Produk Awal:** Reksa Dana Pasar Uang (RDPU)

## 2. User Story
As a karyawan atau customer individu yang memenuhi persyaratan investasi, I want to memilih produk RDPU dan memasukkan nominal pembelian, so that saya dapat membuat pesanan investasi langsung melalui Orca.

## 3. Acceptance Criteria
1. Given pengguna telah memenuhi persyaratan onboarding, memiliki akun investor yang memenuhi syarat, dan produk tersedia, When pengguna memilih produk dan memasukkan nominal pembelian, Then sistem memvalidasi nominal berdasarkan ketentuan produk dan mitra.
2. Given nominal pembelian tidak memenuhi batas minimum, maksimum, atau kelipatan yang berlaku, When pengguna mengirim pesanan, Then sistem menolak pesanan dan menampilkan alasan serta ketentuan nominal yang berlaku.
3. Given data pesanan valid, When pengguna mengonfirmasi pesanan, Then sistem membuat pesanan dengan ID unik dan status awal yang sesuai, tanpa menyatakan transaksi telah berhasil.
4. Given pengguna belum menyelesaikan KYC, belum memiliki akun investor aktif, atau belum memberikan persetujuan investasi yang diwajibkan, When pengguna mencoba membuat pesanan, Then sistem tidak melanjutkan proses dan menampilkan persyaratan yang belum terpenuhi.
5. Given pesanan berhasil dibuat, When pengguna membuka detail pesanan, Then sistem menampilkan ringkasan pesanan dan status yang dapat dilanjutkan ke proses pembayaran PB-30.
6. Given pengguna akan mengonfirmasi pembelian, When tahap refleksi Orca Sonar ditampilkan, Then sistem menampilkan tiga pertanyaan reflektif dan mewajibkan jawaban Iya/Tidak untuk seluruh pertanyaan:
   - Apakah pembelian ini sesuai dengan tujuan investasi Anda?
   - Apakah Anda sudah memahami risiko produk investasi yang akan dibeli?
   - Apakah keputusan membeli ini sudah dipertimbangkan dan bukan sekadar karena takut tertinggal tren (FOMO)?
7. Given seluruh pertanyaan Sonar telah dijawab, When terdapat setidaknya satu jawaban Tidak, Then sistem menampilkan pengingat edukatif yang relevan dan tetap memberikan pilihan untuk melanjutkan setelah pengguna membaca pengingat dan melakukan konfirmasi akhir.
8. Given pengguna telah membaca pengingat Sonar, When pengguna memilih melanjutkan dan mengonfirmasi pesanan, Then sistem dapat membuat pesanan; pengingat Sonar tidak menjadi pemblokir transaksi.
9. Given pesanan telah dibuat, When pengguna belum menyelesaikan pembayaran, Then status pesanan tetap menunjukkan menunggu pembayaran atau status setara dan tidak ditampilkan sebagai investasi berhasil.

## 4. Aturan Bisnis
- Fitur ini hanya menangani pembuatan pesanan pembelian langsung, bukan instruksi investasi berkala payroll.
- Pada tahap awal, produk yang dapat dipesan dibatasi pada RDPU yang berstatus tersedia dan ditawarkan melalui mitra berwenang.
- Pengguna harus memiliki status KYC yang memenuhi syarat melalui PB-27, akun investor aktif/terhubung melalui PB-28, serta persetujuan eksplisit yang diwajibkan melalui PB-16.
- Produk dan ketentuan nominal bersumber dari informasi produk PB-15 dan/atau ketentuan mitra. Sistem tidak boleh mengarang batas minimum, maksimum, biaya, atau estimasi.
- Setiap pesanan memiliki ID unik dan kunci idempotensi untuk mencegah pesanan ganda akibat klik berulang atau pengiriman ulang permintaan.
- Jawaban Sonar disimpan sebagai catatan refleksi yang terkait dengan pesanan, sesuai kebijakan privasi dan audit. Jawaban Tidak hanya memicu edukasi, bukan penolakan otomatis.
- Orca tidak memberikan rekomendasi personal untuk membeli atau menjual produk investasi.
- Pembuatan pesanan tidak berarti pembayaran diterima, unit investasi dialokasikan, atau transaksi berhasil.
- Proses pembayaran diteruskan ke PB-30. Konfirmasi pemrosesan dan hasil investasi mengikuti PB-31 serta status transaksi PB-19.
- Pesanan harus terikat pada pengguna dan akun investor yang benar; akses lintas pengguna ditolak.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Menampilkan produk RDPU yang tersedia untuk dipesan.
- Memilih produk dan memasukkan nominal pembelian.
- Memvalidasi kelayakan pengguna, akun investor, persetujuan, ketersediaan produk, dan ketentuan nominal.
- Menampilkan dan merekam pertanyaan serta jawaban refleksi Orca Sonar sebelum konfirmasi.
- Membuat pesanan pembelian langsung dengan ID unik dan status awal.
- Menampilkan ringkasan dan status pesanan untuk dilanjutkan ke pembayaran PB-30.

**Tidak termasuk:**
- Pembayaran atau pemindahan dana.
- Eksekusi pembelian, penentuan NAB, atau alokasi unit investasi.
- Pengaturan investasi berkala payroll (PB-32 dan PB-33).
- Penjualan kembali atau pencairan investasi (PB-34).
- Rekomendasi personal atau penilaian kesesuaian investasi oleh Orca.
- Integrasi produksi mitra sebelum kesiapan legal, operasional, keamanan, dan kontrak dipenuhi.

## 6. Asumsi dan Klarifikasi
- Fitur berlaku bagi karyawan dan customer individu yang memiliki hak melakukan investasi melalui akun masing-masing.
- Perusahaan/admin perusahaan tidak membuat pesanan investasi pribadi atas nama peserta.
- Ketentuan nominal, jam transaksi, cut-off, biaya, dan ketersediaan produk harus diperoleh dari sumber mitra yang sah.
- Untuk prototipe, respons produk dan pembuatan pesanan dapat disimulasikan; simulasi harus diberi penanda dan tidak boleh diklaim sebagai transaksi riil.
- Status awal yang disarankan adalah `pending_payment`; status final dan transisi harus diselaraskan dengan PB-30, PB-31, dan PB-35.
- Pertanyaan Sonar menggunakan jawaban Iya/Tidak. Pengguna wajib menjawab ketiganya, tetapi jawaban Tidak tidak menghalangi pesanan setelah pengingat dan konfirmasi akhir.
- Struktur data harus menyesuaikan skema aplikasi yang sudah ada dan menggunakan kembali entitas pengguna, akun investor, produk, persetujuan, serta audit bila tersedia.

## 7. Referensi dan Dependensi
- **PB-09:** Profil dan Pengaturan Akun.
- **PB-15:** Informasi Produk Reksa Dana Pasar Uang.
- **PB-16:** Persetujuan Eksplisit Program Investasi.
- **PB-19:** Status dan Riwayat Instruksi/Transaksi.
- **PB-22:** Orca Sonar – Edukasi dan Pengingat Perilaku.
- **PB-25:** Keamanan Akun, Privasi, dan Audit Aktivitas.
- **PB-27:** Verifikasi KYC melalui Mitra.
- **PB-28:** Pembukaan dan Pengaitan Akun Investor.
- **PB-30:** Pengelolaan Metode Pembayaran dan Rekening Bank Utama.
- **PB-31:** Pemrosesan Pesanan dan Konfirmasi Investasi.
- **PB-35:** Penanganan Transaksi Gagal dan Rekonsiliasi.
