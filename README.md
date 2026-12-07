# Orca Wealthtech — Platform Kesejahteraan Finansial B2B2C

Orca Wealthtech adalah aplikasi web berbasis **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, dan **Prisma ORM** yang menjembatani perusahaan mitra, karyawan, serta investor individu dalam pengelolaan program investasi berkala (*Orca Stream*), tujuan finansial (*Orca Goals*), edukasi perilaku finansial (*Orca Sonar*), dan analitik agregat kesejahteraan organisasi (*Orca Pod*).

---

## Disclaimer Akademik & Perlindungan Data Pribadi

> **PENTING — PRODUK PROTOTIPE PENDIDIKAN:**
> 1. Aplikasi ini merupakan **produk prototipe dan simulasi perangkat lunak untuk kegiatan akademik/pendidikan**.
> 2. Aplikasi ini **tidak terhubung ke sistem perbankan, penyedia pembayaran, atau manajer investasi nyata**, serta **tidak menghimpun, menampung, maupun memproses transaksi keuangan atau dana investasi sungguhan**.
> 3. Selama pengujian, pengguna **DILARANG menggunakan data pribadi atau kredensial asli** seperti **Nomor Induk Kependudukan (NIK), foto KTP asli, nomor rekening bank pribadi, maupun kata sandi (password) akun nyata**. Selalu gunakan data fiktif (*dummy data*).

---

## Arsitektur Proyek

- `app/` — *Thin routes* Next.js App Router (hanya mendelegasikan pemanggilan ke `modules/<fitur>/`).
- `modules/` — Logika bisnis, tampilan (`views/`), komponen spesifik (`components/`), *Server Actions* (`actions/`), layanan server (`server/`), skema validasi Zod (`schemas/`), dan tipe domain (`types/`).
- `shared/` — Komponen UI generik (`Button`, `Input`, `Card`, `Badge`, `Modal`, `DummyDataDisclaimer`, `PrototypeBanner`), utilitas format, pencatatan audit (`AuditLog`), dan klien Prisma.
- `db/schema.prisma` — Satu skema database terpusat untuk seluruh fitur (kompatibel dengan PostgreSQL/Supabase untuk produksi dan SQLite untuk pengembangan lokal).
- `product/` — Dokumentasi spesifikasi produk, *user story*, *user flow*, *wireframe*, dan *mockup* per fitur.

---

## Persiapan & Menjalankan Proyek Lokal

1. Salin berkas konfigurasi environment:
   ```bash
   cp .env.example .env
   ```
2. Sesuaikan `DATABASE_URL` dan `JWT_SECRET` (minimal 32 karakter acak) pada `.env`.
3. Instal dependensi dan generasikan Prisma Client:
   ```bash
   npm install
   npx prisma generate
   ```
4. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

---

## Panduan Pengujian Prototipe (Sandbox)

Untuk memudahkan dosen, evaluator, dan penguji mencoba seluruh alur *end-to-end* tanpa tertahan antrean verifikasi manual pihak eksternal, proyek ini menyediakan **Mode Bypass Prototipe** yang dikendalikan melalui variabel environment pada `.env`:

```env
NEXT_PUBLIC_PROTOTYPE_MODE="true"
SANDBOX_STATIC_OTP="123456"
```

*(Ubah `NEXT_PUBLIC_PROTOTYPE_MODE="false"` apabila ingin menguji alur status `PENDING` / verifikasi bertahap standar.)*

### 1. Kode OTP Statis Registrasi (PB-26)
- Saat mendaftarkan akun baru melalui `/register`, `/daftar/individu`, atau masuk ke akun yang belum terverifikasi kontaknya, sistem akan mengarahkan ke halaman `/verifikasi-otp`.
- Demi keamanan praktik *coding*, **kode OTP statis tidak dikirim ke respons klien dan tidak ditampilkan di antarmuka web (UI)**.
- Gunakan kode OTP statis berikut pada input 6 digit untuk menyelesaikan aktivasi akun:
  - **Kode OTP Sandbox:** `123456` (sesuai nilai `SANDBOX_STATIC_OTP` di server).

