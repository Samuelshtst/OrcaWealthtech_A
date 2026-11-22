# User Story — PB-07 Pendaftaran Perusahaan

## Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-07
- **Fitur:** Pendaftaran Perusahaan
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Perwakilan perusahaan/calon admin perusahaan

## User Story
**As a** perwakilan perusahaan,  
**I want to** mendaftarkan organisasi dan data kontak perusahaan,  
**so that** perusahaan saya dapat mengajukan penggunaan Orca untuk program kesejahteraan finansial karyawan.

## Deskripsi
Fitur ini memungkinkan perwakilan perusahaan mengirimkan data organisasi/badan usaha dan kontak perusahaan untuk mengajukan penggunaan Orca. Sistem memvalidasi kelengkapan dan format data, memeriksa apakah email perusahaan telah digunakan, lalu menyimpan data perusahaan dengan status menunggu verifikasi/aktivasi.

PB-07 melanjutkan akun dasar yang disiapkan melalui PB-04 dan pilihan jenis akun Perusahaan dari PB-05. Pendaftaran yang berhasil dikirim tidak berarti perusahaan atau program langsung aktif.

## Preconditions
1. Calon pengguna telah memilih jenis akun Perusahaan pada PB-05.
2. Calon pengguna telah menyelesaikan atau melanjutkan data akun dasar melalui PB-04.
3. Pengguna merupakan perwakilan yang berwenang mengajukan pendaftaran perusahaan.
4. Sistem dapat mengakses database untuk memeriksa duplikasi dan menyimpan data.
5. Formulir menyediakan field badan usaha dan kontak wajib sesuai ketentuan produk.

## Acceptance Criteria (Given–When–Then)

### AC-01 — Menampilkan formulir pendaftaran
- **Given** pengguna memilih jenis akun Perusahaan pada PB-05 dan memiliki akun dasar dari PB-04,
- **When** pengguna membuka PB-07,
- **Then** sistem menampilkan formulir data badan usaha/organisasi dan data kontak perwakilan.

### AC-02 — Validasi data badan usaha dan kontak
- **Given** perwakilan perusahaan mengisi formulir,
- **When** data dikirim,
- **Then** sistem memvalidasi kelengkapan field wajib dan format data badan usaha serta kontak.

### AC-03 — Email perusahaan belum digunakan
- **Given** data formulir lengkap dan email perusahaan belum terdaftar,
- **When** formulir dikirim,
- **Then** server melanjutkan penyimpanan data perusahaan ke database.

### AC-04 — Email perusahaan sudah digunakan
- **Given** email perusahaan telah digunakan pada data perusahaan lain,
- **When** formulir dikirim,
- **Then** sistem menolak pendaftaran duplikat dan menampilkan pesan yang jelas.

### AC-05 — Penyimpanan permintaan pendaftaran
- **Given** seluruh data valid dan email perusahaan belum digunakan,
- **When** server menyimpan formulir,
- **Then** data perusahaan tersimpan dengan status menunggu verifikasi/aktivasi dan terhubung dengan akun perwakilan.

### AC-06 — Konfirmasi pendaftaran
- **Given** data perusahaan berhasil disimpan,
- **When** proses penyimpanan selesai,
- **Then** sistem menampilkan konfirmasi bahwa permintaan telah diterima beserta informasi langkah selanjutnya.

### AC-07 — Gangguan jaringan/database
- **Given** layanan atau database tidak tersedia,
- **When** perwakilan mengirim formulir,
- **Then** sistem menampilkan pesan gangguan dan tidak menampilkan konfirmasi berhasil jika data belum tersimpan.

### AC-08 — Pengguna membatalkan pengisian
- **Given** perwakilan sedang mengisi formulir dan belum mengirimkannya,
- **When** pengguna memilih kembali atau keluar,
- **Then** sistem meminta konfirmasi jika terdapat perubahan yang belum disimpan dan tidak membuat permintaan pendaftaran jika pengguna mengonfirmasi pembatalan.

## Aturan dan Batasan
- Jenis akun perwakilan perusahaan menggunakan nilai `company_admin`.
- Akun dan kredensial menggunakan kembali tabel `users` dari PB-02/PB-04; PB-07 tidak membuat tabel akun baru.
- Data perusahaan disimpan pada master `companies` yang sama dan digunakan oleh PB-06 serta PB-12.
- Email perusahaan dinormalisasi sebelum pemeriksaan duplikasi dan harus unik.
- Status `registration_status` berbeda dari `program_status`.
- Pendaftaran baru tidak boleh langsung dianggap aktif.
- PB-07 menyimpan pengajuan awal; proses pengelolaan organisasi/admin lanjutan berada pada PB-12.
- Daftar field legal badan usaha yang wajib harus disepakati sebelum implementasi final karena backlog belum merincinya.

## Di Luar Scope
- Pembuatan akun dasar dan autentikasi (PB-04/PB-02).
- Pemilihan jenis akun (PB-05).
- Pendaftaran dan verifikasi karyawan (PB-06).
- Pendaftaran customer individu (PB-08).
- Profil dan pengaturan akun (PB-09).
- Pengelolaan organisasi dan penetapan admin setelah perusahaan terdaftar (PB-12).
- Undangan peserta karyawan (PB-13).
- Koneksi HRIS/Payroll (PB-14).
- Aktivasi integrasi payroll atau pemrosesan uang nyata.

## Asumsi yang Perlu Dikonfirmasi
1. Email yang diperiksa duplikasinya adalah email kontak perusahaan pada formulir; apakah harus sama dengan email akun PB-04 perlu dipastikan.
2. Nama legal, identifier/nomor registrasi, alamat, nama kontak, email kontak, dan nomor telepon merupakan rancangan field awal, bukan daftar final yang ditentukan backlog.
3. Status awal yang diusulkan adalah `registration_status = pending_verification` dan `program_status = pending_activation`; label final perlu disepakati.
4. Proses verifikasi/approval dan pihak yang berwenang mengubah status belum dirinci dalam acceptance criteria PB-07.
5. Satu akun perwakilan dapat terkait dengan berapa perusahaan perlu ditentukan.
