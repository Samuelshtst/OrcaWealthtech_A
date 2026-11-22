# Prompt Execution Log: Orca Wealthtech

Format pencatatan sesi untuk menjamin transparansi perubahan arsitektur, basis kode, dan database.

---

## Sesi 8: 2026-11-23 — Implementasi Profil dan Pengaturan Akun (PB-09)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, dan dokumen profil di @product/auth/ (us9-profil-pengaturan-akun.md, uf9-profil-pengaturan-akun.md, wf9-profil-dan-pengaturan-akun.md, mo9-profil-dan-pengaturan-akun.html).
>
> Bangun halaman dan server action untuk melihat serta memperbarui profil dan pengaturan akun sesuai jenis akun yang sedang login di modules/auth/, hubungkan rutenya di app/, uji skenario berhasil dan gagal, lalu catat ke project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/schema.prisma`)**
- Menambahkan model baru `ProfileChangeRequest` (`profile_change_requests`) untuk mencatat permintaan perubahan field profil yang memerlukan verifikasi tambahan (seperti perubahan email pada AC-3/AF-03) tanpa langsung menimpa nilai aktif pada `users` (`id`, `userId` FK ke `users` dengan `onDelete: Cascade`, `fieldName`, `currentValue`, `requestedValue`, `status`, `verificationTokenHash`, `expiresAt`, `reviewedAt`, `createdAt`, `updatedAt`, dan indeks `[userId, fieldName, status]`).
- Menambahkan relasi balik opsional `profileChangeRequests ProfileChangeRequest[]` pada model `User` tanpa mengubah kolom SQL tabel yang dipakai fitur lain.
- Menjalankan migrasi `npx prisma migrate dev --name add-profile-change-request` (migrasi: `20261122202245_add_profile_change_request`) dan meng-generate Prisma Client v6.19.3.

**2. Modul Profil & Pengaturan Akun PB-09 (`modules/auth/`)**
- `types/profile.ts`: Definisi tipe domain profil lintas 3 peran (`EmployeeRoleProfileData`, `CompanyAdminRoleProfileData`, `IndividualRoleProfileData`), `PendingEmailChange`, `UserProfileData`, `ProfileFieldErrors`, serta kontrak hasil `LoadProfileResult`, `UpdateProfileResult`, dan `CancelEmailChangeResult`.
- `constants/profile.ts`: Microcopy Bahasa Indonesia baku sesuai `wf9` & `mo9`, regex validasi telepon/email, pemetaan label status akun/keanggotaan/perusahaan/individu, dan TTL pengajuan perubahan email (24 jam).
- `schemas/profile-schema.ts`: Skema Zod `profileUpdateSchema` dan `cancelEmailChangeSchema` dengan normalisasi telepon ke E.164 (`+628...`), normalisasi email (`trim + lowercase`), helper tampilan `formatPhoneForDisplay`, strip otomatis field terkunci (`accountType`, `role`, `accountStatus`, `companyId`, dll.), serta `toProfileFieldErrors`.
- `server/profile-service.ts`: Layanan `server-only` (`getUserProfileBySessionUser`, `updateUserProfileBySession`, `cancelPendingEmailChangeBySession`) untuk memuat data profil sesuai hak akses peran pengguna yang sedang login (AC-1), menolak akses profil orang lain tanpa membaca/mengubah data target (AC-4 / EF-04), menyimpan perubahan langsung secara atomik (AC-2 / AF-02), mencatat pengajuan perubahan email berstatus `pending_verification` tanpa mengubah `users.email` aktif (AC-3 / AF-03), menolak email duplikat (`EMAIL_TAKEN`), serta menangani gangguan database secara aman (EF-02 / EF-05).
- `actions/profile-action.ts`: Server Actions Next.js (`getProfileAction`, `updateProfileAction`, `cancelPendingEmailChangeAction`) dengan verifikasi sesi `getCurrentSession()`, validasi ulang Zod sisi server, proteksi kepemilikan data, dan `revalidatePath`.
- `components/profile-shell.tsx`: Tata letak Pola B (sidebar desktop `240px` `#0B192C` + mobile sticky header `64px` & bottom nav `48px`) dengan navigasi `Dashboard` dan `Profil Saya`.
- `components/profile-view-card.tsx`: Mode Lihat menampilkan kartu identitas + lencana peran & status, kartu `Informasi Akun` sesuai peran (`employee`: perusahaan/keanggotaan/NIP terkunci + departemen/jabatan opsional; `company_admin`: perusahaan/status/email perusahaan terkunci + jabatan perwakilan; `individual`: afiliasi/tier/status layanan terkunci tanpa kolom perusahaan), lencana `Menunggu Verifikasi` + tombol `Batalkan Pengajuan` saat ada perubahan email pending, tombol `Edit Profil`, info AF-01, serta kartu `Pengaturan Akun` (status verifikasi, tanggal akun, dan `LogoutButton`).
- `components/profile-edit-form.tsx`: Mode Edit dengan validasi inline (`EF-03`), tinggi sentuh minimum `48px`, fokus ring `#48CFCB`, badge `Perlu verifikasi` pada kolom Email, field terkunci `aria-readonly` dengan ikon `Lock`, serta tombol `Simpan Perubahan` (`Menyimpan...`) & `Batal`.
- `components/profile-status-screen.tsx`: Tampilan state Loading (skeleton `#E2E8F0`), EF-01 (`Sesi Berakhir`), EF-02 (`Profil Tidak Dapat Dimuat` + `Muat Ulang`), dan EF-04 (`Akses Ditolak` + `Kembali ke Profil Saya`).
- `views/profile-settings-view.tsx`: Orkestrator client state untuk mode Lihat/Edit, validasi klien & server, banner AF-02/AF-03/EF-05 (`Coba Lagi`), dan pemulihan sesi/pemuatan ulang.
- `components/user-profile-menu.tsx`, `views/dashboard-preview.tsx`, dan `index.ts`: Menambahkan navigasi `"Profil Saya"` menuju `/profil` serta ekspor client-safe modul profil.

