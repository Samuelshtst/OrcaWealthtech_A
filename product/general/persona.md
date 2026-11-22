# Master User Personas: Orca Wealthtech (Website MVP)

- **Lokasi Penyimpanan:** `/docs/personas.md`
- **Cakupan Produk:** Website MVP Orca Wealthtech (Ekosistem B2B2C Fintech)
- **Pengguna Dokumen:** System Analyst (SA), UI/UX Designer, dan Vibe Coder
- **Prinsip Penyusunan:** Difokuskan pada **2 persona inti yang ringkas dan representatif** agar fokus pengembangan tim tetap tajam tanpa memecah prioritas fitur.

---

## Ringkasan Cakupan Aktor Ekosistem B2B2C

Model bisnis **Orca Wealthtech** melayani dua sisi pengguna utama yang membutuhkan pendekatan antarmuka berbeda:
1. **Sisi Pengguna Akhir / Individu (*B2C & Employee Financial Wellness*):** Diwakili oleh **Budi Santoso (28)** — merepresentasikan karyawan peserta program benefit kantor maupun pekerja mandiri yang mengakses layanan secara praktis melalui perangkat seluler (*mobile-first*).
2. **Sisi Mitra Korporat (*B2B Corporate Admin*):** Diwakili oleh **Sarah Wijaya (42)** — merepresentasikan perwakilan perusahaan (*HR Manager*) yang mendaftarkan badan usaha, mengelola undangan karyawan, dan memantau program kesejahteraan finansial melalui layar lebar (*desktop-first*).

---

## Persona 1: Budi Santoso, 28
*(Peran: Karyawan Perusahaan Mitra & Investor Pemula — Mobile-First)*

> *"Saya ingin menyisihkan gaji untuk investasi rutin secara otomatis tanpa pusing memikirkan istilah pasar modal yang rumit, dan langsung tahu apakah akun kantor saya sudah terhubung."*

### Profil & Data Kontekstual

| Aspek | Keterangan |
| :--- | :--- |
| **Nama & Usia** | Budi Santoso, 28 tahun |
| **Pekerjaan** | Staf Operasional di PT Contoh Sejahtera (perusahaan mitra Orca) |
| **Penghasilan** | Gaji tetap Rp 6.500.000 per bulan + tunjangan operasional |
| **Perangkat Utama** | Smartphone Android layar 6,5 inci (`360px–390px`), dioperasikan satu tangan |
| **Aplikasi Harian** | Mobile Banking, E-Wallet, WhatsApp, Instagram |
| **Pola Finansial** | Gaji bulanan sering habis untuk kebutuhan rutin; ingin mulai berinvestasi otomatis via potong gaji (*auto-payroll*) maupun mandiri |

### Kecenderungan Perilaku
- **Kenyamanan memakai teknologi digital:** $85\%$
- **Pemahaman istilah investasi lanjutan:** $35\%$
- **Kebutuhan proses cepat & ringkas:** $90\%$

### Tujuan (*Goals*)
1. Mendaftarkan akun dan menghubungkannya dengan program benefit perusahaan menggunakan kode undangan atau identitas perusahaan dalam waktu singkat.
2. Melihat ringkasan saldo investasi, status keanggotaan perusahaan, dan jadwal potongan gaji secara jelas di layar pertama setelah masuk.
3. Mengatur atau memantau portofolio reksa dana secara mandiri tanpa harus berkonsultasi tatap muka.

### Hambatan (*Pain Points*)
1. **Formulir panjang dan membingungkan:** Kesal jika diminta mengisi data korporat yang tidak relevan atau tidak ada perbedaan jelas antar-kategori akun saat registrasi.
2. **Ketakutan salah input:** Cemas saat membuat kata sandi atau memasukkan kode undangan tanpa petunjuk format dan indikator validasi langsung.
3. **Istilah teknis berlebih:** Bingung jika aplikasi menampilkan jargon finansial yang berat atau pesan galat generik tanpa solusi saat email sudah terdaftar atau kode undangan kedaluwarsa.

