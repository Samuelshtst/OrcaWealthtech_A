# Master Brand Guidelines: Orca Wealthtech (Website MVP)

**Versi Dokumen:** 1.0 (Master Reference)  
**Cakupan Produk:** Ekosistem Website MVP Orca Wealthtech (PB-01 s.d. PB-25)  
**Model Bisnis:** B2B2C Fintech (*Employee Financial Wellness, HR Benefit Management & Individual Investment*)  

---

## 1. Identitas & Esensi Merek (*Brand Identity & Core Essence*)

### 1.1 Tentang Orca Wealthtech
**Orca Wealthtech** adalah platform teknologi finansial (*fintech*) berbasis model **B2B2C** yang menjembatani perusahaan mitra (*corporate employers*), karyawan (*employees*), dan investor individu (*retail investors*) dalam membangun kesejahteraan finansial jangka panjang melalui investasi otomatis (*auto-payroll investment*) dan pengelolaan portofolio yang terukur.

### 1.2 Nilai Inti Merek (*Core Brand Pillars*)
Setiap keputusan visual, interaksi antarmuka, dan penulisan teks pada website MVP wajib mencerminkan empat pilar utama berikut:
1. **Terpercaya & Kredibel (*Trustworthy*):** Tampilan bersih, stabil, dan mematuhi standar keamanan finansial untuk menumbuhkan rasa aman saat pengguna mengelola dana maupun data perusahaan.
2. **Inklusif & Mudah Dijangkau (*Accessible & Inclusive*):** Dirancang agar mudah dipahami oleh staf operasional maupun profesional berpengalaman tanpa hambatan istilah finansial yang rumit.
3. **Ringkas & Efisien (*Effortless*):** Alur kerja yang terstruktur, adaptif sesuai peran pengguna, dan meminimalkan langkah berulang.
4. **Transparan (*Transparent*):** Kejelasan penuh mengenai status verifikasi akun, riwayat transaksi, potongan gaji (*payroll*), dan proses persetujuan sistem.

---

## 2. Target Pengguna & Implikasi Desain (*Persona Alignment*)

Seluruh antarmuka website MVP dikalibrasi untuk melayani tiga segmen persona utama secara seimbang:

| Persona | Peran & Konteks Penggunaan | Perangkat Utama | Implikasi Kritis pada UI/UX |
| :--- | :--- | :--- | :--- |
| **Budi Santoso (28)** | **Karyawan (*Employee*)** — Staf operasional yang mengikuti program investasi potong gaji dari kantor. | Smartphone (pengoperasian satu tangan / *thumb-zone*). | Wajib menerapkan tinggi area sentuh minimal $48\text{px}$, navigasi ringkas, validasi *inline* instan, dan bahasa yang membumi. |
| **Sarah (42)** | **Admin Perusahaan (*HR Manager*)** — Mengelola pendaftaran badan usaha, undangan karyawan, dan rekonsiliasi *payroll*. | Laptop / Desktop kantor layar lebar. | Membutuhkan pengelompokan formulir yang terstruktur, tabel data yang rapi, status verifikasi transparan, serta keamanan sesi yang ketat. |
| **Hendra (35)** | **Customer Individu (*Retail Investor*)** — Pekerja mandiri yang berinvestasi secara privat tanpa afiliasi korporat. | Smartphone & Tablet. | Memerlukan alur pendaftaran mandiri tanpa gangguan kolom korporat serta visualisasi ringkasan portofolio yang bersih. |

---

## 3. Panduan Logo (*Logo System & Usage Rules*)

### 3.1 Anatomi Logo Resmi
Logo resmi **Orca Wealthtech** terdiri dari dua elemen yang menyatu secara proporsional:
1. **Logomark (Simbol):** Siluet paus Orca yang melompat dinamis berwarna *Navy Blue* (`#0B192C`) di atas tiga garis gelombang air berwarna *Teal/Mint* (`#1A5F7A` dan `#48CFCB`), melambangkan kecerdasan finansial, kelincahan, dan pertumbuhan aset yang stabil.
2. **Logotype (Teks):** Kata **`orca`** menggunakan huruf kecil geometris tebal (*bold*) berwarna `#0B192C`, diikuti sub-teks **`WEALTHTECH`** menggunakan huruf kapital berjarak (*letter-spacing* lebar) di bawahnya.

