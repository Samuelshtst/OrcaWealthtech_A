# PB-13 : Undangan pengelolaan peserta karyawan — Wireframe ASCII (Rute: /peserta)

## Mobile (390px)

Tab Undangan

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Undangan dan Peserta                     |
| Kelola undangan dan pantau peserta       |
| karyawan.                                |
|                                          |
|  +=========[48px]==++---------[48px]--+  |
|  | (o) Undangan    || ( ) Peserta     |  |
|  +=================++-----------------+  |
|                                          |
|  +- Ringkasan ------------------------+  |
|  | Undangan aktif: 1                  |  |
|  | Total peserta: 128                 |  |
|  +------------------------------------+  |
|  +----------------------------[48px]--+  |
|  |        [Plus] Buat Undangan        |  |
|  +------------------------------------+  |
|                                          |
| Daftar Undangan                          |
|                                          |
|  +------------------------------------+  |
|  | ORCA-****-7K2              [Aktif] |  |
|  | Berlaku sampai 30 Des 2026         |  |
|  | Penggunaan: 12 / 50                |  |
|  | [ Cabut Undangan ][48px]           |  |
|  +------------------------------------+  |
|  +------------------------------------+  |
|  | ORCA-****-3M9        [Kedaluwarsa] |  |
|  | Berlaku sampai 30 Nov 2026         |  |
|  | Penggunaan: 20 / 50                |  |
|  +------------------------------------+  |
|  +------------------------------------+  |
|  | ORCA-****-5Q1            [Dicabut] |  |
|  | Dicabut 10 Nov 2026                |  |
|  | Penggunaan: 3 / 50                 |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [Home][48px] [Users][48px] [User][48px]  |
+------------------------------------------+
```

Formulir Buat Undangan

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Buat Undangan                            |
| Atur masa berlaku dan batas penggunaan.  |
|                                          |
| Masa Berlaku *                           |
|  +----------------------------[48px]--+  |
|  | 30 hari                        [v] |  |
|  +------------------------------------+  |
|                                          |
| Batas Penggunaan *                       |
|  +----------------------------[48px]--+  |
|  | 50 penggunaan                      |  |
|  +------------------------------------+  |
|                                          |
|  +------------------------------------+  |
|  | [i] Kode undangan hanya tampil     |  |
|  | sekali setelah dibuat.             |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |           Buat Undangan            |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |               Batal                |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [Home][48px] [Users][48px] [User][48px]  |
+------------------------------------------+
```

