# User Story: Undangan dan Pengelolaan Peserta Karyawan (PB-13)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-13 — Undangan dan Pengelolaan Peserta Karyawan
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Admin perusahaan

## 2. User Story
**As a** admin perusahaan, **I want to** mengundang karyawan bergabung ke program Orca dan melihat status undangannya, **so that** aktivasi peserta dapat dikelola secara terstruktur.

## 3. Acceptance Criteria
1. **Membuat undangan:** Given admin berwenang, When mengirim undangan, Then undangan dibuat dan terkait dengan organisasinya.
2. **Memperbarui status peserta:** Given karyawan menerima undangan dan menyelesaikan verifikasi, When proses berhasil, Then status peserta diperbarui.
3. **Menolak undangan tidak berlaku:** Given undangan kedaluwarsa/dibatalkan, When tautan digunakan, Then sistem menolak dan meminta undangan baru.
4. **Melihat daftar peserta:** Given admin melihat daftar peserta, When daftar dimuat, Then data dibatasi pada informasi keanggotaan dan operasional yang diperlukan.

## 4. Catatan
- Admin hanya dapat membuat dan melihat undangan serta peserta untuk organisasi yang berada dalam cakupan kewenangannya.
- PB-13 mengelola penerbitan, status, masa berlaku, batas penggunaan, dan pencabutan undangan.
- PB-06 menggunakan dan memvalidasi kode undangan, kemudian mencatat hubungan karyawan-perusahaan pada `employee_company_memberships`.
- PB-13 membaca status keanggotaan dari `employee_company_memberships`; tidak membuat tabel keanggotaan kedua.
- Daftar peserta tidak boleh menampilkan saldo, portofolio, nominal investasi, atau data pribadi yang tidak diperlukan untuk operasional program.
