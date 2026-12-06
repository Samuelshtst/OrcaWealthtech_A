# User Story: Penjualan Kembali dan Pencairan Investasi (PB-34)

## 1. Informasi Fitur

- **ID Backlog:** PB-34
- **Nama Fitur:** Penjualan Kembali dan Pencairan Investasi
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor Utama:** Karyawan atau customer individu yang memiliki unit investasi
- **Sistem Terkait:** Orca Wealthtech, mitra investasi simulasi, rekening bank utama terverifikasi PB-30, Orca Sonar PB-22

## 2. User Story

As a karyawan atau customer individu yang memiliki unit investasi, I want to mengajukan penjualan kembali unit RDPU melalui mitra investasi, so that saya dapat memproses pencairan investasi sesuai ketentuan produk dan mitra.

## 3. Acceptance Criteria

1. Given pengguna memiliki unit yang dapat dijual kembali, When membuka fitur redemption, Then sistem menampilkan posisi unit dan ketentuan pencairan yang tersedia.
2. Given pengguna memasukkan jumlah unit atau nominal redemption yang valid, When mengonfirmasi pengajuan, Then sistem membuat permintaan redemption dengan ID unik.
3. Given pengguna akan mengonfirmasi penjualan kembali, When memasuki tahap konfirmasi, Then Orca Sonar menampilkan tiga pertanyaan refleksi dengan pilihan jawaban Iya atau Tidak:
   - Apakah keputusan menjual ini sudah sesuai dengan tujuan investasi Anda?
   - Apakah Anda sudah mempertimbangkan kondisi investasi sebelum memutuskan untuk menjual?
   - Apakah keputusan menjual ini sudah dipertimbangkan dan bukan semata-mata karena panik atau takut mengalami kerugian?
4. Given pengguna belum menjawab seluruh pertanyaan, When mencoba melanjutkan, Then sistem meminta pengguna melengkapi ketiga jawaban terlebih dahulu.
5. Given terdapat jawaban Tidak, When seluruh jawaban telah diberikan, Then Orca Sonar menampilkan pengingat edukatif untuk mempertimbangkan kembali keputusan; pengguna tetap dapat melanjutkan penjualan setelah membaca pengingat dan memberikan konfirmasi akhir. Pengingat tidak boleh memblokir hak pengguna untuk melakukan penjualan kembali.
6. Given pengguna belum memiliki rekening bank utama yang terverifikasi, When mengajukan redemption, Then sistem meminta pengguna mendaftarkan dan memverifikasi satu rekening bank utama terlebih dahulu dan tidak meneruskan instruksi pencairan.
7. Given pengguna memiliki satu rekening bank utama yang terverifikasi, When mengonfirmasi redemption, Then sistem menampilkan rekening tersebut sebagai satu-satunya rekening tujuan pencairan dan mengikat referensi rekening itu pada permintaan redemption.
8. Given permintaan diteruskan ke mitra simulasi, When mitra mengembalikan status, Then status redemption diperbarui sesuai respons dan pengguna dapat melihat rekening tujuan yang digunakan dalam permintaan.
9. Given mitra mengonfirmasi penyelesaian redemption dan nilai pencairan, When instruksi pencairan diproses, Then dana dikirim ke rekening bank utama terverifikasi atas nama investor sesuai mekanisme mitra dan status pencairan diperbarui berdasarkan konfirmasi yang diterima.
10. Given pencairan masih tertunda, ditolak, atau gagal, When pengguna melihat detail redemption, Then status dan alasan/keterangan yang tersedia ditampilkan dan sistem tidak menyatakan dana telah diterima sebelum ada konfirmasi yang sesuai.
11. Given pengguna mengajukan perubahan rekening bank utama ketika redemption masih diproses, When perubahan diminta, Then sistem menerapkan kontrol perubahan yang aman dan tidak mengubah tujuan pencairan pada permintaan yang sudah berjalan tanpa proses koreksi/konfirmasi resmi dari mitra.
12. Given unit tidak mencukupi atau permintaan tidak memenuhi ketentuan, When pengajuan dilakukan, Then sistem menolak dan menampilkan alasan.

## 4. Aturan Bisnis

