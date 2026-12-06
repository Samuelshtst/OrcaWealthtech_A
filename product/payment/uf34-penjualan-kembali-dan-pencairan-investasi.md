# UF34 – Penjualan Kembali dan Pencairan Investasi

## 1. Informasi Fitur

- **ID:** PB-34
- **Nama Fitur:** Penjualan Kembali dan Pencairan Investasi
- **Aktor:** Karyawan/customer individu pemilik unit, sistem Orca, mitra investasi simulasi
- **Tujuan:** Memungkinkan investor mengajukan redemption RDPU, menyelesaikan refleksi Orca Sonar, menggunakan rekening bank utama terverifikasi, dan memantau status sampai ada konfirmasi penyelesaian dari mitra.
- **Kebutuhan Database:** Perlu

## 2. Precondition

1. Pengguna telah login dan memiliki akun investor yang terhubung melalui PB-28.
2. Status KYC pengguna memenuhi persyaratan transaksi berdasarkan PB-27.
3. Data portofolio dan unit tersedia dari mitra serta menunjukkan unit yang dapat dijual kembali.
4. Produk mendukung redemption dan ketentuan pencairan tersedia dari mitra.
5. Pengguna memiliki satu rekening bank utama aktif yang telah diverifikasi sesuai PB-30. Jika belum, sistem mengarahkan pengguna ke pendaftaran/verifikasi rekening dan tidak meneruskan instruksi pencairan.
6. Layanan mitra investasi/simulator tersedia untuk menerima permintaan redemption.

## 3. Main Flow

1. Pengguna membuka menu Portofolio atau fitur Redemption.
2. Sistem mengambil data posisi unit dari sumber mitra dan menampilkan jumlah unit yang tersedia, informasi nilai yang tersedia, serta ketentuan redemption dan waktu pembaruan.
3. Pengguna memilih produk RDPU dan memasukkan jumlah unit atau nominal yang ingin dijual kembali.
4. Sistem memvalidasi kepemilikan unit, unit tersedia, batas minimum/maksimum, serta ketentuan produk/mitra.
5. Sistem menampilkan ringkasan pengajuan redemption, termasuk estimasi atau nilai indikatif hanya jika disediakan mitra, biaya/cut-off jika tersedia, dan rekening bank utama tujuan pencairan.
6. Sistem memastikan rekening utama berstatus aktif dan terverifikasi, atas nama investor, serta sesuai identitas KYC.
7. Sistem mengikat snapshot rekening tujuan ke draft permintaan redemption.
8. Sebelum konfirmasi akhir, Orca Sonar menampilkan tiga pertanyaan refleksi dengan pilihan Iya/Tidak:
   - Apakah keputusan menjual ini sudah sesuai dengan tujuan investasi Anda?
   - Apakah Anda sudah mempertimbangkan kondisi investasi sebelum memutuskan untuk menjual?
   - Apakah keputusan menjual ini sudah dipertimbangkan dan bukan semata-mata karena panik atau takut mengalami kerugian?
9. Pengguna menjawab seluruh pertanyaan. Jika ada jawaban Tidak, sistem menampilkan pengingat edukatif yang relevan; pengguna tetap dapat melanjutkan setelah membaca pengingat dan memberikan konfirmasi akhir.
10. Sistem menampilkan kembali ringkasan final, jumlah unit/nominal, rekening tujuan yang terikat, serta informasi bahwa penyelesaian mengikuti mitra.
11. Pengguna memberikan konfirmasi akhir.
12. Sistem membuat permintaan redemption dengan ID unik dan status awal, kemudian meneruskannya ke mitra simulasi.
13. Sistem menerima respons mitra dan memperbarui status sesuai respons, misalnya submitted, processing, rejected, atau failed.
14. Jika mitra mengonfirmasi penyelesaian serta nilai pencairan, sistem memvalidasi referensi dan nilai yang diterima, memperbarui status penyelesaian, lalu memperbarui riwayat PB-19 dan portofolio PB-20 sesuai data sumber.
15. Pengguna dapat melihat status, waktu pembaruan, jumlah unit yang diproses, nilai pencairan yang dikonfirmasi, dan rekening tujuan yang digunakan sesuai informasi yang disediakan mitra.

## 4. Alternative Flow dan Error Flow

### A. Tidak memiliki unit yang dapat dijual
1. Sistem menerima data portofolio dari mitra.
2. Jika unit tersedia nol atau tidak memenuhi syarat redemption, tombol pengajuan tidak tersedia atau pengajuan ditolak.
3. Sistem menampilkan alasan berdasarkan data sumber.

