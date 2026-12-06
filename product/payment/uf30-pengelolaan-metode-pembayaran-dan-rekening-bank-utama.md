# UF30 – Pengelolaan Metode Pembayaran dan Rekening Bank Utama

## 1. Informasi Fitur
- **ID:** PB-30
- **Nama Fitur:** Pengelolaan Metode Pembayaran dan Rekening Bank Utama
- **Aktor:** Karyawan dan customer individu
- **Prioritas:** High
- **Kebutuhan Database:** Perlu
- **Alur:** Pembayaran pembelian dan pengelolaan rekening bank utama

## 2. Precondition
1. Pengguna telah login dan sesi masih valid.
2. Pengguna memiliki hak akses sebagai karyawan atau customer individu.
3. Untuk pembayaran pembelian, pengguna memiliki order PB-29 berstatus menunggu pembayaran.
4. Order masih memenuhi syarat untuk dibuatkan instruksi pembayaran.
5. Untuk pendaftaran rekening utama, pengguna telah menyelesaikan persyaratan identitas/KYC yang diperlukan.
6. Penyedia pembayaran atau layanan verifikasi rekening tersedia, atau simulator aktif untuk lingkungan prototipe.

## 3. Main Flow

### A. Pembayaran Pembelian
1. Pengguna membuka detail order yang menunggu pembayaran.
2. Sistem mengambil daftar kanal pembayaran yang aktif dan dikonfigurasi oleh penyedia/mitra.
3. Sistem menampilkan kanal yang tersedia, misalnya Virtual Account/transfer bank, QRIS, atau e-wallet jika didukung.
4. Pengguna memilih salah satu kanal pembayaran.
5. Sistem memvalidasi kembali status order, nominal, kanal, dan batasan penyedia.
6. Sistem mengirim permintaan pembuatan instruksi pembayaran ke penyedia.
7. Penyedia mengembalikan referensi dan instruksi pembayaran.
8. Sistem menyimpan referensi, kanal, nominal, batas waktu, dan status awal pembayaran.
9. Sistem menampilkan instruksi pembayaran pada detail order.
10. Ketika konfirmasi pembayaran diterima dari penyedia, sistem memperbarui status pembayaran berdasarkan respons yang tervalidasi.
11. Status pembayaran yang telah dikonfirmasi dapat diteruskan ke PB-31 untuk pemrosesan investasi. Status pembayaran tidak otomatis berarti investasi berhasil.

### B. Pendaftaran Rekening Bank Utama
1. Pengguna membuka pengaturan rekening bank.
2. Sistem menampilkan rekening utama yang saat ini aktif, jika ada.
3. Jika belum ada rekening utama, pengguna memilih Tambah Rekening.
4. Pengguna mengisi nama bank, nomor rekening, dan nama pemilik rekening.
5. Sistem memvalidasi kelengkapan dan format data.
6. Sistem mengirim data minimum yang diperlukan ke layanan verifikasi rekening.
7. Layanan verifikasi mengembalikan hasil dan referensi verifikasi.
8. Sistem mencocokkan nama pemilik rekening dengan identitas investor/KYC.
9. Jika verifikasi berhasil dan nama sesuai, sistem menetapkan rekening sebagai rekening utama aktif.
10. Sistem menampilkan status rekening utama dan mencatat aktivitasnya pada audit.

### C. Penggantian Rekening Bank Utama
1. Pengguna memilih Ganti Rekening Utama.
2. Sistem meminta data rekening pengganti.
3. Pengguna mengisi data rekening baru.
4. Sistem memvalidasi dan mengirim data rekening baru untuk verifikasi.
5. Jika rekening baru berhasil diverifikasi dan nama sesuai, sistem melakukan pergantian secara atomik: rekening baru menjadi utama dan rekening lama tidak lagi aktif sebagai utama.
6. Sistem mencatat perubahan pada audit dan menampilkan rekening utama terbaru.
7. Jika ada redemption yang sedang berjalan, tujuan pencairan yang telah diikat pada permintaan tersebut tetap menggunakan snapshot rekening sebelumnya, kecuali terdapat koreksi resmi dari mitra.

