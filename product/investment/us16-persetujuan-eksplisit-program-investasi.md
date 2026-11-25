# User Story: Persetujuan Eksplisit Program Investasi (PB-16)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-16 — Persetujuan Eksplisit Program Investasi
- **Urutan:** 16
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan peserta program

## 2. User Story
**As a** karyawan peserta program, **I want to** membaca dan memberikan persetujuan eksplisit atas instruksi investasi berkala melalui payroll, **so that** kontribusi hanya diproses berdasarkan pilihan dan izin saya.

## 3. Acceptance Criteria
1. **Informasi sebelum persetujuan:** Given karyawan memenuhi syarat, When membuka aktivasi, Then nominal/persentase, frekuensi, ketentuan, risiko, dan pihak pemroses ditampilkan.
2. **Tidak ada instruksi tanpa persetujuan:** Given persetujuan belum diberikan, When pengguna belum menyetujui, Then instruksi pemotongan payroll tidak dibuat/dikirim.
3. **Pencatatan persetujuan:** Given pengguna menyetujui secara aktif, When konfirmasi dilakukan, Then waktu, versi persetujuan, dan ringkasan pilihan dicatat.
4. **Pembatalan sebelum konfirmasi:** Given pengguna membatalkan sebelum konfirmasi, When keluar dari alur, Then instruksi aktif tidak dibuat.

## 4. Aturan Bisnis
- Persetujuan harus diberikan secara eksplisit oleh karyawan peserta program yang bersangkutan.
- Admin perusahaan tidak dapat memberikan persetujuan atas nama karyawan.
- Status karyawan aktif, undangan program, atau akses dashboard tidak dianggap sebagai persetujuan investasi.
- Sebelum menyetujui, karyawan harus dapat membaca nominal/persentase, frekuensi, ketentuan, risiko, dan pihak pemroses.
- Persetujuan harus menyimpan waktu, versi ketentuan, dan ringkasan pilihan yang disetujui.
- Tanpa persetujuan valid, instruksi payroll/investasi tidak boleh dibuat atau dikirim.
- Persetujuan PB-16 menjadi prasyarat pengaturan instruksi pada PB-17.
- PB-16 tidak membuat instruksi berkala, melakukan pemotongan gaji, transfer dana, atau transaksi investasi.

## 5. Batasan Ruang Lingkup
**Termasuk:** pemeriksaan kelayakan karyawan, penayangan informasi program dan ketentuan, tindakan persetujuan eksplisit, pembatalan sebelum konfirmasi, penyimpanan bukti, dan penampilan status persetujuan.

**Tidak termasuk:** pengaturan instruksi berkala (PB-17), perubahan/penonaktifan/pembatalan instruksi (PB-18), pemrosesan payroll nyata, transfer dana, dan transaksi investasi.

## 6. Ketergantungan Fitur
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-06/PB-13:** status keanggotaan dan peserta karyawan.
- **PB-15:** informasi produk RDPU; melihat informasi produk bukan persetujuan.
- **PB-17:** menggunakan persetujuan valid sebagai prasyarat pengaturan instruksi.
- **PB-18:** menangani perubahan/penonaktifan/pembatalan instruksi.
- **PB-25:** keamanan, privasi, dan audit aktivitas.

## 7. Catatan Implementasi
- Bukti persetujuan minimal mencatat identitas karyawan, konteks program, waktu persetujuan, versi ketentuan, dan snapshot ringkasan pilihan.
- Kontrol persetujuan tidak boleh terpilih secara default; pengguna harus melakukan tindakan afirmatif.
- Sistem perlu memvalidasi ulang kelayakan dan versi ketentuan saat konfirmasi.
- Jika versi ketentuan berubah sebelum konfirmasi, pengguna harus meninjau versi terbaru.
- Kegagalan penyimpanan tidak boleh ditampilkan sebagai persetujuan berhasil.
- Kebijakan masa berlaku, persetujuan ulang, dan pencabutan perlu dikonfirmasi bersama PB-18 dan PB-25.
