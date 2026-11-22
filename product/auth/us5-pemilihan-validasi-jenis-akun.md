# US5: Pemilihan dan Validasi Jenis Akun

## Informasi Fitur
- **Produk:** Orca Wealthtech
- **ID Product Backlog:** PB-05
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Data/Database:** Tidak perlu
- **Aktor:** Calon pengguna — calon Karyawan, Perwakilan Perusahaan, atau Customer Individu

## User Story
Sebagai calon pengguna, saya ingin memilih jenis akun Karyawan, Perusahaan, atau Customer Individu dan melihat penjelasan tiap jenis akun, agar saya mendaftar pada tipe akun yang benar dan memperoleh hak akses yang tepat.

## Kriteria Penerimaan (Acceptance Criteria)

1. **Menampilkan pilihan jenis akun**
   - Given calon pengguna berada pada tahap pemilihan jenis akun,
   - When halaman pemilihan ditampilkan,
   - Then sistem menyediakan pilihan Karyawan, Perusahaan, dan Customer Individu.

2. **Menampilkan penjelasan dan persyaratan dasar**
   - Given calon pengguna melihat pilihan jenis akun,
   - When membaca setiap pilihan,
   - Then setiap jenis akun memiliki deskripsi dan persyaratan dasar yang relevan.

3. **Memilih jenis akun Karyawan**
   - Given calon pengguna memilih Karyawan,
   - When mengonfirmasi dan melanjutkan,
   - Then sistem meneruskan pengguna ke proses PB-06 Pendaftaran dan Verifikasi Karyawan, yang meminta identitas perusahaan atau kode undangan sesuai ketentuan PB-06.

4. **Memilih jenis akun Perusahaan**
   - Given calon pengguna memilih Perusahaan,
   - When mengonfirmasi dan melanjutkan,
   - Then sistem meneruskan pengguna ke proses PB-07 Pendaftaran Perusahaan untuk mengisi data organisasi dan kontak perwakilan.

5. **Memilih jenis akun Customer Individu**
   - Given calon pengguna memilih Customer Individu,
   - When mengonfirmasi dan melanjutkan,
   - Then sistem meneruskan pengguna ke proses PB-08 Pendaftaran Customer Individu dan tidak mewajibkan kode perusahaan.

6. **Pilihan belum ditentukan**
   - Given calon pengguna belum memilih jenis akun,
   - When menekan tombol Lanjutkan,
   - Then sistem tidak meneruskan proses dan meminta pengguna memilih salah satu jenis akun.

7. **Pilihan tidak valid**
   - Given sistem menerima nilai jenis akun yang kosong, tidak dikenal, atau tidak termasuk pilihan yang tersedia,
   - When pilihan divalidasi,
   - Then sistem menolak nilai tersebut dan meminta pengguna memilih ulang.

8. **Mengganti pilihan**
   - Given calon pengguna telah memilih jenis akun tetapi belum melanjutkan,
   - When memilih jenis akun yang berbeda,
   - Then ringkasan dan persyaratan diperbarui sesuai pilihan terbaru.

9. **Gangguan saat memuat informasi**
   - Given informasi pilihan jenis akun gagal dimuat,
   - When calon pengguna membuka tahap pemilihan,
   - Then sistem menampilkan pesan gangguan dan opsi untuk mencoba kembali.

## Batasan Fitur

**Termasuk:**
- Menampilkan tiga pilihan jenis akun.
- Menampilkan deskripsi dan persyaratan dasar tiap jenis akun.
- Menerima dan memvalidasi pilihan pengguna.
- Menampilkan ringkasan pilihan.
- Meneruskan pengguna ke PB-06, PB-07, atau PB-08 sesuai pilihan.

**Tidak termasuk:**
- Membuat akun dan menyimpan data pendaftaran (PB-04 dan proses pendaftaran terkait).
- Verifikasi karyawan dan kode undangan (PB-06).
- Pendaftaran organisasi secara lengkap (PB-07).
- Pendaftaran customer individu secara lengkap (PB-08).
- Login dan pengelolaan sesi (PB-02).
- Pengelolaan profil dan hak akses setelah akun dibuat.

## Aturan dan Catatan Implementasi
- Pilihan yang tersedia hanya `employee`, `company_admin`, dan `individual`, konsisten dengan PB-02 dan PB-04.
- Pilihan PB-05 bersifat sementara selama alur pendaftaran dan diteruskan ke proses berikutnya.
- PB-05 tidak membuat tabel atau menyimpan data persisten khusus. Data akun dan pendaftaran disimpan oleh fitur pendaftaran terkait.
- Deskripsi dan persyaratan dasar harus konsisten dengan PB-06, PB-07, dan PB-08.
- Jangan menyimpulkan bahwa pilihan jenis akun saja berarti akun telah dibuat atau diverifikasi.

## Handoff ke Tim
- **System Analyst:** memastikan definisi jenis akun, deskripsi, persyaratan awal, serta pemetaan ke PB-06/PB-07/PB-08.
- **UI/UX Designer:** merancang pilihan jenis akun, deskripsi, penanda pilihan aktif, ringkasan pilihan, dan pesan validasi.
- **Developer/Vibe Coder:** membangun tampilan pilihan, validasi nilai, mempertahankan pilihan selama perpindahan tahap, dan navigasi ke proses yang tepat.
- **QA:** menguji pilihan kosong/tidak valid, penggantian pilihan, pemuatan informasi, serta navigasi untuk ketiga jenis akun.

## Referensi
- Product Backlog Orca Wealthtech — PB-05 Pemilihan dan Validasi Jenis Akun.
- Product Backlog Orca Wealthtech — PB-06 Pendaftaran dan Verifikasi Karyawan.
- Product Backlog Orca Wealthtech — PB-07 Pendaftaran Perusahaan.
- Product Backlog Orca Wealthtech — PB-08 Pendaftaran Customer Individu.
- Panduan Proyek Scrum — Materi User Story dan Acceptance Criteria.
