# UF31 – Pemrosesan Pesanan dan Konfirmasi Investasi

## 1. Informasi Fitur
- **ID:** PB-31
- **Nama Fitur:** Pemrosesan Pesanan dan Konfirmasi Investasi
- **Aktor:** Pengguna, sistem Orca, dan mitra investasi
- **Prioritas:** High
- **Kebutuhan Database:** Perlu
- **Sumber instruksi:** Pembelian langsung PB-29/PB-30 atau investasi payroll PB-32/PB-33

## 2. Precondition
1. Pengguna telah menyelesaikan persyaratan onboarding dan memiliki akun investor yang memenuhi syarat melalui PB-28.
2. Produk investasi masih tersedia dan memenuhi ketentuan mitra.
3. Untuk pembelian langsung, order PB-29 telah dibuat dan pembayaran PB-30 telah dikonfirmasi.
4. Untuk payroll, instruksi aktif telah diproses melalui PB-32 dan penyelesaian dana telah dikonfirmasi melalui PB-33.
5. Referensi sumber dana, nominal, pengguna, akun investor, dan produk tersedia serta dapat divalidasi.
6. Layanan mitra investasi atau simulator integrasi tersedia.
7. Instruksi belum pernah berhasil diproses dengan referensi yang sama.

## 3. Main Flow
1. Sistem menerima pemicu pemrosesan dari order pembelian langsung yang pembayarannya telah dikonfirmasi atau dari instruksi payroll yang penyelesaian dananya telah diterima.
2. Sistem mengidentifikasi sumber instruksi dan mengambil data order/instruksi terkait.
3. Sistem memvalidasi status sumber dana, nominal, pengguna, akun investor, produk, serta kelayakan pemrosesan.
4. Sistem memeriksa apakah instruksi sudah pernah dikirim atau diproses menggunakan ID dan idempotency key.
5. Jika valid dan belum diproses, sistem membentuk payload instruksi sesuai spesifikasi mitra.
6. Sistem mengirim instruksi ke layanan mitra investasi.
7. Mitra mengembalikan respons awal, misalnya diterima, menunggu, diproses, atau ditolak.
8. Sistem memvalidasi referensi respons dan memperbarui status pemrosesan sesuai pemetaan status mitra.
9. Jika status masih menunggu/diproses, sistem menunggu pembaruan status berikutnya tanpa menambah unit portofolio.
10. Ketika mitra mengirim konfirmasi alokasi, sistem memvalidasi referensi transaksi, akun investor, produk, nominal, tanggal transaksi, NAB/harga, dan jumlah unit sesuai data yang tersedia.
11. Jika data alokasi valid, sistem menyimpan hasil konfirmasi secara konsisten dan idempoten.
12. Sistem memperbarui riwayat PB-19 dan portofolio PB-20 berdasarkan alokasi yang telah dikonfirmasi.
13. Dashboard pengguna menampilkan ringkasan investasi sesuai hak akses dan waktu pembaruan data.

