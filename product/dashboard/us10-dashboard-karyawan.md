# User Story: Dashboard Karyawan (PB-10)

## 1. Informasi Fitur
- Produk: Orca Wealthtech
- Product Backlog: PB-10 — Dashboard Karyawan
- Prioritas: High
- Kategori MVP: MVP - Must Have
- Kebutuhan Database: Perlu
- Aktor: Karyawan terdaftar yang terhubung dengan perusahaan mitra

## 2. User Story
**As a** karyawan yang terdaftar pada perusahaan mitra, **I want to** melihat dashboard pribadi berisi status program, ringkasan kontribusi, dan pintasan fitur, **so that** saya dapat memantau aktivitas finansial saya melalui satu tempat.

## 3. Acceptance Criteria
1. **Status keanggotaan/program:** Given karyawan login dan terhubung ke perusahaan, When membuka dashboard, Then status keanggotaan/program ditampilkan.
2. **Belum ada instruksi investasi:** Given belum ada instruksi investasi, When dashboard dibuka, Then empty state dan langkah memulai ditampilkan.
3. **Ringkasan kontribusi:** Given data kontribusi tersedia, When dashboard dimuat, Then status dan waktu pembaruan data ditampilkan.
4. **Privasi data:** Given dashboard karyawan dibuka, When data ditampilkan, Then informasi pribadi tidak bercampur dengan data karyawan lain.

## 4. Catatan
- Dashboard hanya untuk akun dengan `account_type = employee`.
- Identitas pengguna diambil dari sesi terautentikasi di server.
- Ringkasan kontribusi dibaca dari sumber resmi fitur terkait, bukan disimpan ulang sebagai ledger dashboard.
- Definisi metrik, periode, mata uang, pembulatan, dan daftar pintasan perlu ditetapkan sebelum implementasi.