### 3.2 Variasi Penggunaan Logo
- **Primary Logo (Full Color):** Digunakan di atas latar belakang terang (`#FFFFFF` atau `#F8FAFC`).
- **Reverse / Dark Mode Logo:** Teks `orca WEALTHTECH` dan siluet utama paus menggunakan warna putih (`#FFFFFF`) dengan aksen gelombang `#48CFCB` saat ditempatkan di atas panel gelap (`#0B192C`).
- **Ekosistem Badge (`B2B2C`):** Pada halaman publik dan *onboarding* (PB-01 s.d. PB-08), logo dapat didampingi lencana pil bertuliskan `B2B2C` berlatar `#48CFCB` (atau `#1A5F7A` dengan teks putih) untuk menegaskan identitas platform.

### 3.3 Area Aman (*Clear Space*) & Ukuran Minimum
- **Clear Space:** Sisakan ruang kosong di sekeliling logo minimal sebesar tinggi huruf **`o`** pada logotype `orca` di keempat sisinya.
- **Ukuran Minimum Digital:** Lebar minimum logo horizontal pada layar website adalah **$120\text{px}$** (Desktop) dan **$96\text{px}$** (Mobile) agar sub-teks `WEALTHTECH` tetap terbaca tajam.

### 3.4 Larangan Penggunaan Logo (*Logo Don'ts*)
- **Jangan** meregangkan, memipihkan, atau mengubah rasio aspek logo.
- **Jangan** mengganti warna paus atau gelombang di luar palet resmi merek.
- **Jangan** menambahkan efek bayangan jatuh (*drop shadow*), gradien mencolok, atau garis tepi (*outline*) tambahan pada logo.
- **Jangan** menempatkan logo full-color di atas foto ramai atau latar belakang gelap tanpa kontras yang memadai.

---

## 4. Sistem Warna (*Color System & Design Tokens*)

Palet warna **Orca Wealthtech** dirancang untuk memadukan wibawa institusi keuangan dengan kesegaran teknologi modern, serta mematuhi standar kontras aksesibilitas **WCAG 2.1 Level AA** (rasio kontras minimal $4.5:1$ untuk teks normal).

### 4.1 Tabel Token Warna Utama

| Kategori Token | Nama Token | Kode HEX | Peran & Aturan Penggunaan |
| :--- | :--- | :--- | :--- |
| **Brand Primary** | `primary` | `#0B192C` | Warna dominan merek. Digunakan untuk *heading* utama, tombol aksi utama (*Primary CTA*), *sidebar* navigasi gelap, dan panel informasi korporat. |
| **Brand Secondary** | `secondary` | `#1A5F7A` | Warna pendukung. Digunakan untuk tautan aktif, ikon sekunder, sub-elemen ilustrasi, dan aksen pemisah antar bagian. |
| **Brand Accent** | `accent` | `#48CFCB` | Warna sorot interaktif. Digunakan untuk *focus ring* kolom input aktif, garis batas kartu pilihan aktif (*selected state*), indikator tab aktif, dan *badge* `B2B2C`. |
| **Surface Canvas** | `surface-canvas` | `#F8FAFC` | Latar belakang utama halaman luar (*off-white* lembut) untuk mengurangi kelelahan mata pada sesi penggunaan panjang. |
| **Surface Card** | `surface-card` | `#FFFFFF` | Latar belakang kartu formulir, kartu ringkasan, modal dialog, dan *input field*. |
| **Surface Muted** | `surface-muted` | `#F1F5F9` | Latar belakang *segmented control* tidak aktif, *header* tabel, dan kolom input nonaktif (*disabled*). |
| **Border** | `border-default` | `#CBD5E1` | Garis batas standar kolom input, kartu, dan pembatas (*divider*) antarkomponen (`#E2E8F0` untuk garis halus). |
| **Ink Primary** | `ink-primary` | `#0F172A` | Warna teks utama untuk judul bagian dan nilai data finansial penting. |
| **Ink Body** | `ink-body` | `#334155` | Warna standar teks paragraf, label formulir, deskripsi kartu, dan item menu navigasi. |
| **Ink Muted** | `ink-muted` | `#64748B` | Warna untuk teks *placeholder*, keterangan waktu, dan informasi pendukung sekunder. |