## 4. Alternative Flow dan Error Flow
- **A1 – Pembayaran belum dikonfirmasi:** Sistem tidak mengirim order pembelian ke mitra dan mempertahankan status menunggu pembayaran.
- **A2 – Penyelesaian payroll belum diterima:** Sistem tidak meneruskan instruksi payroll meskipun status pemotongan telah berhasil.
- **A3 – Data sumber tidak lengkap/tidak cocok:** Sistem menahan pemrosesan, mencatat alasan, dan tidak mengirim payload yang tidak valid.
- **A4 – Akun investor tidak aktif/tidak cocok:** Sistem menghentikan pemrosesan dan meminta penyelesaian masalah onboarding melalui PB-28.
- **A5 – Produk tidak tersedia/tidak memenuhi ketentuan:** Sistem menandai instruksi untuk tindak lanjut dan tidak menyatakan transaksi berhasil.
- **A6 – Instruksi sudah pernah dikirim:** Sistem memeriksa referensi/idempotency dan tidak membuat instruksi mitra baru yang duplikat.
- **A7 – Mitra menerima instruksi:** Sistem memperbarui status menjadi diterima/menunggu proses; portofolio belum diperbarui.
- **A8 – Mitra masih memproses:** Sistem mempertahankan status diproses dan menunggu respons lanjutan.
- **A9 – Mitra menolak/gagal:** Sistem menyimpan status gagal/ditolak dan alasan yang tersedia; PB-20 tidak ditambah.
- **A10 – Mitra timeout/tidak merespons:** Sistem menandai status belum terkonfirmasi/menunggu pemeriksaan. Retry menggunakan idempotency key yang sama atau mekanisme inquiry resmi, bukan membuat transaksi baru.
- **A11 – Data alokasi tidak lengkap/tidak valid:** Sistem tidak menyimpan alokasi sebagai hasil final dan tidak memperbarui portofolio; catat untuk pemeriksaan.
- **A12 – Callback/event duplikat:** Sistem mendeteksi event ID/referensi yang sudah diproses dan tidak menggandakan status atau unit.
- **A13 – Urutan callback tidak sesuai:** Sistem menolak transisi status yang mundur/tidak sah dan menyimpan event untuk penelusuran.
- **A14 – Gagal memperbarui PB-19/PB-20:** Sistem menggunakan transaksi atomik atau pola outbox/retry agar data status dan alokasi akhirnya konsisten; jangan menampilkan investasi berhasil sebelum pembaruan final terselesaikan.
- **A15 – Pengguna tidak berhak melihat data:** Sistem menolak akses terhadap transaksi atau portofolio pengguna lain.
- **A16 – Sesi pengguna berakhir:** Pengguna diminta login kembali untuk melihat detail transaksi.

## 5. Flowchart

```mermaid
flowchart TD
    A([Mulai]) --> B[Terima pemicu pemrosesan]
    B --> C{Sumber instruksi}
    C -->|Pembelian langsung| D[Ambil order PB-29 dan status pembayaran PB-30]
    C -->|Payroll| E[Ambil instruksi PB-32 dan penyelesaian dana PB-33]
    D --> F[Validasi pengguna, akun investor, produk, nominal, dan dana]
    E --> F
    F --> G{Seluruh prasyarat valid?}
    G -->|Tidak| H[Tahan proses dan catat alasan]
    G -->|Ya| I{Sudah pernah diproses?}
    I -->|Ya| J[Cek referensi dan status yang sudah ada]
    J --> K[Hindari pengiriman duplikat]
    I -->|Tidak| L[Bentuk instruksi dan idempotency key]
    L --> M[Kirim instruksi ke mitra investasi]
    M --> N{Respons mitra}
    N -->|Timeout| O[Tandai belum terkonfirmasi dan lakukan inquiry]
    N -->|Ditolak atau gagal| P[Simpan status gagal/ditolak]
    N -->|Diterima atau diproses| Q[Perbarui status pemrosesan]
    Q --> R[Menunggu konfirmasi alokasi]
    R --> S[Terima data alokasi dari mitra]
    S --> T{Data alokasi valid?}
    T -->|Tidak| U[Tahan hasil dan catat untuk pemeriksaan]
    T -->|Ya| V[Simpan alokasi secara idempoten]
    V --> W[Perbarui PB-19 dan PB-20]
    W --> X[Tampilkan ringkasan pada dashboard sesuai hak akses]
    X --> Y([Selesai])
    H --> Y
    K --> Y
    O --> Y
    P --> Y
    U --> Y
```

## 6. Postcondition
- Instruksi yang valid telah diteruskan ke mitra dan memiliki referensi pemrosesan yang dapat ditelusuri.
- Status order/instruksi mencerminkan respons mitra terakhir yang tervalidasi.
- Jika mitra belum mengonfirmasi alokasi, tidak ada unit baru yang ditambahkan ke portofolio dan transaksi tidak ditampilkan sebagai investasi berhasil.
- Jika alokasi dikonfirmasi dan tervalidasi, data unit/NAB/harga/tanggal/referensi disimpan sesuai data yang tersedia.
- PB-19 dan PB-20 diperbarui berdasarkan hasil yang dikonfirmasi.
- Kegagalan, penolakan, timeout, dan event duplikat ditangani tanpa menghasilkan transaksi atau alokasi ganda.

