# User Flow: Pengaturan Instruksi Investasi Berkala (Orca Stream) — PB-17

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-17 — Pengaturan Instruksi Investasi Berkala (Orca Stream)
- **Urutan:** 17
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan peserta program yang telah memberikan persetujuan
- **Sistem pendukung:** Data keanggotaan/program, persetujuan PB-16, katalog produk RDPU, konfigurasi aturan kontribusi, dan integrasi HRIS/payroll atau partner sesuai kesiapan
- **Tujuan:** Memungkinkan karyawan membuat instruksi investasi berkala dengan nominal tetap atau persentase gaji dan jadwal yang sesuai aturan program.

## 2. Precondition
1. Karyawan telah login melalui PB-02 dan sesi masih valid.
2. Akun karyawan aktif dan memiliki keanggotaan program yang memenuhi syarat melalui PB-06/PB-13.
3. Karyawan memiliki persetujuan eksplisit PB-16 yang valid dan belum dicabut/kedaluwarsa.
4. Program investasi berstatus aktif dan menerima pembuatan instruksi.
5. Produk RDPU tersedia pada katalog PB-15 dan dapat dipilih untuk program terkait.
6. Aturan kontribusi program tersedia, termasuk metode yang diizinkan, batas minimum/maksimum, frekuensi, tanggal efektif, dan cut-off.
7. Data pendukung untuk validasi persentase gaji tersedia sesuai aturan program. Jika tidak tersedia, sistem tidak boleh mengarang atau memperkirakan nilai.

## 3. Main Flow

### 3.1 Membuka Pengaturan Orca Stream
1. Karyawan membuka menu **Orca Stream** atau **Atur Investasi Berkala**.
2. Sistem memvalidasi sesi login dan status akun.
3. Server memeriksa tipe akun dan memastikan pengguna adalah karyawan.
4. Server mengambil keanggotaan karyawan serta status program yang terkait.
5. Server mengambil catatan persetujuan PB-16 dan memeriksa apakah persetujuan masih valid untuk konteks program/produk.
6. Server mengambil produk RDPU yang tersedia dan aturan kontribusi program.
7. Sistem menampilkan formulir pengaturan instruksi jika seluruh prasyarat terpenuhi.

### 3.2 Mengisi Instruksi Kontribusi
1. Karyawan memilih metode kontribusi yang disediakan program:
   - **Nominal tetap:** nilai kontribusi dalam mata uang yang ditetapkan program.
   - **Persentase gaji:** persentase dari dasar gaji yang didefinisikan dan disediakan melalui sumber resmi.
2. Karyawan mengisi nilai kontribusi sesuai metode yang dipilih.
3. Karyawan memilih produk RDPU yang tersedia bila program menyediakan lebih dari satu produk.
4. Karyawan mengatur jadwal/frekuensi kontribusi berkala sesuai opsi program.
5. Sistem menampilkan tanggal efektif dan informasi cut-off yang berlaku bila tersedia.
6. Server memvalidasi format, nilai minimum/maksimum, frekuensi, tanggal efektif, cut-off, status program, dan ketersediaan produk.
7. Jika seluruh input valid, sistem menampilkan ringkasan instruksi untuk ditinjau.

### 3.3 Konfirmasi dan Penyimpanan Instruksi
1. Karyawan meninjau ringkasan metode kontribusi, nilai, produk, frekuensi, jadwal, dan tanggal efektif.
2. Karyawan memilih konfirmasi.
3. Server memvalidasi ulang sesi, keanggotaan, persetujuan PB-16, status program/produk, serta aturan kontribusi.
4. Jika valid, server menyimpan instruksi beserta snapshot konfigurasi yang dikonfirmasi.
5. Sistem memeriksa hasil penyimpanan.
6. Jika berhasil, sistem menampilkan nomor/referensi instruksi dan status instruksi yang sebenarnya.
7. Informasi status pemrosesan lanjutan dapat ditelusuri melalui PB-19. Perubahan atau penonaktifan instruksi dilakukan melalui PB-18.

