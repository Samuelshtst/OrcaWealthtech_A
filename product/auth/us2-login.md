# US2: Login

## Informasi Fitur
- **Produk:** Orca Wealthtech
- **ID Product Backlog:** PB-02
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Pengguna terdaftar — Karyawan, Admin Perusahaan, atau Customer Individu

## User Story
Sebagai pengguna terdaftar (karyawan, admin perusahaan, atau customer individu), saya ingin login menggunakan email dan password, agar saya dapat mengakses dashboard dan fitur sesuai peran serta hak akses saya.

## Kriteria Penerimaan
1. **Given** pengguna memiliki akun aktif, **When** memasukkan email dan password benar, **Then** sistem mengautentikasi dan mengarahkan ke dashboard sesuai peran.
2. **Given** email atau password salah, **When** Login ditekan, **Then** sistem menampilkan pesan gagal tanpa membocorkan kredensial.
3. **Given** akun belum diverifikasi atau dinonaktifkan, **When** login dicoba, **Then** akses ditolak dan instruksi relevan ditampilkan.
4. **Given** field wajib kosong, **When** Login ditekan, **Then** sistem menandai field yang harus diisi.

## Aturan dan Batasan
- Jenis akun yang ditangani: Karyawan (`employee`), Admin Perusahaan (`company_admin`), dan Customer Individu (`individual`).
- Password diverifikasi di sisi server; password asli tidak boleh disimpan.
- Tujuan dashboard ditentukan berdasarkan jenis akun dan hak akses yang tersimpan, bukan pilihan bebas pada form Login.
- Login hanya melakukan autentikasi dan pembentukan sesi. Fitur ini tidak mencakup Register (PB-04), Logout (PB-03), reset password, MFA/OTP, login sosial, KYC, transaksi investasi, atau pemotongan payroll.
- Status akun dan verifikasi harus konsisten dengan proses Register PB-04.

## Catatan
Nama/URL dashboard dan kebijakan aktivasi akun perlu diselaraskan dengan rancangan PB-04 dan keputusan Product Owner.
