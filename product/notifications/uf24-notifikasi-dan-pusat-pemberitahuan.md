# User Flow: Notifikasi dan Pusat Pemberitahuan (PB-24)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-24 — Notifikasi dan Pusat Pemberitahuan
- **Aktor:** Pengguna Orca (karyawan, admin perusahaan, atau customer individu)
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu

## 2. Precondition
1. Pengguna telah memiliki akun dan berhasil login.
2. Sistem memiliki identitas dan peran pengguna yang terautentikasi.
3. Terdapat peristiwa relevan dari fitur sumber atau layanan sistem.
4. Aturan penerima, klasifikasi notifikasi, dan kanal yang digunakan telah dikonfigurasi.

## 3. Main Flow
1. Fitur sumber menghasilkan peristiwa yang berpotensi memerlukan notifikasi.
2. Layanan notifikasi menerima peristiwa beserta referensi sumber dan konteks minimum.
3. Sistem memvalidasi peristiwa dan memeriksa apakah peristiwa tersebut sudah pernah diproses.
4. Sistem menentukan penerima berdasarkan peran, organisasi, dan kewenangan yang berlaku.
5. Sistem memeriksa preferensi pengguna untuk notifikasi non-esensial.
6. Sistem membuat catatan notifikasi pada pusat pemberitahuan untuk penerima yang memenuhi syarat.
7. Jika kanal eksternal diaktifkan dan diizinkan, sistem menyiapkan pesan dengan konten minimum yang tidak membocorkan data finansial pribadi.
8. Sistem meneruskan pesan ke penyedia kanal eksternal dan mencatat hasil percobaan pengiriman.
9. Pengguna membuka pusat pemberitahuan.
10. Sistem mengambil notifikasi milik pengguna yang sedang login dan menampilkannya.
11. Pengguna memilih salah satu notifikasi.
12. Sistem memvalidasi kembali sesi, kepemilikan notifikasi, dan hak akses ke detail tujuan.
13. Jika diizinkan, sistem mengarahkan pengguna ke halaman detail terkait.
14. Sistem memperbarui status notifikasi menjadi telah dibaca sesuai tindakan pengguna.

## 4. Alternative Flow dan Error Flow
- **A1 — Sesi tidak valid:** Sistem meminta pengguna login kembali dan tidak menampilkan notifikasi pribadi.
- **A2 — Peristiwa tidak valid:** Sistem menolak pemrosesan dan mencatat kegagalan sesuai kebijakan operasional.
- **A3 — Peristiwa duplikat:** Sistem tidak membuat notifikasi inbox duplikat untuk event/idempotency key yang sama.
- **A4 — Pengguna bukan penerima:** Sistem tidak membuat atau menampilkan notifikasi kepada pengguna yang tidak berhak.
- **A5 — Preferensi non-esensial nonaktif:** Notifikasi non-esensial tidak dikirim sesuai preferensi; perlakuan notifikasi esensial mengikuti klasifikasi yang telah disepakati.
- **A6 — Kanal eksternal gagal:** Sistem mencatat status gagal dan mengikuti kebijakan retry jika tersedia; status tidak boleh ditandai berhasil terkirim.
- **A7 — Konten berpotensi sensitif:** Sistem membatasi atau menghapus detail sensitif sebelum mengirim melalui kanal eksternal.
- **A8 — Detail tujuan tidak lagi tersedia:** Sistem menampilkan informasi bahwa detail tidak tersedia tanpa membuka data lain.
- **A9 — Akses detail ditolak:** Sistem menolak navigasi jika pengguna tidak lagi memiliki hak akses.
- **A10 — Gagal memuat pusat pemberitahuan:** Sistem menampilkan pesan kegagalan dan opsi mencoba kembali.
- **A11 — Pengguna membuka notifikasi milik orang lain:** Sistem menolak akses berdasarkan kepemilikan notifikasi.

