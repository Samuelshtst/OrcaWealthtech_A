# User Flow — PB-07 Pendaftaran Perusahaan

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-07 — Pendaftaran Perusahaan
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Perwakilan perusahaan/calon admin perusahaan

## 2. Tujuan
Memungkinkan perwakilan perusahaan mendaftarkan organisasi dan data kontak perusahaan agar perusahaan dapat mengajukan penggunaan Orca untuk program kesejahteraan finansial karyawan.

## 3. Precondition
1. Calon pengguna telah memilih jenis akun Perusahaan pada PB-05.
2. Calon pengguna telah menyelesaikan atau melanjutkan data akun dasar pada PB-04.
3. Pengguna merupakan perwakilan yang berwenang mengajukan pendaftaran.
4. Sistem dapat mengakses database untuk memeriksa duplikasi dan menyimpan data.
5. Formulir menampilkan field badan usaha dan kontak wajib sesuai ketentuan produk.

## 4. Main Flow
1. Perwakilan perusahaan membuka tahap Pendaftaran Perusahaan setelah memilih jenis akun Perusahaan pada PB-05.
2. Sistem menampilkan formulir data organisasi/badan usaha dan data kontak perwakilan.
3. Perwakilan membaca petunjuk pengisian.
4. Perwakilan mengisi seluruh field wajib yang tersedia.
5. Perwakilan meninjau data yang telah diisi.
6. Perwakilan mengirim formulir pendaftaran.
7. Sistem memvalidasi kelengkapan dan format data badan usaha serta kontak.
8. Server memeriksa apakah email perusahaan telah digunakan pada pendaftaran perusahaan lain.
9. Jika email belum digunakan, server menyimpan data perusahaan ke master `companies` dan menghubungkannya dengan akun perwakilan melalui `registered_by_user_id`.
10. Sistem menyimpan status pendaftaran sebagai `pending_verification` dan status program sebagai `pending_activation` (label status final perlu disepakati).
11. Sistem menampilkan konfirmasi bahwa permintaan telah tersimpan dan sedang menunggu verifikasi/aktivasi.
12. Sistem menampilkan langkah selanjutnya atau informasi bahwa perusahaan akan dihubungi setelah peninjauan.
13. Alur PB-07 selesai.

## 5. Alternative Flow
### AF-01 — Pengguna memperbaiki data sebelum mengirim
1. Perwakilan mengisi sebagian atau seluruh formulir.
2. Perwakilan meninjau data.
3. Jika ada data yang belum tepat, pengguna memperbarui field terkait.
4. Pengguna mengirim formulir setelah data benar.

## 6. Error Flow
### EF-01 — Field wajib kosong atau format tidak valid
1. Perwakilan mengirim formulir dengan field wajib kosong atau format salah.
2. Sistem menolak pengiriman.
3. Sistem menandai field yang perlu diperbaiki dan menampilkan pesan yang jelas.
4. Perwakilan memperbaiki data dan mengirim ulang.

### EF-02 — Email perusahaan sudah digunakan
1. Perwakilan mengirim formulir.
2. Server menemukan email perusahaan telah digunakan pada data perusahaan lain.
3. Sistem menolak pendaftaran duplikat.
4. Sistem menampilkan pesan bahwa email perusahaan telah digunakan dan memberi arahan untuk memeriksa email atau menghubungi pihak berwenang.

### EF-03 — Gangguan jaringan atau database
1. Perwakilan mengirim formulir.
2. Sistem gagal memeriksa duplikasi atau menyimpan data karena layanan/database tidak tersedia.
3. Sistem menampilkan pesan gangguan dan opsi mencoba kembali.
4. Sistem tidak menampilkan konfirmasi berhasil jika data belum tersimpan.

### EF-04 — Pengguna membatalkan pengisian
1. Perwakilan memilih kembali atau keluar sebelum mengirim formulir.
2. Sistem meminta konfirmasi jika ada perubahan yang belum disimpan.
3. Jika pengguna mengonfirmasi keluar, proses dihentikan tanpa membuat permintaan pendaftaran.
4. Jika pengguna membatalkan keputusan keluar, formulir tetap ditampilkan.

## 7. Diagram User Flow
Simbol mengikuti panduan: oval untuk awal/akhir, persegi untuk proses, dan belah ketupat untuk keputusan. PB-07 menyimpan permintaan pendaftaran dengan status menunggu; verifikasi/aktivasi dan pengelolaan admin lanjutan berada pada fitur terkait.