**3. Thin Routes (`app/`)**
- `app/profil/page.tsx`: Rute tipis terproteksi sesi untuk melihat & memperbarui profil sendiri, sekaligus menolak query `?userId=<id-lain>` (EF-04) sebelum mengambil data target.
- `app/profil/[userId]/page.tsx`: Rute tipis pelindung akses berbasis ID — menolak akses ke `userId` milik pengguna lain dengan layar `Akses Ditolak` (EF-04) tanpa membocorkan data, serta mengarahkan ID milik sendiri ke `/profil`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-profile-change-request`: ✅ Sukses (migrasi `20261122202245_add_profile_change_request` diterapkan, Prisma Client v6.19.3 ter-generate).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 mengompilasi seluruh rute termasuk `/profil` dan `/profil/[userId]`).
- Pengujian otomatis skenario berhasil & gagal (`verify-profile.mjs`): ✅ Lolos (`ALL_PB09_PROFILE_TESTS_PASSED`):
  - Validasi Zod (EF-03 format/kolom kosong, normalisasi E.164 & email, strip field terkunci).
  - Skenario berhasil melihat profil 3 peran (`employee`, `company_admin`, `individual`) sesuai hak akses (AC-1).
  - Skenario berhasil pembaruan langsung tanpa verifikasi untuk 3 peran (AC-2 / AF-02).
  - Skenario berhasil pengajuan perubahan email menunggu verifikasi tanpa menimpa email aktif + pembatalan pengajuan (AC-3 / AF-03).
  - Skenario gagal email duplikat (`EMAIL_TAKEN`), akun nonaktif/tidak ditemukan, serta akses profil orang lain via service & HTTP `/profil/[userId]` & `/profil?userId=...` (AC-4 / EF-04 tanpa kebocoran data).
  - Skenario gagal tanpa sesi & setelah sesi dicabut (`307` redirect ke `/login?reason=auth_required` — EF-01) dan HTTP `200 OK` untuk ketiga peran. Data uji dibersihkan otomatis.

---

## Sesi 7: 2026-11-23 — Implementasi Pendaftaran Customer Individu (PB-08)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, pola kode di modules/auth/, serta dokumen pendaftaran customer individu di @product/auth/ (us8-pendaftaran-customer-individu.md, uf8-pendaftaran-customer-individu.md, wf8-pendaftaran-customer-individu.md, mo8-pendaftaran-customer-individu.html).
>
> Tambahkan tabel/relasi customer individu di db/schema.prisma, jalankan npx prisma migrate dev --name add-customer-profile, lalu bangun form, validasi Zod, dan server action-nya di modules/auth/ beserta rute tipisnya di app/. Catat aktivitas ini di project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/schema.prisma`)**
- Menambahkan model ternormalisasi `CustomerProfile` (`customer_profiles`) berelasi 1:1 dengan `User` (`id`, `userId` unik dengan `onDelete: Cascade`, `affiliationType`, `serviceAccessTier`, `serviceStatus`, `limitationAcknowledged`, `limitationAcknowledgedAt`, `createdAt`, `updatedAt`, beserta indeks `serviceStatus` dan `serviceAccessTier`) tanpa mengubah tabel yang digunakan fitur lain secara destruktif.
- Menambahkan relasi balik opsional `customerProfile CustomerProfile?` pada model `User`.
- Menjalankan migrasi `npx prisma migrate dev --name add-customer-profile` (migrasi: `20261122201449_add_customer_profile`) dan meng-generate Prisma Client v6.19.3.

**2. Modul Autentikasi PB-08 (`modules/auth/`)**
- `types/individu.ts`: Definisi tipe domain `CustomerAffiliationType`, `CustomerServiceAccessTier`, `CustomerServiceStatus`, `IndividuErrorCode`, `IndividuFieldName`, `IndividuFormValues`, `IndividuRegistrationResult`, `CustomerServiceScopeKey`, dan `ServiceAccessCheckResult`.
- `constants/individu.ts`: Status awal akun/layanan individu (`pending_verification`, `pending_completion`, `independent`, `individual_standard`), regex validasi email & telepon Indonesia, microcopy baku Bahasa Indonesia sesuai `wf8` & `mo8`, serta matriks kebijakan akses layanan individu vs mitra (`INDIVIDUAL_SERVICE_ACCESS_MAP`).
- `schemas/individu-schema.ts`: Skema validasi Zod (`individuRegistrationSchema` dan `serviceAccessCheckSchema`) dengan normalisasi email (`trim + lowercase`), normalisasi telepon Indonesia ke E.164 (`+628...`), validasi kata sandi minimal 8 karakter (maksimum 72 byte bcrypt-safe), pembuangan otomatis field tak dikenal seperti kode perusahaan (AC-01), dan helper `toIndividuFieldErrors`.
- `server/register-customer.ts`: Layanan `server-only` (`registerCustomerIndividu` dan `evaluateCustomerServiceAccess`) untuk pengecekan email duplikat pada `users` + penanganan race condition `P2002`, hashing kata sandi dengan `bcryptjs`, transaksi atomik pembuatan `User` (`accountType: 'individual'`, `role: 'individual'`, `accountStatus: 'pending_verification'`, `emailVerified: false`) + `RegistrationConsent` (`terms_of_use` & `privacy_notice`) + `IndividualRegistrationDetail` + `CustomerProfile`, penanganan error layanan/database aman tanpa konfirmasi palsu, serta evaluasi otorisasi layanan mitra di sisi server (AC-03 / EF-04).
- `actions/individu-action.ts`: Server Actions Next.js (`registerCustomerAction` & `checkIndividualServiceAccessAction`) untuk validasi ulang Zod sisi server, ekstraksi metadata IP/User-Agent, pendaftaran akun, dan verifikasi pembatasan layanan mitra.
- `components/individu-registration-form.tsx`: Komponen formulir Customer Individu tanpa kolom kode perusahaan (AF-01) dengan 4 input bertanda `*` (tinggi sentuh minimal `48px`, ikon `lucide-react` stroke 2px), toggle mata `48x48px` + indikator kekuatan sandi 4 segmen, callout tanpa kode perusahaan (`Ticket`), checkbox persetujuan wajib + pemahaman batasan layanan, info batasan layanan mitra (`Info`), state loading `"Membuat Akun..."`, serta tombol `Kembali`.
- `components/individu-success-view.tsx`: Layar konfirmasi sukses AC-02 (`Akun Berhasil Dibuat`, badge `Menunggu Verifikasi`, kartu `Ringkasan Akun`, tombol `Masuk`, dan tombol `Buka Layanan Mitra`) serta layar batasan akses layanan mitra EF-04 (`Layanan Dibatasi`, kartu peringatan `#F59E0B`) yang terverifikasi via server action.
- `views/individu-registration-view.tsx`: Tampilan PB-08 terpadu dalam `AuthShell`, validasi klien, banner dinamis (Empty, EF-02 email duplikat dengan tautan langsung `Masuk`, EF-05 gangguan layanan dengan tombol `Coba Lagi`), dan modal konfirmasi keluar AF-02 (`Keluar dari pendaftaran?` → `Tetap di Sini` / `Ya, Keluar`).
- `index.ts`: Menambahkan ekspor client-safe untuk `IndividuRegistrationView`, konstanta, skema, dan tipe pendaftaran individu.

