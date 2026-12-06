# User Story: Verifikasi OTP Registrasi (PB-26)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-26 — Verifikasi OTP Registrasi
- **Urutan:** 26
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Calon pengguna (karyawan, perwakilan perusahaan, atau customer individu)
- **Tujuan:** Memverifikasi kepemilikan email atau nomor telepon calon pengguna sebelum akun diaktifkan.

## 2. User Story
As a calon pengguna (karyawan, perwakilan perusahaan, atau customer individu), I want to memverifikasi email atau nomor telepon menggunakan kode OTP setelah mengirim formulir registrasi, so that kepemilikan kontak saya dapat diverifikasi sebelum akun diaktifkan.

## 3. Acceptance Criteria
1. **Penerbitan dan pengiriman OTP:** Given pengguna mengirim formulir registrasi dengan kontak yang valid, When proses registrasi dilanjutkan, Then sistem membuat dan mengirim kode OTP melalui kanal yang dipilih atau tersedia.
2. **OTP valid:** Given pengguna memasukkan OTP yang benar dan belum kedaluwarsa, When kode diverifikasi, Then status kontak berubah menjadi terverifikasi dan proses registrasi dapat dilanjutkan.
3. **OTP salah atau kedaluwarsa:** Given pengguna memasukkan OTP yang salah atau kedaluwarsa, When verifikasi dilakukan, Then sistem menolak verifikasi dan menampilkan instruksi yang sesuai.
4. **Pengiriman ulang OTP:** Given pengguna belum menerima OTP, When meminta pengiriman ulang dalam batas yang diizinkan, Then sistem menerbitkan OTP baru dan membatasi percobaan serta frekuensi pengiriman.
5. **Akun belum terverifikasi:** Given kontak belum terverifikasi, When pengguna mencoba menyelesaikan aktivasi akun, Then sistem tidak menganggap registrasi terverifikasi.

## 4. Aturan Bisnis
- PB-26 merupakan tahapan tambahan setelah formulir registrasi PB-04 dikirim; PB-04 tidak diubah oleh fitur ini.
- OTP dikirim ke email atau nomor telepon yang dimasukkan pada proses registrasi dan ditampilkan dalam bentuk tersamarkan pada layar verifikasi.
- Kanal yang dapat digunakan adalah email dan SMS/WhatsApp, bergantung pada kanal yang dikonfigurasi dan ketersediaan penyedia layanan. Sistem hanya boleh menawarkan kanal yang aktif.
- Untuk satu proses verifikasi, OTP terbaru yang diterbitkan menjadi satu-satunya OTP yang berlaku. Penerbitan ulang harus membatalkan OTP sebelumnya.
- OTP memiliki masa berlaku dan batas percobaan. Nilai masa berlaku, jumlah percobaan, cooldown, dan batas pengiriman ulang harus dapat dikonfigurasi oleh pengelola sistem.
- OTP tidak boleh disimpan dalam bentuk teks biasa. Sistem menyimpan hash atau representasi aman yang dapat diverifikasi, bukan kode OTP asli.
- OTP tidak boleh dicantumkan dalam log aplikasi, audit log, analytics, atau pesan kesalahan.
- Kegagalan penyedia email/SMS/WhatsApp tidak boleh membuat status kontak menjadi terverifikasi.
- Verifikasi OTP membuktikan penguasaan kanal kontak, bukan membuktikan identitas resmi pengguna atau menggantikan proses KYC.
- Sistem tidak boleh mengungkap apakah suatu email/nomor telepon telah terdaftar melalui pesan kesalahan yang terlalu spesifik.
- Akun tetap berstatus menunggu verifikasi sampai proses yang diwajibkan selesai.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Menerima konteks registrasi yang sudah dikirim dari PB-04.
- Membuat OTP untuk email atau nomor telepon yang didaftarkan.
- Mengirim OTP melalui kanal yang tersedia.
- Memvalidasi OTP, masa berlaku, dan batas percobaan.
- Mengelola pengiriman ulang serta pembatalan OTP sebelumnya.
- Memperbarui status verifikasi kontak dan meneruskan proses registrasi.

**Tidak termasuk:**
- Mengubah formulir, field, atau aturan jenis akun pada PB-04/PB-05.
- Verifikasi identitas KYC atau pembukaan akun investor (PB-27/PB-28).
- Pemulihan password atau autentikasi multi-faktor untuk login setelah registrasi.
- Menjamin bahwa email/nomor telepon adalah identitas hukum pengguna.
- Integrasi produksi dengan penyedia tertentu sebelum provider dipilih dan kredensial resmi tersedia.

## 6. Asumsi dan Klarifikasi
1. Product Backlog menyebut verifikasi email atau nomor telepon. Perlu keputusan Product Owner apakah satu kanal yang berhasil sudah cukup untuk aktivasi, atau email dan nomor telepon wajib diverifikasi keduanya.
2. Kanal email dan SMS/WhatsApp disiapkan sebagai opsi. Pilihan akhir bergantung pada ketersediaan provider, biaya, deliverability, dan kebijakan operasional.
3. Usulan nilai awal untuk prototipe: OTP numerik 6 digit, masa berlaku 5 menit, maksimal 5 percobaan per kode, dan cooldown pengiriman ulang 60 detik. Angka ini adalah default rancangan untuk diuji dan harus dapat dikonfigurasi, bukan ketentuan final dari Product Backlog.
4. Jika provider belum terhubung, prototipe menggunakan layanan pengiriman simulasi dan OTP uji yang hanya ditampilkan pada lingkungan pengembangan yang aman; jangan tampilkan OTP uji pada produksi.
5. Struktur data mengikuti model pengguna/registrasi yang sudah ada. Nama tabel dan foreign key final perlu diselaraskan dengan schema aplikasi yang berjalan.

## 7. Referensi dan Dependensi
- **PB-04 — Register:** sumber data registrasi dan titik pemicu proses OTP.
- **PB-05 — Pemilihan dan Validasi Jenis Akun:** konteks tipe akun calon pengguna.
- **PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas:** kontrol keamanan, minimisasi data, dan pencatatan aktivitas yang aman.
- **Penyedia email/SMS/WhatsApp:** layanan eksternal untuk mengirim OTP sesuai kanal yang aktif.