### B. Jumlah unit/nominal tidak valid
1. Pengguna memasukkan jumlah unit/nominal.
2. Sistem membandingkan dengan unit tersedia dan ketentuan minimum/maksimum/kelipatan.
3. Jika tidak valid, sistem menampilkan alasan dan meminta pengguna memperbaiki input.

### C. Rekening bank utama belum tersedia atau belum terverifikasi
1. Sistem memeriksa rekening utama PB-30.
2. Jika tidak ada rekening utama terverifikasi atas nama investor, sistem meminta pengguna mendaftarkan dan memverifikasi rekening.
3. Permintaan redemption tidak diteruskan ke mitra untuk pencairan sampai rekening memenuhi syarat.

### D. Rekening utama tidak sesuai identitas investor
1. Sistem mendeteksi nama pemilik rekening tidak cocok dengan identitas investor/KYC atau status verifikasi tidak valid.
2. Sistem menolak penggunaan rekening tersebut sebagai tujuan pencairan.
3. Pengguna diarahkan menyelesaikan verifikasi melalui alur PB-30.

### E. Pertanyaan Sonar belum lengkap
1. Pengguna mencoba melanjutkan tanpa menjawab semua pertanyaan.
2. Sistem meminta seluruh tiga pertanyaan dijawab.
3. Pengajuan belum dapat dikonfirmasi.

### F. Ada jawaban Tidak pada Sonar
1. Setelah ketiga jawaban diberikan, sistem mendeteksi satu atau lebih jawaban Tidak.
2. Sistem menampilkan pengingat edukatif yang relevan.
3. Pengguna dapat membaca pengingat dan tetap melanjutkan dengan konfirmasi akhir. Pengingat tidak memblokir hak redemption.

### G. Mitra menolak atau gagal menerima permintaan
1. Sistem menerima respons rejected/failed atau kegagalan teknis.
2. Status dan alasan yang tersedia disimpan serta ditampilkan.
3. Sistem tidak menyatakan pencairan berhasil dan tidak memperbarui portofolio sebagai redemption selesai.

### H. Mitra masih memproses
1. Mitra mengembalikan status submitted/processing/pending.
2. Sistem menampilkan status dan waktu pembaruan terakhir.
3. Unit dan nilai pencairan final tidak dianggap selesai sebelum konfirmasi final dari mitra.

### I. Konfirmasi penyelesaian/nilai pencairan tidak cocok
1. Sistem menerima konfirmasi dari mitra.
2. Sistem mencocokkan ID permintaan, referensi mitra, unit/nominal dan nilai pencairan sesuai data yang tersedia.
3. Jika tidak cocok, transaksi ditandai untuk pemeriksaan melalui PB-35 dan tidak diperbarui sebagai selesai secara otomatis.

### J. Rekening utama diubah ketika redemption berjalan
1. Pengguna mengajukan penggantian rekening utama melalui PB-30.
2. Sistem menjaga snapshot rekening yang telah terikat pada redemption berjalan.
3. Rekening tujuan pada permintaan berjalan tidak berubah otomatis.
4. Perubahan tujuan hanya dapat dilakukan melalui proses koreksi/konfirmasi resmi mitra dan dicatat dalam audit.

### K. Respons mitra timeout atau event duplikat
1. Sistem mempertahankan status menunggu pemeriksaan jika belum ada respons final.
2. Retry atau event callback menggunakan ID permintaan/idempotency key yang sama.
3. Sistem mencegah permintaan redemption atau pembaruan portofolio diproses ganda.