**3. Thin Route Layer (`app/`)**
- `app/daftar/individu/page.tsx`: Mengganti placeholder `RegistrationStepPreview` menjadi rute tipis yang mendelegasikan langsung ke `<IndividuRegistrationView />`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-customer-profile`: ✅ Sukses (migrasi `20261122201449_add_customer_profile` diterapkan, Prisma Client v6.19.3 ter-generate).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 berhasil mengompilasi 11 halaman termasuk `/daftar/individu`).
- Uji integrasi database & validasi (`verify-individu.mjs`): ✅ Lolos (`ALL_INDIVIDU_DB_AND_VALIDATION_TESTS_PASSED`) — normalisasi email/telepon & strip field tak dikenal tanpa kode perusahaan (AC-01), penolakan input tidak valid & persetujuan kosong (EF-01, EF-03), transaksi atomik `User` + `RegistrationConsent` + `IndividualRegistrationDetail` + `CustomerProfile` (AC-02), penolakan duplikasi email `P2002` (EF-02), kompatibilitas tabel PB-06/PB-07, dan pembersihan data uji otomatis.

---

## Sesi 6: 2026-11-23 — Implementasi Pendaftaran Perusahaan (PB-07)

### 1. Perintah Pengguna
> Baca @AGENTS.md, @db/schema.prisma, struktur kode pendaftaran karyawan di modules/auth/ sebagai referensi pola, serta dokumen pendaftaran perusahaan di @product/auth/ (us7-pendaftaran-perusahaan.md, uf7-pendaftaran-perusahaan.md, wf7-pendaftaran-perusahaan.md, mo7-pendaftaran-perusahaan.html).
>
> Tambahkan tabel/relasi perusahaan di db/schema.prisma, jalankan npx prisma migrate dev --name add-perusahaan-profile, lalu bangun form, validasi Zod, dan server action pendaftaran perusahaan di modules/auth/ beserta rute tipisnya di app/. Catat aktivitas ini di project/prompt-log.md

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/schema.prisma`)**
- Memperluas model `Company` (backward-compatible terhadap PB-04 dan PB-06) dengan kolom `companyEmail String? @unique`, `registrationStatus String @default("pending_verification")`, `programStatus String @default("pending_activation")`, `registeredByUserId String?`, relasi `registeredBy` ke `User`, serta relasi 1:1 `profile` ke `CompanyProfile`.
- Menambahkan model baru `CompanyProfile` (`company_profiles`) untuk menyimpan detail badan usaha dan kontak perwakilan secara ternormalisasi (`companyId`, `legalName`, `registrationNumber`, `businessAddress`, `contactName`, `contactEmail`, `contactPhone`, `authorizedRepresentative`, `registeredByUserId`, `createdAt`, `updatedAt`).
- Menambahkan relasi balik `registeredCompanies` dan `companyProfiles` pada model `User`.
- Menjalankan migrasi database: `npx prisma migrate dev --name add-perusahaan-profile` (migrasi: `20261122200408_add_perusahaan_profile`) dan `npx prisma generate`.

**2. Modul Autentikasi PB-07 (`modules/auth/`)**
- `types/perusahaan.ts`: Definisi tipe domain `CompanyRegistrationStatus`, `CompanyProgramStatus`, `PerusahaanErrorCode`, `PerusahaanFieldName`, `PerusahaanFormValues`, dan `PerusahaanRegistrationResult`.
- `constants/perusahaan.ts`: Konstanta status awal (`pending_verification` / `pending_activation`), pola regex email/telepon/nomor registrasi, nilai awal form, dan microcopy baku Bahasa Indonesia sesuai `wf7` & `mo7`.
- `schemas/perusahaan-schema.ts`: Skema validasi Zod (`perusahaanRegistrationSchema`) dengan normalisasi email (`trim + lowercase`), normalisasi telepon ke E.164 (`+628...`), validasi nomor registrasi badan usaha, kewajiban persetujuan kewenangan, dan helper `toPerusahaanFieldErrors`.
- `server/register-company.ts`: Layanan `server-only` (`registerCompanyProfile`) untuk pemeriksaan duplikasi email perusahaan (pada `companies` & `company_profiles` serta penanganan race condition `P2002`), penyimpanan atomik `Company` (`isProgramActive: false`, `registrationStatus: 'pending_verification'`, `programStatus: 'pending_activation'`) + `CompanyProfile` (+ `CompanyRegistrationRequest` & upsert `RegistrationConsent` apabila sesi pengguna aktif), serta pemetaan error layanan/database aman tanpa konfirmasi palsu.
- `actions/perusahaan-action.ts`: Server Action Next.js (`registerPerusahaanAction`) untuk validasi ulang Zod sisi server, ekstraksi metadata IP/User-Agent, dan pemanggilan `registerCompanyProfile`.
- `components/perusahaan-registration-form.tsx`: Komponen formulir 2 seksi bernomor (*1. Data Badan Usaha* & *2. Data Kontak Perwakilan*), seluruh input dan tombol dengan tinggi sentuh minimum `48px`, ikon `lucide-react` stroke 2px, kotak persetujuan kewenangan, info callout, dan state loading `"Mengirim Pengajuan..."`.
- `components/perusahaan-success-view.tsx`: Layar konfirmasi penerimaan pengajuan (AC-06) dengan lencana status `Menunggu Verifikasi` (`#F59E0B`), kartu `Ringkasan Pengajuan`, info aktivasi program, serta tombol navigasi lanjutan.
- `views/perusahaan-registration-view.tsx`: Tampilan PB-07 terpadu dalam `AuthShell`, validasi klien, banner dinamis (Empty, EF-02 email duplikat, EF-03 gangguan layanan dengan tombol `Coba Lagi`), dan modal dialog konfirmasi pembatalan `Keluar dari pendaftaran?` (EF-04).
- `index.ts`: Menambahkan ekspor client-safe untuk `PerusahaanRegistrationView`, konstanta, skema, dan tipe pendaftaran perusahaan.