### 4.2 Warna Status Semantik (*Semantic Status Colors*)

| Token Status | Kode HEX | Latar lembut (*Tint*) | Penggunaan Wajib dalam Ekosistem MVP |
| :--- | :--- | :--- | :--- |
| **`success`** | `#10B981` | `#ECFDF5` | Status keanggotaan aktif, transaksi/investasi berhasil, indikator sandi kuat, dan konfirmasi pembersihan sesi. |
| **`warning`** | `#F59E0B` | `#FFFBEB` | Status menunggu peninjauan (`Menunggu Verifikasi`), pemberitahuan program perusahaan belum aktif, dan ikon peringatan modal. |
| **`error`** | `#EF4444` | `#FEF2F2` | Garis batas & pesan validasi *inline* yang keliru, penolakan data duplikat, kegagalan jaringan, dan tombol aksi destruktif (*Ya, Keluar* / *Hapus*). |
| **`info`** | `#0284C7` | `#F0F9FF` | *Banner* informasi netral, tips panduan *onboarding*, dan pemberitahuan pembaruan sistem. |

### 4.3 Token CSS Siap Pakai (Untuk Developer / Vibe Coder)
```css
:root {
  /* Brand Colors */
  --orca-primary: #0B192C;
  --orca-secondary: #1A5F7A;
  --orca-accent: #48CFCB;

  /* Surface & Border */
  --orca-bg-canvas: #F8FAFC;
  --orca-bg-card: #FFFFFF;
  --orca-bg-muted: #F1F5F9;
  --orca-border: #CBD5E1;
  --orca-divider: #E2E8F0;

  /* Typography Ink */
  --orca-ink-heading: #0F172A;
  --orca-ink-body: #334155;
  --orca-ink-muted: #64748B;

  /* Semantic Status */
  --orca-success: #10B981;
  --orca-success-bg: #ECFDF5;
  --orca-warning: #F59E0B;
  --orca-warning-bg: #FFFBEB;
  --orca-error: #EF4444;
  --orca-error-bg: #FEF2F2;
  --orca-info: #0284C7;
  --orca-info-bg: #F0F9FF;
}
```

---

## 5. Sistem Tipografi (*Typography Scale & Rules*)

Website MVP menggunakan kombinasi dua jenis huruf (*font pairing*) berlisensi terbuka dari Google Fonts yang dioptimalkan untuk layar digital:
- **Font Judul (*Display & Headings*):** **`Plus Jakarta Sans`** — Memberikan karakter modern, tegas, dan humanis.
- **Font Antarmuka & Data (*Body, UI & Numerals*):** **`Inter`** — Memiliki keterbacaan tinggi pada ukuran kecil serta presisi tinggi untuk angka finansial.

### 5.1 Skala Hierarki Tipografi

| Level Gaya | Font Family | Weight | Ukuran / Line Height | Letter Spacing | Penggunaan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display Hero** | Plus Jakarta Sans | Bold (700) | `36px / 44px` (Mobile: `28px / 36px`) | `-0.02em` | Judul utama *Hero Section* pada Landing Page (PB-01). |
| **Heading 1 (H1)** | Plus Jakarta Sans | Bold (700) | `28px / 36px` (Mobile: `24px / 32px`) | `-0.015em` | Judul utama halaman *Dashboard* dan halaman modul. |
| **Heading 2 (H2)** | Plus Jakarta Sans | Bold (700) | `24px / 32px` (Mobile: `20px / 28px`) | `-0.01em` | Judul kartu autentikasi, pendaftaran, dan pemilihan peran. |
| **Heading 3 (H3)** | Plus Jakarta Sans | SemiBold (600) | `18px / 24px` | `0em` | Sub-judul bagian formulir, judul kartu widget, dan judul modal dialog. |
| **Body Large** | Inter | Regular (400) | `16px / 24px` | `0em` | Sub-judul halaman *hero* dan paragraf pembuka utama. |
| **Body Default** | Inter | Regular (400) | `14px / 20px` | `0em` | Teks deskripsi kartu, isi modal konfirmasi, dan teks tabel. |
| **UI Label & CTA** | Inter | SemiBold (600) | `14px–16px / 20px–24px` | `0em` | Label kolom input, teks tombol aksi utama, dan tab navigasi. |
| **Caption & Helper** | Inter | Regular (400) | `12px / 16px` | `0.01em` | *Helper text* di bawah input, pesan validasi *inline*, dan keterangan waktu. |