## 4. Alternative Flow dan Error Flow
- **A1 – Tidak ada kanal pembayaran tersedia:** Sistem menampilkan informasi bahwa metode pembayaran belum tersedia dan tidak membuat instruksi.
- **A2 – Kanal tidak lagi tersedia:** Sistem menolak pilihan dan meminta pengguna memilih kanal lain yang masih aktif.
- **A3 – Order tidak valid/tidak lagi menunggu pembayaran:** Sistem menghentikan pembuatan instruksi dan menampilkan status order terkini.
- **A4 – Gagal membuat instruksi pembayaran:** Sistem menampilkan kegagalan, mencatat referensi/error yang aman, dan tidak mengubah status menjadi berhasil.
- **A5 – Penyedia tidak merespons/timeout:** Status ditampilkan sebagai belum terkonfirmasi atau gagal sementara sesuai respons; sistem tidak membuat klaim pembayaran berhasil. Retry menggunakan idempotency key.
- **A6 – Instruksi kedaluwarsa:** Sistem menampilkan status kedaluwarsa dan menyediakan pembuatan instruksi baru hanya jika aturan order/penyedia mengizinkan.
- **A7 – Konfirmasi pembayaran duplikat:** Sistem memeriksa event/reference ID dan memprosesnya secara idempoten.
- **A8 – Data rekening tidak lengkap atau format salah:** Sistem menandai field yang perlu diperbaiki dan tidak mengirim verifikasi.
- **A9 – Nama rekening tidak sesuai identitas investor:** Sistem menolak penetapan sebagai rekening utama dan menampilkan instruksi perbaikan.
- **A10 – Verifikasi rekening pending:** Sistem menyimpan status menunggu verifikasi; rekening belum dapat digunakan sebagai rekening utama.
- **A11 – Verifikasi rekening gagal/layanan timeout:** Sistem menampilkan status gagal atau belum terkonfirmasi; rekening tidak diaktifkan.
- **A12 – Penggantian rekening gagal:** Rekening utama lama tetap aktif; rekening pengganti tidak diaktifkan.
- **A13 – Penggantian rekening ketika redemption berjalan:** Sistem tetap mempertahankan snapshot rekening tujuan pada redemption yang sudah berjalan dan memberi informasi kepada pengguna.
- **A14 – Upaya akses rekening pengguna lain:** Sistem menolak akses berdasarkan otorisasi pemilik akun.
- **A15 – Sesi berakhir:** Pengguna diminta login kembali sebelum melanjutkan proses.

## 5. Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka PB-30]
    B --> C{Pilih proses}
    C -->|Pembayaran| D[Buka order menunggu pembayaran]
    D --> E[Tampilkan kanal pembayaran aktif]
    E --> F[Pengguna memilih kanal]
    F --> G{Order dan kanal valid?}
    G -->|Tidak| H[Tampilkan alasan kegagalan]
    H --> E
    G -->|Ya| I[Buat instruksi ke penyedia]
    I --> J{Instruksi berhasil dibuat?}
    J -->|Tidak| K[Tampilkan gagal / belum terkonfirmasi]
    J -->|Ya| L[Simpan referensi, nominal, kanal, batas waktu]
    L --> M[Tampilkan instruksi dan status pembayaran]
    M --> N[Terima konfirmasi dari penyedia]
    N --> O[Validasi referensi dan status pembayaran]
    O --> P[Perbarui status pembayaran]
    P --> Q[Teruskan status terkonfirmasi ke PB-31]

    C -->|Rekening bank| R[Buka pengaturan rekening]
    R --> S{Sudah ada rekening utama?}
    S -->|Tidak| T[Masukkan data rekening]
    S -->|Ya| U[Pilih ganti rekening utama]
    U --> T
    T --> V[Validasi data rekening]
    V --> W{Data lengkap dan valid?}
    W -->|Tidak| X[Tampilkan kesalahan data]
    X --> T
    W -->|Ya| Y[Kirim untuk verifikasi]
    Y --> Z{Nama sesuai KYC dan verifikasi berhasil?}
    Z -->|Tidak| AA[Tampilkan pending / gagal / tidak cocok]
    Z -->|Ya| AB[Aktifkan rekening utama]
    AB --> AC[Jika penggantian, nonaktifkan rekening lama]
    AC --> AD[Catat audit dan pertahankan snapshot redemption berjalan]
    AD --> AE[Tampilkan rekening utama aktif]

    Q --> AF([Selesai])
    K --> AF
    AA --> AF
    AE --> AF