## 7. Acceptance Criteria
1. Sistem hanya meneruskan order pembelian setelah pembayaran dikonfirmasi atau instruksi payroll setelah penyelesaian dana diterima.
2. Respons mitra memperbarui status pemrosesan sesuai status yang tervalidasi.
3. Data alokasi unit, NAB/harga, tanggal transaksi, dan referensi mitra disimpan jika dikonfirmasi dan tersedia.
4. Penolakan/kegagalan mitra dicatat tanpa memperbarui portofolio sebagai investasi berhasil.
5. Respons atau event duplikat tidak menghasilkan pemrosesan maupun alokasi ganda.
6. Riwayat PB-19 dan portofolio PB-20 diperbarui setelah konfirmasi investasi dan validasi alokasi berhasil.
7. Dashboard menampilkan ringkasan investasi sesuai peran dan hak akses pengguna.
8. Transaksi yang belum dikonfirmasi atau alokasinya belum tervalidasi tidak boleh ditampilkan sebagai investasi berhasil atau menambah unit portofolio.

## 8. Scope Boundary
**Termasuk:**
- Validasi sumber dana dan data instruksi.
- Pengiriman instruksi pembelian ke mitra.
- Penerimaan dan pemetaan status mitra.
- Validasi dan penyimpanan konfirmasi alokasi.
- Penanganan gagal, timeout, callback duplikat, dan status tidak sah.
- Pembaruan PB-19, PB-20, dan ringkasan dashboard sesuai hak akses.

**Tidak termasuk:**
- Pembuatan order pembelian dan pembayaran.
- Pemotongan atau penyaluran dana payroll.
- Pengajuan redemption.
- Penentuan NAB atau unit oleh Orca.
- Penampungan dana atau pengelolaan investasi oleh Orca.
- Rekonsiliasi penuh dan refund.

## 9. Dependencies
- PB-15 untuk informasi produk.
- PB-19 untuk riwayat dan status transaksi.
- PB-20 untuk portofolio.
- PB-24 untuk notifikasi status yang relevan.
- PB-25 untuk keamanan dan audit.
- PB-28 untuk akun investor.
- PB-29 dan PB-30 untuk order pembelian langsung dan konfirmasi pembayaran.
- PB-32 dan PB-33 untuk instruksi payroll serta penyelesaian dana.
- PB-35 untuk penanganan kegagalan dan rekonsiliasi.
- Mitra investasi berwenang.

## 10. Catatan Implementasi
- Pisahkan status order/sumber dana, status pemrosesan mitra, dan status alokasi investasi. Jangan gunakan satu status generik untuk seluruh tahapan.
- Status internal yang disarankan: `queued`, `submitted`, `accepted`, `processing`, `allocated`, `rejected`, `failed`, `pending_inquiry`. Pemetaan final mengikuti status resmi mitra.
- Simpan raw status dan reference dari mitra secara aman untuk audit, di samping status normalisasi Orca.
- Gunakan idempotency key saat mengirim instruksi dan event ID/provider reference unik saat menerima callback.
- Validasi signature/authentication callback, timestamp, referensi, dan urutan transisi status.
- Jangan menghitung jumlah unit final dari nominal sendiri bila data resmi alokasi belum diterima. Simpan angka yang diberikan mitra beserta NAB/harga dan tanggalnya.
- Perbarui status pemrosesan dan hasil alokasi secara konsisten. Pertimbangkan transactional outbox atau mekanisme retry untuk sinkronisasi PB-19 dan PB-20.
- Data dashboard harus bersumber dari data portofolio terkonfirmasi dan mengikuti pembatasan peran PB-11/PB-20.
- Untuk prototipe, simulator perlu mendukung skenario accepted, processing, allocated, rejected, failed, timeout, dan duplicate callback. Beri label simulasi dengan jelas.
- DT31 adalah rancangan konseptual. Audit skema aktual dan gunakan kembali tabel order, payment, payroll settlement, investor account, portfolio, dan audit bila tersedia.