### 5.2 Aturan Penulisan Angka Finansial (*Financial Numerals*)
1. **Tabular Figures Wajib:** Seluruh tampilan saldo portofolio, nominal investasi, gaji, dan persentase wajib menggunakan properti CSS `font-variant-numeric: tabular-nums;` agar kolom angka sejajar secara vertikal dan tidak bergeser saat nilai berubah.
2. **Format Mata Uang Rupiah:** Gunakan format standar Indonesia dengan pemisah ribuan titik dan tanpa desimal untuk bilangan bulat: **`Rp 1.500.000`** (spasi setelah `Rp`).

---

## 6. Tata Letak, Grid, & Ergonomi Sentuh (*Layout & Touch Standards*)

### 6.1 Sistem Grid Spasial 8pt
Seluruh jarak (*margin*, *padding*, *gap*) harus merupakan kelipatan dari **$4\text{px}$** dan **$8\text{px}$**:
- `4px` / `8px`: Jarak mikro (ikon ke teks tombol, label ke kolom input).
- `12px` / `16px`: Jarak standar antar-elemen dalam satu kelompok (*gap* antar kolom formulir, *gap* antar kartu pilihan peran).
- `24px` / `32px`: *Padding* internal kartu/modal dan jarak pemisah antar-bagian formulir.
- `48px` / `64px`: Jarak pemisah antar-seksi pada *Landing Page* dan *margin* kontainer utama.

### 6.2 Breakpoint Responsif & Arsitektur Halaman

| Perangkat | Lebar Layar | Kolom Grid | Margin Tepi | Pola Tata Letak Utama |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile** | $< 640\text{px}$ | 4 Kolom | `16px` | Tumpukan vertikal 1 kolom penuh (*full-width cards*), navigasi *bottom bar* atau *drawer*. |
| **Tablet** | $640\text{px} - 1024\text{px}$ | 8 Kolom | `24px` | Grid 2 kolom untuk widget ringkasan, kartu formulir terpusat (`max-width: 520px`). |
| **Desktop** | $> 1024\text{px}$ | 12 Kolom | `32px` (`max-width: 1200px`) | **Pola A (Auth & Onboarding):** Tata letak 2 kolom seimbang (Panel info `#0B192C` di kiri + Kartu formulir `#FFFFFF` di kanan).<br>**Pola B (Workspace & Dashboard):** *Fixed Left Sidebar* (`240px`) + Area Konten Utama fleksibel. |

### 6.3 Standar Area Sentuh (*Touch-Friendly Ergonomics*)
Untuk menjamin kenyamanan pengoperasian satu tangan (*thumb-zone*) pada perangkat seluler maupun akurasi klik pada desktop:
- **Tinggi Minimum Interaktif:** Seluruh tombol CTA, kolom input teks, pilihan *dropdown*, *segmented tab*, dan item menu navigasi **wajib memiliki tinggi minimal $48\text{px}$** (`min-height: 48px`).
- **Jarak Aman Antar Target:** Jarak antar dua elemen yang dapat diklik secara berdampingan minimal **$8\text{px}$** hingga **$12\text{px}$** guna mencegah kesalahan sentuh (*accidental tap*).

