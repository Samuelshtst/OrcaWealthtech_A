# PB-10: Dashboard Karyawan — Wireframe ASCII (Rute: /dashboard/karyawan)

## Mobile (390px)

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Dashboard                                |
| Halo, Budi. Pantau aktivitas finansial   |
| Anda.                                    |
|                                          |
|  +- Status Keanggotaan ---------------+  |
|  | Perusahaan                         |  |
|  | PT Contoh Sejahtera                |  |
|  |                                    |  |
|  | Keanggotaan: [Aktif]               |  |
|  | Program: [Aktif]                   |  |
|  +------------------------------------+  |
|                                          |
|  +- Ringkasan Kontribusi -------------+  |
|  | Total Kontribusi                   |  |
|  | Rp 3.000.000                       |  |
|  |                                    |  |
|  | Terakhir: Rp 500.000               |  |
|  | [Clock] Diperbarui 23 Nov 2026     |  |
|  | 09.00 WIB                          |  |
|  +------------------------------------+  |
|                                          |
| Pintasan                                 |
|                                          |
|  +----------------------------[48px]--+  |
|  | [User] Profil Saya             [>] |  |
|  +------------------------------------+  |
|  +----------------------------[48px]--+  |
|  | [Receipt] Riwayat Transaksi    [>] |  |
|  +------------------------------------+  |
|  +----------------------------[48px]--+  |
|  | [PieChart] Portofolio          [>] |  |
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
| [Logo] orca            | Dashboard                                                              |
| WEALTHTECH             | Halo, Budi. Pantau aktivitas finansial Anda.                           |
| ( B2B2C )              |                                                                        |
|                        |  +- Status Keanggotaan -----------++- Ringkasan Kontribusi ---------+  |
| +============[48px]==+ |  | Perusahaan                     || Total Kontribusi               |  |
| | [Home] Dashboard   | |  | PT Contoh Sejahtera            || Rp 3.000.000                   |  |
| +====================+ |  |                                ||                                |  |
| +------------[48px]--+ |  | Keanggotaan: [Aktif]           || Terakhir: Rp 500.000           |  |
| | [User] Profil Saya | |  | Program: [Aktif]               || [Clock] Diperbarui 23 Nov 2026 |  |
| +--------------------+ |  +--------------------------------+| 09.00 WIB                      |  |
|                        |                                    +--------------------------------+  |
|                        |                                                                        |
|                        | Pintasan                                                               |
|                        |                                                                        |
|                        |  +------------[48px]--++-------------[48px]--++-------------[48px]--+  |
| (BS) Budi Santoso      |  | [User]             || [Receipt]           || [PieChart]          |  |
| Karyawan               |  | Profil Saya        || Riwayat Transaksi   || Portofolio          |  |
|                        |  +--------------------++---------------------++---------------------+  |
|                        |                                                                        |
+------------------------+------------------------------------------------------------------------+
```

## State & Validasi SA

- [Default]: Dashboard (keanggotaan aktif + data kontribusi) -> "Halo, Budi. Pantau aktivitas finansial Anda."
- [Focus/Active]: Kartu pintasan terpilih (border #48CFCB 2px) -> "Profil Saya"
- [Loading]: Seluruh kartu (skeleton #E2E8F0) -> "Memuat dashboard Anda..."
- [Empty / AF-02]: Kartu Ringkasan Kontribusi + tombol [Lihat Langkah Awal] -> "Belum ada kontribusi investasi. Mulai dengan langkah awal yang tersedia."
- [AF-01]: Kartu Status Keanggotaan (lencana #F59E0B) + tombol [Selesaikan Penghubungan] -> "Akun Anda belum terhubung ke perusahaan. Status: Menunggu Verifikasi."
- [AF-03]: Banner info di atas Ringkasan Kontribusi -> "Data kontribusi belum diperbarui. Menampilkan data terakhir yang valid per 22 Nov 2026, 09.00 WIB."
- [AF-04]: Kartu yang gagal dimuat + tombol [Muat Ulang] -> "Data ini sementara tidak tersedia. Bagian lain tetap dapat Anda gunakan."
- [Pintasan ditolak]: Banner error saat membuka pintasan -> "Anda belum memiliki akses ke fitur ini."
- [EF-01]: Banner peringatan #F59E0B sebelum dialihkan ke Masuk -> "Sesi Anda telah berakhir. Silakan masuk kembali."
- [EF-02]: Layar akses ditolak (peran bukan Karyawan) -> "Halaman ini khusus untuk akun Karyawan. Anda akan diarahkan ke dashboard sesuai peran Anda."
- [EF-03]: Layar akses ditolak (kartu error #EF4444) -> "Anda tidak memiliki akses ke data ini. Anda hanya dapat melihat dashboard milik Anda sendiri."
- [EF-04]: Kartu error menggantikan konten + tombol [Coba Lagi] -> "Dashboard belum dapat dimuat karena gangguan layanan. Silakan coba lagi."