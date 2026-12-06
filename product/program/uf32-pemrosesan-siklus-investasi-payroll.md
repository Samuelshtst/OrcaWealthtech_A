# UF32 – Pemrosesan Siklus Investasi Payroll

## 1. Informasi Fitur

- **ID:** PB-32
- **Nama Fitur:** Pemrosesan Siklus Investasi Payroll
- **Aktor:** Karyawan peserta program, admin perusahaan berwenang, sistem Orca, dan HRIS/Payroll Sandbox
- **Tujuan:** Memproses catatan kontribusi payroll simulasi per periode, memvalidasi hasilnya, dan menyediakan status yang dapat ditelusuri sebelum proses penyelesaian dana.
- **Kebutuhan Database:** Perlu

## 2. Precondition

1. Perusahaan telah terdaftar dan memiliki koneksi HRIS/Payroll Sandbox PB-14 yang aktif.
2. Karyawan telah terdaftar sebagai peserta program dan terhubung dengan perusahaan yang benar.
3. Karyawan memiliki instruksi investasi berkala yang telah disetujui melalui PB-16 dan berstatus aktif pada PB-17.
4. Instruksi belum dinonaktifkan atau dibatalkan untuk periode yang sedang diproses berdasarkan PB-18.
5. Jadwal/periode payroll telah tercapai.
6. Sistem memiliki identitas periode payroll dan referensi data dari sandbox untuk melakukan pencocokan.

## 3. Main Flow

1. Sistem memeriksa jadwal payroll dan mencari instruksi investasi berkala yang aktif untuk periode tersebut.
2. Sistem membuat catatan siklus payroll simulasi dengan identitas perusahaan, periode, dan referensi proses.
3. Sistem meminta atau menerima data payroll dari koneksi sandbox PB-14.
4. Sistem mencocokkan data peserta dengan keanggotaan perusahaan serta instruksi investasi yang aktif.
5. Sistem memvalidasi periode payroll, nominal atau persentase kontribusi, dan status instruksi.
6. Jika data valid, sistem memproses hasil pemotongan payroll simulasi dari sandbox.
7. Sistem menerima hasil pemotongan simulasi dan memvalidasi nominal serta referensinya.
8. Jika hasil valid dan berhasil, sistem memperbarui status kontribusi menjadi `contribution_confirmed` atau status ekuivalen.
9. Sistem menyimpan hasil kontribusi dan menyediakan statusnya kepada karyawan serta admin perusahaan sesuai hak akses.
10. Kontribusi yang telah dikonfirmasi dapat diteruskan ke PB-33 untuk proses penyaluran dan penyelesaian dana.

## 4. Alternative Flow dan Error Flow

### A. Tidak ada instruksi aktif
1. Sistem tidak membuat kontribusi untuk instruksi yang tidak aktif.
2. Siklus dapat dicatat sebagai tidak memiliki instruksi yang memenuhi syarat.
3. Tidak ada kontribusi yang diteruskan ke PB-33.

### B. Data peserta tidak cocok
1. Sistem tidak menemukan kecocokan peserta atau hubungan peserta dengan perusahaan.
2. Sistem mencatat hasil validasi sebagai gagal atau perlu pemeriksaan.
3. Sistem tidak menganggap kontribusi berhasil dan tidak meneruskannya ke PB-33.

### C. Periode payroll tidak cocok
1. Sistem membandingkan periode pada data sandbox dengan periode siklus.
2. Jika berbeda atau tidak valid, sistem mencatat ketidaksesuaian periode.
3. Kontribusi tidak dikonfirmasi.

### D. Nominal/persentase tidak sesuai
1. Sistem membandingkan hasil payroll dengan instruksi kontribusi yang berlaku.
2. Jika nominal tidak sesuai aturan atau data yang diterima tidak dapat divalidasi, sistem mencatat selisih dan alasan kegagalan.
3. Kontribusi ditandai gagal atau perlu pemeriksaan, bukan berhasil.

### E. Pemotongan simulasi gagal
1. Sandbox mengirim hasil gagal atau tidak berhasil.
2. Sistem menyimpan status gagal, kode/alasan dari sandbox jika tersedia, dan waktu pembaruan.
3. Tidak ada kontribusi berhasil yang diteruskan ke PB-33.

### F. Respons sandbox tertunda atau tidak tersedia
1. Sistem mempertahankan status menunggu konfirmasi atau gagal teknis sesuai kebijakan retry.
2. Sistem tidak menganggap kontribusi berhasil hanya karena permintaan telah dikirim.
3. Pemrosesan ulang menggunakan referensi/idempotency key yang sama agar tidak membuat kontribusi ganda.

### G. Siklus periode yang sama dijalankan ulang
1. Sistem memeriksa kombinasi instruksi dan periode payroll.
2. Jika kontribusi untuk kombinasi tersebut sudah tercatat, sistem mengembalikan catatan yang ada atau melewati pemrosesan ulang.
3. Sistem tidak membuat kontribusi duplikat.

### H. Instruksi dinonaktifkan atau dibatalkan sebelum pemrosesan
1. Sistem memeriksa status instruksi terbaru berdasarkan PB-18.
2. Jika instruksi tidak lagi aktif untuk periode tersebut, sistem tidak memproses kontribusi.
3. Sistem mencatat alasan instruksi tidak memenuhi syarat.

## 5. Flowchart

