# User Flow: Undangan dan Pengelolaan Peserta Karyawan (PB-13)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-13 — Undangan dan Pengelolaan Peserta Karyawan
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Admin perusahaan
- **Tujuan:** Memungkinkan admin perusahaan mengundang karyawan bergabung ke program Orca dan melihat status undangan serta peserta secara terstruktur.

## 2. User Story
As a admin perusahaan, I want to mengundang karyawan bergabung ke program Orca dan melihat status undangannya, so that aktivasi peserta dapat dikelola secara terstruktur.

## 3. Precondition
1. Admin perusahaan telah memiliki akun dan login melalui PB-02.
2. Admin memiliki relasi kewenangan aktif terhadap perusahaan melalui PB-12.
3. Perusahaan telah terdaftar pada master `companies` dari PB-07.
4. Program perusahaan berada pada status yang mengizinkan penerbitan undangan.
5. Sistem dapat mengakses database undangan dan keanggotaan.
6. Mekanisme pengiriman kode/tautan undangan tersedia sesuai keputusan implementasi.

## 4. Main Flow

### 4.1 Membuka Menu Undangan dan Peserta
1. Admin membuka menu Undangan dan Pengelolaan Peserta.
2. Sistem memeriksa validitas sesi login.
3. Server membaca identitas admin dari sesi terautentikasi.
4. Server memvalidasi status admin dan relasi kewenangan melalui PB-12.
5. Sistem mengambil organisasi yang boleh dikelola admin.
6. Sistem menampilkan ringkasan undangan dan daftar peserta untuk organisasi tersebut.

### 4.2 Membuat dan Mengirim Undangan
1. Admin memilih tindakan membuat undangan.
2. Sistem menampilkan formulir pengaturan undangan.
3. Admin mengisi data/pengaturan undangan sesuai field yang disediakan, seperti batas penggunaan dan masa berlaku.
4. Admin mengirim formulir.
5. Server memvalidasi input dan memastikan admin berwenang terhadap perusahaan tujuan.
6. Server membuat kode undangan acak yang aman.
7. Server menyimpan hash kode, bukan kode asli, ke `company_invitations`.
8. Server menyimpan `company_id`, status undangan, masa berlaku, batas penggunaan, jumlah penggunaan awal, dan waktu pembuatan.
9. Sistem menampilkan atau mengirim kode/tautan undangan melalui mekanisme yang ditetapkan.
10. Sistem menampilkan konfirmasi undangan berhasil dibuat.

### 4.3 Melihat Status Undangan
1. Admin memilih daftar undangan.
2. Server mengambil undangan yang terkait dengan organisasi dalam kewenangan admin.
3. Sistem menampilkan status, masa berlaku, batas penggunaan, dan jumlah penggunaan.
4. Admin dapat mengenali undangan aktif, kedaluwarsa, atau dicabut.

### 4.4 Melihat Daftar Peserta
1. Admin memilih daftar peserta karyawan.
2. Server mengambil data `employee_company_memberships` untuk organisasi yang berwenang.
3. Sistem menampilkan informasi keanggotaan dan operasional yang diperlukan, misalnya identitas peserta minimum dan status keanggotaan.
4. Sistem tidak menampilkan saldo, portofolio, nominal investasi, atau informasi investasi pribadi karyawan.
5. Admin dapat memantau status peserta tanpa mengakses data investasi pribadi.

### 4.5 Mencabut Undangan
1. Admin memilih undangan yang masih dapat dikelola.
2. Server memvalidasi kembali kewenangan admin dan status undangan.
3. Admin mengonfirmasi pencabutan.
4. Server mengubah status undangan menjadi `revoked`.
5. Sistem menampilkan konfirmasi bahwa undangan tidak dapat digunakan lagi.

## 5. Alternative Flow dan Error Flow

### AF-01 — Sesi login tidak valid
1. Sistem mendeteksi sesi tidak valid atau kedaluwarsa.
2. Sistem tidak menampilkan data undangan/peserta.
3. Sistem mengarahkan admin ke Login PB-02.

### AF-02 — Pengguna bukan admin atau tidak berwenang
1. Server memvalidasi role dan relasi admin-organisasi.
2. Jika pengguna bukan admin aktif atau tidak memiliki kewenangan terhadap perusahaan, sistem menolak akses.
3. Sistem tidak mengembalikan data undangan atau peserta organisasi tersebut.

