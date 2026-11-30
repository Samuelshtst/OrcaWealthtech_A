# User Flow: Orca Goals - Penetapan Tujuan Finansial (PB-21)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-21 — Orca Goals - Penetapan Tujuan Finansial
- **Aktor:** Karyawan atau customer individu
- **Prioritas:** Low
- **Kategori MVP:** MVP - Could Have
- **Kebutuhan Database:** Perlu

## 2. Precondition
1. Pengguna telah memiliki akun Orca dan berhasil login.
2. Jenis akun pengguna adalah karyawan atau customer individu.
3. Layanan Orca Goals tersedia untuk akun pengguna.
4. Pengguna hanya dapat mengelola tujuan finansial yang dimilikinya.

## 3. Main Flow
1. Pengguna membuka menu **Orca Goals**.
2. Sistem mengambil daftar tujuan berdasarkan identitas pengguna yang sedang login.
3. Sistem menampilkan daftar tujuan pribadi atau empty state jika belum ada tujuan.
4. Pengguna memilih **Tambah Tujuan**.
5. Sistem menampilkan formulir berisi nama tujuan, target nominal, dan target waktu.
6. Pengguna mengisi seluruh data yang diminta.
7. Pengguna memilih **Simpan**.
8. Sistem memvalidasi kelengkapan dan format data, termasuk target nominal lebih besar dari nol dan tanggal yang valid.
9. Sistem menyimpan tujuan dengan relasi ke akun pengguna.
10. Sistem menampilkan konfirmasi dan memperbarui daftar tujuan pribadi.

## 4. Alternative Flow dan Error Flow
- **A1 — Belum memiliki tujuan:** Sistem menampilkan empty state dan pilihan untuk membuat tujuan pertama.
- **A2 — Data tidak lengkap/tidak valid:** Sistem menandai bagian yang perlu diperbaiki dan tidak menyimpan data.
- **A3 — Pengguna membatalkan pembuatan:** Sistem kembali ke daftar tujuan tanpa menyimpan perubahan.
- **A4 — Memperbarui tujuan:** Pengguna memilih tujuan miliknya, mengubah data, lalu menyimpan. Sistem memvalidasi dan memperbarui data setelah berhasil.
- **A5 — Menghapus tujuan:** Pengguna memilih hapus, sistem meminta konfirmasi, lalu menghapus/menandai tujuan sesuai kebijakan penyimpanan.
- **A6 — Tujuan bukan milik pengguna:** Sistem menolak akses dan tidak menampilkan atau mengubah data tujuan tersebut.
- **A7 — Gagal menyimpan/mengambil data:** Sistem menampilkan pesan bahwa proses belum berhasil dan menyediakan opsi mencoba kembali; sistem tidak menampilkan status berhasil.
- **A8 — Sesi berakhir:** Sistem meminta pengguna login kembali sebelum melanjutkan.

## 5. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna login dan membuka Orca Goals]
    B --> C[Ambil tujuan berdasarkan pengguna aktif]
    C --> D{Data tujuan berhasil dimuat?}
    D -- Tidak --> E[Tampilkan pesan gagal dan opsi coba lagi]
    E --> C
    D -- Ya --> F[Tampilkan daftar tujuan atau empty state]
    F --> G{Pilih tindakan}
    G -- Tambah --> H[Tampilkan formulir tujuan]
    H --> I[Isi nama, target nominal, dan target waktu]
    I --> J{Data valid?}
    J -- Tidak --> K[Tampilkan validasi dan minta perbaikan]
    K --> I
    J -- Ya --> L[Simpan tujuan dengan user_id aktif]
    L --> M{Penyimpanan berhasil?}
    M -- Tidak --> N[Tampilkan pesan gagal]
    N --> H
    M -- Ya --> O[Perbarui daftar tujuan]
    G -- Lihat atau ubah --> P[Periksa kepemilikan tujuan]
    P --> Q{Tujuan milik pengguna aktif?}
    Q -- Tidak --> R[Tolak akses]
    Q -- Ya --> S[Tampilkan detail tujuan]
    S --> T{Ubah atau hapus?}
    T -- Ubah --> U[Edit data tujuan]
    U --> J
    T -- Hapus --> V[Minta konfirmasi penghapusan]
    V --> W{Pengguna mengonfirmasi?}
    W -- Tidak --> F
    W -- Ya --> X[Hapus atau tandai tujuan sesuai kebijakan]
    X --> O
    T -- Tidak --> F
    G -- Selesai --> Y([Selesai])
    O --> F
    R --> F
