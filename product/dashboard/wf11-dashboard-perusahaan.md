# PB-11: Dashboard Perusahaan — Wireframe ASCII (Rute: /dashboard/perusahaan)

## Mobile (390px)

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Dashboard Perusahaan                     |
| Ringkasan partisipasi karyawan secara    |
| agregat.                                 |
|                                          |
|  +- Status Program -------------------+  |
|  | Perusahaan: PT Contoh Sejahtera    |  |
|  | Program: [Aktif]                   |  |
|  | [Clock] Diperbarui 23 Nov 2026     |  |
|  | 09.00 WIB                          |  |
|  +------------------------------------+  |
|  +----------------------------[48px]--+  |
|  |        [Refresh] Muat Ulang        |  |
|  +------------------------------------+  |
|                                          |
|  +- Peserta Aktif --------------------+  |
|  | 128 karyawan                       |  |
|  | Jumlah agregat                     |  |
|  +------------------------------------+  |
|                                          |
|  +- Menunggu Verifikasi --------------+  |
|  | 12 karyawan                        |  |
|  | Jumlah agregat                     |  |
|  +------------------------------------+  |
|                                          |
|  +- Partisipasi per Divisi -----------+  |
|  | Operasional  56 [#######---]       |  |
|  | Keuangan     24 [####------]       |  |
|  | Lainnya*      9 [##--------]       |  |
|  |                                    |  |
|  | * Kelompok kecil digabung demi     |  |
|  | privasi karyawan.                  |  |
|  | [Lock] Rincian individu tersembunyi|  |
|  +------------------------------------+  |
|                                          |
|  +------------------------------------+  |
|  | [ShieldCheck] Hanya data agregat.  |  |
|  | Saldo dan portofolio karyawan      |  |
|  | tidak ditampilkan.                 |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [ Dashboard ][48px]  [ Profil ][48px]    |
+------------------------------------------+
```

## Desktop (1200px)

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Dashboard Perusahaan                                                   |
| WEALTHTECH             | Ringkasan partisipasi karyawan secara agregat.                         |
| ( B2B2C )              |                                                                        |
|                        |  +- Status Program -------------------------------------------------+  |
| +============[48px]==+ |  | Perusahaan: PT Contoh Sejahtera                                  |  |
| | [Home] Dashboard   | |  | Program: [Aktif]                                                 |  |
| +====================+ |  | [Clock] Diperbarui 23 Nov 2026                                   |  |
| +------------[48px]--+ |  | 09.00 WIB                                                        |  |
| | [User] Profil Saya | |  +------------------------------------------------------------------+  |
| +--------------------+ |  +----------------------------------------------------------[48px]--+  |
|                        |  |                       [Refresh] Muat Ulang                       |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        |  +- Peserta Aktif ----------------++- Menunggu Verifikasi ----------+  |
|                        |  | 128 karyawan                   || 12 karyawan                    |  |
|                        |  | Jumlah agregat                 || Jumlah agregat                 |  |
|                        |  +--------------------------------++--------------------------------+  |
|                        |                                                                        |
|                        |  +- Partisipasi per Divisi -----------------------------------------+  |
|                        |  | Operasional  56 [#######---]                                     |  |
|                        |  | Keuangan     24 [####------]                                     |  |
|                        |  | Lainnya*      9 [##--------]                                     |  |
|                        |  |                                                                  |  |
|                        |  | * Kelompok kecil digabung demi privasi karyawan.                 |  |
|                        |  | [Lock] Rincian individu tersembunyi                              |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        |  +------------------------------------------------------------------+  |
| (SW) Sarah Wijaya      |  | [ShieldCheck] Hanya data agregat. Saldo dan portofolio karyawan  |  |
| Admin Perusahaan       |  | tidak ditampilkan.                                               |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

## State & Validasi SA

- [Default]: Dashboard (program aktif + metrik agregat) -> "Ringkasan partisipasi karyawan secara agregat."
- [Focus/Active]: Tombol Muat Ulang & item menu (border #48CFCB 2px) -> "Muat Ulang"
- [Loading]: Seluruh kartu (skeleton #E2E8F0) -> "Memuat dashboard perusahaan..."
- [Empty / AF-04]: Kartu metrik Peserta Aktif -> "Data program belum tersedia. Angka partisipasi akan tampil setelah data tersedia."
- [AF-03]: Kartu Partisipasi per Divisi (ikon [Lock]) -> "Kelompok kecil digabung demi menjaga privasi karyawan."
- [AF-01]: Banner peringatan #F59E0B sebelum dialihkan ke Masuk -> "Sesi Anda telah berakhir. Silakan masuk kembali."
- [AF-02]: Layar akses ditolak (kartu error #EF4444) -> "Akun Anda belum terverifikasi atau tidak berwenang atas organisasi ini, sehingga dashboard tidak dapat dibuka."
- [EF-01]: Kartu yang gagal dimuat + tombol [Muat Ulang] -> "Data ini sementara tidak tersedia. Bagian lain tetap dapat Anda gunakan."
- [EF-02]: Banner error saat meminta saldo/portofolio individu -> "Informasi saldo dan portofolio karyawan tidak dapat diakses dari dashboard perusahaan."
- [EF-03]: Layar akses ditolak lintas organisasi (kartu error #EF4444) -> "Anda tidak memiliki akses ke data organisasi ini. Anda hanya dapat melihat data organisasi Anda sendiri."