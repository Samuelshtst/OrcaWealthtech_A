# UF29 – Pemesanan Produk Investasi

## 1. Informasi Fitur
- **ID:** PB-29
- **Nama Fitur:** Pemesanan Produk Investasi
- **Aktor:** Karyawan dan customer individu
- **Prioritas:** High
- **Kebutuhan Database:** Perlu
- **Jenis:** Pembelian langsung (one-off purchase)

## 2. Precondition
1. Pengguna telah login dan sesi masih valid.
2. Pengguna merupakan karyawan atau customer individu yang memiliki akses investasi.
3. Status KYC melalui PB-27 telah memenuhi syarat.
4. Akun investor melalui PB-28 telah aktif/terhubung.
5. Persetujuan eksplisit yang diwajibkan melalui PB-16 telah diberikan dan masih berlaku.
6. Produk RDPU tersedia dan dapat dipesan berdasarkan informasi PB-15.
7. Pengguna belum memiliki pesanan identik yang sedang diproses akibat permintaan berulang.

## 3. Main Flow
1. Pengguna membuka menu produk investasi.
2. Sistem mengambil dan menampilkan daftar RDPU yang tersedia dari sumber produk yang sah.
3. Pengguna memilih salah satu produk.
4. Sistem menampilkan detail produk, risiko, informasi penting, serta ketentuan nominal yang tersedia.
5. Pengguna memasukkan nominal pembelian.
6. Sistem memvalidasi status pengguna, KYC, akun investor, persetujuan, status produk, serta ketentuan nominal.
7. Jika valid, sistem menampilkan tahap refleksi Orca Sonar.
8. Pengguna menjawab seluruh tiga pertanyaan Sonar dengan pilihan Iya atau Tidak.
9. Jika terdapat jawaban Tidak, sistem menampilkan pengingat edukatif yang relevan. Pengguna membaca pengingat dan memilih apakah akan melanjutkan.
10. Pengguna meninjau ringkasan produk dan nominal, lalu memberikan konfirmasi akhir.
11. Sistem membuat pesanan dengan ID unik, menyimpan jawaban Sonar, dan menetapkan status awal `pending_payment` atau status setara.
12. Sistem menampilkan detail pesanan dan mengarahkan pengguna ke proses PB-30 untuk memilih/menyelesaikan metode pembayaran.

## 4. Alternative Flow dan Error Flow
- **A1 – KYC belum memenuhi syarat:** Sistem menghentikan proses dan mengarahkan pengguna menyelesaikan PB-27.
- **A2 – Akun investor belum aktif:** Sistem tidak membuat pesanan dan mengarahkan pengguna menyelesaikan PB-28.
- **A3 – Persetujuan belum diberikan/kedaluwarsa:** Sistem meminta pengguna menyelesaikan atau memperbarui persetujuan PB-16.
- **A4 – Produk tidak tersedia:** Sistem menolak pembuatan pesanan dan menampilkan informasi bahwa produk tidak dapat dipesan.
- **A5 – Nominal tidak valid:** Sistem menampilkan alasan dan ketentuan nominal yang berlaku; pengguna dapat memperbaiki nominal.
- **A6 – Pertanyaan Sonar belum lengkap:** Tombol lanjut tidak aktif sampai ketiga pertanyaan dijawab.
- **A7 – Ada jawaban Tidak:** Sistem menampilkan pengingat edukatif; pengguna dapat kembali mengubah jawaban atau melanjutkan setelah konfirmasi. Tidak ada pemblokiran otomatis.
- **A8 – Pengguna membatalkan sebelum konfirmasi akhir:** Tidak ada pesanan yang dibuat.
- **A9 – Permintaan ganda:** Sistem menggunakan kunci idempotensi dan mengembalikan pesanan yang sama, bukan membuat pesanan duplikat.
- **A10 – Mitra/sumber produk tidak merespons:** Sistem menampilkan kegagalan sementara dan tidak membuat pesanan dengan informasi produk yang tidak tervalidasi.
- **A11 – Gagal menyimpan pesanan:** Sistem menampilkan pesan gagal, mencatat error untuk penelusuran, dan tidak mengarahkan pengguna ke pembayaran.
- **A12 – Sesi berakhir:** Pengguna diminta login kembali; data sensitif tidak ditampilkan pada sesi yang tidak valid.