Tab Peserta

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Undangan dan Peserta                     |
| Kelola undangan dan pantau peserta       |
| karyawan.                                |
|                                          |
|  +---------[48px]--++=========[48px]==+  |
|  | ( ) Undangan    || (o) Peserta     |  |
|  +-----------------++=================+  |
|                                          |
|  +- Ringkasan ------------------------+  |
|  | Undangan aktif: 1                  |  |
|  | Total peserta: 128                 |  |
|  +------------------------------------+  |
|                                          |
|  +- Daftar Peserta -------------------+  |
|  | Budi Santoso                       |  |
|  | Operasional                [Aktif] |  |
|  |                                    |  |
|  | Rina Pratama                       |  |
|  | Keuangan     [Menunggu Verifikasi] |  |
|  |                                    |  |
|  | Agus Salim                         |  |
|  | Operasional                [Aktif] |  |
|  +------------------------------------+  |
|                                          |
|  +------------------------------------+  |
|  | [ShieldCheck] Saldo dan portofolio |  |
|  | karyawan tidak ditampilkan.        |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [Home][48px] [Users][48px] [User][48px]  |
+------------------------------------------+
```

## Desktop (1200px)

Tab Undangan + Formulir Buat Undangan

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Undangan dan Peserta                                                   |
| WEALTHTECH             | Kelola undangan dan pantau peserta karyawan.                           |
| ( B2B2C )              |                                                                        |
|                        |  +========================[48px]==++------------------------[48px]--+  |
| +------------[48px]--+ |  | (o) Undangan                   || ( ) Peserta                    |  |
| | [Home] Dashboard   | |  +================================++--------------------------------+  |
| +--------------------+ |                                                                        |
| +------------[48px]--+ |   Daftar Undangan                        +- Buat Undangan ----------+  |
| | [Org] Organisasi   | |                                          | Masa Berlaku *           |  |
| +--------------------+ |  +--------------------------------------+| +--------------[48px]--+ |  |
| +============[48px]==+ |  | ORCA-****-7K2                [Aktif] || | 30 hari          [v] | |  |
| | [Users] Peserta    | |  | Berlaku sampai 30 Des 2026           || +----------------------+ |  |
| +====================+ |  | Penggunaan: 12 / 50                  || Batas Penggunaan *       |  |
| +------------[48px]--+ |  | [ Cabut Undangan ][48px]             || +--------------[48px]--+ |  |
| | [User] Profil Saya | |  +--------------------------------------+| | 50 penggunaan        | |  |
| +--------------------+ |  +--------------------------------------+| +----------------------+ |  |
|                        |  | ORCA-****-3M9          [Kedaluwarsa] ||                          |  |
|                        |  | Berlaku sampai 30 Nov 2026           || +----------------------+ |  |
|                        |  | Penggunaan: 20 / 50                  || | [i] Kode hanya tampil| |  |
|                        |  +--------------------------------------+| | sekali saja.         | |  |
|                        |  +--------------------------------------+| +----------------------+ |  |
|                        |  | ORCA-****-5Q1              [Dicabut] ||                          |  |
|                        |  | Dicabut 10 Nov 2026                  || +--------------[48px]--+ |  |
| (SW) Sarah Wijaya      |  | Penggunaan: 3 / 50                   || |    Buat Undangan     | |  |
| Admin Perusahaan       |  +--------------------------------------+| +----------------------+ |  |
|                        |                                          +--------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

Tab Peserta

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Undangan dan Peserta                                                   |
| WEALTHTECH             | Kelola undangan dan pantau peserta karyawan.                           |
| ( B2B2C )              |                                                                        |
|                        |  +------------------------[48px]--++========================[48px]==+  |
| +------------[48px]--+ |  | ( ) Undangan                   || (o) Peserta                    |  |
| | [Home] Dashboard   | |  +--------------------------------++================================+  |
| +--------------------+ |                                                                        |
| +------------[48px]--+ |  +- Ringkasan ------------------------------------------------------+  |
| | [Org] Organisasi   | |  | Undangan aktif: 1                                                |  |
| +--------------------+ |  | Total peserta: 128                                               |  |
| +============[48px]==+ |  +------------------------------------------------------------------+  |
| | [Users] Peserta    | |                                                                        |
| +====================+ |  +- Daftar Peserta -------------------------------------------------+  |
| +------------[48px]--+ |  | Nama                    Divisi            Status                 |  |
| | [User] Profil Saya | |  | ---------------------------------------------------------------- |  |
| +--------------------+ |  | Budi Santoso            Operasional       [Aktif]                |  |
|                        |  | Rina Pratama            Keuangan          [Menunggu Verifikasi]  |  |
|                        |  | Agus Salim              Operasional       [Aktif]                |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
| (SW) Sarah Wijaya      |  +------------------------------------------------------------------+  |
| Admin Perusahaan       |  | [ShieldCheck] Saldo dan portofolio karyawan tidak ditampilkan.   |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

## State & Validasi SA

- [Default]: Tab Undangan (daftar undangan + ringkasan) -> "Kelola undangan dan pantau peserta karyawan."
- [Focus/Active]: Tab, tombol, dan kolom aktif (border #48CFCB 2px) -> "Buat Undangan"
- [Loading muat]: Daftar undangan & peserta (skeleton #E2E8F0) -> "Memuat undangan dan peserta..."
- [Loading buat]: Tombol Buat Undangan (disabled + spinner) -> "Membuat Undangan..."
- [Empty undangan]: Daftar Undangan + tombol [Buat Undangan] -> "Belum ada undangan. Buat undangan pertama untuk mengundang karyawan."
- [Empty peserta]: Daftar Peserta -> "Belum ada peserta. Peserta akan tampil setelah karyawan bergabung melalui undangan."
- [Sukses buat]: Dialog kode undangan + banner sukses #10B981 + tombol [Salin Kode] -> "Undangan berhasil dibuat. Salin kode sekarang; kode tidak akan ditampilkan lagi."
- [Konfirmasi cabut]: Modal [Tetap Aktif] [Ya, Cabut] -> "Cabut undangan ini? Undangan tidak dapat digunakan lagi."
- [Sukses cabut]: Banner sukses + lencana [Dicabut] pada baris undangan -> "Undangan berhasil dicabut dan tidak dapat digunakan lagi."
- [Validasi kosong]: Di bawah kolom, border merah #EF4444 -> "Kolom ini wajib diisi."
- [Validasi angka]: Di bawah kolom Batas Penggunaan -> "Masukkan angka lebih dari 0."
- [AF-01]: Banner peringatan #F59E0B sebelum dialihkan ke Masuk -> "Sesi Anda telah berakhir. Silakan masuk kembali."
- [AF-02]: Layar akses ditolak (kartu error #EF4444) -> "Halaman ini hanya dapat dibuka oleh admin perusahaan aktif yang berwenang atas organisasi ini."
- [AF-03]: Banner peringatan #F59E0B + lencana [Gagal Terkirim] + tombol [Kirim Ulang] -> "Undangan sudah dibuat, tetapi pengiriman belum berhasil. Kami belum dapat memastikan undangan diterima karyawan."
- [AF-04]: Lencana [Kedaluwarsa] / [Dicabut] pada baris undangan -> "Undangan ini sudah tidak berlaku. Buat undangan baru bila diperlukan."
- [AF-05]: Lencana [Batas Tercapai] pada baris undangan -> "Batas penggunaan tercapai. Undangan tidak dapat digunakan lagi."
- [AF-06]: Baris peserta dengan status keanggotaan berlaku -> "Karyawan ini sudah menjadi peserta. Status keanggotaan: Aktif."
- [EF-01]: Banner error + tombol [Coba Lagi] -> "Proses belum berhasil karena gangguan layanan. Silakan coba lagi."
- [EF-02]: Layar akses ditolak lintas organisasi (kartu error #EF4444) -> "Anda tidak memiliki akses ke undangan dan peserta organisasi ini."
- [EF-03]: Baris peserta dengan nilai "-" + banner peringatan -> "Sebagian data peserta sementara tidak tersedia."