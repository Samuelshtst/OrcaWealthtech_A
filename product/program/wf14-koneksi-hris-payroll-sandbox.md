# PB-14: koneksi-hris-payroll-sandbox— Wireframe ASCII (Rute: /integrasi)

## Mobile (390px)

Daftar Koneksi

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Integrasi HRIS/Payroll                   |
| Uji koneksi HRIS/payroll di lingkungan   |
| sandbox.                                 |
|                                          |
|  +------------------------------------+  |
|  | [i] Mode Sandbox: tidak ada        |  |
|  | pemotongan gaji atau transaksi     |  |
|  | uang nyata.                        |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |      [Plus] Tambah Integrasi       |  |
|  +------------------------------------+  |
|                                          |
| Daftar Koneksi                           |
|                                          |
|  +------------------------------------+  |
|  | HRIS Contoh Sandbox                |  |
|  | Penyedia: VendorHR                 |  |
|  | Environment:             [Sandbox] |  |
|  | Status:                [Terhubung] |  |
|  | Uji terakhir: 23 Nov 09.00         |  |
|  | Sinkron terakhir: 23 Nov 09.15     |  |
|  | [Uji Ulang][48px]                  |  |
|  | [Sinkronisasi Uji][48px]           |  |
|  | [Detail][48px]                     |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [Home][48px] [Plug][48px] [User][48px]   |
+------------------------------------------+
```

Formulir Tambah Integrasi

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Tambah Integrasi                         |
| Isi konfigurasi sandbox dari vendor      |
| Anda.                                    |
|                                          |
| Nama Integrasi *                         |
|  +----------------------------[48px]--+  |
|  | HRIS Contoh Sandbox                |  |
|  +------------------------------------+  |
|                                          |
| Penyedia HRIS/Payroll *                  |
|  +----------------------------[48px]--+  |
|  | VendorHR                       [v] |  |
|  +------------------------------------+  |
|                                          |
| Endpoint Sandbox *                       |
|  +----------------------------[48px]--+  |
|  | https://sandbox.vendor.co.id/api   |  |
|  +------------------------------------+  |
|                                          |
| Metode Autentikasi *                     |
|  +----------------------------[48px]--+  |
|  | API Key                        [v] |  |
|  +------------------------------------+  |
|                                          |
| Kredensial Sandbox *                     |
|  +----------------------------[48px]--+  |
|  | ************                 [Eye] |  |
|  +------------------------------------+  |
|                                          |
| Environment                              |
|  +....................................+  |
|  | Sandbox                     [Lock] |  |
|  +....................................+  |
|                                          |
|  +------------------------------------+  |
|  | [Lock] Kredensial disimpan aman dan|  |
|  | tidak ditampilkan kembali.         |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |       Simpan dan Uji Koneksi       |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |               Batal                |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [Home][48px] [Plug][48px] [User][48px]   |
+------------------------------------------+
```