### Perilaku & Konteks Penggunaan
- Membuka website melalui peramban *mobile* saat waktu istirahat kerja atau perjalanan komuter dengan satu tangan.
- Cenderung memindai (*scanning*) informasi secara cepat; langsung meninggalkan halaman jika alur terasa bertele-tele.
- Membutuhkan kepastian status secara visual (lencana aktif, progres berhasil) sebelum menutup layar.

### Implikasi Desain UI/UX (Keputusan Konkret)
- **Ergonomi Zona Jempol (*Thumb-Zone*):** Seluruh tombol aksi utama (*Primary CTA*), kartu pilihan peran, dan kolom input wajib memiliki tinggi minimal $48\text{px}$ dengan jarak antar-elemen minimal $8\text{px}$–$16\text{px}$.
- **Alur Adaptif & Ringkas:** Pisahkan pemilihan jenis akun di tahap awal dengan 3 kartu visual yang lugas (*Karyawan*, *Perusahaan*, *Customer Individu*) sehingga kolom kode undangan hanya muncul bagi pengguna karyawan dan tidak membebani pengguna individu.
- **Informasi Utama di Layar Pertama:** Pada *Dashboard*, tampilkan kartu ringkasan total portofolio dan status keanggotaan aktif di bagian teratas menggunakan angka tabular yang mudah dibaca.
- **Validasi *Inline* & Mikrokopi Membimbing:** Gunakan validasi *real-time* (indikator kekuatan sandi, format email, dan pesan pemulihan langsung ke halaman *Login* jika email duplikat) dengan bahasa Indonesia yang membumi.

---

## Persona 2: Sarah Wijaya, 42
*(Peran: HR Manager & Perwakilan Perusahaan — Desktop-First)*

> *"Saya butuh kepastian bahwa pengajuan perusahaan kami tercatat dengan benar, data karyawan aman dari pihak luar, dan status prosesnya transparan untuk dilaporkan ke manajemen."*

### Profil & Data Kontekstual

| Aspek | Keterangan |
| :--- | :--- |
| **Nama & Usia** | Sarah Wijaya, 42 tahun |
| **Pekerjaan** | HR Manager di perusahaan swasta menengah (250+ karyawan) |
| **Skala Kelolaan** | Mengelola program benefit & administrasi *payroll* untuk ratusan karyawan aktif |
| **Perangkat Utama** | Laptop/Desktop kantor layar lebar (`1280px–1440px`), sesekali tablet saat rapat |
| **Aplikasi Harian** | Sistem HRIS/Payroll, Microsoft Excel, Email Korporat, Slack/Teams |
| **Pola Operasional** | Bekerja terstruktur di jam kantor; meninjau kelengkapan legalitas data dan laporan berkala |

### Kecenderungan Perilaku
- **Ketelitian administrasi & kepatuhan:** $95\%$
- **Sensitivitas terhadap keamanan & privasi data:** $90\%$
- **Kebutuhan efisiensi manajemen massal:** $85\%$

### Tujuan (*Goals*)
1. Mendaftarkan entitas badan usaha dan kontak resmi perusahaan secara akurat agar segera disetujui sebagai mitra Orca Wealthtech.
2. Memastikan hanya karyawan berwenang yang dapat terhubung ke program perusahaan melalui mekanisme verifikasi dan kode undangan yang terkendali.
3. Memantau status pengajuan perusahaan, daftar peserta karyawan, dan ringkasan kontribusi *payroll* dalam satu tampilan dashboard yang terorganisir.

### Hambatan (*Pain Points*)
1. **Formulir menumpuk tanpa struktur:** Terbebani jika pengisian data badan usaha dan data kontak perwakilan digabung dalam satu daftar panjang tanpa pengelompokan visual.
2. **Risiko pendaftaran ganda & kehilangan progres:** Khawatir email resmi perusahaan didaftarkan dua kali oleh divisi berbeda, atau data yang sudah diketik hilang karena tidak sengaja menutup/kembali dari halaman.
3. **Ketidakjelasan status proses:** Frustrasi jika sistem tidak membedakan status *Menunggu Verifikasi* dengan status *Aktif*, sehingga sulit memberikan kepastian jadwal ke manajemen perusahaan.