## 5. Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka produk investasi]
    B --> C[Sistem menampilkan produk RDPU tersedia]
    C --> D[Pengguna memilih produk dan nominal]
    D --> E{Kelayakan, persetujuan, produk, dan nominal valid?}
    E -- Tidak --> F[Tampilkan alasan dan langkah perbaikan]
    F --> D
    E -- Ya --> G[Tampilkan pertanyaan Orca Sonar]
    G --> H[Pengguna menjawab 3 pertanyaan]
    H --> I{Semua pertanyaan dijawab?}
    I -- Tidak --> J[Minta lengkapi jawaban]
    J --> H
    I -- Ya --> K{Ada jawaban Tidak?}
    K -- Ya --> L[Tampilkan pengingat edukatif]
    K -- Tidak --> M[Tampilkan ringkasan pesanan]
    L --> N{Pengguna ingin melanjutkan?}
    N -- Tidak --> O([Batal - tidak ada pesanan])
    N -- Ya --> M
    M --> P{Konfirmasi akhir?}
    P -- Tidak --> O
    P -- Ya --> Q[Buat pesanan dan simpan jawaban Sonar]
    Q --> R{Pesanan berhasil disimpan?}
    R -- Tidak --> S[Tampilkan kegagalan dan catat error]
    R -- Ya --> T[Tampilkan ID dan status menunggu pembayaran]
    T --> U[Teruskan ke PB-30]
    U --> V([Selesai])
```

## 6. Postcondition
- Jika berhasil, pesanan pembelian langsung tersimpan dengan ID unik dan status awal menunggu pembayaran.
- Ringkasan pesanan dan jawaban refleksi Sonar tersimpan sesuai kebijakan retensi dan privasi.
- Pengguna dapat melihat detail pesanan dan melanjutkan ke PB-30.
- Belum ada dana yang dipindahkan, pembayaran yang diterima, atau unit investasi yang dialokasikan.
- Jika proses gagal atau dibatalkan sebelum konfirmasi akhir, tidak ada pesanan aktif baru yang dibuat.

## 7. Acceptance Criteria
1. Sistem hanya mengizinkan pengguna yang memenuhi persyaratan KYC, akun investor, persetujuan, dan akses untuk membuat pesanan.
2. Sistem memvalidasi nominal sesuai ketentuan produk/mitra dan menjelaskan penolakan nominal yang tidak valid.
3. Pesanan valid dibuat dengan ID unik dan status awal yang tidak menyatakan transaksi berhasil.
4. Pengguna wajib menjawab ketiga pertanyaan Orca Sonar sebelum konfirmasi akhir.
5. Jawaban Tidak memicu pengingat edukatif, tetapi tidak otomatis memblokir pesanan.
6. Detail pesanan tersedia dan dapat diteruskan ke PB-30.
7. Sistem mencegah pembuatan pesanan duplikat akibat pengiriman ulang permintaan.
8. Pesanan belum dianggap investasi berhasil sebelum tahapan pembayaran dan konfirmasi mitra pada proses berikutnya.

## 8. Scope Boundary
**Termasuk:**
- Pemilihan produk RDPU dan input nominal.
- Validasi kelayakan dan ketentuan produk.
- Refleksi Orca Sonar sebelum konfirmasi.
- Pembuatan pesanan dan status awal.
- Penampilan detail pesanan dan handoff ke PB-30.

**Tidak termasuk:**
- Pemilihan atau pemrosesan pembayaran.
- Pemindahan dana, pembelian unit, dan konfirmasi alokasi.
- Instruksi investasi berkala payroll.
- Penjualan kembali atau pencairan.
- Rekomendasi personal investasi.

## 9. Dependencies
- PB-15 untuk katalog dan detail produk RDPU.
- PB-16 untuk status persetujuan eksplisit.
- PB-22 untuk pertanyaan dan pengingat Orca Sonar.
- PB-27 untuk status KYC.
- PB-28 untuk akun investor.
- PB-30 untuk metode pembayaran dan rekening bank utama.
- PB-31 untuk pemrosesan pesanan dan konfirmasi investasi.
- PB-19 untuk riwayat dan status transaksi.
- PB-25 untuk keamanan dan audit.
- PB-35 untuk penanganan kegagalan dan rekonsiliasi.

## 10. Catatan Implementasi
- Pisahkan status pesanan PB-29 dari status pembayaran dan status eksekusi investasi. `pending_payment` hanya berarti pesanan menunggu pembayaran.
- Simpan snapshot nama/kode produk dan ketentuan nominal pada saat pesanan dibuat agar detail pesanan historis tetap konsisten.
- Gunakan idempotency key pada endpoint pembuatan pesanan.
- Validasi ulang ketersediaan produk dan kelayakan pengguna di server saat konfirmasi akhir; jangan hanya mengandalkan validasi antarmuka.
- Catat versi/teks pertanyaan Sonar dan jawaban pengguna agar jejak audit dapat ditelusuri.
- Jangan menyimpan data pembayaran atau rekening bank di PB-29; proses tersebut berada pada PB-30.
- Untuk prototipe, gunakan adapter/simulator mitra dan beri label simulasi dengan jelas.
- Struktur dan nama tabel pada DT29 bersifat konseptual; sesuaikan dengan skema aplikasi yang sudah ada dan hindari duplikasi entitas.
