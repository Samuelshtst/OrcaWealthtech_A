# PB-09: Profil dan pengaturan akun — Wireframe ASCII (Rute: /profil)

## Mobile (390px)

Mode Lihat

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Profil Saya                              |
| Data akun Anda ditampilkan sesuai peran. |
|                                          |
|  +------------------------------------+  |
|  | (BS) Budi Santoso                  |  |
|  | [Karyawan] [Aktif]                 |  |
|  +------------------------------------+  |
|                                          |
|  +- Informasi Akun -------------------+  |
|  | Nama Lengkap                       |  |
|  | Budi Santoso                       |  |
|  |                                    |  |
|  | Email                              |  |
|  | budi@contoh.co.id           [Lock] |  |
|  |                                    |  |
|  | Nomor Kontak                       |  |
|  | 081234567890                       |  |
|  |                                    |  |
|  | Jenis Akun                         |  |
|  | Karyawan                    [Lock] |  |
|  |                                    |  |
|  | Perusahaan                         |  |
|  | PT Contoh Sejahtera         [Lock] |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |        [Pencil] Edit Profil        |  |
|  +------------------------------------+  |
|                                          |
|  +------------------------------------+  |
|  | [i] Anda hanya dapat melihat dan   |  |
|  | mengubah profil Anda sendiri.      |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [ Profil ][48px]                         |
+------------------------------------------+
```

Mode Edit

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Edit Profil                              |
| Ubah data yang diizinkan, lalu simpan.   |
|                                          |
| Nama Lengkap *                           |
|  +----------------------------[48px]--+  |
|  | Budi Santoso                       |  |
|  +------------------------------------+  |
|                                          |
| Nomor Kontak *                           |
|  +----------------------------[48px]--+  |
|  | 081234567890                       |  |
|  +------------------------------------+  |
|                                          |
| Email *  (perlu verifikasi)              |
|  +----------------------------[48px]--+  |
|  | budi@contoh.co.id                  |  |
|  +------------------------------------+  |
| Perubahan email tidak langsung berlaku   |
| sebelum diverifikasi.                    |
|                                          |
| Jenis Akun                               |
|  +....................................+  |
|  | Karyawan                    [Lock] |  |
|  +....................................+  |
|                                          |
| Perusahaan                               |
|  +....................................+  |
|  | PT Contoh Sejahtera         [Lock] |  |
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
| [ Profil ][48px]                         |
+------------------------------------------+
```

## Desktop (1200px)

Mode Lihat

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Profil Saya                                                            |
| WEALTHTECH             | Data akun Anda ditampilkan sesuai peran.                               |
| ( B2B2C )              |                                                                        |
|                        |  +------------------------------------------------------------------+  |
| +============[48px]==+ |  | (BS) Budi Santoso                                                |  |
| | [User] Profil Saya | |  | [Karyawan] [Aktif]                                               |  |
| +====================+ |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        |  +- Informasi Akun -------------------------------------------------+  |
|                        |  | Nama Lengkap                    Email                            |  |
|                        |  | Budi Santoso                    budi@contoh.co.id       [Lock]   |  |
|                        |  |                                                                  |  |
|                        |  | Nomor Kontak                    Jenis Akun                       |  |
|                        |  | 081234567890                    Karyawan                [Lock]   |  |
|                        |  |                                                                  |  |
|                        |  | Perusahaan                                                       |  |
|                        |  | PT Contoh Sejahtera                                       [Lock] |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  |                       [Pencil] Edit Profil                       |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        |  +------------------------------------------------------------------+  |
| (BS) Budi Santoso      |  | [i] Anda hanya dapat melihat dan                                 |  |
| Karyawan               |  | mengubah profil Anda sendiri.                                    |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

Mode Edit

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Edit Profil                                                            |
| WEALTHTECH             | Ubah data yang diizinkan, lalu simpan.                                 |
| ( B2B2C )              |                                                                        |
|                        | Nama Lengkap *                                                         |
| +============[48px]==+ |  +----------------------------------------------------------[48px]--+  |
| | [User] Profil Saya | |  | Budi Santoso                                                     |  |
| +====================+ |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        | Nomor Kontak *                                                         |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  | 081234567890                                                     |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        | Email *  (perlu verifikasi)                                            |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  | budi@contoh.co.id                                                |  |
|                        |  +------------------------------------------------------------------+  |
|                        | Perubahan email tidak langsung berlaku sebelum diverifikasi.           |
|                        |                                                                        |
|                        | Jenis Akun                                                             |
|                        |  +..................................................................+  |
|                        |  | Karyawan                                                  [Lock] |  |
|                        |  +..................................................................+  |
|                        |                                                                        |
|                        | Perusahaan                                                             |
|                        |  +..................................................................+  |
|                        |  | PT Contoh Sejahtera                                       [Lock] |  |
|                        |  +..................................................................+  |
|                        |                                                                        |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  |                         Simpan Perubahan                         |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
| (BS) Budi Santoso      |  +----------------------------------------------------------[48px]--+  |
| Karyawan               |  |                              Batal                               |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

## State & Validasi SA

- [Default]: Halaman profil (mode lihat) -> "Profil Saya"
- [Focus/Active]: Kolom input mode edit (border #48CFCB 2px) -> "Nama Lengkap"
- [Loading muat]: Kartu profil (skeleton #E2E8F0) -> "Memuat profil Anda..."
- [Loading simpan]: Tombol Simpan Perubahan (disabled + spinner) -> "Menyimpan..."
- [Empty]: Field opsional yang belum diisi -> "Belum diisi. Lengkapi lewat Edit Profil."
- [Terkunci]: Field berikon [Lock] -> "Data ini tidak dapat diubah."
- [AF-01]: Kotak info di bawah tombol Edit Profil -> "Anda hanya dapat melihat dan mengubah profil Anda sendiri."
- [AF-02]: Banner sukses #10B981 di atas profil -> "Profil berhasil diperbarui."
- [AF-03]: Banner info + lencana Menunggu Verifikasi #F59E0B pada field -> "Perubahan Anda menunggu verifikasi. Data profil aktif belum berubah sampai verifikasi berhasil."
- [EF-01]: Banner peringatan #F59E0B sebelum dialihkan ke Masuk -> "Sesi Anda telah berakhir. Silakan masuk kembali."
- [EF-02]: Kartu error menggantikan konten + tombol [Muat Ulang] -> "Profil belum dapat dimuat. Periksa koneksi Anda, lalu coba lagi."
- [EF-03 kosong]: Di bawah kolom, border merah #EF4444 -> "Kolom ini wajib diisi."
- [EF-03 format]: Di bawah kolom Nomor Kontak / Email -> "Format belum sesuai. Contoh nomor: 081234567890."
- [EF-04]: Layar akses ditolak (kartu error #EF4444) + tombol [Kembali ke Profil Saya] -> "Anda tidak memiliki akses ke profil ini. Anda hanya dapat melihat profil milik Anda sendiri."
- [EF-05]: Banner error + tombol [Coba Lagi] -> "Perubahan belum tersimpan karena gangguan layanan. Silakan coba lagi."