```mermaid
flowchart TD
    A([Mulai]) --> B[Perwakilan memilih jenis akun Perusahaan pada PB-05]
    B --> C[Melanjutkan data akun dasar dari PB-04]
    C --> D[Sistem menampilkan formulir badan usaha dan kontak]
    D --> E[Perwakilan mengisi field wajib]
    E --> F[Perwakilan meninjau dan mengirim formulir]
    F --> G{Data lengkap dan format valid?}
    G -- Tidak --> H[Tandai field dan tampilkan pesan validasi]
    H --> E
    G -- Ya --> I[Server memeriksa email perusahaan di database]
    I --> J{Email sudah digunakan?}
    J -- Ya --> K[Tolak duplikasi dan tampilkan pesan]
    K --> D
    J -- Tidak --> L[Simpan data perusahaan ke master companies]
    L --> M{Penyimpanan berhasil?}
    M -- Tidak --> N[Tampilkan gangguan dan opsi coba lagi]
    N --> F
    M -- Ya --> O[Simpan status menunggu verifikasi dan aktivasi]
    O --> P[Tampilkan konfirmasi dan langkah selanjutnya]
    P --> Q([Selesai: permintaan tersimpan])
    D -. Pengguna membatalkan .-> R{Konfirmasi keluar?}
    R -- Tidak --> D
    R -- Ya --> S([Selesai: pendaftaran dibatalkan])
```

## 8. Acceptance Criteria
1. Sistem menampilkan formulir data badan usaha dan kontak setelah pengguna memilih jenis akun Perusahaan.
2. Sistem memvalidasi kelengkapan dan format data badan usaha serta kontak.
3. Sistem memeriksa email perusahaan untuk mencegah duplikasi.
4. Sistem menolak pendaftaran jika email perusahaan telah digunakan.
5. Sistem menyimpan data perusahaan dan mengaitkannya dengan akun perwakilan jika data valid.
6. Permintaan yang tersimpan memiliki status menunggu verifikasi/aktivasi, bukan langsung aktif.
7. Sistem menampilkan konfirmasi dan langkah selanjutnya setelah penyimpanan berhasil.
8. Gangguan jaringan/database tidak menghasilkan konfirmasi berhasil palsu.

## 9. Batasan Scope PB-07
**Termasuk:** formulir pendaftaran perusahaan; penerimaan data badan usaha dan kontak perwakilan; validasi field wajib dan format; pemeriksaan email perusahaan duplikat; penyimpanan permintaan pendaftaran; status menunggu verifikasi/aktivasi; konfirmasi dan langkah selanjutnya.

**Tidak termasuk:** pemilihan jenis akun (PB-05); pembuatan akun dan autentikasi (PB-04/PB-02); verifikasi karyawan (PB-06); pengelolaan organisasi dan penetapan admin setelah pendaftaran (PB-12); undangan karyawan (PB-13); koneksi HRIS/Payroll (PB-14); aktivasi payroll atau pemrosesan uang nyata.

## 10. Handoff ke Role Tim
- **System Analyst:** menetapkan field badan usaha/kontak wajib, definisi email perusahaan unik, status awal, dan proses/pihak verifikasi/aktivasi.
- **UI/UX Designer:** merancang formulir, petunjuk field, indikator wajib, validasi, kondisi email duplikat, loading state, dan layar konfirmasi.
- **Developer/Vibe Coder:** membangun validasi sisi server, pemeriksaan email duplikat, penyimpanan data perusahaan, status permintaan, dan penanganan kegagalan tanpa konfirmasi palsu.
- **QA:** menguji field kosong, format salah, data valid, email duplikat, submit berulang, pembatalan, gangguan jaringan/database, dan status konfirmasi.

## 11. Asumsi dan Hal yang Perlu Dikonfirmasi
1. PB-04 menyediakan akun dasar calon perwakilan; PB-07 menyimpan data organisasi dan kontak serta mengaitkan perusahaan dengan akun tersebut.
2. Email perusahaan yang diperiksa duplikasinya adalah email kontak perusahaan pada formulir; apakah harus sama dengan email akun PB-04 perlu dipastikan.
3. Product Backlog tidak merinci field badan usaha/kontak satu per satu. Nama legal, identifier/nomor registrasi, alamat, nama kontak, email kontak, dan nomor telepon adalah contoh field awal, bukan daftar final.
4. Status awal yang diusulkan: `registration_status = pending_verification` dan `program_status = pending_activation`; istilah final perlu disepakati.
5. `companies` adalah master perusahaan yang digunakan PB-06 dan PB-12. PB-07 membuat record awal, bukan master perusahaan kedua.
6. PB-07 tidak menetapkan admin tambahan atau mengelola admin organisasi; hal tersebut berada pada PB-12.
7. Verifikasi/approval lanjutan tidak diasumsikan selesai pada PB-07 hanya karena formulir berhasil dikirim.

## 12. Referensi
- Product Backlog Orca Wealthtech — PB-07 Pendaftaran Perusahaan.
- PB-04 Register — akun bersama `users`.
- PB-06 Pendaftaran dan Verifikasi Karyawan — penggunaan master `companies`.
- PB-12 Pengelolaan Organisasi dan Admin Perusahaan.
- `orca_wealthtech_database.xlsx` — PB-07: Database = perlu.
- Panduan Proyek Scrum — materi User Flow dan Database.