### AF-03 — Undangan berhasil dibuat tetapi pengiriman gagal
1. Sistem berhasil menyimpan record undangan.
2. Layanan pengiriman gagal atau tidak tersedia.
3. Sistem menampilkan status pengiriman gagal/tertunda sesuai hasil layanan.
4. Sistem tidak menyatakan undangan telah diterima karyawan.
5. Admin dapat mengikuti mekanisme pengiriman ulang yang disediakan.

### AF-04 — Undangan kedaluwarsa atau dicabut
1. Karyawan membuka tautan atau memasukkan kode undangan.
2. PB-06 memvalidasi hash kode, status, masa berlaku, dan batas penggunaan.
3. Jika undangan kedaluwarsa atau dicabut, sistem menolak proses bergabung.
4. Sistem meminta karyawan menghubungi perusahaan untuk mendapatkan undangan baru.

### AF-05 — Batas penggunaan undangan tercapai
1. Karyawan menggunakan kode undangan.
2. Server memeriksa `used_count` terhadap `max_uses`.
3. Jika batas tercapai, sistem menolak penggunaan tambahan.

### AF-06 — Karyawan telah menjadi peserta
1. Karyawan mencoba menggunakan undangan.
2. PB-06 memeriksa apakah hubungan keanggotaan sudah ada.
3. Jika sudah ada, sistem mencegah duplikasi dan menampilkan status keanggotaan yang berlaku.

### EF-01 — Database gagal
1. Sistem mendeteksi kegagalan saat membaca atau menyimpan data.
2. Sistem menampilkan pesan bahwa proses belum berhasil.
3. Sistem tidak menampilkan konfirmasi undangan/pembaruan peserta jika transaksi gagal.

### EF-02 — Akses lintas organisasi
1. Admin mengirim permintaan untuk melihat atau mengelola undangan/anggota perusahaan lain.
2. Server memvalidasi relasi admin-organisasi dari PB-12.
3. Sistem menolak akses dan tidak mengembalikan data organisasi tersebut.

### EF-03 — Data peserta tidak lengkap atau sumber tidak tersedia
1. Sistem gagal mengambil sebagian atribut peserta.
2. Sistem hanya menampilkan informasi yang berhasil diambil dan memang diperlukan.
3. Sistem menandai bagian yang tidak tersedia; tidak membuat nilai atau status palsu.

## 6. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Admin membuka Undangan dan Peserta]
    B --> C{Sesi login valid?}
    C -- Tidak --> D[Arahkan ke Login PB-02]
    D --> Z([Selesai])
    C -- Ya --> E[Server membaca identitas admin]
    E --> F{Admin aktif dan berwenang?}
    F -- Tidak --> G[Tolak akses]
    G --> Z
    F -- Ya --> H[Ambil organisasi dari relasi PB-12]
    H --> I{Organisasi dalam kewenangan?}
    I -- Tidak --> J[Tolak akses organisasi]
    J --> Z
    I -- Ya --> K[Tampilkan ringkasan undangan dan peserta]
    K --> L{Pilih tindakan?}
    L -- Buat undangan --> M[Admin mengisi pengaturan undangan]
    M --> N[Validasi data dan kewenangan]
    N --> O{Data valid?}
    O -- Tidak --> P[Tampilkan kesalahan validasi]
    P --> M
    O -- Ya --> Q[Buat kode undangan dan simpan hash]
    Q --> R[Simpan status, masa berlaku, dan batas penggunaan]
    R --> S[Tampilkan/kirim kode undangan]
    S --> Z
    L -- Lihat undangan --> T[Ambil undangan organisasi]
    T --> U[Tampilkan status, masa berlaku, dan penggunaan]
    U --> Z
    L -- Lihat peserta --> V[Ambil keanggotaan organisasi]
    V --> W[Tampilkan data peserta yang diperlukan]
    W --> Z
    L -- Cabut undangan --> X[Admin memilih undangan aktif]
    X --> Y[Validasi kewenangan dan ubah status menjadi revoked]
    Y --> AA[Tampilkan konfirmasi pencabutan]
    AA --> Z