## 4. Alternative Flow dan Error Flow
- **AF-01 — Sesi tidak valid/akun tidak aktif:** Sistem mengarahkan pengguna untuk login kembali atau menolak akses. Tidak ada instruksi dibuat.
- **AF-02 — Keanggotaan/program tidak aktif:** Sistem menolak proses dan menampilkan alasan bahwa karyawan/program belum memenuhi syarat.
- **AF-03 — Persetujuan PB-16 tidak ada/tidak valid:** Sistem menghentikan proses dan mengarahkan karyawan menyelesaikan atau memperbarui persetujuan. Instruksi tidak dibuat.
- **AF-04 — Persetujuan dicabut/kedaluwarsa saat proses:** Validasi akhir gagal dan sistem menolak penyimpanan.
- **AF-05 — Produk RDPU tidak tersedia:** Sistem menampilkan informasi bahwa produk/program belum dapat dipilih dan tidak menawarkan produk di luar cakupan.
- **AF-06 — Metode kontribusi tidak didukung:** Sistem hanya menampilkan metode yang diizinkan konfigurasi program.
- **AF-07 — Nilai di bawah/di atas batas:** Sistem menandai nilai dan menampilkan batas yang berlaku agar karyawan dapat memperbaiki input.
- **AF-08 — Jadwal melewati cut-off atau tanggal tidak valid:** Sistem menolak jadwal tersebut atau menampilkan tanggal efektif berikutnya sesuai aturan program yang telah ditetapkan.
- **AF-09 — Karyawan membatalkan sebelum konfirmasi:** Sistem keluar dari proses tanpa menyimpan instruksi baru.
- **EF-01 — Data gaji tidak tersedia/tidak mutakhir:** Sistem tidak memperkirakan dasar gaji; proses persentase dihentikan atau dialihkan sesuai aturan validasi yang telah disepakati.
- **EF-02 — Database tidak tersedia:** Sistem menampilkan kegagalan penyimpanan dan tidak menyatakan instruksi berhasil dibuat.
- **EF-03 — Validasi ulang gagal:** Sistem menolak penyimpanan jika persetujuan, program, produk, atau aturan berubah/tidak lagi valid.
- **EF-04 — Integrasi HRIS/payroll/partner tidak tersedia:** Instruksi tidak boleh ditampilkan sebagai telah diproses atau berhasil dipotong. Status yang ditampilkan harus sesuai hasil yang benar-benar diterima.
- **EF-05 — Permintaan konfirmasi terkirim berulang:** Sistem menggunakan idempotency key atau mekanisme deduplikasi agar tidak membuat instruksi ganda.

## 5. Flowchart
Flowchart berikut menggambarkan proses pemeriksaan prasyarat, pengisian nominal/persentase, penjadwalan, validasi, konfirmasi, dan penyimpanan instruksi. Pemrosesan payroll dan transaksi investasi tidak dianggap berhasil hanya karena instruksi berhasil disimpan.

```mermaid
flowchart TD
    A([Mulai]) --> B[Karyawan membuka menu Orca Stream]
    B --> C{Sesi valid dan akun aktif?}
    C -- Tidak --> D[Tolak akses / arahkan login PB-02]
    C -- Ya --> E{Keanggotaan dan program aktif?}
    E -- Tidak --> D
    E -- Ya --> F[Ambil persetujuan PB-16 dan periksa status]
    F --> G{Persetujuan valid dan masih berlaku?}
    G -- Tidak --> H[Tampilkan bahwa persetujuan valid diperlukan]
    H --> Z([Selesai])
    G -- Ya --> I[Ambil produk RDPU dan aturan program]
    I --> J{Produk tersedia dan program dapat menerima instruksi?}
    J -- Tidak --> K[Tampilkan produk/program tidak tersedia]
    K --> Z
    J -- Ya --> L[Tampilkan formulir pengaturan instruksi]
    L --> M[Karyawan memilih nominal tetap atau persentase gaji]
    M --> N[Karyawan mengisi nilai kontribusi dan jadwal berkala]
    N --> O[Server memvalidasi format, batas, frekuensi, tanggal efektif, dan cut-off]
    O --> P{Input valid sesuai aturan program?}
    P -- Tidak --> Q[Tampilkan kesalahan dan minta perbaikan]
    Q --> L
    P -- Ya --> R[Tampilkan ringkasan instruksi]
    R --> S{Karyawan mengonfirmasi?}
    S -- Tidak --> T[Batalkan pembuatan; tidak ada instruksi baru]
    T --> Z
    S -- Ya --> U[Server validasi ulang persetujuan, produk, program, dan aturan]
    U --> V{Semua prasyarat masih valid?}
    V -- Tidak --> W[Tolak penyimpanan dan tampilkan alasan]
    W --> Z
    V -- Ya --> X[Simpan instruksi dan snapshot konfigurasi]
    X --> Y{Penyimpanan berhasil?}
    Y -- Tidak --> AA[Tampilkan kegagalan; instruksi tidak dianggap aktif]
    Y -- Ya --> AB[Tampilkan status instruksi yang tersimpan]
    AB --> AC[Serahkan proses status/pemrosesan lanjutan ke PB-19]
    AC --> Z
    AA --> Z

```