## 5. Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Buka Redemption dan Ambil Posisi Unit]
    B --> C{Unit Dapat Dijual?}
    C -- Tidak --> D[Tampilkan Alasan / Ketentuan]
    D --> Z([Selesai])
    C -- Ya --> E[Input Jumlah Unit atau Nominal]
    E --> F{Input Memenuhi Ketentuan?}
    F -- Tidak --> G[Tampilkan Validasi]
    G --> E
    F -- Ya --> H[Periksa Rekening Bank Utama]
    H --> I{Rekening Utama Terverifikasi?}
    I -- Tidak --> J[Arahkan Pendaftaran / Verifikasi PB-30]
    J --> Z
    I -- Ya --> K[Snapshot Rekening Tujuan]
    K --> L[Jawab 3 Pertanyaan Orca Sonar]
    L --> M{Semua Pertanyaan Dijawab?}
    M -- Tidak --> N[Minta Lengkapi Jawaban]
    N --> L
    M -- Ya --> O{Ada Jawaban Tidak?}
    O -- Ya --> P[Tampilkan Pengingat Edukatif]
    O -- Tidak --> Q[Tampilkan Ringkasan Final]
    P --> Q
    Q --> R{Konfirmasi Akhir?}
    R -- Tidak --> Z
    R -- Ya --> S[Buat ID Redemption dan Kirim ke Mitra]
    S --> T[Terima dan Petakan Status Mitra]
    T --> U{Penyelesaian dan Nilai Dikonfirmasi?}
    U -- Tidak --> V[Tampilkan Pending / Rejected / Failed]
    V --> Z
    U -- Ya --> W[Validasi Referensi dan Nilai]
    W --> X{Data Valid?}
    X -- Tidak --> Y[Tandai Pemeriksaan PB-35]
    Y --> Z
    X -- Ya --> AA[Perbarui Riwayat PB-19 dan Portofolio PB-20]
    AA --> AB[Tampilkan Hasil dan Rekening Tujuan]
    AB --> Z
