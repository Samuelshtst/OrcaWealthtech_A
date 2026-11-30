# User Story: Orca Pod - Dashboard Agregat Kesejahteraan Finansial (PB-23)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-23 — Orca Pod - Dashboard Agregat Kesejahteraan Finansial
- **Prioritas:** Low
- **Kategori MVP:** MVP - Could Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Admin perusahaan yang berwenang dan telah terverifikasi

## 2. User Story
**As a** admin perusahaan, **I want to** melihat insight agregat partisipasi dan indikator program, **so that** saya dapat mengevaluasi program tanpa mengakses data pribadi/portofolio individu karyawan.

## 3. Acceptance Criteria
1. **Metrik agregat memenuhi ambang privasi:** Given data agregat memenuhi ambang privasi, When admin membuka Pod, Then metrik kelompok yang tidak mengidentifikasi individu ditampilkan.
2. **Perlindungan kelompok kecil:** Given kelompok data terlalu kecil, When laporan dibuat, Then kelompok disembunyikan atau digabung.
3. **Larangan drill-down individu:** Given admin mencoba drill-down ke identitas/saldo/transaksi individu, When permintaan diproses, Then akses ditolak.
4. **Waktu pembaruan data:** Given data belum diperbarui, When laporan ditampilkan, Then waktu pembaruan dicantumkan.

## 4. Aturan Bisnis
- Orca Pod hanya dapat diakses admin perusahaan yang telah terverifikasi dan berwenang atas organisasi terkait.
- Data yang ditampilkan harus berbentuk agregat dan tidak boleh memungkinkan identifikasi langsung maupun tidak langsung terhadap karyawan.
- Ambang minimum ukuran kelompok harus diterapkan sebelum metrik ditampilkan. Nilai ambang belum ditentukan dalam Product Backlog dan harus ditetapkan Product Owner bersama pihak privasi/keamanan.
- Kelompok di bawah ambang harus disembunyikan atau digabung dengan kelompok lain yang relevan; jangan menampilkan angka yang dapat mengungkap anggota kelompok kecil.
- Admin tidak boleh melihat identitas, saldo, nominal investasi, komposisi portofolio, atau detail transaksi individu.
- Waktu pembaruan data harus ditampilkan agar admin memahami kesegaran informasi.
- Data yang tidak tersedia atau gagal dihitung tidak boleh diganti dengan angka perkiraan yang seolah-olah aktual.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Menampilkan insight agregat partisipasi karyawan dan indikator program yang sumber serta definisinya telah disepakati.
- Menerapkan ambang privasi dan penyembunyian/penggabungan kelompok kecil.
- Menampilkan periode laporan dan waktu pembaruan data.
- Membatasi akses berdasarkan organisasi dan kewenangan admin.

**Tidak termasuk:**
- Melihat atau mengekspor data pribadi, identitas, saldo, portofolio, nominal investasi, maupun transaksi individu.
- Drill-down dari metrik agregat ke baris data individu.
- Penilaian kondisi finansial individual atau pemberian rekomendasi investasi personal.
- Pengelolaan peserta, organisasi, atau undangan (PB-12/PB-13).
- Pengiriman notifikasi (PB-24).
- Menyimpulkan kesejahteraan finansial individual dari metrik agregat program.

## 6. Ketergantungan Fitur
- **PB-02 Login:** autentikasi admin yang mengakses dashboard.
- **PB-11 Dashboard Perusahaan:** konteks dashboard perusahaan dan batas akses organisasi.
- **PB-12 Pengelolaan Organisasi dan Admin Perusahaan:** validasi kewenangan admin dan cakupan organisasi.
- **PB-13 Undangan dan Pengelolaan Peserta Karyawan:** salah satu sumber data partisipasi peserta.
- **PB-16/PB-17/PB-19:** berpotensi menjadi sumber indikator status program/instruksi dalam bentuk agregat, setelah definisi metrik dan izin penggunaan data disepakati.
- **PB-25 Keamanan Akun, Privasi, dan Audit Aktivitas:** mendukung otorisasi, privasi, dan audit akses.

## 7. Catatan Implementasi
- Otorisasi organisasi harus divalidasi di server dari sesi admin dan relasi kewenangannya; jangan mempercayai `company_id` dari browser tanpa pemeriksaan.
- Agregasi sebaiknya dilakukan di sisi server atau lapisan analitik terkontrol. Endpoint tidak boleh menyediakan API detail individu yang dapat dipanggil dari dashboard.
- Terapkan ambang minimum kelompok serta perlindungan terhadap kombinasi filter yang dapat mengisolasi individu. Nilai ambang dan strategi penggabungan harus dikonfirmasi sebelum implementasi.
- Gunakan sumber data fitur terkait sebagai sumber kebenaran. Hindari menyalin data identitas atau saldo individu ke tabel analitik PB-23.
- Simpan snapshot agregat hanya jika diperlukan untuk riwayat/performa dan untuk menyediakan waktu pembaruan yang konsisten. Snapshot tidak boleh memuat baris per individu.
- Definisi indikator, periode, zona waktu, jadwal refresh, dan aturan data terlambat perlu ditetapkan bersama Product Owner.
