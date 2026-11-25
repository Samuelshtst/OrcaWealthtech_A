# User Story: Perubahan, Penonaktifan, dan Pembatalan Instruksi — PB-18

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-18 — Perubahan, Penonaktifan, dan Pembatalan Instruksi
- **Urutan:** 18
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan peserta program yang memiliki instruksi investasi berkala
- **Tujuan:** Memberikan kendali kepada karyawan untuk mengubah atau menonaktifkan instruksi investasi berkala dengan memperhatikan payroll cut-off dan status pemrosesan.

## 2. User Story
As a karyawan peserta program, I want to mengubah atau menonaktifkan instruksi investasi berkala saya, so that saya tetap memiliki kendali atas kontribusi dari penghasilan saya.

## 3. Acceptance Criteria
1. Given instruksi masih dapat diubah sebelum cut-off, When nominal/jadwal diubah, Then ringkasan perubahan ditampilkan sebelum konfirmasi.
2. Given perubahan dikonfirmasi, When tersimpan, Then status dan riwayat instruksi diperbarui.
3. Given karyawan menonaktifkan instruksi, When permintaan diterima, Then instruksi periode berikutnya dihentikan sesuai batas pemrosesan.
4. Given cut-off payroll terlewati, When perubahan diajukan, Then sistem menjelaskan perubahan berlaku periode berikutnya.
5. Given permintaan gagal, When respons gagal diterima, Then status tidak ditampilkan sebagai berhasil.

## 4. Aturan Bisnis
- Hanya pemilik instruksi yang terautentikasi dan berhak yang dapat mengubah atau menonaktifkan instruksinya.
- Instruksi harus merujuk pada instruksi PB-17 yang valid dan masih berada dalam status yang mengizinkan perubahan.
- Perubahan nominal, persentase, atau jadwal harus divalidasi terhadap konfigurasi program yang berlaku.
- Payroll cut-off menentukan periode efektif perubahan atau penonaktifan. Jika cut-off telah lewat, sistem menjelaskan bahwa perubahan berlaku pada periode berikutnya sesuai aturan program.
- Setiap perubahan yang dikonfirmasi harus menyimpan versi/snapshot sebelum dan sesudah perubahan serta waktu dan aktor perubahan.
- Permintaan yang belum dikonfirmasi oleh sistem pemroses/partner tidak boleh ditampilkan sebagai berhasil diproses.
- Penonaktifan menghentikan instruksi untuk periode mendatang sesuai batas pemrosesan; tidak otomatis membatalkan pemotongan atau transaksi yang sudah masuk tahap pemrosesan.
- Pencabutan persetujuan PB-16 harus ditangani sesuai kebijakan yang disepakati dan tidak boleh diartikan sebagai pembatalan transaksi yang telah diproses.

## 5. Batasan Ruang Lingkup
**Termasuk:** melihat instruksi milik sendiri, mengubah nominal/persentase/jadwal yang diizinkan, melihat ringkasan perubahan, konfirmasi, penonaktifan instruksi, penentuan periode efektif berdasarkan cut-off, dan pencatatan riwayat perubahan.

**Tidak termasuk:** membuat instruksi baru (PB-17), pemantauan lengkap status/riwayat transaksi partner (PB-19), pemrosesan payroll nyata, transfer dana, pembelian/penjualan unit investasi, dan pengelolaan portofolio (PB-20).

## 6. Ketergantungan Fitur
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-06/PB-13:** status keanggotaan dan peserta karyawan.
- **PB-14:** koneksi HRIS/payroll sandbox untuk pengujian integrasi jika digunakan.
- **PB-16:** status persetujuan eksplisit dan kebijakan pencabutannya.
- **PB-17:** instruksi investasi berkala yang telah dibuat.
- **PB-19:** tampilan status dan riwayat pemrosesan instruksi/transaksi berdasarkan respons sistem terkait atau partner.
- **PB-25:** keamanan, privasi, dan audit aktivitas.

## 7. Catatan Implementasi
- Validasi otorisasi dan kepemilikan instruksi dilakukan di server, bukan hanya di antarmuka.
- Terapkan pemeriksaan cut-off berdasarkan kalender dan konfigurasi program yang tervalidasi; jangan menetapkan jam/tanggal cut-off secara hard-code tanpa keputusan bisnis.
- Simpan permintaan perubahan sebagai catatan terpisah/versi agar instruksi lama tetap dapat ditelusuri.
- Gunakan status permintaan seperti `submitted`, `pending_confirmation`, `confirmed`, `rejected`, atau `failed` hanya setelah definisi status disepakati lintas PB-18/PB-19.
- Pisahkan status permintaan perubahan dari status instruksi dan status transaksi payroll/investasi.
- Gunakan idempotency/deduplication untuk mencegah permintaan perubahan ganda.
- Perubahan setelah cut-off dijadwalkan untuk periode berikutnya; jangan mengubah histori periode yang sudah berjalan.
- Database PB-18 menjadi masukan schema Prisma dan migration terpusat. Tidak dibuat file SQL atau schema khusus per fitur.