Detail dan Riwayat

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Detail Integrasi                         |
|                                          |
|  +- Status Koneksi -------------------+  |
|  | HRIS Contoh Sandbox                |  |
|  | Status:                [Terhubung] |  |
|  | Environment:             [Sandbox] |  |
|  | Uji terakhir: 23 Nov 09.00         |  |
|  | Sinkron terakhir: 23 Nov 09.15     |  |
|  +------------------------------------+  |
|  +----------------------------[48px]--+  |
|  |        [Refresh] Uji Ulang         |  |
|  +------------------------------------+  |
|  +----------------------------[48px]--+  |
|  |      [Sync] Sinkronisasi Uji       |  |
|  +------------------------------------+  |
|                                          |
|  +- Riwayat --------------------------+  |
|  | Sinkronisasi Uji        [Berhasil] |  |
|  | 23 Nov 09.15                       |  |
|  | 120 diterima, 0 ditolak            |  |
|  |                                    |  |
|  | Uji Koneksi                [Gagal] |  |
|  | 22 Nov 14.02                       |  |
|  | Kode: ERR-AUTH                     |  |
|  +------------------------------------+  |
|                                          |
|  +------------------------------------+  |
|  | [Lock] Kredensial tersimpan aman   |  |
|  | dan tidak ditampilkan.             |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
| [Home][48px] [Plug][48px] [User][48px]   |
+------------------------------------------+
```

## Desktop (1200px)

Daftar Koneksi + Detail dan Riwayat

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Integrasi HRIS/Payroll                                                 |
| WEALTHTECH             | Uji koneksi HRIS/payroll di lingkungan sandbox.                        |
| ( B2B2C )              |                                                                        |
|                        |  +------------------------------------------------------------------+  |
| +------------[48px]--+ |  | [i] Mode Sandbox: tidak ada pemotongan gaji atau transaksi uang  |  |
| | [Home] Dashboard   | |  | nyata.                                                           |  |
| +--------------------+ |  +------------------------------------------------------------------+  |
| +------------[48px]--+ |                                                                        |
| | [Org] Organisasi   | |   Daftar Koneksi               +- Detail Koneksi -------------------+  |
| +--------------------+ |                                | HRIS Contoh Sandbox                |  |
| +------------[48px]--+ |  +----------------------------+| Status:                [Terhubung] |  |
| | [Users] Peserta    | |  | HRIS Contoh Sandbox        || Uji terakhir: 23 Nov 09.00         |  |
| +--------------------+ |  | Status:        [Terhubung] || Sinkron terakhir: 23 Nov 09.15     |  |
| +============[48px]==+ |  | Env:             [Sandbox] || [Uji Ulang][48px]                  |  |
| | [Plug] Integrasi   | |  | [Detail][48px]             || [Sinkronisasi Uji][48px]           |  |
| +====================+ |  +----------------------------++------------------------------------+  |
| +------------[48px]--+ |  +--------------------[48px]--++- Riwayat --------------------------+  |
| | [User] Profil Saya | |  |  [Plus] Tambah Integrasi   || Sinkronisasi Uji        [Berhasil] |  |
| +--------------------+ |  +----------------------------+| 23 Nov 09.15                       |  |
|                        |                                | 120 diterima, 0 ditolak            |  |
|                        |                                |                                    |  |
|                        |                                | Uji Koneksi                [Gagal] |  |
|                        |                                | 22 Nov 14.02                       |  |
|                        |                                | Kode: ERR-AUTH                     |  |
|                        |                                +------------------------------------+  |
|                        |                                +------------------------------------+  |
| (SW) Sarah Wijaya      |                                | [Lock] Kredensial tersimpan aman   |  |
| Admin Perusahaan       |                                | dan tidak ditampilkan.             |  |
|                        |                                +------------------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

Formulir Tambah Integrasi

```
+------------------------+------------------------------------------------------------------------+
|                        |                                                                        |
| [Logo] orca            | Tambah Integrasi                                                       |
| WEALTHTECH             | Isi konfigurasi sandbox dari vendor Anda.                              |
| ( B2B2C )              |                                                                        |
|                        | Nama Integrasi *                                                       |
| +------------[48px]--+ |  +----------------------------------------------------------[48px]--+  |
| | [Home] Dashboard   | |  | HRIS Contoh Sandbox                                              |  |
| +--------------------+ |  +------------------------------------------------------------------+  |
| +------------[48px]--+ |                                                                        |
| | [Org] Organisasi   | | Penyedia HRIS/Payroll *                                                |
| +--------------------+ |  +----------------------------------------------------------[48px]--+  |
| +------------[48px]--+ |  | VendorHR                                                     [v] |  |
| | [Users] Peserta    | |  +------------------------------------------------------------------+  |
| +--------------------+ |                                                                        |
| +============[48px]==+ | Endpoint Sandbox *                                                     |
| | [Plug] Integrasi   | |  +----------------------------------------------------------[48px]--+  |
| +====================+ |  | https://sandbox.vendor.co.id/api                                 |  |
| +------------[48px]--+ |  +------------------------------------------------------------------+  |
| | [User] Profil Saya | |                                                                        |
| +--------------------+ | Metode Autentikasi *                                                   |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  | API Key                                                      [v] |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        | Kredensial Sandbox *                                                   |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  | ************                                               [Eye] |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        | Environment                                                            |
|                        |  +..................................................................+  |
|                        |  | Sandbox                                                   [Lock] |  |
|                        |  +..................................................................+  |
|                        |                                                                        |
|                        |  +------------------------------------------------------------------+  |
|                        |  | [Lock] Kredensial disimpan aman dan tidak ditampilkan kembali.   |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
|                        |  +----------------------------------------------------------[48px]--+  |
|                        |  |                      Simpan dan Uji Koneksi                      |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
| (SW) Sarah Wijaya      |  +----------------------------------------------------------[48px]--+  |
| Admin Perusahaan       |  |                              Batal                               |  |
|                        |  +------------------------------------------------------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

