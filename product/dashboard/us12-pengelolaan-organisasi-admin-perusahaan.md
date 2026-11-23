# User Story: Pengelolaan Organisasi dan Admin Perusahaan (PB-12)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-12 — Pengelolaan Organisasi dan Admin Perusahaan
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Admin perusahaan

## 2. User Story
**As a** admin perusahaan, **I want to** mengelola profil organisasi dan menetapkan admin perusahaan yang berwenang, **so that** akses pengelolaan program dapat dikendalikan.

## 3. Acceptance Criteria
1. **Melihat data organisasi sesuai kewenangan:** Given admin terautentikasi, When membuka pengaturan organisasi, Then hanya data organisasi yang menjadi kewenangannya ditampilkan.
2. **Memperbarui data organisasi:** Given admin mengubah data yang diizinkan, When menyimpan data valid, Then perubahan tersimpan dan aktivitas dicatat.
3. **Mengundang admin lain:** Given admin mengundang admin lain, When undangan dikirim, Then undangan dengan masa berlaku dibuat.
4. **Pembatasan akses:** Given pengguna bukan admin, When mengakses pengaturan organisasi, Then akses ditolak.

## 4. Catatan
- PB-12 mengelola data organisasi pada master `companies` yang sudah dibuat melalui PB-07; tidak membuat master perusahaan baru.
- Admin hanya dapat mengelola organisasi yang berada dalam cakupan kewenangannya.
- Field organisasi yang dapat diedit harus ditentukan Product Owner/System Analyst; tidak semua field master otomatis boleh diubah oleh admin.
- Undangan admin harus memiliki masa berlaku. Durasi, cara penerimaan, dan status undangan final perlu ditetapkan sebelum implementasi.
- Perubahan data organisasi harus dicatat. Rancangan ini mengasumsikan penggunaan mekanisme audit bersama yang disediakan PB-25, bukan membuat log audit duplikat pada PB-12.