```

## 6. Postcondition

1. Permintaan redemption memiliki ID unik dan terhubung dengan investor, produk, posisi unit, serta rekening tujuan yang di-snapshot.
2. Jawaban Orca Sonar dan konfirmasi akhir tercatat sebagai bagian dari bukti proses sesuai kebijakan privasi.
3. Status permintaan diperbarui berdasarkan respons mitra dan waktu pembaruannya tersimpan.
4. Status pending, rejected, failed, atau needs_review tidak dianggap sebagai pencairan selesai.
5. Jika penyelesaian dan nilai pencairan dikonfirmasi serta tervalidasi, riwayat PB-19 dan portofolio PB-20 diperbarui sesuai data sumber.
6. Rekening tujuan pada permintaan yang sedang berjalan tidak berubah otomatis akibat penggantian rekening utama.
7. Ketidaksesuaian data diteruskan untuk pemeriksaan PB-35.

## 7. Acceptance Criteria

1. Given pengguna memiliki unit yang dapat dijual kembali, When membuka fitur redemption, Then sistem menampilkan posisi unit dan ketentuan pencairan yang tersedia.
2. Given pengguna memasukkan jumlah unit atau nominal redemption yang valid, When mengonfirmasi pengajuan, Then sistem membuat permintaan redemption dengan ID unik.
3. Given pengguna akan mengonfirmasi penjualan kembali, When memasuki tahap konfirmasi, Then Orca Sonar menampilkan tiga pertanyaan refleksi dengan pilihan jawaban Iya atau Tidak:
   - Apakah keputusan menjual ini sudah sesuai dengan tujuan investasi Anda?
   - Apakah Anda sudah mempertimbangkan kondisi investasi sebelum memutuskan untuk menjual?
   - Apakah keputusan menjual ini sudah dipertimbangkan dan bukan semata-mata karena panik atau takut mengalami kerugian?
4. Given pengguna belum menjawab seluruh pertanyaan, When mencoba melanjutkan, Then sistem meminta pengguna melengkapi ketiga jawaban terlebih dahulu.
5. Given terdapat jawaban Tidak, When seluruh jawaban telah diberikan, Then Orca Sonar menampilkan pengingat edukatif untuk mempertimbangkan kembali keputusan; pengguna tetap dapat melanjutkan penjualan setelah membaca pengingat dan memberikan konfirmasi akhir. Pengingat tidak boleh memblokir hak pengguna untuk melakukan penjualan kembali.
6. Given pengguna belum memiliki rekening bank utama yang terverifikasi, When mengajukan redemption, Then sistem meminta pengguna mendaftarkan dan memverifikasi satu rekening bank utama terlebih dahulu dan tidak meneruskan instruksi pencairan.
7. Given pengguna memiliki satu rekening bank utama yang terverifikasi, When mengonfirmasi redemption, Then sistem menampilkan rekening tersebut sebagai satu-satunya rekening tujuan pencairan dan mengikat referensi rekening itu pada permintaan redemption.
8. Given permintaan diteruskan ke mitra simulasi, When mitra mengembalikan status, Then status redemption diperbarui sesuai respons dan pengguna dapat melihat rekening tujuan yang digunakan dalam permintaan.
9. Given mitra mengonfirmasi penyelesaian redemption dan nilai pencairan, When instruksi pencairan diproses, Then dana dikirim ke rekening bank utama terverifikasi atas nama investor sesuai mekanisme mitra dan status pencairan diperbarui berdasarkan konfirmasi yang diterima.
10. Given pencairan masih tertunda, ditolak, atau gagal, When pengguna melihat detail redemption, Then status dan alasan/keterangan yang tersedia ditampilkan dan sistem tidak menyatakan dana telah diterima sebelum ada konfirmasi yang sesuai.
11. Given pengguna mengajukan perubahan rekening bank utama ketika redemption masih diproses, When perubahan diminta, Then sistem menerapkan kontrol perubahan yang aman dan tidak mengubah tujuan pencairan pada permintaan yang sudah berjalan tanpa proses koreksi/konfirmasi resmi dari mitra.
12. Given unit tidak mencukupi atau permintaan tidak memenuhi ketentuan, When pengajuan dilakukan, Then sistem menolak dan menampilkan alasan.

## 8. Scope Boundary

**Termasuk:**
- Menampilkan posisi unit dan ketentuan redemption.
- Validasi jumlah unit/nominal.
- Tiga pertanyaan refleksi Sonar dan pengingat non-blocking.
- Validasi serta snapshot rekening bank utama terverifikasi.
- Pengajuan redemption dan pembaruan status dari mitra.
- Pencatatan konfirmasi penyelesaian dan nilai pencairan.
- Pembaruan riwayat dan portofolio setelah konfirmasi tervalidasi.

**Tidak termasuk:**
- Pengelolaan dana atau rekening penampung oleh Orca.
- Penentuan NAB/biaya/ketentuan oleh Orca.
- Jaminan waktu atau nilai pencairan.
- Perubahan rekening utama di luar PB-30.
- Rekonsiliasi umum di luar alur redemption (PB-35).
- Nasihat investasi personal.

## 9. Dependencies

- **PB-15:** Menyediakan informasi produk RDPU dan ketentuan produk yang tersedia.
- **PB-19:** Menyimpan riwayat status redemption.
- **PB-20:** Menampilkan posisi dan memperbarui ringkasan portofolio berdasarkan konfirmasi mitra.
- **PB-22:** Menyediakan komponen edukasi Orca Sonar.
- **PB-24:** Menyampaikan notifikasi perubahan status.
- **PB-25:** Menjaga audit, privasi, dan otorisasi.
- **PB-27:** Memastikan status KYC investor memenuhi syarat.
- **PB-28:** Menyediakan akun investor yang terhubung ke mitra.
- **PB-30:** Menyediakan rekening bank utama aktif dan terverifikasi serta aturan penggantiannya.
- **PB-35:** Menangani kegagalan dan ketidaksesuaian/rekonsiliasi.

## 10. Catatan Implementasi

1. Ambil posisi unit dan ketentuan redemption dari mitra; simpan waktu pembaruan dan sumber data.
2. Simpan redemption request secara terpisah dari transaksi pembelian. Jangan menganggap permintaan redemption sebagai pencairan selesai.
3. Validasi unit tersedia sebelum pengajuan dan gunakan reservasi/lock unit bila mitra mendukung, untuk menghindari dua permintaan menjual unit yang sama.
4. Simpan snapshot rekening tujuan pada saat konfirmasi final. Gunakan referensi rekening internal dan salinan data minimum yang dibutuhkan untuk menampilkan rekening tujuan historis secara aman.
5. Perubahan rekening utama setelah permintaan dibuat tidak boleh mengubah snapshot redemption yang berjalan.
6. Jawaban Sonar wajib lengkap, tetapi jawaban Tidak hanya memicu pengingat edukatif; jangan membuat Sonar sebagai gate yang menahan transaksi.
7. Simpan jawaban Sonar dan versi pertanyaan secara proporsional untuk audit proses, tanpa memperluas penggunaan data menjadi profiling atau rekomendasi personal.
8. Gunakan idempotency key dan validasi callback agar permintaan atau event mitra tidak diproses ganda.
9. Perbarui unit portofolio dan riwayat hanya setelah status penyelesaian dan nilai pencairan dari mitra tervalidasi. Jika status masih pending, jangan mengurangi/menambah saldo secara final.
10. Untuk prototype, mitra dapat disimulasikan. Jangan menyatakan dana benar-benar telah ditransfer ke rekening bank tanpa konfirmasi sumber yang sesuai.
11. Struktur DT34 bersifat konseptual dan harus diselaraskan dengan skema aplikasi serta entitas PB-19, PB-20, PB-28, PB-30, dan PB-35.
