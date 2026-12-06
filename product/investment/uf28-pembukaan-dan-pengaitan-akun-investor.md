# User Flow: Pembukaan dan Pengaitan Akun Investor (PB-28)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-28 — Pembukaan dan Pengaitan Akun Investor
- **Aktor utama:** Karyawan dan customer individu
- **Aktor pendukung:** Orca System dan mitra investasi/penyedia akun investor
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu

Fitur ini mengelola pengajuan pembukaan akun investor baru atau pengaitan akun investor yang telah dimiliki pengguna melalui mitra berwenang, serta pencatatan referensi dan status akun investor pada Orca.

## 2. Precondition
1. Pengguna telah memiliki akun Orca dan berhasil login.
2. Pengguna merupakan karyawan atau customer individu yang akan menggunakan fitur investasi.
3. Data profil pengguna tersedia dan memenuhi kebutuhan minimum mitra.
4. Status KYC pengguna telah berhasil dan masih memenuhi persyaratan mitra sesuai PB-27.
5. Pengguna belum memiliki akun investor aktif yang telah terhubung pada akun Orca, atau terdapat kebutuhan pengaitan akun investor yang sudah dimiliki.
6. Layanan mitra tersedia; pada prototype, layanan dapat menggunakan simulator.

## 3. Main Flow
1. Pengguna membuka bagian akun investor atau onboarding investasi.
2. Sistem memeriksa status KYC pengguna dan memastikan status memenuhi persyaratan.
3. Sistem menampilkan informasi pembukaan akun investor baru atau pengaitan akun investor yang telah dimiliki, termasuk mitra pemroses dan data yang akan dikirim.
4. Pengguna memilih alur yang tersedia, yaitu pembukaan akun baru atau pengaitan akun yang sudah dimiliki, sesuai dukungan mitra.
5. Sistem menampilkan persetujuan pemrosesan data dan pengguna memberikan persetujuan eksplisit.
6. Sistem memeriksa kelengkapan data dan konsistensi identitas pengguna dengan data KYC.
7. Sistem membuat ID permintaan internal yang unik dan mengirim data yang diperlukan ke layanan mitra.
8. Sistem menyimpan referensi permintaan dan mengatur status awal menjadi **Menunggu**.
9. Mitra memproses pembukaan atau pengaitan akun investor dan mengirimkan respons.
10. Sistem memvalidasi respons, referensi mitra, dan keterkaitan akun investor dengan identitas pengguna yang benar.
11. Jika respons valid dan mitra menyatakan akun telah aktif/terhubung, sistem menyimpan referensi akun investor dan mengaitkannya dengan akun Orca pengguna.
12. Sistem menampilkan status akun investor, nama mitra, dan referensi akun yang aman ditampilkan pada profil investasi pengguna.

## 4. Alternative Flow dan Error Flow
### A. Status KYC belum memenuhi syarat
1. Sistem mendeteksi status KYC belum berhasil, masih menunggu, perlu perbaikan, atau ditolak.
2. Sistem tidak mengirim permintaan pembukaan/pengaitan akun investor.
3. Sistem menampilkan status KYC dan mengarahkan pengguna ke PB-27 untuk menyelesaikan persyaratan.

### B. Data pengguna belum lengkap atau tidak sesuai
1. Sistem menemukan data wajib belum tersedia atau tidak konsisten dengan data KYC.
2. Sistem menampilkan data yang perlu diperbaiki.
3. Pengguna memperbarui data melalui proses profil/verifikasi yang sesuai.
4. Pengajuan dapat dilanjutkan setelah data memenuhi validasi.

### C. Pengguna tidak memberikan persetujuan
1. Pengguna tidak menyetujui pengiriman data.
2. Sistem tidak mengirim data kepada mitra.
3. Pengajuan tidak dibuat sebagai permintaan aktif dan pengguna tetap berada pada halaman informasi.