## State & Validasi SA

- \[Default\]: Daftar koneksi + banner Mode Sandbox -> "Mode Sandbox: tidak ada pemotongan gaji atau transaksi uang nyata."
- \[Focus/Active\]: Tombol & kolom aktif (border #48CFCB 2px) -> "Nama Integrasi"
- \[Loading muat\]: Daftar koneksi (skeleton #E2E8F0) -> "Memuat integrasi..."
- \[Loading uji\]: Tombol Simpan dan Uji Koneksi (disabled + spinner) -> "Menguji Koneksi..."
- \[Loading sinkron\]: Tombol Sinkronisasi Uji (disabled + spinner) -> "Menjalankan Sinkronisasi..."
- \[Empty\]: Daftar koneksi + tombol \[Tambah Integrasi\] -> "Belum ada integrasi. Tambahkan koneksi sandbox pertama untuk mulai menguji."
- \[Sukses uji\]: Banner sukses #10B981 + lencana \[Terhubung\] -> "Koneksi sandbox berhasil diuji dan tersimpan. Status: Terhubung."
- \[Sukses sinkron\]: Banner sukses + baris riwayat \[Berhasil\] -> "Sinkronisasi uji selesai. 120 record diterima, 0 ditolak. Diperbarui 23 Nov 2026, 09.15 WIB."
- \[AF-01\]: Banner peringatan #F59E0B sebelum dialihkan ke Masuk -> "Sesi Anda telah berakhir. Silakan masuk kembali."
- \[AF-02\]: Layar akses ditolak (kartu error #EF4444) -> "Anda tidak memiliki kewenangan untuk mengelola integrasi perusahaan ini."
- \[AF-03\]: Banner peringatan #F59E0B + tombol Tambah Integrasi nonaktif -> "Perusahaan Anda belum disetujui untuk uji integrasi. Persetujuan diperlukan sebelum koneksi dapat dibuat."
- \[AF-04 kosong\]: Di bawah kolom, border merah #EF4444 -> "Kolom ini wajib diisi."
- \[AF-04 format\]: Di bawah kolom Endpoint Sandbox -> "Format alamat belum sesuai. Gunakan alamat https://."
- \[AF-05\]: Banner error di atas formulir -> "Hanya endpoint dan kredensial sandbox yang diizinkan. Koneksi produksi ditolak."
- \[AF-06\]: Banner error + lencana \[Gagal\] pada riwayat -> "Uji koneksi gagal. Periksa endpoint dan kredensial sandbox Anda, lalu coba lagi."
- \[AF-07\]: Banner error di atas formulir -> "Kredensial belum dapat disimpan dengan aman. Konfigurasi belum aktif. Silakan coba lagi."
- \[AF-08\]: Banner error + lencana \[Gagal\] pada riwayat + tombol \[Coba Lagi\] -> "Sinkronisasi gagal atau melebihi batas waktu. Silakan coba lagi."
- \[AF-09\]: Lencana \[Terputus\] + banner peringatan #F59E0B -> "Koneksi terputus. Hasil payroll dan instruksi investasi tidak dianggap berhasil."
- \[AF-10\]: Banner error + lencana \[Ditolak\] pada riwayat -> "Data yang diterima bukan data uji dan ditolak. Data tidak diteruskan ke proses payroll atau investasi."
- \[EF-01\]: Banner error + tombol \[Coba Lagi\] -> "Proses belum berhasil karena gangguan layanan. Silakan coba lagi."
- \[EF-02\]: Layar akses ditolak lintas perusahaan (kartu error #EF4444) -> "Anda tidak memiliki akses ke integrasi perusahaan ini."