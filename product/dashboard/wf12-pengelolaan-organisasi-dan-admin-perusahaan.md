# PB-12: Pengelolaan Organisasi dan Admin Perusahaan — Wireframe ASCII (Rute: /organisasi)

## Mobile (390px)

Halaman Pengaturan Organisasi

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Pengaturan Organisasi                    |
| Kelola profil organisasi dan admin       |
| perusahaan Anda.                         |
|                                          |
|  +- Profil Organisasi ----------------+  |
|  | Nama Legal Perusahaan              |  |
|  | PT Contoh Sejahtera         [Lock] |  |
|  |                                    |  |
|  | Nomor Registrasi                   |  |
|  | 1234567890123               [Lock] |  |
|  |                                    |  |
|  | Alamat Badan Usaha                 |  |
|  | Jl. Jend. Sudirman No. 10          |  |
|  |                                    |  |
|  | Email Kontak                       |  |
|  | hr@contoh.co.id                    |  |
|  |                                    |  |
|  | Nomor Telepon                      |  |
|  | 0211234567                         |  |
|  +------------------------------------+  |
|  +----------------------------[48px]--+  |
|  |        [Pencil] Ubah Profil        |  |
|  +------------------------------------+  |
|                                          |
|  +- Admin Perusahaan -----------------+  |
|  | Sarah Wijaya (Anda)                |  |
|  | sarah@contoh.co.id         [Aktif] |  |
|  |                                    |  |
|  | Rina Pratama                       |  |
|  | rina@contoh.co.id       [Menunggu] |  |
|  +------------------------------------+  |
|  +----------------------------[48px]--+  |
|  |      [UserPlus] Undang Admin       |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [Home][48px] [Org][48px] [User][48px]    |
+------------------------------------------+
```

Mode Ubah Profil

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Ubah Profil Organisasi                   |
| Ubah data yang diizinkan, lalu simpan.   |
|                                          |
| Alamat Badan Usaha *                     |
|  +----------------------------[48px]--+  |
|  | Jl. Jend. Sudirman No. 10          |  |
|  +------------------------------------+  |
|                                          |
| Email Kontak *                           |
|  +----------------------------[48px]--+  |
|  | hr@contoh.co.id                    |  |
|  +------------------------------------+  |
|                                          |
| Nomor Telepon *                          |
|  +----------------------------[48px]--+  |
|  | 0211234567                         |  |
|  +------------------------------------+  |
|                                          |
| Nama Legal Perusahaan                    |
|  +....................................+  |
|  | PT Contoh Sejahtera         [Lock] |  |
|  +....................................+  |
|                                          |
| Nomor Registrasi                         |
|  +....................................+  |
|  | 1234567890123               [Lock] |  |
|  +....................................+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |          Simpan Perubahan          |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |               Batal                |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [Home][48px] [Org][48px] [User][48px]    |
+------------------------------------------+
```

