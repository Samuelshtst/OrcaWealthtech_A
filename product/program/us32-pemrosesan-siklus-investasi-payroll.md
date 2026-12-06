# User Story: Pemrosesan Siklus Investasi Payroll (PB-32)

## 1. Informasi Fitur

- **ID Backlog:** PB-32
- **Nama Fitur:** Pemrosesan Siklus Investasi Payroll
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor Utama:** Karyawan peserta program dan admin perusahaan yang berwenang
- **Sistem Terkait:** Orca Wealthtech dan koneksi HRIS/Payroll Sandbox (PB-14)

## 2. User Story

As a karyawan peserta program dan admin perusahaan yang berwenang, I want to melihat pemrosesan instruksi investasi pada setiap siklus payroll, so that hasil pemotongan kontribusi dan status instruksi dapat ditelusuri sebelum diteruskan untuk pemrosesan investasi.

## 3. Acceptance Criteria

1. Given instruksi aktif dan jadwal payroll tercapai, When siklus payroll simulasi dijalankan, Then sistem membuat catatan siklus berdasarkan instruksi dan periode yang sesuai.
2. Given data payroll diterima dari koneksi sandbox, When data divalidasi, Then sistem mencocokkan peserta, nominal/persentase, periode, dan status instruksi.
3. Given hasil pemotongan payroll simulasi berhasil, When hasil dikonfirmasi, Then status kontribusi diperbarui dan dapat diteruskan ke proses penyelesaian dana.
4. Given pemotongan gagal, nominal tidak sesuai, atau data payroll tidak cocok, When siklus diproses, Then sistem mencatat kegagalan dan tidak menganggap kontribusi berhasil.
5. Given siklus untuk periode yang sama telah diproses, When proses dijalankan ulang, Then sistem mencegah pembuatan kontribusi duplikat.

## 4. Aturan Bisnis

1. Siklus hanya dibuat untuk instruksi investasi payroll yang berstatus aktif dan telah mencapai jadwal/periode pemrosesan.
2. Data payroll pada tahap ini berasal dari koneksi HRIS/Payroll Sandbox PB-14. Proses ini merupakan simulasi dan bukan pemotongan gaji nyata oleh Orca.
3. Pencocokan minimal meliputi identitas peserta yang terhubung, perusahaan, periode payroll, instruksi aktif, serta nominal atau persentase kontribusi yang berlaku.
4. Nilai kontribusi harus mengikuti instruksi yang disetujui pada PB-16 dan konfigurasi aktif PB-17. Perubahan atau pembatalan instruksi mengikuti PB-18.
5. Kontribusi hanya berstatus berhasil setelah hasil pemotongan simulasi diterima dan lolos validasi. Status gagal, tidak cocok, atau belum terkonfirmasi tidak boleh dianggap sebagai kontribusi berhasil.
6. Kontribusi berhasil dapat diteruskan ke PB-33 untuk proses penyaluran dan penyelesaian dana. PB-32 tidak mengonfirmasi penerimaan dana oleh mitra.
7. Setiap kombinasi instruksi dan periode payroll hanya boleh menghasilkan satu kontribusi yang diproses. Pemrosesan ulang harus idempotent dan tidak membuat catatan kontribusi ganda.
8. Admin perusahaan hanya dapat melihat data peserta dalam cakupan perusahaan dan kewenangannya. Karyawan hanya dapat melihat kontribusi serta status miliknya sendiri.
9. Setiap perubahan status dan tindakan pemrosesan penting dicatat untuk kebutuhan audit melalui PB-25.

## 5. Batasan Ruang Lingkup

**Termasuk:**
- Pembuatan catatan siklus payroll simulasi berdasarkan instruksi aktif dan periode payroll.
- Penerimaan serta validasi data payroll dari koneksi sandbox PB-14.
- Pencocokan peserta, perusahaan, periode, nominal/persentase, dan status instruksi.
- Pencatatan hasil kontribusi berhasil atau gagal beserta alasan dan waktu pemrosesan.
- Pencegahan pemrosesan kontribusi duplikat untuk instruksi dan periode yang sama.
- Penyajian status kontribusi kepada karyawan dan admin perusahaan sesuai hak akses.
- Penerusan kontribusi yang berhasil ke PB-33.

**Tidak termasuk:**
- Pemotongan gaji nyata atau pengelolaan dana payroll oleh Orca.
- Penyaluran dana dan konfirmasi penerimaan dana oleh mitra (PB-33).
- Eksekusi pembelian unit investasi (PB-31).
- Pengaturan, perubahan, atau pembatalan instruksi investasi (PB-17 dan PB-18).
- Pengelolaan koneksi HRIS/Payroll di luar pemanfaatan koneksi sandbox yang tersedia pada PB-14.

## 6. Asumsi dan Klarifikasi

1. Integrasi PB-14 pada tahap ini menggunakan sandbox atau simulator sehingga hasil pemotongan merupakan data simulasi.
2. Jadwal payroll, periode, identitas peserta, dan hasil pemotongan disediakan oleh sistem payroll sandbox.
3. Perhitungan nominal kontribusi mengikuti instruksi yang telah disetujui dan aturan yang dikonfigurasi. Jika sumber payroll mengirim nominal hasil pemotongan, sistem tetap membandingkannya dengan nominal/persentase yang seharusnya.
4. Status seperti `scheduled`, `processing`, `contribution_confirmed`, `failed`, dan `needs_review` merupakan usulan status teknis yang dapat diselaraskan dengan implementasi.
5. Skema database pada dokumen DT32 bersifat konseptual dan harus disesuaikan dengan struktur database aplikasi yang sudah ada.

## 7. Referensi dan Dependensi

- **PB-14:** Koneksi HRIS/Payroll (Mode Sandbox).
- **PB-16:** Persetujuan Eksplisit Program Investasi.
- **PB-17:** Pengaturan Instruksi Investasi Berkala (Orca Stream).
- **PB-18:** Perubahan, Penonaktifan, dan Pembatalan Instruksi.
- **PB-19:** Status dan Riwayat Instruksi/Transaksi.
- **PB-24:** Notifikasi dan Pusat Pemberitahuan.
- **PB-25:** Keamanan Akun, Privasi, dan Audit Aktivitas.
- **PB-33:** Penyaluran dan Penyelesaian Dana Payroll.
- **PB-31:** Pemrosesan Pesanan dan Konfirmasi Investasi.