### D. Mitra mengembalikan status menunggu
1. Mitra menerima permintaan tetapi belum menyelesaikan proses.
2. Sistem mempertahankan status **Menunggu** dan menyimpan referensi mitra jika tersedia.
3. Pengguna dapat melihat status proses dan kembali memeriksa pembaruan.
4. Akun investor belum dapat digunakan untuk transaksi yang mensyaratkan status aktif.

### E. Mitra meminta tindak lanjut atau menolak permintaan
1. Mitra mengembalikan status perlu tindak lanjut atau ditolak beserta alasan/kode yang tersedia.
2. Sistem menyimpan respons dan menampilkan instruksi yang aman serta relevan kepada pengguna.
3. Pengguna melengkapi persyaratan atau mengikuti prosedur mitra jika pengajuan ulang diperbolehkan.
4. Status aktif tidak diberikan sebelum mitra mengonfirmasi keberhasilan.

### F. Akun investor terindikasi milik pengguna lain atau data tidak cocok
1. Sistem mendeteksi identitas pemilik tidak cocok, referensi telah terhubung ke akun Orca lain, atau validasi mitra gagal.
2. Sistem menolak pengaitan akun.
3. Sistem mencatat kejadian untuk pemeriksaan dan tidak menampilkan data akun investor milik pihak lain.

### G. Timeout atau layanan mitra tidak tersedia
1. Sistem tidak menerima respons yang dapat diverifikasi dalam batas waktu.
2. Sistem mencatat gangguan komunikasi dan mempertahankan status **Menunggu** atau menandai gangguan teknis secara terpisah.
3. Sistem tidak menganggap akun telah dibuka atau terhubung.
4. Pengguna mendapat informasi untuk mencoba kembali nanti; pengiriman ulang menggunakan kontrol idempotensi agar tidak membuat permintaan ganda.

### H. Permintaan atau callback duplikat
1. Sistem menerima pengiriman ulang atau callback dengan referensi/event yang sama.
2. Sistem memeriksa ID permintaan dan ID event mitra.
3. Sistem mencegah pembuatan akun/pengaitan ganda dan hanya memproses pembaruan status yang sah.

## 5. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka akun investor]
    B --> C{Status KYC memenuhi syarat?}
    C -- Tidak --> D[Arahkan pengguna menyelesaikan PB-27]
    D --> Z([Selesai])
    C -- Ya --> E[Tampilkan pilihan pembukaan atau pengaitan]
    E --> F[Pengguna memilih alur dan memberi persetujuan]
    F --> G{Setuju?}
    G -- Tidak --> H[Tidak mengirim data ke mitra]
    H --> Z
    G -- Ya --> I[Validasi data profil dan identitas]
    I --> J{Data valid?}
    J -- Tidak --> K[Tampilkan data yang perlu diperbaiki]
    K --> I
    J -- Ya --> L[Buat referensi dan kirim permintaan ke mitra]
    L --> M{Respons mitra valid?}
    M -- Tidak atau timeout --> N[Catat gangguan dan status bukan aktif]
    N --> Z
    M -- Ya --> O{Status dari mitra}
    O -- Menunggu --> P[Simpan status menunggu]
    O -- Perlu tindak lanjut atau ditolak --> Q[Simpan status dan instruksi]
    O -- Aktif/terhubung --> R[Validasi kepemilikan dan referensi akun]
    R --> S{Kepemilikan valid?}
    S -- Tidak --> T[Tolak pengaitan dan catat pemeriksaan]
    S -- Ya --> U[Simpan dan kaitkan akun investor]
    P --> V[Tampilkan status pada profil investasi]
    Q --> V
    T --> V
    U --> V
    V --> Z