```mermaid
flowchart TD
    A([Mulai / Jadwal Payroll Tercapai]) --> B[Ambil Instruksi Investasi Aktif]
    B --> C{Instruksi Aktif dan Memenuhi Syarat?}
    C -- Tidak --> D[Catat Tidak Ada Instruksi Memenuhi Syarat]
    D --> Z([Selesai])
    C -- Ya --> E{Siklus Instruksi dan Periode Sudah Ada?}
    E -- Ya --> F[Gunakan Catatan yang Ada / Cegah Duplikasi]
    F --> Z
    E -- Tidak --> G[Buat Catatan Siklus Payroll]
    G --> H[Terima Data dari HRIS/Payroll Sandbox PB-14]
    H --> I[Validasi Peserta, Perusahaan, Periode, Instruksi, Nominal]
    I --> J{Data Valid?}
    J -- Tidak --> K[Catat Gagal / Perlu Pemeriksaan]
    K --> Z
    J -- Ya --> L[Proses Pemotongan Payroll Simulasi]
    L --> M{Hasil Pemotongan Berhasil dan Terkonfirmasi?}
    M -- Tidak --> N[Catat Gagal / Menunggu Konfirmasi]
    N --> Z
    M -- Ya --> O[Perbarui Status Kontribusi Terkonfirmasi]
    O --> P[Simpan Riwayat dan Tampilkan Sesuai Hak Akses]
    P --> Q[Teruskan Kontribusi ke PB-33]
    Q --> Z
```

## 6. Postcondition

1. Catatan siklus payroll tersimpan untuk instruksi dan periode yang diproses.
2. Hasil validasi peserta, perusahaan, periode, instruksi, dan nominal/persentase tercatat.
3. Kontribusi yang berhasil dikonfirmasi memiliki status dan referensi pemrosesan yang dapat ditelusuri.
4. Kontribusi gagal atau belum terkonfirmasi tidak dianggap berhasil dan tidak diteruskan sebagai kontribusi selesai ke PB-33.
5. Pemrosesan ulang tidak menghasilkan kontribusi duplikat.
6. Status dapat dilihat oleh karyawan dan admin perusahaan sesuai kewenangannya.

## 7. Acceptance Criteria

1. Given instruksi aktif dan jadwal payroll tercapai, When siklus payroll simulasi dijalankan, Then sistem membuat catatan siklus berdasarkan instruksi dan periode yang sesuai.
2. Given data payroll diterima dari koneksi sandbox, When data divalidasi, Then sistem mencocokkan peserta, nominal/persentase, periode, dan status instruksi.
3. Given hasil pemotongan payroll simulasi berhasil, When hasil dikonfirmasi, Then status kontribusi diperbarui dan dapat diteruskan ke proses penyelesaian dana.
4. Given pemotongan gagal, nominal tidak sesuai, atau data payroll tidak cocok, When siklus diproses, Then sistem mencatat kegagalan dan tidak menganggap kontribusi berhasil.
5. Given siklus untuk periode yang sama telah diproses, When proses dijalankan ulang, Then sistem mencegah pembuatan kontribusi duplikat.

## 8. Scope Boundary

**Termasuk:**
- Pembuatan dan pemrosesan catatan siklus payroll simulasi.
- Validasi data payroll dari koneksi sandbox.
- Pencocokan instruksi, peserta, perusahaan, periode, dan nominal/persentase.
- Pencatatan hasil kontribusi berhasil, gagal, atau menunggu konfirmasi.
- Pencegahan duplikasi per instruksi dan periode.
- Penerusan kontribusi terkonfirmasi ke PB-33.

**Tidak termasuk:**
- Pemotongan gaji nyata atau penyimpanan dana payroll oleh Orca.
- Penyaluran dan penyelesaian dana (PB-33).
- Pemrosesan pembelian investasi dan alokasi unit (PB-31).
- Perubahan instruksi investasi (PB-17/PB-18).

## 9. Dependencies

- **PB-14:** Menyediakan koneksi HRIS/Payroll Sandbox dan data payroll simulasi.
- **PB-16:** Menyediakan bukti persetujuan eksplisit peserta.
- **PB-17:** Menyediakan instruksi investasi berkala dan parameter kontribusi.
- **PB-18:** Menyediakan status perubahan, penonaktifan, atau pembatalan instruksi.
- **PB-19:** Menjadi rujukan riwayat status instruksi/transaksi yang relevan.
- **PB-24:** Dapat digunakan untuk pemberitahuan status kontribusi.
- **PB-25:** Mencatat audit aktivitas dan menjaga kontrol akses.
- **PB-33:** Menerima kontribusi payroll yang telah dikonfirmasi untuk proses penyaluran/penyelesaian dana.
- **PB-31:** Memproses investasi setelah penyelesaian dana pada PB-33 dikonfirmasi.

## 10. Catatan Implementasi

1. Gunakan kunci unik berbasis instruksi dan periode payroll (misalnya `instruction_id + payroll_period`) untuk mencegah kontribusi ganda.
2. Gunakan idempotency key atau referensi transaksi sandbox saat menerima ulang respons.
3. Pisahkan status siklus, status validasi data, dan status kontribusi agar kegagalan satu peserta tidak mengaburkan hasil peserta lain.
4. Simpan payload sumber secara terbatas dan aman; hindari menyimpan data gaji lain yang tidak diperlukan untuk validasi kontribusi.
5. Terapkan pembatasan akses berdasarkan perusahaan dan identitas peserta. Admin perusahaan tidak otomatis berhak melihat seluruh rincian pribadi di luar cakupan kewenangannya.
6. Status `contribution_confirmed` hanya berarti hasil pemotongan payroll simulasi terkonfirmasi. Status ini bukan bukti dana telah diterima mitra dan bukan bukti investasi berhasil.
7. Pastikan PB-33 hanya menerima kontribusi yang telah lolos validasi dan terkonfirmasi. Eksekusi investasi tetap menunggu konfirmasi penyelesaian dana sebelum diteruskan ke PB-31.
8. Struktur tabel dan nama kolom pada DT32 merupakan rancangan konseptual, bukan migrasi final sebelum pemeriksaan skema aplikasi yang berjalan.
