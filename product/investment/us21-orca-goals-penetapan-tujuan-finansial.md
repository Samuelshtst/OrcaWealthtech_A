# User Story: Orca Goals - Penetapan Tujuan Finansial (PB-21)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-21 — Orca Goals - Penetapan Tujuan Finansial
- **Prioritas:** Low
- **Kategori MVP:** MVP - Could Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan dan customer individu

## 2. User Story
**As a** karyawan atau customer individu, **I want to** menetapkan tujuan finansial beserta target nominal dan waktu, **so that** saya dapat memahami target dan memantau progres secara pribadi.

## 3. Acceptance Criteria
1. **Membuat tujuan:** Given pengguna telah login, When membuat tujuan finansial, Then sistem meminta nama tujuan, target nominal, dan target waktu.
2. **Menyimpan tujuan:** Given data tujuan valid, When pengguna menyimpan tujuan, Then tujuan tersimpan dan muncul pada daftar tujuan pribadi.
3. **Memperbarui atau menghapus tujuan:** Given tujuan dimiliki pengguna, When pengguna memperbarui atau menghapusnya dan mengonfirmasi tindakan, Then perubahan tersimpan.
4. **Pembatasan kepemilikan:** Given tujuan dimiliki pengguna lain, When pengguna mencoba mengaksesnya, Then sistem menolak akses.
5. **Batasan perencanaan:** Given tujuan ditampilkan sebagai alat perencanaan, When pengguna melihat tujuan, Then sistem tidak menjanjikan atau menjamin hasil investasi.

## 4. Aturan Bisnis
- Tujuan finansial hanya dapat dibuat dan dikelola oleh pengguna yang telah login.
- Setiap tujuan harus terhubung dengan pemiliknya (`user_id`); pengguna hanya dapat membaca, memperbarui, atau menghapus tujuan miliknya sendiri.
- Nama tujuan wajib diisi, target nominal harus lebih besar dari nol, dan target waktu harus berupa tanggal yang valid.
- Penghapusan tujuan memerlukan konfirmasi pengguna.
- Tujuan finansial merupakan alat perencanaan pribadi, bukan instruksi transaksi atau rekomendasi investasi.
- Sistem tidak boleh menyatakan target pasti tercapai atau menjanjikan imbal hasil.
- Orca Goals dapat digunakan oleh karyawan maupun customer individu; admin perusahaan tidak memperoleh akses ke tujuan personal karyawan.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Membuat tujuan finansial dengan nama, target nominal, dan target waktu.
- Menampilkan daftar tujuan milik pengguna.
- Melihat detail tujuan.
- Memperbarui dan menghapus tujuan setelah konfirmasi.
- Menjaga pembatasan akses berdasarkan pemilik tujuan.

**Tidak termasuk:**
- Rekomendasi produk atau instrumen investasi personal.
- Perhitungan imbal hasil atau proyeksi yang menjamin pencapaian target.
- Pembuatan instruksi investasi atau pemotongan payroll.
- Pengelolaan dana dan transaksi investasi.
- Akses admin perusahaan terhadap tujuan finansial individual karyawan.
- Otomatisasi perhitungan progres berdasarkan data portofolio sebelum sumber data dan aturan perhitungannya ditetapkan.

## 6. Ketergantungan Fitur
- **PB-02 Login:** memastikan pengguna telah terautentikasi.
- **PB-04 Register:** menyediakan akun pengguna.
- **PB-08 Pendaftaran Customer Individu:** menyediakan jalur akun customer individu.
- **PB-09 Profil dan Pengaturan Akun:** menggunakan identitas akun yang sama.
- **PB-20 Ringkasan Portofolio:** dapat menjadi sumber data terkait progres pada pengembangan lanjutan, jika integrasi dan aturan perhitungan disepakati.
- **PB-25 Keamanan Akun, Privasi, dan Audit Aktivitas:** mendukung kontrol akses dan pencatatan aktivitas sesuai kebijakan.

## 7. Catatan Implementasi
- Simpan data tujuan secara persisten pada tabel `financial_goals` dan hubungkan ke `users`.
- Identitas pemilik harus diambil dari sesi autentikasi di sisi server, bukan dari `user_id` bebas yang dikirim pengguna melalui antarmuka.
- Operasi baca, ubah, dan hapus harus memeriksa kepemilikan tujuan.
- Simpan nilai target nominal sebagai angka desimal dengan presisi yang sesuai; mata uang perlu ditetapkan secara eksplisit.
- Status dan mekanisme penghapusan (soft delete atau hard delete) perlu diselaraskan dengan kebijakan retensi dan audit PB-25.
- Fitur ini tidak menghitung atau menjanjikan imbal hasil investasi. Mekanisme pencatatan progres aktual perlu dikonfirmasi sebelum dikembangkan.
