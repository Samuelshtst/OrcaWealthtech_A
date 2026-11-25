# User Story: Pengaturan Instruksi Investasi Berkala (Orca Stream) — PB-17

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-17 — Pengaturan Instruksi Investasi Berkala (Orca Stream)
- **Urutan:** 17
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan peserta program yang telah memberikan persetujuan

## 2. User Story
**As a** karyawan peserta program yang telah memberikan persetujuan, **I want to** mengatur nominal/persentase kontribusi dan jadwal investasi berkala, **so that** saya dapat membangun kebiasaan investasi sesuai kemampuan saya.

## 3. Acceptance Criteria
1. **Validasi instruksi:** Given persetujuan diberikan dan produk tersedia, When nominal/persentase dan jadwal diisi, Then sistem memvalidasi nilai sesuai aturan program.
2. **Input tidak valid:** Given input tidak valid atau melewati batas, When disimpan, Then sistem menolak dan menjelaskan penyebabnya.
3. **Instruksi berhasil disimpan:** Given input valid, When dikonfirmasi, Then instruksi disimpan dengan status yang jelas.
4. **Persetujuan tidak valid:** Given persetujuan belum ada atau dicabut, When instruksi dibuat, Then sistem tidak mengaktifkannya.

## 4. Aturan Bisnis
- Hanya karyawan peserta program yang telah memiliki persetujuan eksplisit valid dari PB-16 yang dapat membuat instruksi.
- Instruksi harus dibuat oleh karyawan pemilik akun; admin perusahaan tidak dapat mengatur kontribusi atas nama karyawan.
- Karyawan memilih metode kontribusi sesuai opsi program: nominal tetap atau persentase gaji.
- Nilai kontribusi, batas minimum/maksimum, dan jadwal harus mengikuti aturan program yang berlaku.
- Produk yang dipilih harus tersedia dan termasuk cakupan MVP, yaitu RDPU.
- Instruksi harus menampilkan ringkasan pilihan sebelum konfirmasi akhir.
- Sistem menyimpan instruksi dengan status yang jelas dan tidak boleh menyatakan pemotongan payroll atau transaksi investasi berhasil sebelum ada konfirmasi dari pihak pemroses berwenang.
- Orca berperan sebagai penghubung teknologi dan perutean data instruksi. Pemotongan dana dan pemrosesan investasi berada pada pihak berwenang sesuai struktur kerja sama.
- Perubahan, penonaktifan, dan pembatalan instruksi yang sudah dibuat merupakan cakupan PB-18.

## 5. Batasan Ruang Lingkup
**Termasuk:** pemeriksaan persetujuan PB-16, pemilihan produk RDPU yang tersedia, pengisian nominal tetap atau persentase gaji, pengaturan jadwal kontribusi berkala, validasi aturan program, konfirmasi ringkasan, dan penyimpanan instruksi.

**Tidak termasuk:** pencabutan persetujuan (PB-16/PB-18 sesuai kebijakan), perubahan atau penonaktifan instruksi yang sudah tersimpan (PB-18), pemantauan status dan riwayat proses (PB-19), pengelolaan portofolio (PB-20), pemotongan gaji nyata, penampungan dana, dan transaksi investasi oleh Orca.

## 6. Ketergantungan Fitur
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-06/PB-13:** status keanggotaan karyawan dan peserta program.
- **PB-14:** koneksi HRIS/payroll sandbox untuk kebutuhan uji integrasi jika digunakan.
- **PB-15:** informasi produk RDPU.
- **PB-16:** persetujuan eksplisit yang masih valid sebagai prasyarat pembuatan instruksi.
- **PB-18:** perubahan, penonaktifan, dan pembatalan instruksi setelah dibuat.
- **PB-19:** status dan riwayat instruksi/transaksi dari sistem terkait.
- **PB-25:** kontrol keamanan, privasi, dan audit aktivitas.

## 7. Catatan Implementasi
- Sistem harus memeriksa persetujuan pada sisi server; status persetujuan dari tampilan browser tidak boleh menjadi satu-satunya dasar.
- Nilai batas kontribusi, dasar perhitungan persentase gaji, frekuensi, tanggal efektif, dan cut-off harus berasal dari konfigurasi program yang tervalidasi.
- Jika data gaji yang diperlukan untuk validasi persentase tidak tersedia atau tidak mutakhir, sistem tidak boleh menebak nilai; gunakan aturan validasi yang disepakati atau minta data resmi.
- Simpan snapshot instruksi saat dikonfirmasi agar nilai dan aturan yang disetujui dapat ditelusuri.
- Status instruksi harus membedakan instruksi yang tersimpan/menunggu proses dari pemotongan payroll atau transaksi yang telah dikonfirmasi.
- Pengiriman instruksi ke HRIS/payroll atau partner hanya dilakukan sesuai kesiapan integrasi, kewenangan, dan mode sandbox/produksi yang telah disetujui.
- Detail status, retry, dan rekonsiliasi proses lanjutan diselaraskan dengan PB-19; perubahan instruksi diserahkan ke PB-18.