```

## 6. Postconditions
- Tujuan baru tersimpan dan muncul pada daftar tujuan pribadi, jika penyimpanan berhasil.
- Perubahan tujuan tersimpan setelah validasi berhasil.
- Tujuan dihapus atau ditandai terhapus setelah pengguna mengonfirmasi.
- Pengguna tidak dapat mengakses tujuan milik pengguna lain.
- Tidak ada instruksi investasi atau transaksi yang dibuat oleh alur Orca Goals.

## 7. Acceptance Criteria
1. Given pengguna login, When membuat tujuan, Then sistem meminta nama, target nominal, dan target waktu.
2. Given data valid, When disimpan, Then tujuan muncul di daftar pribadi.
3. Given pengguna memperbarui/menghapus tujuan, When dikonfirmasi, Then perubahan tersimpan.
4. Given tujuan milik pengguna lain, When diakses, Then akses ditolak.
5. Given tujuan hanya alat perencanaan, When ditampilkan, Then sistem tidak menjamin hasil investasi.

## 8. Scope Boundary
**Termasuk:** pembuatan, daftar, detail, pembaruan, penghapusan tujuan finansial, validasi input, dan kontrol kepemilikan.

**Tidak termasuk:** rekomendasi investasi personal, proyeksi imbal hasil yang dijamin, transaksi, instruksi payroll, dan akses tujuan pribadi oleh admin perusahaan.

## 9. Handoff / Ketergantungan
- **PB-02:** menyediakan autentikasi dan identitas pengguna aktif.
- **PB-04/PB-08:** menyediakan akun karyawan atau customer individu.
- **PB-20:** berpotensi menjadi sumber data portofolio untuk pengembangan pelacakan progres lanjutan; bukan prasyarat untuk menyimpan target.
- **PB-25:** mendukung kontrol akses, privasi, dan audit aktivitas.

## 10. Asumsi dan Klarifikasi
1. Matriks `orca_wealthtech_database.xlsx` menetapkan PB-21 **perlu database**, Prioritas **Low**, Kategori MVP **MVP - Could Have**.
2. Satu tujuan dimiliki oleh satu akun pengguna; admin perusahaan tidak memiliki akses ke tujuan personal karyawan.
3. Mata uang target, zona waktu, batas jumlah tujuan, dan kebijakan penghapusan belum ditentukan dalam Product Backlog.
4. Product Backlog belum menjelaskan bagaimana progres aktual dihitung. Dokumen ini tidak menetapkan rumus progres atau mengasumsikan sinkronisasi otomatis dengan portofolio.
5. Jika progres aktual akan ditautkan dengan PB-20, sumber data, pemetaan produk, frekuensi pembaruan, dan cara menangani data yang tidak tersedia harus disepakati terlebih dahulu.
6. Dokumen ini merupakan rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-21 Orca Goals - Penetapan Tujuan Finansial.
- `orca_wealthtech_database.xlsx` — PB-21: Database = perlu; Prioritas = Low; Kategori MVP = MVP - Could Have.
- PRD Orca Wealthtech.
- PB-20 — Ringkasan Portofolio.
- PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas.
- Panduan Proyek Scrum: materi User Flow, simbol flowchart, dan sintaks Mermaid.
