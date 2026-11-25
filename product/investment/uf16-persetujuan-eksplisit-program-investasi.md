# User Flow: Persetujuan Eksplisit Program Investasi (PB-16)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-16 — Persetujuan Eksplisit Program Investasi
- **Urutan:** 16
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan peserta program
- **Sistem pendukung:** Data keanggotaan karyawan, informasi produk/program, dan penyimpanan bukti persetujuan
- **Tujuan:** Memastikan kontribusi investasi berkala hanya dapat dilanjutkan setelah karyawan memberikan persetujuan eksplisit.

## 2. Precondition
1. Karyawan telah login melalui PB-02 dan sesi masih valid.
2. Akun karyawan aktif.
3. Keanggotaan karyawan dan kelayakan program dapat diverifikasi melalui data PB-06/PB-13.
4. Informasi program/produk, nominal atau persentase, frekuensi, ketentuan, risiko, dan pihak pemroses tersedia.
5. Dokumen/ketentuan persetujuan memiliki versi yang dapat diidentifikasi.
6. Sistem penyimpanan bukti persetujuan tersedia.

## 3. Main Flow

### 3.1 Membuka Aktivasi Program
1. Karyawan membuka menu aktivasi program investasi.
2. Sistem memeriksa validitas sesi dan status akun.
3. Sistem memverifikasi keanggotaan karyawan serta kelayakan program.
4. Sistem memeriksa apakah sudah terdapat persetujuan aktif yang masih berlaku.
5. Jika persetujuan aktif sudah ada, sistem menampilkan status dan versi persetujuan tersebut tanpa membuat catatan duplikat.
6. Jika belum ada, sistem mengambil dokumen ketentuan dan versi persetujuan yang berlaku.
7. Sistem menampilkan nominal/persentase, frekuensi, ketentuan, risiko, pihak pemroses, serta versi dokumen.

### 3.2 Memberikan Persetujuan
1. Karyawan membaca informasi program dan ketentuan.
2. Karyawan memilih setuju melalui tindakan afirmatif; kontrol persetujuan tidak boleh terpilih secara default.
3. Sistem menampilkan ringkasan persetujuan untuk ditinjau.
4. Karyawan mengonfirmasi persetujuan.
5. Server memvalidasi ulang sesi, status akun, keanggotaan, kelayakan program, status persetujuan, dan versi ketentuan.
6. Jika valid, server menyimpan bukti persetujuan yang memuat identitas karyawan, konteks program, waktu persetujuan, versi ketentuan, dan snapshot ringkasan pilihan.
7. Sistem memeriksa hasil penyimpanan.
8. Jika berhasil, sistem menampilkan status bahwa persetujuan telah tercatat dan dapat digunakan sebagai prasyarat PB-17.

## 4. Alternative Flow dan Error Flow
- **AF-01 — Sesi tidak valid/akun tidak aktif:** Sistem meminta login kembali atau menampilkan alasan akses ditolak. Tidak ada persetujuan baru.
- **AF-02 — Keanggotaan/program tidak memenuhi syarat:** Sistem menolak proses dan menampilkan alasan. Tidak ada persetujuan baru.
- **AF-03 — Persetujuan aktif sudah ada:** Sistem menampilkan status dan versi persetujuan yang berlaku; sistem tidak membuat duplikat.
- **AF-04 — Karyawan tidak menyetujui atau keluar:** Sistem mengakhiri proses tanpa menyimpan persetujuan accepted.
- **AF-05 — Karyawan membatalkan konfirmasi:** Sistem mengakhiri proses tanpa membuat persetujuan baru.
- **AF-06 — Versi ketentuan berubah:** Sistem mengambil versi terbaru dan meminta karyawan membaca serta meninjau ulang sebelum konfirmasi.
- **EF-01 — Dokumen/informasi tidak tersedia:** Sistem menghentikan proses dan menampilkan informasi bahwa persetujuan belum dapat dilakukan.
- **EF-02 — Validasi ulang gagal:** Sistem menolak penyimpanan dan menampilkan alasan; persetujuan tidak dianggap berhasil.
- **EF-03 — Penyimpanan bukti gagal:** Sistem menampilkan kegagalan dan tidak menampilkan status persetujuan berhasil.
- **EF-04 — Permintaan konfirmasi berulang:** Sistem menerapkan idempotensi atau pemeriksaan duplikasi agar tidak membuat bukti persetujuan ganda.

## 5. Flowchart
Flowchart berikut menggambarkan proses pemeriksaan kelayakan, peninjauan informasi, persetujuan eksplisit, validasi ulang, dan penyimpanan bukti. PB-16 hanya mencatat persetujuan; pembuatan instruksi dilakukan pada PB-17.