1. Redemption hanya dapat diajukan oleh pemilik akun investor yang memiliki unit tersedia dan dapat dijual kembali berdasarkan data sumber mitra.
2. Posisi unit, nilai indikatif, biaya, cut-off, dan ketentuan pencairan ditampilkan berdasarkan data produk/mitra yang tersedia beserta waktu pembaruannya. Orca tidak mengarang nilai atau menjamin waktu pencairan.
3. Jumlah unit atau nominal redemption harus memenuhi batas minimum, maksimum, kelipatan, dan ketentuan produk/mitra.
4. Setiap permintaan redemption memiliki ID unik dan referensi yang dapat ditelusuri.
5. Tiga pertanyaan refleksi Orca Sonar wajib dijawab sebelum konfirmasi akhir. Jika ada jawaban Tidak, pengingat edukatif ditampilkan, tetapi pengguna tetap dapat melanjutkan setelah membaca dan mengonfirmasi. Sonar bukan rekomendasi jual/beli personal dan tidak boleh memblokir transaksi.
6. Pengguna wajib memiliki tepat satu rekening bank utama aktif yang telah diverifikasi atas nama pengguna dan sesuai dengan identitas investor/KYC sebelum instruksi pencairan diteruskan.
7. Rekening tujuan pada permintaan redemption harus diikat/snapshot saat permintaan dikonfirmasi. Perubahan rekening utama di kemudian hari tidak boleh otomatis mengubah rekening tujuan pada redemption yang sudah berjalan.
8. Penggantian rekening utama mengikuti PB-30: rekening pengganti diverifikasi terlebih dahulu, lalu menggantikan rekening sebelumnya; audit perubahan dicatat.
9. Status redemption mengikuti respons mitra. Status diajukan/diterima/diproses tidak sama dengan pencairan selesai atau dana diterima.
10. Riwayat dan portofolio diperbarui berdasarkan konfirmasi penyelesaian dan nilai pencairan dari mitra. Jangan mengurangi unit atau menampilkan dana cair final secara spekulatif sebelum status sumber yang sesuai diterima.
11. Jika unit tidak cukup, data tidak cocok, rekening tidak valid, atau ketentuan tidak terpenuhi, pengajuan ditolak/ditahan dengan alasan yang jelas.
12. Orca berperan sebagai platform teknologi penghubung; dana dan penyelesaian transaksi mengikuti mekanisme mitra berwenang. Orca bukan kustodian atau rekening penampung.

## 5. Batasan Ruang Lingkup

**Termasuk:**
- Menampilkan posisi unit dan ketentuan redemption dari data mitra.
- Validasi kepemilikan serta jumlah unit/nominal yang dapat dijual kembali.
- Pembuatan permintaan redemption dengan ID unik.
- Pertanyaan refleksi Orca Sonar dan pengingat edukatif non-blocking.
- Validasi rekening bank utama terverifikasi dari PB-30.
- Snapshot rekening tujuan pada permintaan redemption.
- Pengiriman permintaan ke mitra simulasi dan pembaruan status dari respons mitra.
- Pencatatan konfirmasi penyelesaian dan nilai pencairan dari mitra.
- Pembaruan riwayat dan portofolio sesuai data sumber yang telah dikonfirmasi.
- Penanganan status tertunda, ditolak, gagal, dan perubahan rekening saat redemption berjalan.

**Tidak termasuk:**
- Pengelolaan atau penyimpanan dana pengguna oleh Orca.
- Penetapan NAB/biaya/ketentuan redemption secara mandiri oleh Orca.
- Jaminan waktu pencairan atau nilai hasil penjualan.
- Pengelolaan rekening bank utama di luar proses yang disediakan PB-30.
- Rekonsiliasi umum seluruh transaksi di luar alur redemption (PB-35).
- Nasihat investasi personal atau pemaksaan keputusan jual/beli.

## 6. Asumsi dan Klarifikasi

1. Produk pada ruang lingkup MVP adalah Reksa Dana Pasar Uang (RDPU).
2. Data unit tersedia, ketentuan redemption, nilai pencairan, dan status penyelesaian berasal dari mitra investasi/simulator.
3. Untuk prototype, respons mitra dapat disimulasikan. Tampilan harus membedakan status simulasi dari transaksi riil.
4. Rekening bank utama yang digunakan berasal dari PB-30 dan telah diverifikasi sesuai identitas investor/KYC.
5. Permintaan redemption menyimpan snapshot identitas rekening tujuan (misalnya ID rekening internal dan data tampilan minimum yang diperlukan) agar perubahan rekening utama tidak mengubah permintaan berjalan.
6. Status teknis seperti `draft`, `submitted`, `processing`, `settled`, `rejected`, `failed`, dan `needs_review` merupakan usulan yang diselaraskan dengan respons mitra.
7. Rancangan DT34 bersifat konseptual dan harus diperiksa terhadap skema aplikasi serta entitas PB-20, PB-30, PB-31, dan PB-19 yang sudah ada.

## 7. Referensi dan Dependensi

- **PB-15:** Informasi Produk Reksa Dana Pasar Uang.
- **PB-19:** Status dan Riwayat Instruksi/Transaksi.
- **PB-20:** Ringkasan Portofolio.
- **PB-22:** Orca Sonar - Edukasi dan Pengingat Perilaku.
- **PB-24:** Notifikasi dan Pusat Pemberitahuan.
- **PB-25:** Keamanan Akun, Privasi, dan Audit Aktivitas.
- **PB-27:** Verifikasi KYC melalui Mitra.
- **PB-28:** Pembukaan dan Pengaitan Akun Investor.
- **PB-30:** Pengelolaan Metode Pembayaran dan Rekening Bank Utama.
- **PB-35:** Penanganan Transaksi Gagal dan Rekonsiliasi.