**3. Thin Route Layer (`app/`)**
- `app/daftar/perusahaan/page.tsx`: Mengganti placeholder `RegistrationStepPreview` menjadi rute tipis yang mendelegasikan langsung ke `<PerusahaanRegistrationView />`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-perusahaan-profile` & `npx prisma generate`: ✅ Sukses (migrasi `20261122200408_add_perusahaan_profile` diterapkan, Prisma Client v6.19.3 ter-generate).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 berhasil mengompilasi seluruh rute termasuk `/daftar/perusahaan`).
- Uji integrasi database & validasi (`verify-perusahaan.mjs`): ✅ Seluruh 5 skenario lolos (validasi & normalisasi Zod, penyimpanan `Company` + `CompanyProfile` berstatus menunggu, penolakan duplikasi `P2002`, relasi `registeredByUserId` + `CompanyRegistrationRequest`, serta kompatibilitas PB-04/PB-06). Data uji dibersihkan otomatis.

---

## Sesi 5: 2026-11-23 — Implementasi Pendaftaran & Verifikasi Karyawan (PB-06)

### 1. Perintah Pengguna
> /plan Baca @AGENTS.md, @db/schema.prisma, dan dokumen pendaftaran karyawan di @product/auth/ (us6-pendaftaran-verifikasi-karyawan.md, uf6-pendaftaran-verifikasi-karyawan.md, wf6-pendaftaran-dan-verifikasi-karyawan.md, mo6-pendaftaran-dan-verifikasi-karyawan.html).
> Tambahkan tabel/relasi profil karyawan di db/schema.prisma (tanpa merusak tabel yang sudah ada), jalankan npx prisma migrate dev --name add-karyawan-profile, lalu bangun form, validasi Zod, dan server action-nya di modules/auth/ beserta rute tipis di app/. Tampilkan rencana terlebih dahulu.

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/schema.prisma`)**
- Menambahkan kolom `companyCode String? @unique` dan `isProgramActive Boolean @default(true)` pada model `Company`.
- Menambahkan model `EmployeeProfile` untuk mencatat profil keanggotaan resmi karyawan (`userId`, `companyId`, `employeeNumber`, `department`, `jobPosition`, `verificationMethod`, `membershipStatus`, `verifiedAt`) dengan relasi ke `User` dan `Company`.
- Menambahkan model `CompanyInvitation` untuk validasi kode undangan berbatas waktu dan kuota secara aman (`codeHash`, `maxUses`, `usedCount`, `status`, `expiresAt`).
- Menjalankan migrasi database: `npx prisma migrate dev --name add-karyawan-profile` (migrasi: `20261122195304_add_karyawan_profile`).

**2. Modul Autentikasi (`modules/auth/`)**
- `types/karyawan.ts`: Definisi tipe domain metode verifikasi, status keanggotaan karyawan, dan struktur hasil server action.
- `constants/karyawan.ts`: Microcopy baku Bahasa Indonesia, regex format identifikasi perusahaan dan kode undangan, serta data tab navigasi.
- `schemas/karyawan-schema.ts`: Skema validasi Zod (`karyawanVerificationSchema`) dengan validasi regex format `^[A-Za-z0-9-]{4,}$` (identitas perusahaan) dan `^[A-Za-z0-9-]{6,}$` (kode undangan).
- `server/link-employee-company.ts`: Layanan server-side verifikasi perusahaan/undangan, pengecekan keaktifan program investasi, verifikasi batas pemakaian undangan via hash SHA-256, pengecekan keanggotaan ganda/eksisting, serta transaksi atomik Prisma untuk upsert `EmployeeProfile` dan `EmployeeRegistrationDetail`.
- `actions/karyawan-action.ts`: Server action Next.js (`verifyAndLinkKaryawanAction`) untuk validasi ulang payload dan pemanggilan layanan secara aman.
- `components/karyawan-verification-form.tsx`: Komponen formulir metode identifikasi (tab switcher, touch target $\ge 48\text{px}$, state loading `Memverifikasi...`, state selesai `Akun Terhubung`, dan tombol ubah jenis akun).
- `components/karyawan-membership-card.tsx`: Komponen kartu status keanggotaan (empty state dengan tombol "Isi Formulir", loading skeleton pulse, dan status badge `Aktif`, `Belum Tersedia`, `Menunggu Verifikasi`).
- `views/karyawan-registration-view.tsx`: Tampilan halaman PB-06 terpadu menggunakan layout Pola A `AuthShell`, banner notifikasi dinamis (EF-01 s/d EF-06, Sukses AC-09), serta modal dialog konfirmasi pencegahan kehilangan data saat kembali ke pemilihan jenis akun.
- `index.ts`: Ekspor `KaryawanRegistrationView` ke barrel file modul auth.

