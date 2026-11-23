# User Story: Dashboard Perusahaan (PB-11)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-11 — Dashboard Perusahaan
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Admin perusahaan yang berwenang dan telah terverifikasi

## 2. User Story
**As a** admin perusahaan yang berwenang, **I want to** melihat dashboard operasional program dan ringkasan partisipasi karyawan secara agregat, **so that** saya dapat memantau program tanpa melihat informasi investasi pribadi karyawan.

## 3. Acceptance Criteria
1. **Pembatasan data organisasi:** Given admin perusahaan terverifikasi dan login, When membuka dashboard, Then hanya data organisasi dalam kewenangannya ditampilkan.
2. **Metrik agregat program:** Given data program tersedia, When dashboard dimuat, Then metrik agregat seperti jumlah peserta aktif ditampilkan.
3. **Perlindungan kelompok kecil:** Given kelompok data terlalu kecil dan berisiko mengidentifikasi individu, When laporan dibuat, Then data disembunyikan atau digabung.
4. **Larangan akses informasi investasi individu:** Given admin mencoba membuka saldo/portofolio individu, When permintaan diproses, Then akses ditolak.

## 4. Catatan
- Dashboard hanya dapat dibuka oleh admin perusahaan yang telah terverifikasi dan memiliki kewenangan atas organisasi terkait.
- Identitas admin dan cakupan organisasinya harus divalidasi di server; jangan mempercayai `company_id` dari browser tanpa pemeriksaan otorisasi.
- Data partisipasi ditampilkan dalam bentuk agregat. Dashboard tidak boleh menampilkan saldo, portofolio, nominal investasi, atau informasi investasi pribadi karyawan.
- Ambang minimum kelompok untuk menyembunyikan/menggabungkan data belum ditetapkan dalam Product Backlog dan perlu diputuskan Product Owner/System Analyst.
- PB-11 menampilkan ringkasan operasional; pengelolaan organisasi/admin, undangan peserta, dan integrasi HRIS/Payroll tetap berada pada PB-12, PB-13, dan PB-14.