### Perilaku & Konteks Penggunaan
- Mengakses website melalui browser desktop layar lebar sambil menyalin data administrasi dari dokumen internal perusahaan.
- Teliti memeriksa ulang setiap kolom sebelum menekan tombol kirim dan membaca ketentuan layanan serta kebijakan privasi secara saksama.
- Mengutamakan kejelasan hierarki tabel, filter pencarian, dan indikator status berwarna semantik.

### Implikasi Desain UI/UX (Keputusan Konkret)
- **Tata Letak Desktop Terstruktur:** Gunakan grid 12 kolom dengan lebar kontainer formulir terpusat (`max-width: 560px`) atau tampilan dua kolom (panel informasi korporat di kiri, kartu kerja di kanan) serta navigasi *sidebar* tetap pada area dashboard.
- **Pengelompokan Formulir Logis (*Visual Grouping*):** Pisahkan kolom input panjang ke dalam kelompok bertajuk jelas (misal: *1. Data Badan Usaha* dan *2. Data Kontak Perwakilan*) dengan penanda wajib (`*`) dan *checkbox* persetujuan regulasi yang eksplisit.
- **Transparansi Status Semantik:** Gunakan lencana pil (*status badge*) yang konsisten di seluruh layar: Amber (`#F59E0B`) untuk **Menunggu Verifikasi**, Hijau (`#10B981`) untuk **Aktif**, dan Merah (`#EF4444`) untuk **Ditolak / Perlu Perbaikan**.
- **Proteksi Data & Sesi:** Sediakan dialog konfirmasi keluar saat terdapat perubahan formulir yang belum disimpan, *loading state* untuk mencegah pengiriman ganda (*double submit*), serta peringatan jelas jika email perusahaan sudah terdaftar.

---

## Matriks Penerjemahan Persona ke Keputusan UI/UX MVP

Tabel berikut menjadi acuan cepat bagi **System Analyst** dan **Vibe Coder** untuk memastikan setiap layar yang dibangun tetap berpijak pada kebutuhan kedua persona:

| Area Fitur MVP | Persona Acuan | Keputusan UI/UX Wajib |
| :--- | :--- | :--- |
| **Landing Page & Informasi (PB-01)** | Budi & Sarah | Sajikan proposisi nilai yang jelas bagi karyawan maupun perusahaan dalam 5 detik pertama, dengan tombol aksi utama **Daftar Gratis** dan **Masuk** yang kontras di bagian atas. |
| **Autentikasi & Registrasi (PB-02 s.d. PB-05)** | Budi & Sarah | Sediakan kartu pemilihan peran yang kontras di awal alur, validasi *inline* seketika, indikator kekuatan sandi, serta penanganan email duplikat dengan tautan langsung ke *Login*. |
| **Verifikasi Karyawan & Daftar Perusahaan (PB-06 & PB-07)** | Budi (PB-06) & Sarah (PB-07) | Gunakan *segmented control* untuk metode verifikasi karyawan; gunakan pengelompokan formulir 2 bagian dan status **Menunggu Verifikasi** (`#F59E0B`) untuk pendaftaran perusahaan. |
| **Dashboard & Portofolio (PB-10 s.d. PB-12)** | Budi & Sarah | Tampilan *mobile-first* dengan kartu saldo utama di atas untuk Budi; tampilan *desktop sidebar* dengan tabel peserta dan status program yang terstruktur untuk Sarah. |
| **Penanganan Error & Keamanan (Semua PB)** | Budi & Sarah | Seluruh pesan galat wajib menjelaskan penyebab dan langkah pemulihan dalam bahasa Indonesia yang ramah, disertai proteksi *double submit* dan konfirmasi aksi destruktif. |