**3. Thin Route Layer (`app/`)**
- `app/daftar/karyawan/page.tsx`: Mengganti placeholder lama dengan adapter tipis yang mendelegasikan langsung ke `<KaryawanRegistrationView />`.

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-karyawan-profile`: ✅ Sukses (migrasi `20261122195304_add_karyawan_profile` diterapkan, Prisma Client di-generate).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 berhasil melakukan kompilasi produksi seluruh rute, termasuk rute statis `/daftar/karyawan`).

---

## Sesi 5: 2026-11-23 — Implementasi Pemilihan & Validasi Jenis Akun (PB-05)

### 1. Perintah Pengguna
> /plan Baca @AGENTS.md, @db/schema.prisma, dan dokumen pemilihan jenis akun di @product/auth/ (us5-pemilihan-validasi-jenis-akun.md, uf5-pemilihan-validasi-jenis-akun.md, wf5-pemilihan-dan-validasi-jenis-akun.md, mo5-pemilihan-dan-validasi-jenis-akun.html).
> Tugas:
> - Sesuaikan enum/kolom role di db/schema.prisma jika diperlukan dan jalankan npx prisma migrate dev --name add-account-type.
> - Buat halaman dan logika pemilihan serta validasi jenis akun di modules/auth/ beserta rute tipisnya di app/ agar mengarahkan pengguna ke alur pendaftaran yang sesuai (Karyawan, Perusahaan, atau Customer Individu).
> - Tampilkan rencana perubahan skema dan rute terlebih dahulu.

### 2. Perubahan yang Dilakukan

**1. Database Layer (`db/`) & Migrasi Prisma**
- Menambahkan kolom `role String?` pada model `User` di `db/schema.prisma` yang merefleksikan peran pengguna secara eksplisit (`employee | company_admin | individual`) berdampingan dengan kolom `accountType` yang sudah ada.
- Menjalankan migrasi `npx prisma migrate dev --name add-account-type` menghasilkan migrasi `20261122194701_add_account_type` dan meng-generate Prisma Client terbaru.

**2. Modul Autentikasi PB-05 (`modules/auth/`)**
- `constants/account-types.ts`: Memperluas definisi `AccountTypeOption` dengan metadata lengkap (`requirement`, `redirectNotice`, `targetPath`) dan pesan galat standar `ACCOUNT_TYPE_ERRORS` (EF-01, EF-02, EF-03).
- `schemas/account-type-schema.ts`: Skema validasi Zod `accountTypeSelectionSchema` untuk validasi tipe akun yang diakui.
- `components/account-type-card.tsx`: Komponen kartu radio interaktif dengan aksesibilitas WAI-ARIA, keyboard arrow navigation, icon Lucide 48px, deskripsi, syarat awal, dan indikator terpilih.
- `components/account-type-summary.tsx`: Komponen ringkasan pilihan dinamis (nama akun terpilih, syarat awal, dan banner informatif *[i] Memilih jenis akun belum membuat akun Anda*).
- `views/account-type-selection-view.tsx`: Tampilan view utama PB-05 dengan layout `AuthShell`, state machine lengkap (default, active, EF-01 di bawah kartu, EF-02 banner alert di atas kartu, EF-03 error pemuatan dengan tombol *Coba Lagi*, serta alur sukses pengalihan rute ke PB-06, PB-07, atau PB-08).
- `views/registration-step-preview.tsx`: Tampilan tinjauan tahap lanjutan pendaftaran yang memuat informasi pratinjau PB-06, PB-07, atau PB-08.
- `index.ts`: Barrel export untuk komponen, skema, dan view baru.

**3. Rute Tipis (`app/`)**
- `app/daftar/jenis-akun/page.tsx`: Rute tipis utama PB-05 yang mendelegasikan render ke `<AccountTypeSelectionView />`.
- `app/daftar/page.tsx`: Rute tipis yang otomatis me-redirect ke `/daftar/jenis-akun`.
- `app/daftar/karyawan/page.tsx`: Rute tipis tujuan alur pendaftaran Karyawan (PB-06).
- `app/daftar/perusahaan/page.tsx`: Rute tipis tujuan alur pendaftaran Perusahaan (PB-07).
- `app/daftar/individu/page.tsx`: Rute tipis tujuan alur pendaftaran Customer Individu (PB-08).

### 3. Status Verifikasi
- `npx prisma migrate dev --name add-account-type`: ✅ Migrasi sukses diaplikasikan ke database SQLite `dev.db`.
- Pengujian unit & integrasi Prisma (`scratch/verify-account-type.cjs`): ✅ Semua lolos (pemetaan opsi ke rute tujuan, validasi Zod positif dan negatif, serta operasi create/query/delete `User` dengan kolom `role` dan `accountType`).
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos 100% tanpa galat webpack (berhasil mengompilasi rute statis & dinamis Next.js: `/`, `/daftar`, `/daftar/jenis-akun`, `/daftar/karyawan`, `/daftar/perusahaan`, `/daftar/individu`, `/dashboard/[role]`, `/login`, `/register`).

---

## Sesi 4: 2026-11-23 — Implementasi Alur Login & Logout (PB-02 & PB-03)

### 1. Perintah Pengguna
> Baca `AGENTS.md`, `db/schema.prisma`, dan dokumen login serta logout di `product/auth/` (`us2-login.md`, `wf2-login.md`, `mo2-login.html`, `dt2-login.md`, `us3-logout.md`, `uf3-logout.md`, `wf3-logout.md`, `mo3-logout.html`).
> Tugas:
> - Implementasikan alur login (verifikasi email & bcrypt, pembuatan token JWT di cookie httpOnly) serta alur logout (penghapusan cookie sesi dan redirect) di `modules/auth/`.
> - Buat rute tipis di `app/login/page.tsx` dan komponen tombol/aksi logout di `shared/` atau `modules/auth/`.
> - Tampilkan rencana implementasi terlebih dahulu sebelum menulis kode.

### 2. Perubahan yang Dilakukan

**1. Konfigurasi & Dependensi (Tanpa Migrasi Database Baru)**
- Pasang dependensi `jose` untuk penandatanganan & verifikasi JWT HS256 (memanfaatkan model `User` dan `UserSession` yang sudah tersedia pada `db/schema.prisma`).
- Tambahkan konfigurasi `JWT_SECRET` pada `.env` dan `.env.example`.

**2. Pembaruan Komponen UI Shared & Auth (Backward-Compatible)**
- `shared/components/ui/modal.tsx`: Menambahkan prop opsional `loadingText`, atribut aksesibilitas `role="dialog"` dan `aria-modal="true"`, serta proteksi penutupan dialog saat `isLoading === true`.
- `modules/auth/components/auth-shell.tsx`: Menambahkan props opsional (`heading`, `description`, `securityNote`, `cardClassName`) dengan nilai default tetap milik Register, sehingga Login dapat menampilkan ilustrasi & teks panel kiri sesuai `wf2-login.md` / `mo2-login.html` tanpa memengaruhi modul lain.
- `modules/auth/components/form-alert.tsx`: Menambahkan dukungan `tone="warning"` (ikon `Clock`), prop `pill` (*Menunggu Verifikasi*), serta `progressBar` untuk umpan balik visual saat redirect sukses.

**3. Modul Autentikasi PB-02 & PB-03 (`modules/auth/`)**
- `types/login.ts`: Definisi tipe domain login, logout, sesi aktif (`AuthenticatedSession`), dan query notice (`logged_out`, `session_expired`, `auth_required`).
- `constants/login.ts`: Peta tujuan dashboard 3 peran (`employee` → `/dashboard/employee`, `company_admin` → `/dashboard/company`, `individual` → `/dashboard/individual`), microcopy validasi form, banner status A1–A8 (`mo2-login.html`), serta teks dialog konfirmasi & galat Logout E1/E2 (`wf3-logout.md`).
- `schemas/login-schema.ts`: Skema validasi Zod `loginSchema` (normalisasi email trim + lowercase dan validasi field wajib).
- `server/session.ts`: Pengelolaan sesi Stateful JWT (penandatanganan JWT HS256, verifikasi JWT, SHA-256 `sessionTokenHash` pada `user_sessions`, cookie `orca_session` bertanda `httpOnly`, `sameSite: 'lax'`, `secure` di lingkungan produksi, masa berlaku 7 hari, validasi sesi `getCurrentSession()`, dan penjaga halaman privat `requireSession()`).
- `server/authenticate-user.ts`: Normalisasi email, verifikasi `bcryptjs` (dengan dummy compare konstan untuk mencegah kebocoran user via *timing enumeration*), evaluasi kelayakan akun (`disabled`, `pending_verification`, `emailVerified`) hanya setelah kata sandi cocok, pembuatan sesi + cookie `httpOnly`, dan pemetaan error aman.
- `server/revoke-session.ts`: Revokasi sesi idempotent (`revokedAt = now()`) pada `user_sessions` dengan pembersihan cookie hanya setelah server mengonfirmasi revokasi; penanganan aman untuk sesi kedaluwarsa/tidak valid (A1), permintaan berulang (A2), dan kegagalan layanan (E1/E2).
- `actions/login-action.ts` & `actions/logout-action.ts`: Server Actions validasi ulang & eksekusi login/logout.
- `components/login-form.tsx` & `views/login-page.tsx`: Antarmuka Login Pola A, area sentuh minimal 48px, toggle mata kata sandi 48×48px, validasi format email saat `blur`, pembersihan galat saat mengetik, penanganan seluruh state error/warning/loading/success, serta banner notifikasi pasca-logout.
- `components/logout-button.tsx` & `components/user-profile-menu.tsx`: Komponen tombol `LogoutButton`, `LogoutConfirmModal` (*"Keluar dari akun?"* → *"Ya, Keluar"* / *"Batal"* / *"Coba Lagi"*), dan `UserProfileMenu` dropdown header dashboard sesuai `wf3-logout.md`.
- `views/dashboard-preview.tsx`: Tampilan area privat Pola B (sidebar 240px `#0B192C` + header profil + ringkasan sesi aktif) untuk verifikasi end-to-end redirect berbasis peran dan alur logout.
- `index.ts`: Ekspor client-safe untuk komponen, view, dan tipe login/logout.