### 6.4 Skala Radius Sudut & Elevasi (*Border Radius & Shadows*)
- **Input Field & Segmented Tab:** `8px`
- **Tombol Aksi (*Buttons*):** `12px`
- **Kartu Konten, Kartu Peran, & Modal Dialog:** `16px`
- **Lencana Status (*Badges / Pills*):** `9999px`
- **Elevasi Kartu (*Card Shadow*):** Halus dan bersih — `0 4px 20px -2px rgba(11, 25, 44, 0.06)` dengan batas `1px solid #E2E8F0`.
- **Elevasi Modal Dialog:** `0 20px 25px -5px rgba(11, 25, 44, 0.15)` di atas *overlay scrim* gelap transparan `rgba(11, 25, 44, 0.55)`.

---

## 7. Ikonografi & Elemen Visual (*Iconography & Illustration*)

### 7.1 Standar Ikon Antarmuka
- **Library Resmi:** **Lucide Icons** (`lucide-react` / SVG).
- **Ketebalan Garis (*Stroke Width*):** Konsisten **`2px`** (*outline style*) dengan ujung membulat (*round linecap & linejoin*).
- **Ukuran Standar:**
  - `16px`: Ikon pendamping teks kecil, pesan validasi *inline*, dan lencana status.
  - `20px`: Ikon di dalam kolom input (seperti *toggle* mata sandi), tombol aksi, dan menu *sidebar*.
  - `24px`: Ikon utama pada kartu pemilihan jenis akun (PB-05) dan *header* modal peringatan.

### 7.2 Pemetaan Ikon Ekosistem MVP
- **Autentikasi & Keamanan:** `Mail`, `Lock`, `Eye`, `EyeOff`, `ShieldCheck`, `LogOut` (berwarna `#EF4444` khusus untuk aksi keluar).
- **Peran & Organisasi:** `Briefcase` (Karyawan), `Building2` (Perusahaan), `UserCheck` (Customer Individu), `Users` (Manajemen Peserta), `Ticket` / `KeyRound` (Kode Undangan).
- **Finansial & Portfolio:** `Wallet`, `TrendingUp`, `PieChart`, `ArrowUpRight`, `Receipt`, `CalendarClock` (*Auto-payroll schedule*).
- **Status & Umpan Balik:** `CheckCircle2` (Sukses), `Clock` (Menunggu Verifikasi), `AlertTriangle` (Peringatan Modal), `AlertCircle` (Galat/Error).

### 7.3 Gaya Ilustrasi Pendukung
Pada *Hero Section* (PB-01) dan panel kiri halaman autentikasi/pendaftaran, gunakan ilustrasi **isometrik vektor modern** bertema pertumbuhan finansial digital dan kolaborasi korporat yang secara eksklusif memakai palet warna `#0B192C`, `#1A5F7A`, `#48CFCB`, dan `#FFFFFF`.

---

## 8. Komponen Inti & Matriks 5 State UI (*Core Components & UI States*)

Setiap fitur dalam website MVP Orca Wealthtech wajib mendefinisikan dan mengimplementasikan **5 status antarmuka (*UI States*)** berikut secara konsisten:

1. **Default State:** Tampilan awal sebelum interaksi pengguna, dengan hierarki visual yang jelas dan *placeholder* informatif.
2. **Focus / Active State:** Umpan balik visual instan saat elemen dipilih atau diketik—menggunakan *border* `#48CFCB` (`2px`) dan *focus ring* lembut `rgba(72, 207, 203, 0.25)`.
3. **Loading State:**
   - Pada tombol kirim formulir: Teks berubah menjadi progresif (misal: *"Memproses..."* / *"Mengirim Pengajuan..."*), disertai ikon *spinner* berputar dan status `disabled` untuk mencegah *double submit*.
   - Pada pemuatan data dashboard/tabel: Gunakan *Skeleton Loader* berwarna `#E2E8F0` dengan animasi *shimmer* halus.
4. **Empty State:** Ditampilkan ketika daftar data belum tersedia (misal: belum ada riwayat investasi atau belum ada karyawan diundang). Wajib memuat ikon relevan, judul penjelasan singkat, dan satu tombol CTA pemandu langkah pertama.
5. **Error / Warning State:** Ditampilkan saat validasi gagal, data duplikat, atau gangguan koneksi. Wajib menjelaskan penyebab secara ramah beserta tindakan pemulihan (misal: tombol *"Coba Lagi"* atau tautan menuju halaman terkait).