## 5. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Fitur sumber menghasilkan peristiwa]
    B --> C[Layanan notifikasi menerima peristiwa]
    C --> D{Peristiwa valid dan belum diproses?}
    D -- Tidak --> E[Tolak atau abaikan duplikasi]
    E --> Z([Selesai])
    D -- Ya --> F[Tentukan penerima berdasarkan peran dan kewenangan]
    F --> G{Penerima berhak?}
    G -- Tidak --> Z
    G -- Ya --> H{Notifikasi non-esensial?}
    H -- Ya --> I{Preferensi pengguna aktif?}
    I -- Tidak --> Z
    I -- Ya --> J[Buat notifikasi di pusat pemberitahuan]
    H -- Tidak --> J
    J --> K{Kanal eksternal diaktifkan?}
    K -- Tidak --> P[Notifikasi tersedia di inbox]
    K -- Ya --> L[Batasi konten sensitif]
    L --> M[Kirim ke penyedia kanal]
    M --> N{Pengiriman berhasil?}
    N -- Ya --> O[Catat berhasil]
    N -- Tidak --> Q[Catat gagal dan retry sesuai kebijakan]
    O --> P
    Q --> P
    P --> R[Pengguna membuka pusat pemberitahuan]
    R --> S{Sesi dan hak akses valid?}
    S -- Tidak --> T[Tolak akses atau minta login]
    T --> Z
    S -- Ya --> U[Tampilkan notifikasi milik pengguna]
    U --> V[Pengguna memilih notifikasi]
    V --> W{Akses ke detail tujuan diizinkan?}
    W -- Tidak --> X[Tolak akses detail]
    X --> Z
    W -- Ya --> Y[Arahkan ke detail dan tandai dibaca]
    Y --> Z
```

## 6. Postconditions
- Notifikasi yang memenuhi aturan penerima tersedia pada pusat pemberitahuan pengguna yang berhak.
- Preferensi notifikasi non-esensial diterapkan.
- Hasil pengiriman kanal eksternal tercatat sesuai respons penyedia.
- Konten kanal eksternal tidak membocorkan data finansial pribadi.
- Detail tujuan hanya dapat dibuka setelah pemeriksaan autentikasi dan otorisasi.
- Status dibaca diperbarui sesuai tindakan pengguna.

## 7. Acceptance Criteria
1. Given terjadi peristiwa relevan, When sistem memprosesnya, Then notifikasi dikirim/ditampilkan kepada peran yang tepat.
2. Given pengguna membuka notifikasi, When memilihnya, Then sistem mengarahkan ke detail yang sesuai dan diizinkan.
3. Given notifikasi non-esensial, When preferensi diubah, Then sistem mengikuti preferensi pengguna.
4. Given notifikasi dikirim ke kanal eksternal, When berisi informasi sensitif, Then isi dibatasi agar tidak membocorkan data finansial pribadi.

## 8. Scope Boundary
**Termasuk:** penerimaan peristiwa, penentuan penerima, pusat pemberitahuan, preferensi notifikasi non-esensial, navigasi ke detail yang diizinkan, dan pengiriman kanal eksternal apabila diaktifkan.

**Tidak termasuk:** perubahan status pada fitur sumber, transaksi/instruksi investasi, pembuatan konten edukasi PB-22, serta penayangan detail finansial pribadi melalui kanal eksternal.

## 9. Handoff / Ketergantungan
- **PB-02:** identitas pengguna dan sesi login.
- **PB-09:** profil dan pengaturan akun.
- **PB-12/PB-13:** data organisasi dan relasi peserta.
- **PB-16–PB-20:** sumber peristiwa terkait program/instruksi/portofolio.
- **PB-22:** sumber pengingat edukatif yang diteruskan ke PB-24.
- **PB-25:** keamanan, privasi, dan audit.

## 10. Asumsi dan Klarifikasi
1. Product Backlog menyebut notifikasi dikirim/ditampilkan, tetapi kanal spesifik (in-app, email, push, atau SMS) belum ditentukan.
2. Klasifikasi peristiwa esensial dan non-esensial serta perlakuan terhadap preferensi perlu ditetapkan Product Owner.
3. Aturan retry, batas percobaan, SLA, retensi, dan penghapusan notifikasi belum ditentukan.
4. Format deep link dan daftar peristiwa sumber yang wajib menghasilkan notifikasi perlu disepakati.
5. Isi pesan eksternal harus mengikuti kebijakan privasi dan hanya memuat informasi minimum.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-24 Notifikasi dan Pusat Pemberitahuan.
- PB-02 Login, PB-09 Profil dan Pengaturan Akun, PB-22 Orca Sonar, dan PB-25 Keamanan Akun, Privasi, dan Audit Aktivitas.