**4. Rute Tipis (`app/`)**
- `app/login/page.tsx`: Rute tipis Login (otomatis redirect ke dashboard peran jika sesi sudah aktif; meneruskan `searchParams.reason` ke `LoginPageView`).
- `app/dashboard/[role]/page.tsx`: Rute tipis dashboard terproteksi `requireSession([expectedRole])` untuk `employee`, `company`, dan `individual`.

### 3. Status Verifikasi
- `npm run type-check`: ✅ Lolos (`tsc --noEmit` exit code 0).
- `npm run build`: ✅ Lolos (Next.js 14.2.24 sukses mengompilasi `/`, `/register`, `/login` sebagai dynamic route, dan `/dashboard/[role]` sebagai dynamic route).
- Uji unit & integrasi database (`verifyAndCreateSession`, `validateSessionToken`, `revokeSessionByToken`, `loginSchema`): ✅ Lolos (`ALL_AUTH_UNIT_AND_DB_TESTS_PASSED`) — validasi input & normalisasi email, keseragaman error kredensial salah, penolakan akun `pending_verification`/`emailVerified: false`/`disabled` tanpa membuat sesi, login sukses 3 peran dengan `sessionTokenHash` ter-hash, revokasi sesi + penolakan replay token, idempotensi logout berulang, dan penanganan token kosong/tidak valid.
- Uji HTTP end-to-end terhadap server Next.js (`next start`): ✅ Lolos (`ALL_HTTP_AND_SESSION_CHECKS_PASSED`) — render `/login` + 3 banner `reason`, redirect 307 halaman privat tanpa sesi, akses 200 OK dashboard 3 peran dengan cookie `orca_session`, proteksi lintas peran, redirect `/login` saat sudah login, penolakan akses (307) setelah sesi dicabut, serta keutuhan data akun. Seluruh data uji dibersihkan otomatis.

---

## Sesi 3: 2026-11-23 — Implementasi Skema Database & Modul Register (PB-04)

### 1. Perintah Pengguna
> Baca dokumen register (us4, uf4, wf4, mo4) dan dt2-login. Susun skema database awal di `db/schema.prisma`, jalankan migrasi `init-auth`, rancang modul register di `modules/auth/`, dan rute tipis `app/register/page.tsx`. Tampilkan rencana sebelum menulis kode.

### 2. Perubahan yang Dilakukan