## 6. Postconditions
- **Berhasil:** Instruksi investasi berkala tersimpan dengan referensi, status, dan snapshot konfigurasi yang dikonfirmasi karyawan.
- **Tidak memenuhi prasyarat:** Tidak ada instruksi baru yang dibuat atau diaktifkan.
- **Input tidak valid:** Instruksi tidak disimpan dan alasan validasi ditampilkan.
- **Dibatalkan:** Tidak ada instruksi baru yang tersimpan.
- **Integrasi/pemrosesan belum terkonfirmasi:** Instruksi tidak ditampilkan sebagai payroll berhasil dipotong atau transaksi investasi berhasil.
- **Handoff:** Status dan riwayat proses selanjutnya dapat ditampilkan melalui PB-19; perubahan/penonaktifan melalui PB-18.

## 7. Acceptance Criteria
1. Given persetujuan diberikan dan produk tersedia, When nominal/persentase dan jadwal diisi, Then sistem memvalidasi nilai sesuai aturan program.
2. Given input tidak valid atau melewati batas, When disimpan, Then sistem menolak dan menjelaskan penyebabnya.
3. Given input valid, When dikonfirmasi, Then instruksi disimpan dengan status yang jelas.
4. Given persetujuan belum ada atau dicabut, When instruksi dibuat, Then sistem tidak mengaktifkannya.

## 8. Scope Boundary
**Termasuk:** pemeriksaan persetujuan PB-16, pemilihan produk RDPU, pengaturan nominal tetap atau persentase gaji, pengaturan jadwal kontribusi berkala, validasi aturan program, konfirmasi, dan penyimpanan instruksi.

**Tidak termasuk:** perubahan/penonaktifan/pembatalan instruksi (PB-18), status dan riwayat instruksi/transaksi (PB-19), ringkasan portofolio (PB-20), pemotongan gaji nyata, penampungan dana, dan transaksi investasi oleh Orca.

## 9. Handoff / Ketergantungan
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-06/PB-13:** status keanggotaan dan peserta karyawan.
- **PB-14:** integrasi HRIS/payroll sandbox untuk uji konektivitas; bukan bukti pemotongan payroll nyata.
- **PB-15:** sumber informasi produk RDPU.
- **PB-16:** persetujuan eksplisit yang valid merupakan prasyarat instruksi.
- **PB-18:** mengelola perubahan, penonaktifan, dan pembatalan instruksi setelah dibuat.
- **PB-19:** menampilkan status dan riwayat instruksi/transaksi berdasarkan konfirmasi sistem terkait/partner.
- **PB-25:** keamanan, privasi, dan audit perubahan instruksi.

## 10. Asumsi dan Klarifikasi
1. Batas minimum/maksimum nominal atau persentase ditentukan pada konfigurasi program dan belum dirinci dalam backlog.
2. Dasar perhitungan persentase gaji (misalnya komponen gaji yang menjadi basis) perlu ditetapkan bersama perusahaan dan penyedia HRIS/payroll.
3. Frekuensi kontribusi awal diasumsikan mengikuti siklus bulanan sebagaimana konsep Orca Stream, tetapi pilihan jadwal final perlu dikonfirmasi.
4. Perlu dipastikan apakah satu instruksi dapat memuat satu produk RDPU atau beberapa alokasi produk.
5. Aturan tanggal efektif, payroll cut-off, hari libur, dan perubahan periode perlu ditetapkan.
6. Perlu ditetapkan status awal instruksi setelah disimpan, termasuk apakah statusnya draft, pending, submitted, atau aktif; istilah status harus konsisten dengan PB-19 dan respons partner.
7. Perlu dipastikan apakah pembuatan instruksi pada MVP hanya menyimpan konfigurasi/simulasi atau juga mengirim payload instruksi ke sandbox HRIS/partner.
8. Kebijakan bila persetujuan PB-16 dicabut setelah instruksi dibuat harus diselaraskan dengan PB-18.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-17.
- Matriks 25 fitur Orca Wealthtech — PB-17: High, MVP - Must Have, database perlu.
- PRD Orca Wealthtech — Orca Stream, persetujuan eksplisit, batas peran Orca, dan pemisahan aliran data/dana.
- PB-02 — Login.
- PB-06/PB-13 — keanggotaan dan peserta karyawan.
- PB-14 — Koneksi HRIS/Payroll (Mode Sandbox).
- PB-15 — Informasi Produk Reksa Dana Pasar Uang.
- PB-16 — Persetujuan Eksplisit Program Investasi.
- PB-18 — Perubahan, Penonaktifan, dan Pembatalan Instruksi.
- PB-19 — Status dan Riwayat Instruksi/Transaksi.
- PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas.
