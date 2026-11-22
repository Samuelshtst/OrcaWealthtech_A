# PB-05: Pemilihan dan Validasi Jenis Akun — Wireframe ASCII (Rute: /daftar/jenis-akun)

## Mobile (390px)

```
+------------------------------------------+
| [Logo] orca WEALTHTECH         ( B2B2C ) |
+------------------------------------------+
|                                          |
| Pilih Jenis Akun Anda                    |
| Pilih jenis akun yang sesuai agar Anda   |
| mendapat hak akses yang tepat.           |
|                                          |
|  +============================[48px]==+  |
|  | (o) [Briefcase] Karyawan           |  |
|  | Untuk karyawan perusahaan mitra    |  |
|  | program investasi potong gaji.     |  |
|  | Syarat: identitas perusahaan atau  |  |
|  | kode undangan dari HR.             |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  | ( ) [Building2] Perusahaan         |  |
|  | Untuk perwakilan perusahaan (HR)   |  |
|  | yang mendaftarkan badan usaha.     |  |
|  | Syarat: data badan usaha dan       |  |
|  | kontak perwakilan resmi.           |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  | ( ) [UserCheck] Customer Individu  |  |
|  | Untuk pekerja mandiri yang         |  |
|  | berinvestasi pribadi tanpa kantor. |  |
|  | Syarat: tanpa kode perusahaan.     |  |
|  +------------------------------------+  |
|                                          |
|  +- Ringkasan Pilihan ----------------+  |
|  | Jenis akun: Karyawan               |  |
|  | Syarat awal: identitas perusahaan  |  |
|  | atau kode undangan.                |  |
|  | [i] Memilih jenis akun belum       |  |
|  | membuat akun Anda.                 |  |
|  +------------------------------------+  |
|                                          |
|  [         Lanjutkan  [48px]          ]  |
|                                          |
+------------------------------------------+
```

## Desktop (1200px)

```
+--------------------------------------+---------------------------------------------------------+
|                                      |                                                         |
| [Logo] orca WEALTHTECH ( B2B2C )     |   +-------------------------------------------------+   |
|                                      |   | Pilih Jenis Akun Anda                           |   |
| Satu platform untuk karyawan,        |   | Pilih jenis akun yang sesuai agar Anda          |   |
| perusahaan, dan investor             |   | mendapat hak akses yang tepat.                  |   |
| individu.                            |   |                                                 |   |
|                                      |   |  +===================================[48px]==+  |   |
|                                      |   |  | (o) [Briefcase] Karyawan                  |  |   |
|                                      |   |  | Untuk karyawan perusahaan mitra           |  |   |
|                                      |   |  | program investasi potong gaji.            |  |   |
|   +------------------------------+   |   |  | Syarat: identitas perusahaan atau         |  |   |
|   |                              |   |   |  | kode undangan dari HR.                    |  |   |
|   |    [Ilustrasi isometrik]     |   |   |  +-------------------------------------------+  |   |
|   |   pertumbuhan finansial &    |   |   |                                                 |   |
|   |     kolaborasi korporat      |   |   |  +-----------------------------------[48px]--+  |   |
|   |                              |   |   |  | ( ) [Building2] Perusahaan                |  |   |
|   +------------------------------+   |   |  | Untuk perwakilan perusahaan (HR)          |  |   |
|                                      |   |  | yang mendaftarkan badan usaha.            |  |   |
|                                      |   |  | Syarat: data badan usaha dan              |  |   |
|                                      |   |  | kontak perwakilan resmi.                  |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   |  +-----------------------------------[48px]--+  |   |
|                                      |   |  | ( ) [UserCheck] Customer Individu         |  |   |
|                                      |   |  | Untuk pekerja mandiri yang                |  |   |
|                                      |   |  | berinvestasi pribadi tanpa kantor.        |  |   |
|                                      |   |  | Syarat: tanpa kode perusahaan.            |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   |  +- Ringkasan Pilihan -----------------------+  |   |
|                                      |   |  | Jenis akun: Karyawan                      |  |   |
|                                      |   |  | Syarat awal: identitas perusahaan         |  |   |
|                                      |   |  | atau kode undangan.                       |  |   |
|                                      |   |  | [i] Memilih jenis akun belum              |  |   |
|                                      |   |  | membuat akun Anda.                        |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
| [ShieldCheck] Data Anda aman.        |   |  [             Lanjutkan  [48px]             ]  |   |
|                                      |   |                                                 |   |
|                                      |   +-------------------------------------------------+   |
|                                      |                                                         |
+--------------------------------------+---------------------------------------------------------+
```

## State & Validasi SA

- [Default]: Daftar kartu + Ringkasan (belum ada pilihan) -> "Belum ada jenis akun dipilih. Pilih salah satu untuk melihat ringkasannya."
- [Focus/Active]: Kartu terpilih (border #48CFCB 2px) + Ringkasan -> "Jenis akun: Karyawan. Syarat awal: identitas perusahaan atau kode undangan."
- [Loading]: Tombol Lanjutkan (disabled + spinner) & skeleton kartu -> "Memproses..."
- [Empty]: Kotak Ringkasan Pilihan sebelum memilih -> "Belum ada jenis akun dipilih."
- [AF-01]: Deskripsi & syarat di tiap kartu -> "Baca deskripsi dan syarat tiap jenis akun, lalu pilih yang sesuai dengan Anda."
- [AF-02]: Ringkasan setelah mengganti kartu -> "Jenis akun: Perusahaan. Syarat awal: data badan usaha dan kontak perwakilan resmi."
- [EF-01]: Di bawah kartu, border merah #EF4444 + ikon AlertCircle -> "Pilih salah satu jenis akun untuk melanjutkan."
- [EF-02]: Banner error di atas kartu -> "Pilihan jenis akun tidak valid. Silakan pilih ulang salah satu dari tiga jenis akun."
- [EF-03]: Menggantikan daftar kartu + tombol [Coba Lagi] -> "Informasi jenis akun belum dapat dimuat. Periksa koneksi Anda, lalu coba lagi."
- [Rute employee]: Lanjutkan -> PB-06 -> "Mengarahkan Anda ke pendaftaran karyawan..."
- [Rute company_admin]: Lanjutkan -> PB-07 -> "Mengarahkan Anda ke pendaftaran perusahaan..."
- [Rute individual]: Lanjutkan -> PB-08 -> "Mengarahkan Anda ke pendaftaran customer individu. Kode perusahaan tidak diperlukan."