**1. Infrastruktur & Database**
- Pasang dependensi: `@prisma/client@^6`, `zod@^4`, `bcryptjs@^3`, `server-only`, `prisma@^6` (dev).
- Buat `db/schema.prisma` (7 model): `User`, `UserSession`, `RegistrationConsent`, `EmployeeRegistrationDetail`, `IndividualRegistrationDetail`, `Company`, `CompanyRegistrationRequest`.
- Jalankan `npx prisma migrate dev --name init-auth` → migrasi `20261122183650_init_auth`.
- Buat `.env`, `.env.example`; tambahkan `db/*.db*` ke `.gitignore`.
- Tambahkan scripts `db:generate`, `db:migrate`, `db:studio`, `postinstall` di `package.json` + kunci `prisma.schema`.
- Buat `shared/lib/prisma.ts` (singleton PrismaClient, server-only).

**2. Pindahkan Logo & Perbarui Tautan**
- Pindahkan `modules/landing_page/components/orca-logo.tsx` → `shared/components/brand/orca-logo.tsx`.
- Perbarui import di `landing-header.tsx`, `landing-footer.tsx`.
- Ubah tautan `/auth/register` → `/register` dan `/auth/login` → `/login` di `hero-section.tsx`, `cta-section.tsx`, `landing-header.tsx`, `landing-footer.tsx`.
- Hapus re-export logo dari `modules/landing_page/index.ts`.