### Spesifikasi Komponen Utama
- **Primary Button:** Latar `#0B192C`, teks putih `#FFFFFF` (*Inter SemiBold* `16px`), tinggi `48px`, radius `12px`. *Hover:* `#162B47`. *Disabled:* latar `#CBD5E1`, teks `#64748B`.
- **Secondary Button:** Latar `#FFFFFF`, garis batas `1.5px solid #CBD5E1` (atau `#0B192C`), teks `#0B192C`, tinggi `48px`, radius `12px`.
- **Destructive Button:** Latar `#EF4444`, teks putih `#FFFFFF`, tinggi `48px`, radius `12px` (khusus aksi keluar akun atau pembatalan permanen).
- **Text Input Field:** Latar `#FFFFFF`, tinggi `48px`, radius `8px`, padding horizontal `16px`, border `1.5px solid #CBD5E1`. Saat galat: border `#EF4444` + pesan bantuan `#EF4444` (`12px`) tepat di bawah kolom.

---

## 9. Nada Bahasa & Panduan Microcopy (*Voice, Tone & UX Writing*)

### 9.1 Prinsip Komunikasi
- **Bahasa Indonesia Baku yang Hangat:** Gunakan sapaan **"Anda"** secara konsisten di seluruh sistem (hindari campuran "kamu" atau istilah Inggris yang tidak perlu jika padanan Indonesianya sudah lazim).
- **Jelas & Berorientasi Solusi:** Setiap pesan kesalahan harus menjawab dua hal: *apa yang terjadi* dan *apa yang harus dilakukan pengguna selanjutnya*.
- **Bebas Jargon Teknis:** Jangan pernah menampilkan kode error server mentah (seperti `500 Internal Server Error` atau `Duplicate key constraint`) kepada pengguna.

### 9.2 Kamus Istilah Standar (*Standardized Terminology*)

| Konteks Aksi / Status | Istilah Resmi yang Wajib Digunakan | Hindari Penggunaan |
| :--- | :--- | :--- |
| Autentikasi Masuk | **Masuk** / **Masuk ke Akun** | *Sign In* / *Log In* (pada label tombol utama) |
| Pendaftaran Baru | **Daftar Gratis** / **Buat Akun** | *Sign Up* / *Join Now* |
| Pengakhiran Sesi | **Keluar Akun** (Tombol konfirmasi: **Ya, Keluar**) | *Sign Out* / *Log Off* |
| Lanjut Tahap Berikutnya | **Lanjutkan** | *Next* / *Proceed* |
| Kirim Formulir | **Ajukan Pendaftaran** / **Simpan Perubahan** | *Submit* / *Send Data* |
| Status Review Korporat | **Menunggu Verifikasi** | *Pending* / *Unapproved* |
| Status Keanggotaan | **Aktif** / **Belum Tersedia** | *Enabled* / *Null* |

---

## 10. Kepatuhan Kritis & Checklist Realisasi MVP (*Critical Guardrails*)

Sebelum sebuah fitur dinyatakan siap dikembangkan atau diuji (*QA Handoff*), pastikan seluruh poin kepatuhan kritis berikut terpenuhi:

- [ ] **Konsistensi Identitas:** Logo resmi **Orca Wealthtech** tampil presisi tanpa distorsi di posisi konsisten pada setiap halaman.
- [ ] **Kepatuhan Token Warna & Tipografi:** Tidak ada penggunaan kode warna hex di luar palet sistem dan seluruh teks menggunakan *Plus Jakarta Sans* (judul) serta *Inter* (bodi/angka).
- [ ] **Ergonomi Sentuh 48px:** Seluruh tombol, input, kartu pilihan, dan tab memiliki tinggi minimal $48\text{px}$ baik pada tampilan mobile maupun desktop.
- [ ] **Validasi & Keamanan Fintech:** Tidak ada tampilan status sukses palsu sebelum konfirmasi server diterima; aksi destruktif (seperti *Logout* atau *Batal Pengisian*) selalu dilindungi modal konfirmasi.
- [ ] **Kelengkapan 5 State UI:** Rancangan antarmuka telah mencakup kondisi *Default, Focus/Active, Loading, Empty,* dan *Error/Warning*.