```

## 7. Acceptance Criteria
1. Given admin berwenang, When mengirim undangan, Then undangan dibuat dan terkait dengan organisasinya.
2. Given karyawan menerima undangan dan menyelesaikan verifikasi, When proses berhasil, Then status peserta diperbarui.
3. Given undangan kedaluwarsa/dibatalkan, When tautan digunakan, Then sistem menolak dan meminta undangan baru.
4. Given admin melihat daftar peserta, When daftar dimuat, Then data dibatasi pada informasi keanggotaan dan operasional yang diperlukan.

## 8. Batasan Scope PB-13
**Termasuk:** penerbitan undangan karyawan; penyimpanan kode undangan secara aman; pengaturan masa berlaku dan batas penggunaan; melihat status undangan; pencabutan undangan; melihat daftar peserta berdasarkan organisasi; pembatasan data peserta pada informasi keanggotaan dan operasional yang diperlukan.

**Tidak termasuk:** pendaftaran/verifikasi karyawan dan penggunaan kode undangan (PB-06); pengelolaan profil organisasi dan admin perusahaan (PB-12); koneksi HRIS/Payroll (PB-14); dashboard perusahaan agregat (PB-11); serta akses saldo/portofolio/informasi investasi pribadi karyawan.

## 9. Handoff ke Role Tim
- **System Analyst:** menetapkan field undangan, masa berlaku, batas penggunaan, kanal pengiriman, aturan pengiriman ulang/pencabutan, data minimum daftar peserta, serta definisi status peserta.
- **UI/UX Designer:** merancang formulir undangan, daftar undangan, indikator status/masa berlaku/penggunaan, daftar peserta, empty/loading/error state, dan konfirmasi pencabutan.
- **Developer/Vibe Coder:** menerapkan otorisasi server-side berdasarkan PB-12, pembuatan kode acak dan penyimpanan hash, masa berlaku/batas penggunaan, transaksi atomik, pencabutan, serta query peserta yang dibatasi organisasi.
- **QA:** menguji admin berwenang/tidak, organisasi berbeda, undangan valid/kedaluwarsa/dicabut/limit, duplikasi peserta, pengiriman gagal, database gagal, dan pembatasan informasi pribadi.

## 10. Asumsi dan Hal yang Perlu Dikonfirmasi
1. Tabel `company_invitations` merupakan tabel yang disediakan/dikelola PB-13. PB-06 mengonsumsi dan memvalidasi undangan tersebut.
2. `employee_company_memberships` merupakan sumber status keanggotaan yang dikelola pada PB-06. PB-13 membaca data tersebut dan tidak membuat tabel peserta/keanggotaan duplikat.
3. Master `companies` disediakan PB-07 dan pengelolaan kewenangan admin-organisasi disediakan PB-12.
4. Kode undangan disimpan dalam bentuk hash; kode asli hanya ditampilkan/dikirim sesuai mekanisme aman dan tidak disimpan sebagai plaintext.
5. Product Backlog tidak menentukan apakah undangan berupa kode bersama, undangan individual, atau tautan khusus. Rancangan mengikuti struktur `company_invitations` PB-06 berupa kode dengan batas penggunaan.
6. Masa berlaku default, `max_uses`, kanal pengiriman, dan mekanisme pengiriman ulang belum ditetapkan.
7. Daftar atribut peserta yang boleh ditampilkan harus dibatasi pada kebutuhan operasional dan disepakati Product Owner/System Analyst.
8. Matriks `orca_wealthtech_database.xlsx` menetapkan PB-13 **perlu database**, Prioritas **Medium**, Kategori MVP **MVP - Should Have**.
9. Dokumen ini merupakan rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-13 Undangan dan Pengelolaan Peserta Karyawan.
- `orca_wealthtech_database.xlsx` — PB-13: Database = perlu; Prioritas = Medium; Kategori MVP = MVP - Should Have.
- `dt6-pendaftaran-verifikasi-karyawan.md` — skema konseptual `company_invitations` dan `employee_company_memberships`.
- PB-07 — master perusahaan `companies`.
- PB-12 — relasi kewenangan admin-organisasi.
- PB-25 — keamanan, privasi, dan audit aktivitas.
- Panduan Proyek Scrum: Materi User Flow, halaman 17–21.
