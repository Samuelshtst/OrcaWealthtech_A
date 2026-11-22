# UF3: User Flow Logout

**Produk:** Orca Wealthtech  
**Product Backlog:** PB-03 — Logout  
**User Story:** US3 - Logout  
**Prioritas:** High  
**Kategori MVP:** MVP - Must Have  
**Kebutuhan Database:** Tidak perlu (menggunakan infrastruktur sesi PB-02 Login)  
**Aktor:** Pengguna yang sedang login — Karyawan, Admin Perusahaan, atau Customer Individu

## 1. Tujuan
Memungkinkan pengguna mengakhiri sesi autentikasi yang sedang digunakan dengan aman, membersihkan kredensial sesi, dan memastikan sesi yang telah diakhiri tidak dapat digunakan untuk mengakses halaman privat.

## 2. Prakondisi
1. Pengguna telah berhasil Login melalui PB-02.
2. Pengguna sedang berada pada halaman privat/dashboard sesuai perannya.
3. Infrastruktur sesi autentikasi PB-02 tersedia dan digunakan untuk memvalidasi akses.
4. Menu atau tombol Logout tersedia pada area aplikasi yang telah login.
5. Tidak diperlukan pembuatan tabel, field, atau migrasi database baru untuk PB-03.

## 3. Alur Utama
1. Pengguna membuka menu navigasi atau menu profil pada aplikasi.
2. Sistem menampilkan pilihan menu termasuk **Logout**.
3. Pengguna memilih **Logout**.
4. Sistem mengirim permintaan Logout ke layanan autentikasi dengan konteks sesi yang sedang aktif.
5. Server memvalidasi sesi yang meminta Logout.
6. Server mencabut atau menandai sesi aktif sebagai tidak berlaku menggunakan mekanisme sesi PB-02 (misalnya catatan sesi pada `user_sessions`).
7. Sistem menghapus cookie/token sesi melalui mekanisme yang ditetapkan PB-02.
8. Sistem membersihkan state autentikasi pada aplikasi dan menghapus akses ke konteks halaman privat.
9. Sistem mengarahkan pengguna ke halaman Login atau halaman publik.
10. Pengguna berhasil Logout; sesi sebelumnya tidak dapat digunakan kembali untuk mengakses halaman privat.

## 4. Alur Alternatif dan Error

### A1 — Sesi sudah kedaluwarsa atau tidak valid
1. Pengguna memilih Logout, tetapi sesi telah kedaluwarsa atau tidak lagi dikenali server.
2. Sistem memperlakukan sesi tersebut sebagai tidak aktif.
3. Sistem membersihkan cookie/token sesi yang masih tersisa dan state autentikasi lokal.
4. Sistem mengarahkan pengguna ke halaman Login atau halaman publik.
5. Tidak ada akses ke halaman privat yang diberikan.

### A2 — Pengguna mengulangi permintaan Logout
1. Pengguna mengirim permintaan Logout lebih dari satu kali, atau sesi telah lebih dahulu dicabut.
2. Server memproses permintaan secara aman dan idempotent.
3. Sistem memastikan sesi tetap tidak berlaku.
4. Sistem mengarahkan pengguna ke halaman Login atau halaman publik.

### E1 — Layanan Logout/autentikasi mengalami gangguan
1. Pengguna memilih Logout.
2. Sistem gagal memperoleh konfirmasi dari layanan Logout karena gangguan jaringan/server.
3. Sistem tidak menampilkan pesan Logout berhasil sebelum status pengakhiran sesi terkonfirmasi.
4. Sistem menampilkan pesan gangguan dan opsi **Coba Lagi**.
5. Pengguna dapat mengulangi permintaan Logout setelah layanan tersedia.
6. Selama status belum terkonfirmasi, aplikasi tidak boleh menganggap sesi telah dicabut; akses privat tetap harus mengikuti validasi sesi server.

### E2 — Gagal mengakhiri sesi di server
1. Server menerima permintaan Logout tetapi gagal mencabut/menonaktifkan sesi.
2. Server mengembalikan respons kegagalan.
3. Sistem menampilkan pesan bahwa Logout belum berhasil dan menyediakan opsi mencoba kembali.
4. Sistem tidak mengarahkan pengguna ke halaman sukses seolah-olah sesi telah dicabut.

