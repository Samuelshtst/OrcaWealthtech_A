# User Flow: Keamanan Akun, Privasi, dan Audit Aktivitas (PB-25)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas
- **Urutan:** 25
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Pengguna Orca dan admin sistem yang berwenang
- **Sistem pendukung:** Layanan autentikasi, otorisasi, pencatatan audit, dan penyimpanan data
- **Tujuan:** Memastikan setiap akses dan perubahan penting diperiksa serta dicatat secara aman sesuai hak akses.

## 2. Precondition
1. Pengguna memiliki akun Orca dan mengakses aplikasi melalui sesi yang tersedia.
2. Peran dan cakupan kewenangan pengguna telah ditetapkan pada data akun/organisasi.
3. Layanan autentikasi, otorisasi, dan pencatatan audit tersedia.
4. Jenis aktivitas yang wajib dicatat telah dikonfigurasi.
5. Admin sistem yang akan melihat catatan audit memiliki kewenangan khusus.

## 3. Main Flow

### 3.1 Pemeriksaan Akses ke Fitur atau Data
1. Pengguna meminta akses ke fitur atau data.
2. Server memeriksa validitas sesi dan status akun.
3. Jika sesi valid, server memeriksa peran, cakupan organisasi, dan izin untuk tindakan serta objek yang diminta.
4. Jika izin sesuai, server memproses permintaan sesuai fungsi.
5. Jika peristiwa termasuk aktivitas penting, sistem mengirim metadata peristiwa ke layanan audit.
6. Sistem menampilkan hasil yang diizinkan kepada pengguna.

### 3.2 Pencatatan Perubahan Penting
1. Pengguna melakukan tindakan seperti memberikan/mencabut persetujuan atau mengubah instruksi/konfigurasi yang diizinkan.
2. Server memvalidasi ulang sesi, izin, dan data perubahan.
3. Server menyimpan perubahan pada fitur sumber.
4. Setelah perubahan berhasil, sistem membentuk event audit yang memuat aktor, waktu, jenis tindakan, objek terkait, hasil, dan ringkasan perubahan yang aman.
5. Layanan audit menyimpan event tanpa password, token, secret, atau data pribadi yang tidak diperlukan.
6. Sistem memberikan konfirmasi sesuai hasil proses.

### 3.3 Melihat Catatan Aktivitas
1. Pengguna membuka menu aktivitas atau admin berwenang membuka fasilitas audit.
2. Server memeriksa kembali izin untuk melihat catatan.
3. Sistem mengambil catatan yang sesuai dengan identitas, peran, dan cakupan kewenangan peminta.
4. Sistem menyaring atau menyamarkan data sensitif yang tidak boleh ditampilkan.
5. Sistem menampilkan catatan aktivitas yang diizinkan beserta waktu dan jenis aktivitas.

## 4. Alternative Flow dan Error Flow
- **AF-01 — Sesi tidak valid:** sistem menolak permintaan dan meminta pengguna login kembali; rahasia autentikasi tidak dicatat.
- **AF-02 — Akses tidak berwenang:** sistem menolak permintaan, mencatat event penolakan yang relevan, dan tidak mengungkap data yang diminta.
- **AF-03 — Perubahan tidak valid:** sistem tidak menyimpan perubahan dan menampilkan kesalahan validasi; tidak mencatat perubahan sebagai berhasil.
- **AF-04 — Layanan audit gagal:** sistem menjalankan kebijakan kegagalan yang ditetapkan untuk event kritis; perubahan kritis tidak boleh dianggap aman diaudit jika pencatatan wajib belum terjamin. Kebijakan transaksi/queue perlu diputuskan saat desain teknis.
- **AF-05 — Pengguna meminta catatan di luar cakupan:** sistem hanya mengembalikan catatan yang boleh dilihat atau menolak seluruh permintaan.
- **AF-06 — Data sensitif terdeteksi pada payload audit:** sistem menghapus/menyamarkan field terlarang sebelum penyimpanan dan mencatat kegagalan sanitasi bila diperlukan.

