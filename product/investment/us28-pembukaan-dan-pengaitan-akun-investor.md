# User Story: Pembukaan dan Pengaitan Akun Investor (PB-28)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-28 — Pembukaan dan Pengaitan Akun Investor
- **Urutan:** 28
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan atau customer individu yang telah menyelesaikan persyaratan onboarding
- **Tujuan:** Menghubungkan akun Orca pengguna dengan akun investor pada mitra berwenang agar transaksi investasi dapat diproses menggunakan identitas investor yang sesuai.

## 2. User Story
As a karyawan atau customer individu yang telah menyelesaikan persyaratan onboarding, I want to membuat atau mengaitkan akun investor pada mitra berwenang dengan akun Orca saya, so that transaksi investasi dapat diproses menggunakan identitas investor yang sesuai.

## 3. Acceptance Criteria
1. **Pengajuan pembukaan atau pengaitan akun investor:** Given pengguna memiliki status KYC yang memenuhi syarat, When mengajukan pembukaan atau pengaitan akun investor, Then sistem mengirim data yang diperlukan ke layanan mitra simulasi berdasarkan persetujuan pengguna.
2. **Penerimaan referensi akun investor:** Given mitra mengembalikan referensi akun investor, When respons diterima, Then referensi tersebut dikaitkan dengan akun Orca pengguna yang benar.
3. **Status akun masih menunggu:** Given akun investor masih menunggu proses mitra, When pengguna melihat status onboarding, Then status ditampilkan sebagai menunggu dan bukan aktif.
4. **Akun investor telah terhubung:** Given akun investor telah terhubung, When pengguna membuka profil investasi, Then status akun investor dan mitra terkait ditampilkan.
5. **Perlindungan kepemilikan akun investor:** Given akun investor milik pengguna lain, When pengguna mencoba mengaksesnya, Then sistem menolak akses.

## 4. Aturan Bisnis
- PB-28 merupakan tahapan lanjutan setelah proses KYC pada PB-27 memenuhi persyaratan mitra. PB-28 tidak menggantikan atau mengulang proses pemeriksaan KYC.
- Pembukaan akun investor baru atau pengaitan akun investor yang telah dimiliki pengguna dilakukan melalui mitra berwenang sesuai fasilitas yang disediakan mitra.
- Sebelum data pengguna dikirim kepada mitra, sistem harus menampilkan informasi tujuan pemrosesan dan meminta persetujuan pengguna.
- Sistem hanya mengirim data yang diperlukan untuk pembukaan atau pengaitan akun investor sesuai ketentuan mitra dan persetujuan pengguna.
- Permintaan pembukaan/pengaitan harus memiliki ID referensi internal yang unik dan terhubung dengan akun Orca pengguna yang sedang login.
- Referensi akun investor dari mitra hanya boleh dikaitkan setelah respons diterima dan validasi identitas/kepemilikan berhasil dilakukan.
- Status akun investor sekurang-kurangnya membedakan **Menunggu**, **Aktif/Terhubung**, **Perlu Tindak Lanjut**, dan **Ditolak/Gagal** sesuai pemetaan status mitra.
- Akun yang masih menunggu proses mitra tidak boleh ditampilkan sebagai akun investor aktif dan belum dapat digunakan untuk transaksi yang mensyaratkan akun investor aktif.
- Sistem tidak boleh mengaitkan satu akun investor ke akun Orca pengguna lain. Pemeriksaan kepemilikan dan otorisasi wajib dilakukan sebelum pengaitan.
- Permintaan berulang tidak boleh membuat akun investor atau pengaitan ganda akibat klik berulang, timeout, atau callback duplikat.
- Gangguan komunikasi atau respons mitra yang tidak valid tidak boleh dianggap sebagai pembukaan/pengaitan akun berhasil.
- Orca berperan sebagai penghubung teknologi dan pengelola status. Pembukaan serta pencatatan akun investor dilakukan oleh mitra sesuai kewenangannya.
- Pada prototype, respons pembukaan/pengaitan dapat disimulasikan dan harus dibedakan dari akun investor yang benar-benar dibuka oleh mitra.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Memeriksa status KYC pengguna sebagai prasyarat.
- Menampilkan informasi proses pembukaan atau pengaitan akun investor dan meminta persetujuan pengguna.
- Mengirim data yang diperlukan ke layanan mitra melalui integrasi yang tersedia.
- Membuat dan menyimpan referensi permintaan internal serta referensi mitra.
- Menerima dan memvalidasi respons mitra.
- Mengaitkan referensi akun investor dengan akun Orca pengguna yang benar.
- Menampilkan status proses dan informasi mitra terkait pada profil investasi.
- Menangani status menunggu, berhasil/aktif, perlu tindak lanjut, ditolak, dan gangguan teknis.
- Mencegah pengaitan akun investor ganda atau milik pengguna lain.