```

## 6. Postcondition
- Untuk pembayaran, instruksi yang berhasil dibuat tersimpan dan dapat dilihat pada detail order.
- Status pembayaran hanya diperbarui menjadi berhasil setelah konfirmasi penyedia tervalidasi.
- Instruksi yang gagal atau kedaluwarsa tidak ditampilkan sebagai pembayaran berhasil.
- Untuk rekening bank, hanya rekening yang berhasil diverifikasi dan cocok dengan identitas investor yang dapat menjadi rekening utama.
- Setiap pengguna hanya memiliki satu rekening bank utama aktif.
- Pada pergantian rekening, rekening lama tetap aktif sampai rekening baru berhasil diverifikasi dan proses pergantian berhasil.
- Snapshot rekening tujuan pada redemption yang telah berjalan tidak berubah otomatis.
- Tidak ada dana investasi yang ditampung oleh Orca.

## 7. Acceptance Criteria
1. Sistem menampilkan hanya kanal pembayaran yang aktif dan didukung penyedia/mitra.
2. Pemilihan kanal menghasilkan referensi dan instruksi pembayaran sesuai metode yang dipilih.
3. Detail order menampilkan nominal, batas waktu, referensi, kanal, dan status pembayaran.
4. Kegagalan pembuatan instruksi tidak boleh menghasilkan status pembayaran berhasil.
5. Instruksi kedaluwarsa ditampilkan dengan status yang benar dan hanya dapat diperbarui sesuai aturan.
6. Pengguna dapat mendaftarkan rekening bank utama dengan data bank, nomor rekening, nama pemilik, dan status verifikasi.
7. Rekening hanya diaktifkan setelah verifikasi berhasil dan nama sesuai identitas investor/KYC.
8. Hanya satu rekening utama aktif yang dapat dimiliki pengguna pada satu waktu.
9. Penggantian rekening mensyaratkan verifikasi rekening baru terlebih dahulu, menonaktifkan rekening lama setelah berhasil, dan mencatat audit.
10. Kanal pembayaran pembelian dapat berbeda dari rekening utama pencairan; Orca tidak menjadi rekening penampungan dana.

## 8. Scope Boundary
**Termasuk:**
- Pilihan kanal pembayaran dan pembuatan instruksi pembayaran.
- Penampilan detail dan status pembayaran.
- Penanganan kegagalan dan kedaluwarsa instruksi.
- Pendaftaran, verifikasi, dan penggantian rekening bank utama.
- Audit perubahan rekening dan snapshot tujuan pencairan redemption.

**Tidak termasuk:**
- Penyimpanan dana oleh Orca.
- Eksekusi investasi dan alokasi unit.
- Penyaluran dana payroll.
- Pengajuan redemption.
- Rekonsiliasi penuh, refund, dan dispute.

## 9. Dependencies
- PB-09 untuk pengaturan akun.
- PB-19 untuk status dan riwayat transaksi.
- PB-25 untuk keamanan, privasi, dan audit.
- PB-27 untuk identitas/KYC sebagai dasar pencocokan nama rekening.
- PB-28 untuk akun investor.
- PB-29 untuk order pembelian yang menunggu pembayaran.
- PB-31 untuk pemrosesan investasi setelah pembayaran terkonfirmasi.
- PB-34 untuk redemption dan penggunaan rekening utama sebagai tujuan pencairan.
- PB-35 untuk penanganan transaksi gagal dan rekonsiliasi.
- Penyedia pembayaran dan layanan verifikasi rekening yang berwenang.

## 10. Catatan Implementasi
- Pisahkan entitas payment instruction/payment transaction dari entitas rekening bank utama. Kanal pembayaran pembelian bukan rekening pencairan.
- Gunakan webhook/callback terautentikasi atau mekanisme konfirmasi resmi penyedia; jangan mengandalkan redirect browser sebagai bukti pembayaran.
- Terapkan idempotency key dan unique provider reference untuk mencegah instruksi atau konfirmasi ganda.
- Status `pending`, `paid/confirmed`, `failed`, dan `expired` harus memiliki definisi serta transisi yang jelas. Status investasi tetap dikelola PB-31.
- Simpan nomor rekening secara terenkripsi atau melalui token/reference penyedia bila tersedia; tampilkan nomor secara tersamarkan.
- Validasi kecocokan nama rekening dengan identitas investor/KYC melalui sumber verifikasi yang sah.
- Penggantian rekening utama harus atomik agar tidak ada dua rekening utama aktif.
- Saat PB-34 membuat redemption, simpan snapshot/reference rekening tujuan pada redemption tersebut. Jangan mengubah tujuan transaksi berjalan hanya karena rekening utama profil berubah.
- Orca bertindak sebagai perantara teknologi dan tidak menampung dana.
- Untuk prototipe, seluruh respons penyedia boleh disimulasikan dengan label simulasi yang jelas.
- Struktur tabel pada DT30 konseptual dan harus diselaraskan dengan skema aplikasi yang sudah ada.