### 2. Alur Auto-Verification (`[PROTOTYPE AUTO-VERIFIED]`)
Ketika `NEXT_PUBLIC_PROTOTYPE_MODE="true"`, setiap pengajuan dengan format input yang valid (lolos validasi Zod) akan langsung ditetapkan menjadi terverifikasi/aktif secara otomatis di database dan tercatat pada **Audit Aktivitas (`/aktivitas`)** dengan penanda `[PROTOTYPE AUTO-VERIFIED]`:

| Alur / Fitur | Rute Utama | Perilaku Saat Mode Prototipe Aktif (`true`) |
|---|---|---|
| **Pendaftaran & Verifikasi Perusahaan (PB-04 & PB-07)** | `/register` (Admin Perusahaan) & `/daftar/perusahaan` | Organisasi langsung berstatus `registrationStatus = verified`, `programStatus = active`, `isProgramActive = true`, serta akun pengaju langsung terdaftar sebagai `primary_admin` aktif. |
| **Kepesertaan Karyawan Tanpa Undangan (PB-06 & PB-13)** | `/register` (Karyawan) & `/login` | Karyawan yang mendaftar atau masuk tanpa kode undangan admin otomatis ditautkan ke organisasi demo default **`PT Contoh Sejahtera` (`ID-CONTOH-001`)** dengan status keanggotaan `ACTIVE` dan gaji pokok simulasi agar pengaturan **Orca Stream** (`/program/persetujuan` & `/orca-stream`) dapat langsung diuji. |
| **Verifikasi Identitas KYC Mitra (PB-27)** | `/verifikasi-kyc` | Pengajuan dengan 16 digit NIK dummy dan dokumen sampel simulasi langsung berstatus **`APPROVED` (`VERIFIED`)** tanpa menunggu callback manual. |
| **Pembukaan / Pengaitan Akun Investor SID (PB-28)** | `/akun-investor` | Pengajuan pembukaan akun baru atau pengaitan SID pada mitra berizin langsung berstatus **`ACTIVE`** dan membuat tautan `PartnerAccountLink` aktif. |
| **Pendaftaran Rekening Bank Utama (PB-30)** | `/pembayaran-rekening` | Pengajuan nomor rekening dummy (8–20 digit) langsung berstatus **`VERIFIED` & `ACTIVE`** sebagai rekening utama pencairan (dan otomatis menggantikan rekening utama sebelumnya secara atomik bila ada). |

### 3. Simulasi Konfirmasi Pembayaran & Settlement Order (PB-29 -> PB-31 -> PB-20)
1. Pastikan prasyarat akun terpenuhi (KYC `APPROVED`, Akun Investor `ACTIVE`, serta Persetujuan Program/Layanan aktif).
2. Buka `/pesan-investasi`, pilih produk Reksa Dana Pasar Uang (RDPU), isi nominal pembelian, jawab 3 pertanyaan refleksi *Orca Sonar*, lalu konfirmasi pesanan hingga memperoleh nomor referensi pesanan (`ORD-...`) berstatus `Menunggu Pembayaran`.
3. Pada tampilan rincian pesanan (`/pesan-investasi/[orderId]`), klik tombol **"Simulasi Konfirmasi Pembayaran & Settlement"**.
4. Sistem secara atomik akan mengonfirmasi pembayaran simulasi, mengalokasikan unit RDPU berdasarkan NAB referensi sandbox, mengubah status pesanan menjadi **`Selesai` (`COMPLETED`)**, dan menyinkronkan unit ke halaman **Portofolio (`/orca-stream/portofolio`)** serta **Riwayat Transaksi (`/orca-stream/riwayat`)**.

---

## Perintah Verifikasi Kualitas Kode

```bash
# Pemeriksaan tipe TypeScript
npm run type-check

# Kompilasi penuh produksi Next.js
npm run build
```
