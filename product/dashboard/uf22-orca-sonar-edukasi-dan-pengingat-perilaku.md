# User Flow: Orca Sonar - Edukasi dan Pengingat Perilaku (PB-22)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-22 — Orca Sonar - Edukasi dan Pengingat Perilaku
- **Aktor:** Karyawan peserta program atau customer individu
- **Prioritas:** Low
- **Kategori MVP:** MVP - Could Have
- **Kebutuhan Database:** Perlu

## 2. Precondition
1. Pengguna telah login ke Orca.
2. Jenis akun pengguna adalah karyawan peserta program atau customer individu.
3. Materi edukasi tersedia untuk ditampilkan.
4. Preferensi pengingat pengguna dapat dibaca oleh sistem.
5. Kanal notifikasi yang digunakan mengikuti pengaturan PB-24.

## 3. Main Flow
1. Pengguna membuka menu **Orca Sonar**.
2. Sistem memeriksa sesi dan hak akses pengguna.
3. Sistem mengambil materi edukasi yang tersedia.
4. Sistem menampilkan daftar materi beserta sumber dan tanggal jika tersedia.
5. Pengguna memilih salah satu materi.
6. Sistem menampilkan isi materi edukasi.
7. Jika terdapat pengingat yang relevan, sistem memeriksa preferensi pengingat non-esensial pengguna.
8. Jika pengingat diaktifkan, sistem menyerahkan konten pengingat netral ke mekanisme notifikasi PB-24.
9. Pengguna dapat membaca, mengabaikan, atau menutup pengingat tanpa memengaruhi hak untuk melanjutkan transaksi/instruksi yang valid.

## 4. Alternative Flow dan Error Flow
- **A1 — Materi belum tersedia:** Sistem menampilkan empty state dan tidak membuat konten seolah-olah tersedia.
- **A2 — Sumber/tanggal tidak tersedia:** Materi tetap dapat ditampilkan jika layak, tetapi sumber/tanggal tidak dikarang.
- **A3 — Preferensi pengingat non-esensial nonaktif:** Sistem tidak mengirim pengingat non-esensial kepada pengguna.
- **A4 — Pengguna mengabaikan pengingat:** Pengingat dapat ditutup/diabaikan; alur transaksi atau instruksi valid tetap dapat dilanjutkan.
- **A5 — Pengguna membuka materi yang tidak lagi tersedia:** Sistem menampilkan informasi bahwa materi tidak tersedia dan kembali ke daftar.
- **A6 — Gagal memuat materi:** Sistem menampilkan pesan gangguan dan opsi mencoba kembali.
- **A7 — Gagal mengambil preferensi:** Sistem tidak boleh mengasumsikan pengguna menyetujui pengingat non-esensial; tampilkan materi tanpa mengirim pengingat tersebut sampai preferensi dapat dipastikan.
- **A8 — Sesi tidak valid:** Sistem meminta pengguna login kembali.

## 5. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna login dan membuka Orca Sonar]
    B --> C{Sesi dan hak akses valid?}
    C -- Tidak --> D[Minta login kembali atau tolak akses]
    D --> Z([Selesai])
    C -- Ya --> E[Ambil materi edukasi]
    E --> F{Materi berhasil dimuat?}
    F -- Tidak --> G[Tampilkan gangguan dan opsi coba lagi]
    G --> E
    F -- Ya --> H{Materi tersedia?}
    H -- Tidak --> I[Tampilkan empty state]
    I --> Z
    H -- Ya --> J[Tampilkan daftar materi, sumber/tanggal jika tersedia]
    J --> K[Pengguna memilih materi]
    K --> L[Tampilkan materi edukasi]
    L --> M{Ada pengingat relevan?}
    M -- Tidak --> Z
    M -- Ya --> N[Periksa preferensi pengingat non-esensial]
    N --> O{Preferensi aktif?}
    O -- Tidak --> P[Tidak mengirim pengingat non-esensial]
    P --> Z
    O -- Ya --> Q[Serahkan pengingat netral ke PB-24]
    Q --> R[Pengguna membaca atau mengabaikan pengingat]
    R --> S[Transaksi/instruksi valid tetap dapat dilanjutkan]
    S --> Z
```

## 6. Postconditions
- Pengguna dapat membaca materi edukasi yang tersedia.
- Sumber dan tanggal ditampilkan jika tersedia pada materi.
- Pengingat non-esensial hanya diteruskan jika preferensi pengguna aktif.
- Pengingat yang diabaikan tidak mengubah atau memblokir instruksi/transaksi valid.
- Tidak ada rekomendasi beli/jual personal yang dihasilkan oleh alur Sonar.

## 7. Acceptance Criteria
1. Given materi tersedia, When pengguna membuka Sonar, Then konten edukasi dan sumber/tanggal bila tersedia ditampilkan.
2. Given pengingat diterima, When notifikasi ditampilkan, Then bahasa bersifat edukatif dan tidak memerintahkan transaksi spesifik.
3. Given pengguna mengabaikan pengingat, When melanjutkan aktivitas, Then transaksi/instruksi valid tidak diblokir.
4. Given notifikasi dinonaktifkan, When preferensi disimpan, Then pengingat non-esensial dihentikan.

## 8. Scope Boundary
**Termasuk:** penyajian materi edukasi, sumber/tanggal bila tersedia, pemeriksaan preferensi pengingat, dan penyerahan pengingat netral ke PB-24.

**Tidak termasuk:** rekomendasi transaksi personal, prediksi pasar, jaminan hasil investasi, keputusan investasi otomatis, serta pemblokiran transaksi/instruksi valid.

## 9. Handoff / Ketergantungan
- **PB-02:** autentikasi dan identitas pengguna.
- **PB-09:** kemungkinan lokasi pengaturan preferensi.
- **PB-15:** referensi informasi produk yang relevan.
- **PB-21:** konteks tujuan finansial untuk materi edukasi jika sesuai.
- **PB-24:** pengiriman, kanal, dan pusat notifikasi.
- **PB-25:** kontrol privasi, keamanan, dan audit aktivitas.

## 10. Asumsi dan Klarifikasi
1. Matriks `orca_wealthtech_database.xlsx` menetapkan PB-22 **perlu database**, Prioritas **Low**, Kategori MVP **MVP - Could Have**.
2. Materi edukasi dapat dikelola sebagai konten terstruktur; sumber dan tanggal hanya ditampilkan jika tersedia.
3. Preferensi yang disimpan pada PB-22 berfokus pada pengingat non-esensial. Pengaturan kanal dan pusat pemberitahuan menjadi tanggung jawab PB-24.
4. Product Backlog belum menetapkan frekuensi, jadwal, kanal, atau aturan segmentasi pengingat.
5. Product Backlog belum menentukan apakah materi dibuat internal, disediakan mitra, atau bersumber dari pihak ketiga. Hak penggunaan dan validasi konten perlu dikonfirmasi.
6. Jika preferensi gagal dibaca, rancangan memilih tidak mengirim pengingat non-esensial sampai status preferensi dapat dipastikan.
7. Dokumen ini merupakan rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-22 Orca Sonar - Edukasi dan Pengingat Perilaku.
- `orca_wealthtech_database.xlsx` — PB-22: Database = perlu; Prioritas = Low; Kategori MVP = MVP - Could Have.
- PRD Orca Wealthtech.
- PB-09 — Profil dan Pengaturan Akun.
- PB-21 — Orca Goals.
- PB-24 — Notifikasi dan Pusat Pemberitahuan.
- PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas.
- Panduan Proyek Scrum: materi User Flow dan sintaks Mermaid.
