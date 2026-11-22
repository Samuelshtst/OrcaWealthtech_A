# US3: Logout

## Informasi Fitur
- **Produk:** Orca Wealthtech
- **ID Product Backlog:** PB-03
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Tidak perlu (menggunakan infrastruktur sesi PB-02 Login)
- **Aktor:** Pengguna yang sedang login — Karyawan (`employee`), Admin Perusahaan (`company_admin`), atau Customer Individu (`individual`)

## User Story
Sebagai pengguna Orca Wealthtech yang sedang login (karyawan, admin perusahaan, atau customer individu), saya ingin logout dari akun saya, agar sesi akses saya diakhiri dengan aman dan akun saya tidak dapat diakses kembali dari sesi tersebut.

## Kriteria Penerimaan
1. **Logout berhasil**
   - Given pengguna memiliki sesi autentikasi yang masih aktif,
   - When pengguna memilih menu/tombol Logout dan sistem berhasil memproses permintaan,
   - Then server mencabut atau menandai sesi aktif sebagai tidak berlaku, cookie/token sesi dihapus sesuai mekanisme PB-02, dan pengguna diarahkan ke halaman Login atau halaman publik.

2. **Sesi tidak dapat digunakan kembali**
   - Given pengguna telah berhasil Logout,
   - When pengguna mencoba membuka halaman privat menggunakan sesi yang telah dicabut,
   - Then sistem menolak akses dan mengarahkan pengguna ke halaman Login.

3. **Berlaku untuk seluruh jenis akun**
   - Given pengguna dari salah satu jenis akun sedang login,
   - When pengguna melakukan Logout,
   - Then proses Logout mengakhiri sesi aktif tanpa membedakan peran Karyawan, Admin Perusahaan, atau Customer Individu.

4. **Logout dengan sesi kedaluwarsa/tidak valid**
   - Given sesi pengguna telah kedaluwarsa atau tidak valid,
   - When pengguna memilih Logout atau membuka proses Logout,
   - Then sistem membersihkan kredensial sesi lokal/cookie yang masih tersisa dan mengarahkan pengguna ke halaman Login atau halaman publik tanpa menampilkan data privat.

5. **Kegagalan layanan**
   - Given layanan Logout atau autentikasi sedang mengalami gangguan,
   - When pengguna mengirim permintaan Logout,
   - Then sistem menampilkan pesan bahwa Logout belum dapat dikonfirmasi dan menyediakan opsi mencoba kembali; sistem tidak menampilkan status berhasil sebelum proses pengakhiran sesi dikonfirmasi.

6. **Tidak mengganggu data akun**
   - Given pengguna berhasil Logout,
   - When sesi diakhiri,
   - Then akun, profil, dan data pengguna tetap tersimpan; hanya sesi autentikasi aktif yang diakhiri.

## Aturan dan Batasan
- Logout mengakhiri sesi autentikasi yang sedang digunakan, bukan menghapus akun atau data pengguna.
- Mekanisme sesi menggunakan infrastruktur PB-02 Login, termasuk pencatatan sesi pada `user_sessions` atau mekanisme sesi yang ditetapkan saat implementasi.
- Server harus memvalidasi sesi dan mencabut/menonaktifkan sesi aktif. Token/cookie sesi dibersihkan sesuai mekanisme keamanan PB-02.
- Setelah Logout berhasil, seluruh route/endpoint privat harus menolak sesi yang telah dicabut.
- Logout pada fitur ini berlaku untuk sesi/perangkat yang sedang digunakan; logout dari semua perangkat dan pengelolaan perangkat tidak termasuk kecuali ditambahkan ke backlog.
- Tidak dibuat tabel, field, atau migrasi database baru untuk PB-03. Perubahan status/revokasi sesi merupakan pemakaian mekanisme sesi yang sudah disediakan PB-02.
- Logout tidak menghapus akun, mengubah jenis akun, mengubah status verifikasi, atau mengubah data investasi/transaksi.

## Batasan Fitur

**Termasuk:**
- Aksi Logout dari area aplikasi yang telah login.
- Permintaan pengakhiran sesi aktif ke server.
- Revokasi/penonaktifan sesi aktif melalui infrastruktur PB-02.
- Pembersihan cookie/token sesi sesuai mekanisme autentikasi.
- Pengalihan ke halaman Login atau halaman publik.
- Penolakan akses ke halaman privat setelah Logout.

**Tidak termasuk:**
- Login dan pembuatan sesi (PB-02).
- Logout dari seluruh perangkat atau manajemen daftar perangkat.
- Penghapusan akun maupun data pengguna.
- Reset password, MFA/OTP, dan perubahan kredensial.
- Perubahan saldo, portofolio, transaksi, atau data perusahaan.

## Catatan Implementasi
- Operasi Logout sebaiknya idempotent: permintaan berulang untuk sesi yang sama tidak boleh mengaktifkan kembali sesi atau menghasilkan akses privat.
- Jangan hanya menyembunyikan tampilan dashboard di sisi browser; validasi dan revokasi sesi wajib dilakukan di sisi server.
- Jika sesi sudah tidak valid, proses pembersihan tetap harus aman dan pengguna tetap diarahkan ke area publik.

## Referensi
- Product Backlog Orca Wealthtech: PB-03 Logout.
- User Story PB-02 Login — infrastruktur autentikasi dan sesi.
- Panduan Proyek Scrum: User Story dan Acceptance Criteria (Given–When–Then).
- Panduan Vibe Coding Lanjutan: struktur dokumen fitur `us`, `uf`, dan artefak pendukung.
