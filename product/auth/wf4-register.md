# PB-04: Register — Wireframe ASCII (Rute: /daftar)

## Mobile (390px)

```text
Layar 1 · Pilih jenis akun (Default)
┌──────────────────────────────────────┐
│  [Logo] orca WEALTHTECH  [ B2B2C ]   │
│                                      │
│  Buat Akun                           │  ◄ H2
│  Pilih jenis akun yang sesuai dengan │
│  peran Anda.                         │
│                                      │
│  ┌────────────────────────────────┐  │
│  │ (Briefcase) Karyawan           │  │  ◄ Kartu jenis akun [48px]
│  │ Peserta benefit kantor     ( ) │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │ (Building2) Perusahaan         │  │  ◄ Kartu jenis akun [48px]
│  │ Perwakilan/HR mitra        ( ) │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │ (UserCheck) Customer Individu  │  │  ◄ Kartu jenis akun [48px]
│  │ Investasi mandiri          ( ) │  │
│  └────────────────────────────────┘  │
│                                      │
│  (!) Pilih salah satu jenis akun.    │  ◄ Galat E1 (opsional)
│                                      │
│  ┌────────────────────────────────┐  │
│  │           Lanjutkan            │  │  ◄ Primary CTA [48px]
│  └────────────────────────────────┘  │
│                                      │
│  Sudah punya akun? Masuk ke Akun     │  ◄ Tautan ke /masuk (PB-02) [48px]
│                                      │
└──────────────────────────────────────┘

Layar 2 · Formulir Karyawan (Customer Individu: tanpa banner info)
┌──────────────────────────────────────┐
│  [Logo] orca WEALTHTECH  [ B2B2C ]   │
│                                      │
│  < Ganti jenis akun                  │  ◄ Tautan A1 [48px]
│  [ (Briefcase) Karyawan ]            │  ◄ Badge jenis akun
│                                      │
│  Buat Akun Karyawan                  │  ◄ H2
│                                      │
│  Nama Lengkap *                      │
│  ┌────────────────────────────────┐  │
│  │ (User) Nama lengkap Anda       │  │  ◄ [48px]
│  └────────────────────────────────┘  │
│                                      │
│  Nomor Ponsel *                      │
│  ┌────────────────────────────────┐  │
│  │ (Phone) 0812 3456 7890         │  │  ◄ [48px]
│  └────────────────────────────────┘  │
│                                      │
│  Email *                             │
│  ┌────────────────────────────────┐  │
│  │ (Mail) nama@email.com          │  │  ◄ [48px]
│  └────────────────────────────────┘  │
│                                      │
│  Kata Sandi *                        │
│  ┌────────────────────────────────┐  │
│  │ (Lock) Buat kata sandi   (Eye) │  │  ◄ [48px] · toggle Eye/EyeOff 48x48
│  └────────────────────────────────┘  │
│  Kekuatan: [###-] Sedang             │
│  Minimal 8 karakter, huruf dan angka.│
│                                      │
│  ┌────────────────────────────────┐  │
│  │ (i) Kode undangan perusahaan   │  │  ◄ Banner info #0284C7
│  │ diisi pada tahap verifikasi    │  │
│  │ karyawan setelah akun dibuat.  │  │
│  └────────────────────────────────┘  │
│                                      │
│  [ ] Saya menyetujui Syarat          │  ◄ Checkbox wajib [48px] · tautan dokumen
│      Penggunaan Orca *               │
│                                      │
│  [ ] Saya telah membaca Pemberitahuan│  ◄ Checkbox wajib [48px] · tautan dokumen
│      Privasi *                       │
│                                      │
│  ┌────────────────────────────────┐  │
│  │           Buat Akun            │  │  ◄ Primary CTA [48px]
│  └────────────────────────────────┘  │
│                                      │
│  Sudah punya akun? Masuk ke Akun     │  ◄ Tautan ke /masuk (PB-02) [48px]
│                                      │
└──────────────────────────────────────┘

Layar 3 · Konfirmasi pendaftaran (contoh: Karyawan)
┌──────────────────────────────────────┐
│  [Logo] orca WEALTHTECH  [ B2B2C ]   │
│                                      │
│  ┌────────────────────────────────┐  │
│  │ (CheckCircle2) Akun dibuat     │  │  ◄ Banner sukses #10B981
│  │                                │  │
│  │ Langkah berikutnya:            │  │
│  │ Verifikasi keanggotaan Anda    │  │
│  │ dengan kode undangan.          │  │
│  └────────────────────────────────┘  │
│                                      │
│  Status akun:  [Menunggu Verifikasi] │  ◄ Badge #F59E0B
│                                      │
│  ┌────────────────────────────────┐  │
│  │           Lanjutkan            │  │  ◄ Primary CTA [48px]
│  └────────────────────────────────┘  │
│                                      │
└──────────────────────────────────────┘
```