Formulir Undang Admin

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Undang Admin Perusahaan                  |
| Calon admin akan menerima undangan yang  |
| memiliki masa berlaku.                   |
|                                          |
| Nama Calon Admin *                       |
|  +----------------------------[48px]--+  |
|  | Nama lengkap                       |  |
|  +------------------------------------+  |
|                                          |
| Email Calon Admin *                      |
|  +----------------------------[48px]--+  |
|  | nama@perusahaan.co.id              |  |
|  +------------------------------------+  |
|                                          |
|  +------------------------------------+  |
|  | [Clock] Undangan memiliki masa     |  |
|  | berlaku dan dapat kedaluwarsa.     |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |           Kirim Undangan           |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |               Batal                |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [Home][48px] [Org][48px] [User][48px]    |
+------------------------------------------+
```

## Desktop (1200px)

Halaman Pengaturan Organisasi

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Pengaturan Organisasi                                                  |
| WEALTHTECH             | Kelola profil organisasi dan admin perusahaan Anda.                    |
| ( B2B2C )              |                                                                        |
|                        |  +- Profil Organisasi ----------------------------------------------+  |
| +------------[48px]--+ |  | Nama Legal Perusahaan           Nomor Registrasi                 |  |
| | [Home] Dashboard   | |  | PT Contoh Sejahtera     [Lock]  1234567890123           [Lock]   |  |
| +--------------------+ |  |                                                                  |  |
| +============[48px]==+ |  | Alamat Badan Usaha              Email Kontak                     |  |
| | [Org] Organisasi   | |  | Jl. Jend. Sudirman No. 10       hr@contoh.co.id                  |  |
| +====================+ |  |                                                                  |  |
| +------------[48px]--+ |  | Nomor Telepon                                                    |  |
| | [User] Profil Saya | |  | 0211234567                                                       |  |
| +--------------------+ |  +------------------------------------------------------------------+  |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  |                       [Pencil] Ubah Profil                       |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        |  +- Admin Perusahaan -----------------------------------------------+  |
|                        |  | Sarah Wijaya (Anda)                                              |  |
|                        |  | sarah@contoh.co.id                                       [Aktif] |  |
|                        |  |                                                                  |  |
|                        |  | Rina Pratama                                                     |  |
|                        |  | rina@contoh.co.id                                     [Menunggu] |  |
|                        |  +------------------------------------------------------------------+  |
| (SW) Sarah Wijaya      |  +----------------------------------------------------------[48px]--+  |
| Admin Perusahaan       |  |                     [UserPlus] Undang Admin                      |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

Mode Ubah Profil

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Ubah Profil Organisasi                                                 |
| WEALTHTECH             | Ubah data yang diizinkan, lalu simpan.                                 |
| ( B2B2C )              |                                                                        |
|                        | Alamat Badan Usaha *                                                   |
| +------------[48px]--+ |  +----------------------------------------------------------[48px]--+  |
| | [Home] Dashboard   | |  | Jl. Jend. Sudirman No. 10                                        |  |
| +--------------------+ |  +------------------------------------------------------------------+  |
| +============[48px]==+ |                                                                        |
| | [Org] Organisasi   | | Email Kontak *                                                         |
| +====================+ |  +----------------------------------------------------------[48px]--+  |
| +------------[48px]--+ |  | hr@contoh.co.id                                                  |  |
| | [User] Profil Saya | |  +------------------------------------------------------------------+  |
| +--------------------+ |                                                                        |
|                        | Nomor Telepon *                                                        |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  | 0211234567                                                       |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        | Nama Legal Perusahaan                                                  |
|                        |  +..................................................................+  |
|                        |  | PT Contoh Sejahtera                                       [Lock] |  |
|                        |  +..................................................................+  |
|                        |                                                                        |
|                        | Nomor Registrasi                                                       |
|                        |  +..................................................................+  |
|                        |  | 1234567890123                                             [Lock] |  |
|                        |  +..................................................................+  |
|                        |                                                                        |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  |                         Simpan Perubahan                         |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
| (SW) Sarah Wijaya      |  +----------------------------------------------------------[48px]--+  |
| Admin Perusahaan       |  |                              Batal                               |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

Formulir Undang Admin

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Undang Admin Perusahaan                                                |
| WEALTHTECH             | Calon admin akan menerima undangan yang memiliki masa berlaku.         |
| ( B2B2C )              |                                                                        |
|                        | Nama Calon Admin *                                                     |
| +------------[48px]--+ |  +----------------------------------------------------------[48px]--+  |
| | [Home] Dashboard   | |  | Nama lengkap                                                     |  |
| +--------------------+ |  +------------------------------------------------------------------+  |
| +============[48px]==+ |                                                                        |
| | [Org] Organisasi   | | Email Calon Admin *                                                    |
| +====================+ |  +----------------------------------------------------------[48px]--+  |
| +------------[48px]--+ |  | nama@perusahaan.co.id                                            |  |
| | [User] Profil Saya | |  +------------------------------------------------------------------+  |
| +--------------------+ |                                                                        |
|                        |  +------------------------------------------------------------------+  |
|                        |  | [Clock] Undangan memiliki masa                                   |  |
|                        |  | berlaku dan dapat kedaluwarsa.                                   |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  |                          Kirim Undangan                          |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
| (SW) Sarah Wijaya      |  +----------------------------------------------------------[48px]--+  |
| Admin Perusahaan       |  |                              Batal                               |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

## State & Validasi SA

- [Default]: Halaman Pengaturan Organisasi -> "Kelola profil organisasi dan admin perusahaan Anda."
- [Focus/Active]: Tombol & kolom input aktif (border #48CFCB 2px) -> "Ubah Profil"
- [Loading muat]: Kartu profil & daftar admin (skeleton #E2E8F0) -> "Memuat data organisasi..."
- [Loading simpan]: Tombol Simpan Perubahan (disabled + spinner) -> "Menyimpan..."
- [Loading kirim]: Tombol Kirim Undangan (disabled + spinner) -> "Mengirim Undangan..."
- [Empty]: Daftar Admin Perusahaan (belum ada admin lain) + tombol [Undang Admin] -> "Belum ada admin lain. Undang admin untuk membantu mengelola program."
- [Terkunci]: Field berikon [Lock] -> "Data ini tidak dapat diubah."
- [Sukses ubah profil]: Banner sukses #10B981 -> "Profil organisasi berhasil diperbarui."
- [AF-06]: Banner sukses + baris admin berstatus [Menunggu] -> "Undangan admin berhasil dibuat. Undangan memiliki masa berlaku."
- [AF-01]: Banner peringatan #F59E0B sebelum dialihkan ke Masuk -> "Sesi Anda telah berakhir. Silakan masuk kembali."
- [AF-02]: Layar akses ditolak (kartu error #EF4444) -> "Pengaturan organisasi hanya dapat dibuka oleh admin perusahaan yang aktif."
- [AF-03]: Layar akses ditolak (kartu error #EF4444) -> "Anda tidak memiliki kewenangan atas organisasi ini. Anda hanya dapat mengelola organisasi Anda sendiri."
- [AF-04 kosong]: Di bawah kolom, border merah #EF4444 -> "Kolom ini wajib diisi."
- [AF-04 format]: Di bawah kolom Email / Nomor Telepon / Email Calon Admin -> "Format belum sesuai. Contoh email: nama@perusahaan.co.id."
- [AF-05]: Banner error di atas formulir -> "Perubahan pada data ini tidak diizinkan. Data organisasi tidak berubah."
- [EF-01]: Banner error + tombol [Coba Lagi] -> "Proses belum berhasil karena gangguan layanan. Perubahan Anda belum tersimpan. Silakan coba lagi."
- [EF-02]: Banner peringatan #F59E0B + baris admin [Gagal Terkirim] + tombol [Kirim Ulang] -> "Undangan sudah dibuat, tetapi pengiriman belum berhasil. Kami belum dapat memastikan undangan diterima calon admin."
- [EF-03]: Layar undangan kedaluwarsa (kartu error #EF4444) -> "Undangan ini sudah kedaluwarsa. Minta admin perusahaan Anda membuat undangan baru."