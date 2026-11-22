# PB-08: Pendaftaran Customer Individu — Wireframe ASCII (Rute: /daftar/individu)

## Mobile (390px)

```
+------------------------------------------+
| [Logo] orca WEALTHTECH ( B2B2C )         |
+------------------------------------------+
| Buat Akun Customer Individu              |
| Daftar tanpa afiliasi perusahaan untuk   |
| mengakses layanan bagi pengguna          |
| individu.                                |
|                                          |
| Nama Lengkap *                           |
|  +----------------------------[48px]--+  |
|  | Nama sesuai identitas              |  |
|  +------------------------------------+  |
|                                          |
| Email *                                  |
|  +----------------------------[48px]--+  |
|  | nama@email.com                     |  |
|  +------------------------------------+  |
|                                          |
| Nomor Kontak *                           |
|  +----------------------------[48px]--+  |
|  | Contoh: 081234567890               |  |
|  +------------------------------------+  |
|                                          |
| Kata Sandi *                             |
|  +----------------------------[48px]--+  |
|  | Minimal 8 karakter     [Eye][48px] |  |
|  +------------------------------------+  |
| Kekuatan sandi: [-----]                  |
|                                          |
|  +------------------------------------+  |
|  | [Ticket] Kode perusahaan tidak     |  |
|  | diperlukan untuk akun ini.         |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  | [ ] Saya menyetujui Ketentuan      |  |
|  | Layanan dan Kebijakan Privasi,     |  |
|  | serta memahami batasan layanan     |  |
|  | Customer Individu.                 |  |
|  +------------------------------------+  |
|                                          |
|  +------------------------------------+  |
|  | [i] Beberapa layanan hanya tersedia|  |
|  | lewat perusahaan mitra atau partner|  |
|  | berizin.                           |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |             Buat Akun              |  |
|  +------------------------------------+  |
|                                          |
|  +----------------------------[48px]--+  |
|  |             < Kembali              |  |
|  +------------------------------------+  |
|                                          |
+------------------------------------------+
```

## Desktop (1200px)

```
+--------------------------------------+---------------------------------------------------------+
|                                      |                                                         |
| [Logo] orca WEALTHTECH ( B2B2C )     |   +-------------------------------------------------+   |
|                                      |   | Buat Akun Customer Individu                     |   |
| Mulai berinvestasi secara            |   | Daftar tanpa afiliasi perusahaan untuk          |   |
| mandiri, tanpa afiliasi              |   | mengakses layanan bagi pengguna individu.       |   |
| perusahaan.                          |   |                                                 |   |
|                                      |   | Nama Lengkap *                                  |   |
|                                      |   |  +-----------------------------------[48px]--+  |   |
|                                      |   |  | Nama sesuai identitas                     |  |   |
|   +------------------------------+   |   |  +-------------------------------------------+  |   |
|   |                              |   |   |                                                 |   |
|   |    [Ilustrasi isometrik]     |   |   | Email *                                         |   |
|   |    pertumbuhan finansial     |   |   |  +-----------------------------------[48px]--+  |   |
|   |                              |   |   |  | nama@email.com                            |  |   |
|   +------------------------------+   |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   | Nomor Kontak *                                  |   |
|                                      |   |  +-----------------------------------[48px]--+  |   |
|                                      |   |  | Contoh: 081234567890                      |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   | Kata Sandi *                                    |   |
|                                      |   |  +-----------------------------------[48px]--+  |   |
|                                      |   |  | Minimal 8 karakter            [Eye][48px] |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   | Kekuatan sandi: [-----]                         |   |
|                                      |   |                                                 |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |  | [Ticket] Kode perusahaan tidak            |  |   |
|                                      |   |  | diperlukan untuk akun ini.                |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   |  +-----------------------------------[48px]--+  |   |
|                                      |   |  | [ ] Saya menyetujui Ketentuan             |  |   |
|                                      |   |  | Layanan dan Kebijakan Privasi, serta      |  |   |
|                                      |   |  | memahami batasan layanan Customer         |  |   |
|                                      |   |  | Individu.                                 |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |  | [i] Beberapa layanan hanya tersedia       |  |   |
|                                      |   |  | lewat perusahaan mitra atau partner       |  |   |
|                                      |   |  | berizin.                                  |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   |  +-----------------------------------[48px]--+  |   |
|                                      |   |  |                 Buat Akun                 |  |   |
|                                      |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   |  +-----------------------------------[48px]--+  |   |
|                                      |   |  |                 < Kembali                 |  |   |
| [ShieldCheck] Data Anda aman.        |   |  +-------------------------------------------+  |   |
|                                      |   |                                                 |   |
|                                      |   +-------------------------------------------------+   |
|                                      |                                                         |
+--------------------------------------+---------------------------------------------------------+
```

## State & Validasi SA

- [Default]: Formulir (kolom kosong) -> "Buat akun Orca Anda tanpa afiliasi perusahaan."
- [Focus/Active]: Kolom input aktif (border #48CFCB 2px) -> "Nama Lengkap"
- [Loading]: Tombol Buat Akun (disabled + spinner) -> "Membuat Akun..."
- [Empty]: Seluruh kolom bertanda * belum terisi -> "Lengkapi seluruh kolom bertanda * untuk membuat akun."
- [AF-01]: Kotak info di atas persetujuan -> "Kode perusahaan tidak diperlukan untuk akun Customer Individu."
- [AF-02]: Modal konfirmasi saat menekan Kembali [Tetap di Sini] [Ya, Keluar] -> "Keluar dari pendaftaran? Data yang sudah Anda isi belum disimpan dan akan hilang."
- [EF-01 kosong]: Di bawah kolom terkait, border merah #EF4444 -> "Kolom ini wajib diisi."
- [EF-01 format]: Di bawah kolom Email / Nomor Kontak / Kata Sandi -> "Format belum sesuai. Contoh email: nama@email.com. Kata sandi minimal 8 karakter."
- [EF-02]: Di bawah kolom Email + banner error + tautan [Masuk] -> "Email ini sudah terdaftar. Masuk ke akun Anda atau gunakan email lain."
- [EF-03]: Di bawah kotak persetujuan, border merah #EF4444 -> "Centang persetujuan Ketentuan Layanan dan Kebijakan Privasi untuk melanjutkan."
- [EF-04]: Layar batasan akses (kartu peringatan #F59E0B) -> "Layanan ini hanya tersedia melalui perusahaan mitra atau partner berizin dan belum dapat diakses oleh akun Customer Individu."
- [EF-05]: Banner error + tombol [Coba Lagi] -> "Layanan sedang mengalami gangguan. Akun Anda belum dibuat. Silakan coba lagi."
- [Sukses AC-02]: Layar konfirmasi + banner sukses #10B981 -> "Akun Customer Individu Anda berhasil dibuat. Masuk untuk melihat layanan yang tersedia bagi Anda."