## Desktop (1200px)

```text
Layar 1 · Pilih jenis akun (Default) — Pola A: panel info kiri #0B192C + kartu form kanan
┌────────────────────────────────────────────────┬─────────────────────────────────────────────────┐
│                                                │  ┌───────────────────────────────────────────┐  │
│  [Logo putih] orca WEALTHTECH [B2B2C]          │  │                                           │  │
│                                                │  │  Buat Akun                                │  │  ◄ H2
│                                                │  │  Pilih jenis akun yang sesuai dengan      │  │
│                                                │  │  peran Anda.                              │  │
│                                                │  │                                           │  │
│                                                │  │  ┌─────────────────────────────────────┐  │  │
│                                                │  │  │ (Briefcase) Karyawan                │  │  │  ◄ Kartu jenis akun [48px]
│                                                │  │  │ Peserta benefit kantor          ( ) │  │  │
│                                                │  │  └─────────────────────────────────────┘  │  │
│  Mulai perjalanan finansial                    │  │  ┌─────────────────────────────────────┐  │  │
│  Anda bersama Orca.                            │  │  │ (Building2) Perusahaan              │  │  │  ◄ Kartu jenis akun [48px]
│                                                │  │  │ Perwakilan/HR mitra             ( ) │  │  │
│  Pilih jenis akun, lengkapi data,              │  │  └─────────────────────────────────────┘  │  │
│  dan mulai kelola kesejahteraan                │  │  ┌─────────────────────────────────────┐  │  │
│  finansial dengan lebih tenang.                │  │  │ (UserCheck) Customer Individu       │  │  │  ◄ Kartu jenis akun [48px]
│                                                │  │  │ Investasi mandiri               ( ) │  │  │
│  ┌──────────────────────────────────────────┐  │  │  └─────────────────────────────────────┘  │  │
│  │  [Ilustrasi isometrik vektor]            │  │  │                                           │  │
│  │  Pertumbuhan aset + kolaborasi           │  │  │  (!) Pilih salah satu jenis akun.         │  │  ◄ Galat E1 (opsional)
│  │  korporat (#0B192C/#1A5F7A/#48CFCB)      │  │  │                                           │  │
│  └──────────────────────────────────────────┘  │  │  ┌─────────────────────────────────────┐  │  │
│                                                │  │  │              Lanjutkan              │  │  │  ◄ Primary CTA [48px]
│                                                │  │  └─────────────────────────────────────┘  │  │
│                                                │  │                                           │  │
│  © 2026 Orca Wealthtech                        │  │  Sudah punya akun? Masuk ke Akun          │  │  ◄ Tautan ke /masuk (PB-02) [48px]
│                                                │  │                                           │  │
│                                                │  └───────────────────────────────────────────┘  │
└────────────────────────────────────────────────┴─────────────────────────────────────────────────┘

Layar 2 · Formulir Perusahaan (2 grup: Data Perwakilan + Informasi Awal Perusahaan)
┌────────────────────────────────────────────────┬─────────────────────────────────────────────────┐
│                                                │  ┌───────────────────────────────────────────┐  │
│  [Logo putih] orca WEALTHTECH [B2B2C]          │  │                                           │  │
│                                                │  │  < Ganti jenis akun                       │  │  ◄ Tautan A1 [48px]
│                                                │  │  [ (Building2) Perusahaan ]               │  │  ◄ Badge jenis akun
│                                                │  │                                           │  │
│                                                │  │  Buat Akun Perusahaan                     │  │  ◄ H2
│                                                │  │  Isi data perwakilan dan informasi awal   │  │
│                                                │  │  perusahaan Anda.                         │  │
│                                                │  │                                           │  │
│                                                │  │  1. Data Perwakilan                       │  │  ◄ H3 · grup formulir
│                                                │  │                                           │  │
│                                                │  │  Nama Lengkap *                           │  │
│                                                │  │  ┌─────────────────────────────────────┐  │  │
│                                                │  │  │ (User) Nama lengkap Anda            │  │  │  ◄ [48px]
│                                                │  │  └─────────────────────────────────────┘  │  │
│                                                │  │                                           │  │
│                                                │  │  Nomor Ponsel *                           │  │
│                                                │  │  ┌─────────────────────────────────────┐  │  │
│                                                │  │  │ (Phone) 0812 3456 7890              │  │  │  ◄ [48px]
│                                                │  │  └─────────────────────────────────────┘  │  │
│                                                │  │                                           │  │
│                                                │  │  Email *                                  │  │
│                                                │  │  ┌─────────────────────────────────────┐  │  │
│                                                │  │  │ (Mail) nama@email.com               │  │  │  ◄ [48px]
│                                                │  │  └─────────────────────────────────────┘  │  │
│                                                │  │                                           │  │
│                                                │  │  Kata Sandi *                             │  │
│  Mulai perjalanan finansial                    │  │  ┌─────────────────────────────────────┐  │  │
│  Anda bersama Orca.                            │  │  │ (Lock) Buat kata sandi        (Eye) │  │  │  ◄ [48px] · toggle Eye/EyeOff 48x48
│                                                │  │  └─────────────────────────────────────┘  │  │
│  Pilih jenis akun, lengkapi data,              │  │  Kekuatan: [###-] Sedang                  │  │
│  dan mulai kelola kesejahteraan                │  │  Minimal 8 karakter, huruf dan angka.     │  │
│  finansial dengan lebih tenang.                │  │                                           │  │
│                                                │  │  2. Informasi Awal Perusahaan             │  │  ◄ H3 · grup formulir
│  ┌──────────────────────────────────────────┐  │  │                                           │  │
│  │  [Ilustrasi isometrik vektor]            │  │  │  Nama Perusahaan *                        │  │
│  │  Pertumbuhan aset + kolaborasi           │  │  │  ┌─────────────────────────────────────┐  │  │
│  │  korporat (#0B192C/#1A5F7A/#48CFCB)      │  │  │  │ (Building2) Nama perusahaan Anda    │  │  │  ◄ [48px]
│  └──────────────────────────────────────────┘  │  │  └─────────────────────────────────────┘  │  │
│                                                │  │                                           │  │
│                                                │  │  Jabatan Anda *                           │  │
│                                                │  │  ┌─────────────────────────────────────┐  │  │
│                                                │  │  │ (Briefcase) Contoh: HR Manager      │  │  │  ◄ [48px]
│                                                │  │  └─────────────────────────────────────┘  │  │
│                                                │  │                                           │  │
│                                                │  │  ┌─────────────────────────────────────┐  │  │
│                                                │  │  │ (i) Data legalitas perusahaan       │  │  │  ◄ Banner info #0284C7
│                                                │  │  │ diminta pada tahap pemeriksaan.     │  │  │
│                                                │  │  └─────────────────────────────────────┘  │  │
│                                                │  │                                           │  │
│                                                │  │  [ ] Saya menyetujui Syarat               │  │  ◄ Checkbox wajib [48px] · tautan dokumen
│                                                │  │      Penggunaan Orca *                    │  │
│                                                │  │                                           │  │
│                                                │  │  [ ] Saya telah membaca Pemberitahuan     │  │  ◄ Checkbox wajib [48px] · tautan dokumen
│                                                │  │      Privasi *                            │  │
│                                                │  │                                           │  │
│                                                │  │  ┌─────────────────────────────────────┐  │  │
│                                                │  │  │          Ajukan Pendaftaran         │  │  │  ◄ Primary CTA [48px]
│                                                │  │  └─────────────────────────────────────┘  │  │
│                                                │  │                                           │  │
│  © 2026 Orca Wealthtech                        │  │  Sudah punya akun? Masuk ke Akun          │  │  ◄ Tautan ke /masuk (PB-02) [48px]
│                                                │  │                                           │  │
│                                                │  └───────────────────────────────────────────┘  │
└────────────────────────────────────────────────┴─────────────────────────────────────────────────┘
```