## 5. Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna meminta akses atau melakukan tindakan]
    B --> C[Server memeriksa sesi dan status akun]
    C --> D{Sesi valid?}
    D -- Tidak --> E[Tolak akses dan minta login kembali]
    E --> Z([Selesai])
    D -- Ya --> F[Periksa role, cakupan organisasi, tindakan, dan objek]
    F --> G{Izin sesuai?}
    G -- Tidak --> H[Tolak permintaan dan catat event akses ditolak]
    H --> Z
    G -- Ya --> I[Proses tindakan pada fitur sumber]
    I --> J{Perubahan berhasil?}
    J -- Tidak --> K[Tampilkan kegagalan; jangan catat sebagai berhasil]
    K --> Z
    J -- Ya --> L[Bentuk event audit: aktor, waktu, jenis, objek, hasil, ringkasan aman]
    L --> M[Sanitasi metadata; hilangkan password, token, secret, dan data tak perlu]
    M --> N{Event audit tersimpan?}
    N -- Tidak --> O[Jalankan kebijakan kegagalan event kritis]
    O --> Z
    N -- Ya --> P[Tampilkan hasil sesuai hak akses]
    P --> Q[Jika melihat riwayat: periksa izin dan cakupan]
    Q --> R{Boleh melihat catatan?}
    R -- Tidak --> S[Tolak atau batasi hasil; catat penolakan relevan]
    S --> Z
    R -- Ya --> T[Ambil dan tampilkan catatan yang diizinkan]
    T --> Z
```

Diagram PNG terpisah disediakan sebagai visualisasi dari alur yang sama pada file `fc25-keamanan-akun-privasi-audit.png`.

## 6. Postconditions
- Akses ke fitur dan data telah diperiksa berdasarkan autentikasi, peran, serta cakupan kewenangan.
- Permintaan yang tidak sah ditolak dan event relevannya dicatat.
- Perubahan penting yang berhasil memiliki jejak audit yang dapat ditelusuri.
- Catatan audit tidak menyimpan password, token, secret, atau data pribadi yang tidak diperlukan.
- Pengguna hanya melihat catatan aktivitas sesuai hak aksesnya.

## 7. Acceptance Criteria
1. Given pengguna mengakses fitur atau data, When permintaan diproses, Then autentikasi dan otorisasi berdasarkan peran diperiksa.
2. Given pengguna memberikan atau mencabut persetujuan, When tindakan dilakukan, Then waktu, jenis, dan perubahan status dicatat.
3. Given instruksi atau konfigurasi perusahaan diubah, When perubahan disimpan, Then pelaku, waktu, dan jenis perubahan dicatat tanpa menyimpan rahasia autentikasi.
4. Given pengguna meminta data di luar kewenangannya, When permintaan diproses, Then akses ditolak dan peristiwa relevan dicatat.
5. Given data pribadi tidak diperlukan, When fungsi berjalan, Then data tersebut tidak diminta atau ditampilkan.

## 8. Scope Boundary
**Termasuk:** pemeriksaan autentikasi/otorisasi; audit aktivitas penting; pencatatan akses ditolak; dan penayangan catatan sesuai hak akses.

**Tidak termasuk:** pembuatan akun dan login dasar; pengelolaan rinci bukti persetujuan; pengelolaan instruksi; pemrosesan transaksi; serta kebijakan retensi dan respons insiden yang belum ditetapkan.

## 9. Handoff / Ketergantungan
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-09:** profil dan pengaturan akun.
- **PB-12:** perubahan organisasi dan administrasi perusahaan.
- **PB-16:** bukti persetujuan eksplisit dan statusnya.
- **PB-17/PB-18:** perubahan instruksi investasi.
- **PB-24:** notifikasi peristiwa keamanan bila diaktifkan.
- **Developer:** menerapkan otorisasi server-side, event audit terpusat, sanitasi log, serta proteksi integritas.
- **QA:** menguji akses lintas peran/organisasi, akses ditolak, pencatatan perubahan, kebocoran secret, dan kegagalan layanan audit.

## 10. Asumsi dan Klarifikasi
1. Matriks database menetapkan PB-25 **perlu database**, Prioritas **High**, dan Kategori MVP **MVP - Must Have**.
2. PB-25 berfungsi sebagai kontrol lintas fitur; bukan pengganti autentikasi PB-02 atau bukti persetujuan PB-16.
3. Daftar event wajib, definisi aktivitas kritis, hak melihat log, retensi, kebutuhan ekspor, dan prosedur penghapusan sesuai kebijakan belum dirinci dalam Product Backlog.
4. Perlu diputuskan apakah pengguna dapat melihat riwayat aktivitas akunnya sendiri atau hanya admin berwenang yang dapat melihat audit teknis.
5. Perlu ditentukan kebijakan saat layanan audit tidak tersedia, khususnya untuk perubahan yang wajib tercatat.
6. Metadata seperti alamat IP dan informasi perangkat tidak otomatis dikumpulkan; penggunaannya harus memiliki kebutuhan, dasar, pembatasan akses, dan masa simpan yang jelas.
7. Dokumen ini merupakan rancangan user flow, bukan implementasi aplikasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-25 Keamanan Akun, Privasi, dan Audit Aktivitas.
- PB-02 Login, PB-09 Profil dan Pengaturan Akun, PB-12 Pengelolaan Organisasi dan Admin Perusahaan, PB-16 Persetujuan Eksplisit Program Investasi, PB-17/PB-18, dan PB-24.