## 5. Diagram User Flow
Diagram menggunakan oval untuk Mulai/Selesai, persegi panjang untuk proses, dan belah ketupat untuk keputusan. File PNG terpisah tersedia sebagai `fc3-logout.png`.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna berada di dashboard setelah Login PB-02]
    B --> C[Buka menu navigasi atau profil]
    C --> D[Pilih Logout]
    D --> E[Kirim permintaan Logout ke layanan autentikasi]
    E --> F{Layanan dapat dihubungi?}
    F -- Tidak --> G[Tampilkan gangguan dan opsi Coba Lagi]
    G --> H{Coba lagi?}
    H -- Ya --> E
    H -- Tidak --> Z([Selesai: Logout belum terkonfirmasi])
    F -- Ya --> I{Sesi masih valid?}
    I -- Tidak --> J[Bersihkan cookie/token dan state autentikasi lokal]
    I -- Ya --> K[Server cabut sesi melalui mekanisme PB-02]
    K --> L{Revokasi sesi berhasil?}
    L -- Tidak --> M[Tampilkan pesan Logout gagal dan opsi Coba Lagi]
    M --> H
    L -- Ya --> N[Bersihkan cookie/token dan state autentikasi lokal]
    J --> O[Arahkan ke halaman Login atau halaman publik]
    N --> O
    O --> P{Pengguna mencoba membuka halaman privat?}
    P -- Ya --> Q[Server menolak sesi tidak valid dan arahkan ke Login]
    Q --> R([Selesai: Logout berhasil])
    P -- Tidak --> R
```

## 6. Hasil Akhir
- **Berhasil:** sesi aktif telah dicabut/tidak berlaku, cookie/token dan state autentikasi dibersihkan, dan pengguna berada di halaman Login atau halaman publik.
- **Sesi kedaluwarsa/tidak valid:** kredensial sesi lokal dibersihkan dan pengguna diarahkan ke area publik; akses privat tetap ditolak.
- **Gagal:** sistem memberi tahu pengguna bahwa Logout belum terkonfirmasi dan menyediakan opsi mencoba kembali. Sistem tidak menyatakan Logout berhasil tanpa konfirmasi pengakhiran sesi.

## 7. Aturan Bisnis dan Keamanan
1. Logout hanya mengakhiri sesi yang sedang digunakan; akun dan data pengguna tidak dihapus.
2. Revokasi sesi dilakukan di sisi server menggunakan infrastruktur sesi PB-02.
3. Cookie/token sesi dibersihkan dengan atribut dan mekanisme yang konsisten dengan implementasi PB-02.
4. Semua route dan endpoint privat wajib memvalidasi status sesi; sesi yang dicabut atau kedaluwarsa harus ditolak.
5. Operasi Logout harus aman jika dipanggil berulang kali (idempotent).
6. Logout berlaku untuk sesi/perangkat saat ini, bukan otomatis seluruh perangkat pengguna.
7. Tidak ada tabel atau migrasi database baru untuk PB-03. Data sesi yang sudah dikelola PB-02 digunakan kembali.

## 8. Batasan Scope PB-03
**Termasuk:** aksi Logout, validasi sesi, revokasi sesi aktif melalui mekanisme PB-02, pembersihan cookie/token dan state autentikasi, redirect ke halaman publik, serta proteksi akses privat setelah Logout.

**Tidak termasuk:** Login/pembuatan sesi (PB-02), logout semua perangkat, manajemen perangkat, penghapusan akun, reset password, MFA/OTP, serta perubahan data profil/portofolio/transaksi.

## 9. Handoff ke Role Tim
- **System Analyst:** memastikan definisi sesi aktif, perilaku sesi kedaluwarsa, tujuan redirect, dan batasan Logout satu perangkat konsisten dengan PB-02.
- **UI/UX Designer:** merancang posisi menu Logout, state proses, pesan berhasil, pesan gangguan, dan opsi Coba Lagi.
- **Developer/Vibe Coder:** menghubungkan aksi Logout ke endpoint autentikasi, mencabut sesi server, membersihkan cookie/token dan state aplikasi, serta memastikan proteksi route privat.
- **QA:** menguji Logout pada ketiga jenis akun, sesi valid, sesi kedaluwarsa, permintaan berulang, kegagalan jaringan/layanan, dan percobaan mengakses halaman privat setelah Logout.

## 10. Asumsi dan Hal yang Perlu Dikonfirmasi
1. Pengguna sudah login melalui PB-02 dan Logout tersedia dari area privat aplikasi.
2. Mekanisme sesi dan penyimpanan sesi mengikuti implementasi PB-02 (`user_sessions` atau mekanisme setara yang dipilih tim).
3. Tujuan setelah Logout adalah halaman Login atau halaman publik; URL final ditentukan pada implementasi.
4. Logout hanya mencabut sesi/perangkat yang sedang digunakan.
5. Tidak ada konfirmasi dialog tambahan sebelum Logout kecuali ditetapkan oleh keputusan UI/UX atau Product Owner.
6. Tidak dibuat kebutuhan data baru atau migrasi database pada PB-03.

## 11. Referensi
- Product Backlog Orca Wealthtech: PB-03 Logout.
- User Story PB-02 Login dan User Flow PB-02 Login — mekanisme autentikasi/sesi.
- Panduan Proyek Scrum: Materi User Flow, simbol flowchart, percabangan, dan acceptance criteria.
- Panduan Vibe Coding Lanjutan: struktur artefak fitur `us`, `uf`, dan flow.