## State & Validasi SA

- [Default · Pilih Jenis Akun]: Layar 1, tiga kartu belum terpilih, "Lanjutkan" aktif -> "Pilih jenis akun yang sesuai dengan peran Anda."
- [Kartu Terpilih]: Kartu jenis akun, border #48CFCB 2px + radio terisi -> (tanpa teks)
- [E1 Jenis akun belum dipilih]: Helper merah di bawah kartu, fokus kembali ke kartu pertama -> "Pilih salah satu jenis akun."
- [Default · Formulir]: Layar 2, field sesuai jenis akun (Karyawan/Individu: nama, ponsel, email, kata sandi; Perusahaan: grup 1 dan 2) -> "Buat Akun Karyawan" / "Buat Akun Perusahaan" / "Buat Akun Customer Individu"
- [Focus]: Input, checkbox, kartu, tautan -> (tanpa teks, border #48CFCB 2px + ring)
- [A1 Ganti jenis akun]: Tautan "< Ganti jenis akun", modal konfirmasi bila form sudah terisi, field khusus peran dibuang -> "Ganti jenis akun?" · "Data khusus jenis akun sebelumnya akan dihapus." · "Ya, Ganti" / "Batal"
- [E2 Field wajib kosong]: Inline di bawah field terkait, fokus ke field pertama yang salah -> "Nama lengkap wajib diisi." · "Nomor ponsel wajib diisi." · "Email wajib diisi." · "Kata sandi wajib diisi." · "Nama perusahaan wajib diisi." · "Jabatan wajib diisi."
- [E2 Format email tidak valid]: Inline di bawah Email -> "Format email belum sesuai. Contoh: nama@perusahaan.com"
- [E2 Format ponsel tidak valid]: Inline di bawah Nomor Ponsel -> "Format nomor ponsel belum sesuai. Contoh: 0812 3456 7890"
- [E2 Kata sandi belum memenuhi kebijakan]: Indikator kekuatan + helper merah di bawah Kata Sandi -> "Kata sandi belum memenuhi syarat. Gunakan minimal 8 karakter dengan huruf dan angka."
- [A3 Persetujuan belum diberikan]: Helper merah di bawah checkbox yang belum dicentang, tanpa pengiriman -> "Anda perlu menyetujui Syarat Penggunaan Orca untuk melanjutkan." · "Anda perlu membaca Pemberitahuan Privasi untuk melanjutkan."
- [Loading]: Tombol disabled + spinner, input dan checkbox terkunci -> "Memproses..." (Perusahaan: "Mengirim Pengajuan...")
- [A2 Email sudah terdaftar]: Banner error di atas form + border merah Email, tanpa membuka data akun -> "Email ini tidak dapat digunakan untuk mendaftar. Masuk ke akun Anda atau hubungi bantuan." + tautan "Masuk ke Akun"
- [E3 Layanan pendaftaran tidak tersedia]: Banner error + tombol "Coba Lagi", data form dipertahankan -> "Pendaftaran belum dapat diproses karena layanan sedang terganggu. Silakan coba lagi."
- [E4 Penyimpanan transaksi gagal]: Banner error + tombol "Coba Lagi", tanpa layar sukses, kata sandi dikosongkan -> "Pendaftaran belum berhasil disimpan. Data Anda belum tercatat, silakan coba lagi."
- [Berhasil · Karyawan]: Layar 3 hanya setelah transaksi terkonfirmasi, badge status awal sesuai kebijakan PO -> "Akun dibuat. Langkah berikutnya: verifikasi keanggotaan Anda dengan kode undangan."
- [Berhasil · Perusahaan]: Layar konfirmasi + badge Menunggu Verifikasi (#F59E0B), organisasi belum otomatis disetujui -> "Pengajuan diterima. Data perusahaan Anda akan diperiksa terlebih dahulu."
- [Berhasil · Customer Individu]: Layar konfirmasi + badge status awal -> "Akun dibuat. Langkah berikutnya: lengkapi persyaratan layanan Customer Individu."
- [Empty]: Tidak berlaku (tidak ada daftar data pada fitur ini) -> (tanpa teks)