```mermaid
flowchart TD
    A([Mulai]) --> B[Karyawan membuka aktivasi program investasi]
    B --> C{Sesi valid dan akun aktif?}
    C -- Tidak --> D[Tampilkan login ulang atau alasan akses ditolak]
    C -- Ya --> E{Keanggotaan dan program memenuhi syarat?}
    E -- Tidak --> D
    E -- Ya --> F{Persetujuan aktif yang berlaku sudah ada?}
    F -- Ya --> G[Tampilkan status dan versi persetujuan yang sudah ada]
    G --> Z([Selesai])
    F -- Tidak --> H[Ambil dokumen ketentuan dan versi persetujuan]
    H --> I{Informasi dan dokumen tersedia?}
    I -- Tidak --> J[Tampilkan informasi belum tersedia; hentikan proses]
    I -- Ya --> K[Tampilkan nominal/persentase, frekuensi, ketentuan, risiko, pihak pemroses, dan versi]
    K --> L[Karyawan membaca informasi]
    L --> M{Karyawan menyetujui secara aktif?}
    M -- Tidak / keluar --> N([Selesai tanpa persetujuan baru])
    M -- Ya --> O[Tampilkan ringkasan persetujuan]
    O --> P{Karyawan mengonfirmasi?}
    P -- Tidak / batal --> N
    P -- Ya --> Q[Validasi ulang sesi, kelayakan, status, dan versi ketentuan]
    Q --> R{Validasi ulang berhasil?}
    R -- Tidak --> S{Versi ketentuan berubah?}
    S -- Ya --> H
    S -- Tidak --> T[Tolak proses dan tampilkan alasan]
    R -- Ya --> U[Simpan bukti persetujuan: waktu, versi, dan snapshot pilihan]
    U --> V{Penyimpanan berhasil?}
    V -- Tidak --> W[Tampilkan kegagalan; persetujuan belum tercatat]
    V -- Ya --> X[Tampilkan persetujuan tercatat; tersedia untuk prasyarat PB-17]
    T --> Z
    W --> Z
    X --> Z
    J --> Z

```

## 6. Postconditions
- **Persetujuan berhasil:** Bukti persetujuan tersimpan dengan identitas karyawan, waktu, versi ketentuan, dan snapshot pilihan; status dapat diperiksa oleh PB-17.
- **Persetujuan aktif sudah ada:** Status dan versi yang berlaku ditampilkan tanpa membuat catatan duplikat.
- **Karyawan menolak/membatalkan:** Tidak ada persetujuan aktif baru dan tidak ada instruksi investasi yang dibuat.
- **Validasi atau penyimpanan gagal:** Persetujuan tidak dianggap berhasil dan proses tidak dapat dilanjutkan ke PB-17.

## 7. Acceptance Criteria
1. Given karyawan memenuhi syarat, When membuka aktivasi, Then nominal/persentase, frekuensi, ketentuan, risiko, dan pihak pemroses ditampilkan.
2. Given persetujuan belum diberikan, When pengguna belum menyetujui, Then instruksi pemotongan payroll tidak dibuat/dikirim.
3. Given pengguna menyetujui secara aktif, When konfirmasi dilakukan, Then waktu, versi persetujuan, dan ringkasan pilihan dicatat.
4. Given pengguna membatalkan sebelum konfirmasi, When keluar dari alur, Then instruksi aktif tidak dibuat.

## 8. Scope Boundary
**Termasuk:** pemeriksaan kelayakan karyawan, penayangan informasi program dan ketentuan, persetujuan eksplisit, pembatalan sebelum konfirmasi, penyimpanan bukti, dan penampilan status persetujuan.

**Tidak termasuk:** pengaturan instruksi berkala (PB-17), perubahan/penonaktifan/pembatalan instruksi (PB-18), pemrosesan payroll nyata, transfer dana, dan transaksi investasi.

## 9. Handoff / Ketergantungan
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-06/PB-13:** status keanggotaan dan peserta karyawan.
- **PB-15:** informasi produk RDPU; melihat produk bukan persetujuan.
- **PB-17:** memeriksa persetujuan valid sebelum membuat instruksi berkala.
- **PB-18:** menyelaraskan kebijakan pencabutan persetujuan dengan perubahan/penonaktifan instruksi.
- **PB-25:** keamanan, privasi, audit, dan retensi bukti.

## 10. Asumsi dan Klarifikasi
1. Dokumen/teks persetujuan resmi dan pemilik dokumen perlu ditetapkan.
2. Perlu dipastikan apakah persetujuan berlaku per program, produk, atau instruksi.
3. Masa berlaku persetujuan dan kondisi yang mewajibkan persetujuan ulang perlu ditentukan.
4. Mekanisme pencabutan persetujuan dan dampaknya pada instruksi aktif perlu diselaraskan dengan PB-18.
5. Metadata bukti, retensi, dan pihak yang berwenang mengakses bukti perlu ditentukan.
6. Snapshot pilihan yang dicatat perlu dipastikan apakah berupa ringkasan program saat consent atau konfigurasi final yang ditetapkan di PB-17.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-16.
- Matriks 25 fitur Orca Wealthtech — PB-16: High, MVP - Must Have, database perlu.
- PB-02 — Login.
- PB-06/PB-13 — keanggotaan dan peserta karyawan.
- PB-15 — Informasi Produk Reksa Dana Pasar Uang.
- PB-17 — Pengaturan Instruksi Investasi Berkala.
- PB-18 — Perubahan, Penonaktifan, dan Pembatalan Instruksi.
- PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas.