**Tidak termasuk:**
- Melakukan pemeriksaan KYC secara mandiri (PB-27).
- Menentukan atau menerbitkan identitas investor tanpa proses mitra.
- Pemilihan, pembelian, atau penjualan produk investasi (PB-29 dan PB-34).
- Pengelolaan saldo atau penyimpanan dana investasi.
- Mengubah data identitas dasar tanpa melalui proses pembaruan profil/verifikasi yang sesuai.
- Integrasi produksi dengan mitra tertentu sebelum provider dipilih, kerja sama disepakati, dan kebutuhan kepatuhan dipenuhi.

## 6. Asumsi dan Klarifikasi
1. PB-28 digunakan oleh karyawan dan customer individu yang telah memenuhi persyaratan onboarding dan KYC. Kebutuhan akun investor untuk perwakilan perusahaan/admin perusahaan tidak diasumsikan sebagai akun investor pribadi.
2. Mitra dapat menyediakan mekanisme pembukaan akun baru, pengaitan akun investor yang sudah ada, atau keduanya. Pilihan alur final mengikuti kemampuan mitra yang dipilih.
3. Persyaratan data, dokumen, persetujuan, dan validasi kepemilikan akun mengikuti ketentuan mitra. Detail final belum dapat ditetapkan sebelum provider ditentukan.
4. Status internal Orca perlu memetakan status asli mitra agar dapat digunakan secara konsisten oleh PB-29 dan fitur transaksi berikutnya.
5. Jika provider belum terhubung, prototype menggunakan respons mitra simulasi. UI harus membedakan akun simulasi dari akun investor yang benar-benar aktif pada mitra.
6. Struktur data mengikuti model pengguna, profil, KYC, persetujuan, dan audit yang sudah ada. Nama tabel, foreign key, serta aturan keunikan final perlu diselaraskan dengan schema aplikasi yang berjalan.
7. Jika pengguna telah memiliki akun investor pada mitra, mekanisme pencocokan dan pembuktian kepemilikan harus ditentukan bersama mitra sebelum fitur pengaitan digunakan pada produksi.

## 7. Referensi dan Dependensi
- **PB-04 — Register:** sumber akun Orca dan data dasar pengguna.
- **PB-06 — Pendaftaran dan Verifikasi Karyawan:** sumber konteks keanggotaan perusahaan untuk pengguna karyawan.
- **PB-08 — Pendaftaran Customer Individu:** sumber konteks akun customer individu.
- **PB-09 — Profil dan Pengaturan Akun:** sumber data profil pengguna.
- **PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas:** acuan perlindungan data, pembatasan akses, dan pencatatan aktivitas.
- **PB-27 — Verifikasi KYC melalui Mitra:** prasyarat status KYC yang memenuhi ketentuan mitra.
- **Mitra investasi/penyedia akun investor:** layanan eksternal untuk membuka atau mengaitkan akun investor dan mengembalikan referensi serta statusnya.
- **PB-29 — Pemesanan Produk Investasi:** menggunakan status akun investor yang memenuhi syarat sebelum pesanan dibuat.