**3. Modul `modules/auth/`**
- `types/register.ts` — tipe domain: AccountType, AccountStatus, RegisterFormValues, RegisterResult.
- `constants/register.ts` — microcopy wf4, dokumen persetujuan, status awal, pesan sukses/error.
- `constants/account-types.ts` — opsi jenis akun (ikon, label, deskripsi, CTA).
- `schemas/register-schema.ts` — discriminatedUnion Zod (email, ponsel E.164, password bcrypt-safe, field perusahaan).
- `lib/password-strength.ts` — indikator Lemah/Sedang/Kuat (UI saja).
- `server/password.ts` — hashPassword / verifyPassword (bcryptjs, cost 12), server-only.
- `server/register-account.ts` — transaksi Prisma ($transaction) + pemetaan error (EMAIL_TAKEN, SERVICE_UNAVAILABLE, SAVE_FAILED).
- `actions/register-action.ts` — server action: validasi ulang + catat IP/user-agent + panggil registerAccount.
- `components/auth-shell.tsx` — layout Pola A (panel kiri #0B192C + kartu form kanan).
- `components/account-type-picker.tsx` — radiogroup 3 kartu, keyboard nav, galat E1.
- `components/register-form.tsx` — formulir dinamis per peran, grup Perusahaan, banner info, loading.
- `components/password-field.tsx` — toggle Eye/EyeOff 48×48 + indikator kekuatan.
- `components/consent-checkbox.tsx` — checkbox persetujuan wajib + tautan dokumen.
- `components/form-alert.tsx` — banner error/info/success (A2, E3, E4).
- `components/register-success.tsx` — Layar 3: banner sukses + badge Menunggu Verifikasi + ringkasan.
- `views/register-page.tsx` — state machine pick → form → done, modal A1 lewat shared Modal.
- `index.ts` — barrel export.

**4. Rute Tipis**
- `app/register/page.tsx` — metadata + `<RegisterPageView />`.

### 3. Status Verifikasi
- `npm run type-check`: ✅ lolos.
- `npm run build`: ✅ lolos (`/` statis, `/register` statis).
- Uji integrasi (9 skenario): ✅ semua lolos — ketiga peran, normalisasi email, email duplikat, race condition, isolasi field peran, validasi server 5 kasus, rollback transaksi.
- Data uji dibersihkan setelah selesai.

---

## Sesi 1: 2026-11-23 — Standarisasi Arsitektur & Ekstraksi Design System (Tahap 1)

### 1. Perintah Pengguna
> Baca @GEMINI.md, @AGENTS.md, @product/general/tech-stack.md, dan @product/general/brand_guideline_orca_wealthtech.md.
> Tugas tahap 1:
> - Perbarui AGENTS.md (tanpa menghapus blok nextjs-agent-rules) dan product/general/tech-stack.md agar sesuai standar: app/ hanya rute tipis, kode fitur di modules/<fitur>/ berpasangan dengan product/<fitur>/, satu db/schema.prisma untuk semua fitur (schema-first), dan wajib mencatat ringkasan sesi ke project/prompt-log.md.
> - Ekstrak seluruh palet warna, tipografi, dan aturan styling dari brand_guideline_orca_wealthtech.md ke dalam konfigurasi Tailwind / globals.css dan komponen dasar di shared/ agar ke depan kita tidak perlu membaca file markdown guideline tersebut lagi.
> - Tampilkan rencana perubahan terlebih dahulu sebelum mengedit file.

### 2. Tindakan yang Dilakukan
1. **Pembaruan Aturan Agen & Arsitektur:**
   - Memperbarui `AGENTS.md` dengan menyematkan blok `<!-- nextjs-agent-rules -->`: mengunci prinsip *thin routes* pada `app/`, pengelompokan kode modular di `modules/<fitur>/` yang berpasangan 1:1 dengan `product/<fitur>/`, satu `db/schema.prisma` terpusat (*schema-first*), serta kewajiban pencatatan ke `project/prompt-log.md`.
   - Memperbarui `product/general/tech-stack.md` untuk mencerminkan App Router tipis, spesifikasi Prisma schema-first, Tailwind CSS, Google Fonts, serta aturan ergonomi sentuh minimum 48px.
2. **Setup Konfigurasi Next.js & Tailwind CSS:**
   - Membuat `package.json` dengan dependensi Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide React, clsx, dan tailwind-merge.
   - Membuat `tsconfig.json` dengan path alias `@/*`.
   - Membuat `tailwind.config.ts` mengekstrak seluruh palet warna Orca (Primary `#0B192C`, Secondary `#1A5F7A`, Accent `#48CFCB`, Surface, Border, Ink, dan Semantic Status), font `Plus Jakarta Sans` & `Inter`, bayangan kustom, serta radius sudut.
   - Membuat `postcss.config.mjs` dan `app/globals.css` dengan CSS variables `--orca-*`, utilitas `.tabular-nums`, dan `.touch-target`.
   - Membuat `app/layout.tsx` dengan konfigurasi Google Fonts teroptimasi Next.js.
3. **Penyediaan Design System & Komponen di `shared/`:**
   - `shared/constants/brand.ts`: Master token dictionary, kamus mikrocopy baku Bahasa Indonesia ("Masuk", "Daftar Gratis", "Keluar Akun", dll.), dan konstanta layout.
   - `shared/lib/utils.ts`: Helper `cn()`.
   - `shared/lib/format.ts`: Helper `formatRupiah()` dan `formatPercentage()`.
   - `shared/components/ui/button.tsx`: Tombol dengan standar min-height 48px, radius 12px, varian primary/secondary/destructive, dan status loading/disabled.
   - `shared/components/ui/input.tsx`: Input field min-height 48px, radius 8px, border 1.5px, focus ring teal, error state, dan helper text.
   - `shared/components/ui/card.tsx`: Komponen kartu konten, kartu peran dengan elevasi halus dan status terpilih.
   - `shared/components/ui/badge.tsx`: Lencana status dan aksen B2B2C.
   - `shared/components/ui/modal.tsx`: Dialog konfirmasi untuk aksi destruktif atau peringatan dengan backdrop scrim 55%.
   - `shared/components/ui/typography.tsx`: Komponen tipografi DisplayHero, H1-H3, BodyLarge, BodyDefault, dan Caption.
4. **Inisialisasi Berkas Log:**
   - Membuat `project/prompt-log.md` sebagai catatan riwayat proyek.

### 3. Status Verifikasi
- Struktur file telah lengkap dan tersinkronisasi.
- Pengujian kompilasi/typecheck akan divalidasi dengan `npm install` dan pemeriksaan tipe.


---

## Sesi 2: 2026-11-23 — Implementasi Komponen UI Landing Page (Tahap 2 / PB-01)

### 1. Perintah Pengguna
> Baca @AGENTS.md dan seluruh dokumen di @product/landing_page/ (us1-landing page.md, uf1-landing page.md, wf1-landing page.md, mo1-Landing Page.html).
> Bangun komponen UI landing page di modules/landing_page/ dan hubungkan ke app/page.tsx menggunakan styling yang sudah diekstrak di shared/. Pastikan tampilan responsif di layar HP. Setelah selesai, jalankan npm run dev untuk memastikan tidak ada error, lalu catat aktivitas tahap 1 dan 2 ke project/prompt-log.md

### 2. Tindakan yang Dilakukan
1. **Analisis Kebutuhan & Dokumen Fitur PB-01:**
   - Membaca dan menelaah spesifikasi dari `product/landing_page/us1-landing-page.md`, `uf1-landing-page.md`, `wf1-landing-page.md`, dan `mo1-landing-page.html`.
   - Mengidentifikasi struktur seksi: Header (Sticky dengan mobile toggle & B2B2C badge), Hero Section (CTA "Daftar Gratis" & "Pelajari Layanan" + ilustrasi isometrik 3D finansial), Manfaat 3 Peran (Karyawan, Perusahaan, Customer Individu), Mengapa Orca (4 pilar: Terpercaya, Mudah Dijangkau, Ringkas, Transparan), Accordion FAQ (Pertanyaan Umum interaktif), CTA Akhir (Panel `#0B192C`), serta Footer.
2. **Pembangunan Komponen Modular di `modules/landing_page/`:**
   - `modules/landing_page/types/index.ts`: Definisi tipe data domain navigasi, manfaat, pilar, dan FAQ.
   - `modules/landing_page/constants/landing-data.ts`: Data teks dan konten landing page sesuai dokumen spesifikasi.
   - `modules/landing_page/components/orca-logo.tsx`: Komponen SVG resmi Logomark (paus Orca dinamis + 3 garis gelombang) dan Logotype (`orca WEALTHTECH` + pill badge `B2B2C`), mendukung mode terang dan gelap.
   - `modules/landing_page/components/landing-header.tsx`: Header sticky dengan navigasi responsif, tombol "Masuk" dan "Daftar Gratis" touch target minimal 48px, serta drawer menu navigasi mobile (< 1024px).
   - `modules/landing_page/components/hero-section.tsx`: Banner display hero, badge kategori, tombol aksi ganda, teks panduan pendaftaran akun, dan ilustrasi grafik isometrik 3D bertema palet merek.
   - `modules/landing_page/components/benefit-section.tsx`: Kartu manfaat interaktif 3 peran pengguna (`Briefcase`, `Building2`, `UserCheck`) dengan tautan anchor halus.
   - `modules/landing_page/components/why-section.tsx`: 4 kartu pilar merek dengan ikon Lucide (`ShieldCheck`, `Users`, `Route`, `Eye`).
   - `modules/landing_page/components/faq-section.tsx`: Accordion interaktif pertanyaan umum dengan kontrol sentuh minimal 48px, ikon toggle, serta fokus keyboard aksesibel.
   - `modules/landing_page/components/cta-section.tsx`: Panel CTA kontras bertema `#0B192C` dengan tombol "Daftar Gratis" aksen `#48CFCB` dan "Masuk" border putih.
   - `modules/landing_page/components/landing-footer.tsx`: Footer lengkap dengan logo reverse, tautan cepat, dan hak cipta.
   - `modules/landing_page/views/landing-page.tsx`: Penggabung seluruh seksi menjadi satu view landing page yang padu.
   - `modules/landing_page/index.ts`: Barrel export untuk modul landing page.
3. **Penyambungan ke Thin Route `app/page.tsx`:**
   - Membuat `app/page.tsx` sebagai entrypoint tipis yang mendelegasikan render ke `LandingPageView` dari `@/modules/landing_page`.
4. **Optimalisasi Font & Layout:**
   - Menyesuaikan `app/layout.tsx` dan `tailwind.config.ts` untuk memuat font Google secara elegan via stylesheet `@import` di `app/globals.css` dengan fallback sans-serif sistem agar kompatibel penuh pada environment terisolasi / build offline.

### 3. Status Verifikasi
- `npm run type-check`: Lolos tanpa kesalahan TypeScript (`tsc --noEmit` exit code 0).
- `npm run build`: Lolos 100% dengan Next.js 14.2.24 (halaman `/` ter-prerender statis sempurna).
- `npm run dev`: Teruji berjalan mulus (`Ready in 1879ms`) pada port lokal tanpa galat runtime.
