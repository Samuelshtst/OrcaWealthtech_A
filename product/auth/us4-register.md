# US4: Register

## Informasi Fitur
- **Produk:** Orca Wealthtech
- **ID Product Backlog:** PB-04
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Calon pengguna — Karyawan (`employee`), Perwakilan Perusahaan/Admin Perusahaan (`company_admin`), dan Customer Individu (`individual`)

## User Story
Sebagai calon pengguna Orca Wealthtech (karyawan, perwakilan perusahaan, atau customer individu), saya ingin membuat akun dengan memilih jenis akun dan mengisi data pendaftaran yang sesuai dengan peran saya, agar saya dapat memulai proses penggunaan layanan Orca sesuai jenis akun dan hak akses saya.

## Kriteria Penerimaan
1. **Pilihan jenis akun**
   - Given calon pengguna membuka halaman Register,
   - When sistem menampilkan pilihan jenis akun,
   - Then tersedia pilihan Karyawan, Perusahaan, dan Customer Individu.

2. **Formulir sesuai jenis akun**
   - Given calon pengguna memilih salah satu jenis akun,
   - When sistem menampilkan formulir,
   - Then field umum akun dan field pendaftaran yang relevan dengan jenis akun tersebut ditampilkan.

3. **Validasi data akun**
   - Given calon pengguna mengisi email dan password,
   - When formulir divalidasi,
   - Then email harus memiliki format valid dan belum digunakan, sedangkan password harus memenuhi kebijakan keamanan yang ditetapkan.

4. **Validasi data khusus peran**
   - Given calon pengguna mengisi data tambahan,
   - When formulir dikirim,
   - Then sistem memvalidasi field wajib sesuai jenis akun yang dipilih dan tidak mencampur data dari jenis akun lain.

5. **Persetujuan wajib**
   - Given formulir memerlukan persetujuan syarat penggunaan dan pemberitahuan privasi,
   - When calon pengguna mengirim pendaftaran,
   - Then sistem hanya memproses pendaftaran jika persetujuan wajib diberikan dan catatan persetujuannya dapat ditelusuri.

6. **Pendaftaran berhasil disimpan**
   - Given seluruh data valid, email belum terdaftar, dan persetujuan wajib telah diberikan,
   - When calon pengguna mengirim formulir dan penyimpanan database berhasil,
   - Then sistem membuat record akun serta data pendaftaran terkait dengan status awal yang sesuai.

7. **Email sudah terdaftar**
   - Given email telah digunakan oleh akun lain,
   - When calon pengguna mengirim formulir,
   - Then sistem menolak pembuatan akun duplikat dan menampilkan instruksi yang sesuai tanpa membocorkan data akun.

8. **Konfirmasi pendaftaran**
   - Given data pendaftaran berhasil disimpan,
   - When proses selesai,
   - Then sistem menampilkan konfirmasi dan langkah berikutnya sesuai jenis pendaftaran.

9. **Kegagalan penyimpanan**
   - Given database atau layanan pendaftaran mengalami gangguan,
   - When calon pengguna mengirim formulir,
   - Then sistem tidak menampilkan status berhasil dan tidak meninggalkan data parsial yang tidak konsisten.

## Aturan dan Batasan
- Jenis akun yang didukung: Karyawan (`employee`), Admin/Perwakilan Perusahaan (`company_admin`), dan Customer Individu (`individual`).
- Email menjadi identitas login awal dan harus unik setelah dinormalisasi (trim dan lowercase).
- Password harus disimpan sebagai hash menggunakan mekanisme hashing yang aman; password asli tidak boleh disimpan.
- Tabel `users` merupakan tabel akun inti yang digunakan bersama oleh PB-02 Login. PB-04 tidak membuat tabel akun login yang terpisah.
- Status akun awal menggunakan nilai yang disepakati dengan PB-02, misalnya `pending_verification`, `active`, atau `disabled`. Pendaftaran perusahaan juga memiliki status permintaan pemeriksaan tersendiri.
- Field khusus tiap jenis akun pada dokumen database merupakan rancangan awal. Field wajib final harus dikonfirmasi bersama PB-05 sampai PB-08.
- Pendaftaran perusahaan membuat permintaan pendaftaran organisasi; pembuatan akun admin perusahaan tidak otomatis berarti organisasi telah disetujui.
- Proses verifikasi email, validasi kode undangan karyawan, pemeriksaan organisasi, dan kelengkapan layanan customer individu ditangani oleh aturan/fitur terkait; PB-04 hanya menyiapkan data awal dan status pendaftaran.
- Pembuatan akun, detail pendaftaran, dan catatan persetujuan harus dilakukan secara transaksional agar tidak terbentuk data setengah jadi.
- PB-04 tidak menjalankan KYC, pembukaan rekening, transaksi investasi, perubahan saldo, atau pemotongan payroll.

## Batasan Fitur

**Termasuk:**
- Membuka halaman Register dan memilih jenis akun.
- Menampilkan formulir sesuai jenis akun.
- Mengisi dan memvalidasi email, password, data umum, dan data awal sesuai peran.
- Memeriksa keunikan email.
- Mencatat persetujuan wajib beserta versi dan waktu persetujuan.
- Menyimpan akun dan data pendaftaran ke database.
- Menetapkan status awal akun/permintaan.
- Menampilkan konfirmasi dan langkah berikutnya.

**Tidak termasuk / ditangani backlog terkait:**
- Login dan pembuatan sesi (PB-02).
- Logout (PB-03).
- Validasi jenis akun dan aturan kelayakan lebih lanjut (PB-05).
- Verifikasi kode undangan dan hubungan karyawan dengan perusahaan (PB-06).
- Pemeriksaan dan persetujuan organisasi secara lengkap (PB-07).
- Detail layanan dan persyaratan Customer Individu (PB-08).
- Profil dan pengaturan akun setelah pendaftaran (PB-09).
- Reset password, MFA/OTP, KYC, transaksi, dan pemotongan payroll.

## Catatan Implementasi
- Gunakan `account_type` dengan nilai konsisten terhadap PB-02: `employee`, `company_admin`, dan `individual`.
- Gunakan unique constraint pada email di database; pemeriksaan di sisi antarmuka saja tidak cukup untuk mencegah race condition.
- Jangan mengembalikan hash password, token, atau data pendaftaran sensitif pada respons API.
- Simpan persetujuan hanya untuk dokumen/tujuan yang benar-benar ditampilkan dan disahkan.
- Status `company_registration_requests.request_status` dipisahkan dari `users.account_status` agar status pemeriksaan organisasi tidak tercampur dengan status autentikasi akun.

## Referensi
- Product Backlog Orca Wealthtech: PB-04 Register.
- User Story PB-02 Login — konsistensi email, password hash, jenis akun, dan status akun.
- Panduan Proyek Scrum: User Story dan Acceptance Criteria (Given–When–Then).
- Panduan Vibe Coding Lanjutan: struktur dokumen fitur `us`, `uf`, dan artefak pendukung.
