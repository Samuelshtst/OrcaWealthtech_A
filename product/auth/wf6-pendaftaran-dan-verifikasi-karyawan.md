# PB-06: Pendaftaran dan Verifikasi Karyawan — Wireframe ASCII (Rute: /daftar/karyawan)

## Mobile (390px)

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Hubungkan Akun ke Perusahaan             |
| Masukkan identitas perusahaan atau kode  |
| undangan dari HR Anda.                   |
|                                          |
|  +=========[48px]==++---------[48px]--+  |
|  | (o) Identitas   || ( ) Kode        |  |
|  | Perusahaan      || Undangan        |  |
|  +=================++-----------------+  |
|                                          |
| Identitas Perusahaan *                   |
|  +----------------------------[48px]--+  |
|  | Contoh: ID perusahaan dari HR      |  |
|  +------------------------------------+  |
| Masukkan sesuai informasi dari HR Anda.  |
|                                          |
|  +------------------------------------+  |
|  | [i] Akun Anda terhubung setelah    |  |
|  | verifikasi berhasil.               |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |           Hubungkan Akun           |  |
|  +------------------------------------+  |
|                                          |
| < Ubah Jenis Akun  [48px]                |
|                                          |
|  + Status Keanggotaan ................+  |
|  | Perusahaan: -                      |  |
|  | Status: -                          |  |
|  +....................................+  |
|                                          |
+------------------------------------------+
```

## Desktop (1200px)

```
+--------------------------------------+---------------------------------------------------------+
|                                      |                                                         |
| [Logo] orca WEALTHTECH ( B2B2C )     |   +-------------------------------------------------+   |
|                                      |   | Hubungkan Akun ke Perusahaan                    |   |
| Hubungkan akun Anda ke               |   | Masukkan identitas perusahaan atau kode         |   |
| program benefit perusahaan.          |   | undangan dari HR Anda.                          |   |
|                                      |   |                                                 |   |
|                                      |   |  +============[48px]==++-------------[48px]--+  |   |
|                                      |   |  | (o) Identitas      || ( ) Kode            |  |   |
|   +------------------------------+   |   |  | Perusahaan         || Undangan            |  |   |
|   |                              |   |   |  +====================++---------------------+  |   |
|   |    [Ilustrasi isometrik]     |   |   |                                                 |   |
|   |     kolaborasi korporat      |   |   | Identitas Perusahaan *                          |   |
|   |                              |   |   |  +-----------------------------------[48px]--+  |   |
|   +------------------------------+   |   |  | Contoh: ID perusahaan dari HR             |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   | Masukkan sesuai informasi dari HR Anda.         |   |
|                                      |   |                                                 |   |
|                                      |   |  +-------------------------------------------+  |   |
        |                                      |   |  | [i] Akun Anda terhubung setelah           |  |   |
        |                                      |   |  | verifikasi berhasil.                      |  |   |
        |                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   |  +-----------------------------------[48px]--+  |   |
|                                      |   |  |               Hubungkan Akun              |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   | < Ubah Jenis Akun  [48px]                       |   |
|                                      |   |                                                 |   |
|                                      |   |  + Status Keanggotaan .......................+  |   |
|                                      |   |  | Perusahaan: -                             |  |   |
|                                      |   |  | Status: -                                 |  |   |
| [ShieldCheck] Data Anda aman.        |   |  +...........................................+  |   |
|                                      |   |                                                 |   |
|                                      |   +-------------------------------------------------+   |
|                                      |                                                         |
+--------------------------------------+---------------------------------------------------------+
```

## State & Validasi SA

- [Default]: Formulir (tab Identitas Perusahaan aktif) -> "Masukkan identitas perusahaan atau kode undangan dari HR Anda."
- [Focus/Active]: Tab & kolom input (border #48CFCB 2px) -> "Identitas Perusahaan"
- [Loading]: Tombol Hubungkan Akun (disabled + spinner) -> "Memverifikasi..."
- [Empty]: Kotak Status Keanggotaan -> "Belum ada perusahaan terhubung. Masukkan identitas atau kode undangan untuk memulai."
- [AF-01]: Tab Identitas Perusahaan + kolom input -> "Masukkan identitas perusahaan sesuai informasi dari HR Anda."
- [AF-02]: Tab Kode Undangan + kolom input -> "Masukkan kode undangan yang Anda terima dari HR."
- [EF-01]: Di bawah kolom, border merah #EF4444 -> "Kolom ini wajib diisi. Periksa kembali format penulisan Anda."
- [EF-02]: Banner error di atas formulir -> "Identitas perusahaan atau kode undangan tidak ditemukan. Periksa kembali, lalu coba lagi."
- [EF-03]: Banner error di atas formulir -> "Undangan sudah kedaluwarsa, dicabut, atau mencapai batas penggunaan. Hubungi perusahaan Anda untuk memperoleh undangan yang valid."
- [EF-04]: Banner peringatan #F59E0B + Status "Belum Tersedia" -> "Program perusahaan Anda belum aktif, sehingga keanggotaan belum dapat dibuat."
- [EF-05 perusahaan sama]: Kotak Status Keanggotaan -> "Akun Anda sudah terhubung dengan perusahaan ini. Status keanggotaan: Aktif."
- [EF-05 perusahaan lain]: Banner error di atas formulir -> "Akun Anda sudah terhubung dengan perusahaan lain, sehingga permintaan ini tidak dapat diproses."
- [EF-06]: Banner error + tombol [Coba Lagi] -> "Layanan sedang mengalami gangguan. Data Anda belum tersimpan. Silakan coba lagi."
- [Sukses AC-09]: Banner sukses #10B981 + Kotak Status Keanggotaan -> "Akun Anda berhasil terhubung ke perusahaan. Status keanggotaan: Aktif."