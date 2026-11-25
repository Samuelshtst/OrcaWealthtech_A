# User Story: Koneksi HRIS/Payroll (Mode Sandbox) — PB-14

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-14 — Koneksi HRIS/Payroll (Mode Sandbox)
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu
- **Aktor utama:** Admin perusahaan atau petugas integrasi yang diberi kewenangan
- **Sistem eksternal:** HRIS/payroll sandbox perusahaan

## 2. User Story
**As a** admin perusahaan atau petugas integrasi berwenang, **I want to** menghubungkan HRIS/payroll perusahaan ke lingkungan sandbox Orca, **so that** integrasi dapat diuji tanpa pemotongan gaji atau transaksi uang nyata.

## 3. Acceptance Criteria
1. **Menyimpan konfigurasi sandbox:** Given perusahaan telah disetujui untuk uji integrasi dan pengguna memiliki kewenangan, When konfigurasi sandbox yang valid dimasukkan dan uji koneksi berhasil, Then konfigurasi tersimpan dengan environment `sandbox` dan status `connected`.
2. **Menangani konfigurasi/kredensial tidak valid:** Given endpoint atau kredensial sandbox tidak valid, When pengguna menjalankan uji koneksi, Then sistem menampilkan kegagalan yang aman tanpa mengekspos nilai secret dan tidak menetapkan status `connected`.
3. **Menjalankan sinkronisasi uji:** Given koneksi sandbox berstatus aktif, When pengguna menjalankan sinkronisasi uji, Then sistem memproses data simulasi, menyimpan waktu serta hasil percobaan, dan menampilkan ringkasan hasil.
4. **Menangani koneksi terputus:** Given koneksi sandbox aktif, When sistem mendeteksi koneksi terputus atau sinkronisasi gagal, Then status koneksi diperbarui menjadi `disconnected` atau `error`, hasil percobaan dicatat, dan payroll/instruksi investasi tidak dinyatakan berhasil.

## 4. Catatan dan Aturan Bisnis
- Hanya admin perusahaan atau petugas integrasi yang memiliki permission eksplisit untuk perusahaan terkait yang boleh mengelola koneksi.
- Perusahaan harus memiliki status/persetujuan yang mengizinkan uji integrasi sebelum konfigurasi diaktifkan.
- PB-14 hanya menerima endpoint, environment, dan kredensial sandbox. Endpoint/credential produksi harus ditolak.
- Secret disimpan pada secret vault/credential manager; database hanya menyimpan `credential_secret_ref`. Secret tidak boleh disimpan sebagai plaintext, ditampilkan kembali, atau masuk ke log.
- Data pertukaran merupakan data uji/sintetis dan harus diminimalkan.
- Keberhasilan koneksi atau sinkronisasi sandbox bukan bukti pemotongan gaji, transfer dana, persetujuan investasi, atau transaksi investasi berhasil.
- Persetujuan eksplisit karyawan (PB-16), instruksi investasi (PB-17/PB-18), dan status transaksi (PB-19) tetap diproses melalui alur masing-masing.

## 5. Batasan Ruang Lingkup
**Termasuk:** konfigurasi koneksi sandbox, validasi endpoint dan autentikasi, uji koneksi, sinkronisasi data simulasi, status koneksi, riwayat hasil pengujian, serta penyimpanan referensi secret secara aman.

**Tidak termasuk:** koneksi produksi, payroll cut-off, pemotongan gaji, transfer uang, pembuatan/pengubahan instruksi investasi, eksekusi transaksi investasi, dan penyimpanan payload payroll mentah yang tidak diperlukan.

## 6. Ketergantungan Fitur
- **PB-02:** autentikasi pengguna dan sesi aktif.
- **PB-07:** master perusahaan melalui `companies`.
- **PB-12:** relasi admin dan kewenangan perusahaan melalui `company_admin_memberships`; petugas integrasi harus memiliki permission eksplisit.
- **PB-06:** `employee_company_memberships` hanya bila skenario uji membutuhkan referensi keanggotaan karyawan.
- **PB-13:** pengelolaan undangan/peserta; bukan sumber kredensial integrasi.
- **PB-16–PB-19:** persetujuan, instruksi, dan transaksi tetap berada pada alur masing-masing.
- **PB-25:** pencatatan audit aktivitas penting.