```

## 6. Postcondition
- Permintaan pembukaan atau pengaitan akun investor tersimpan dan terhubung dengan akun Orca pengguna.
- Referensi akun investor dari mitra tersimpan setelah respons dan validasi berhasil.
- Status akun investor tercatat sesuai respons mitra yang tervalidasi.
- Akun yang masih menunggu atau belum memenuhi syarat tidak ditampilkan sebagai akun investor aktif.
- Akun investor hanya dapat diakses oleh pengguna Orca yang telah terbukti berhak atas akun tersebut.
- PB-29 dapat memeriksa status akun investor sebelum pengguna membuat pesanan investasi.

## 7. Acceptance Criteria
1. Given pengguna memiliki status KYC yang memenuhi syarat, When mengajukan pembukaan atau pengaitan akun investor, Then sistem mengirim data yang diperlukan ke layanan mitra simulasi berdasarkan persetujuan pengguna.
2. Given mitra mengembalikan referensi akun investor, When respons diterima, Then referensi tersebut dikaitkan dengan akun Orca pengguna yang benar.
3. Given akun investor masih menunggu proses mitra, When pengguna melihat status onboarding, Then status ditampilkan sebagai menunggu dan bukan aktif.
4. Given akun investor telah terhubung, When pengguna membuka profil investasi, Then status akun investor dan mitra terkait ditampilkan.
5. Given akun investor milik pengguna lain, When pengguna mencoba mengaksesnya, Then sistem menolak akses.

## 8. Scope Boundary
### Termasuk
- Pemeriksaan status KYC sebagai prasyarat.
- Informasi dan persetujuan pemrosesan data.
- Pengajuan pembukaan akun investor atau pengaitan akun yang telah dimiliki.
- Pengiriman data yang diperlukan kepada mitra.
- Penerimaan dan validasi referensi serta status akun investor.
- Pengaitan referensi akun investor dengan akun Orca pengguna.
- Tampilan status dan informasi mitra pada profil investasi.
- Penanganan status menunggu, perlu tindak lanjut, ditolak, timeout, respons tidak valid, dan duplikasi permintaan.

### Tidak termasuk
- Proses pemeriksaan KYC (PB-27).
- Pemesanan atau pemrosesan transaksi investasi (PB-29 dan PB-31).
- Pengelolaan saldo atau penyimpanan dana investasi.
- Pengelolaan rekening bank utama dan metode pembayaran (PB-30).
- Pengelolaan produk investasi atau rekomendasi investasi.
- Integrasi produksi dengan mitra tertentu sebelum pemilihan, kontrak, dan kesiapan kepatuhan disetujui.

## 9. Dependencies
- **PB-04 – Register:** sumber akun Orca dan data dasar pengguna.
- **PB-06 – Pendaftaran dan Verifikasi Karyawan:** konteks keanggotaan perusahaan bagi pengguna karyawan.
- **PB-08 – Pendaftaran Customer Individu:** konteks akun customer individu.
- **PB-09 – Profil dan Pengaturan Akun:** sumber data profil pengguna.
- **PB-25 – Keamanan Akun, Privasi, dan Audit Aktivitas:** perlindungan akses dan pencatatan aktivitas.
- **PB-27 – Verifikasi KYC melalui Mitra:** menyediakan status KYC yang memenuhi persyaratan.
- **Mitra investasi/penyedia akun investor:** layanan eksternal untuk membuka atau mengaitkan akun investor dan mengembalikan referensi serta statusnya.
- **PB-29 – Pemesanan Produk Investasi:** menggunakan status akun investor aktif sebagai prasyarat pemesanan.

## 10. Catatan Implementasi
- Status internal yang disarankan: `NOT_STARTED`, `PENDING`, `ACTIVE`, `NEEDS_ACTION`, `REJECTED`, dan `ERROR`.
- Simpan status internal yang terstandar dan status asli dari mitra secara terpisah.
- Gunakan ID permintaan unik dan idempotency key untuk mencegah pembukaan atau pengaitan ganda.
- Validasi callback/webhook mitra dan cocokkan referensi dengan permintaan serta user yang benar.
- Jangan menyimpan kredensial API mitra dalam tabel aplikasi biasa.
- Batasi tampilan referensi akun investor dan data pribadi sesuai hak akses pengguna.
- Untuk prototype, respons pembukaan/pengaitan dapat disimulasikan. UI harus memberi penanda simulasi dan tidak menyatakan akun aktif pada mitra sungguhan.
- Nama mitra, format data, prosedur pembukaan/pengaitan, pemeriksaan kepemilikan, dan masa berlaku status harus dikonfirmasi sebelum produksi.
