# PB-29: Pemesanan Produk Investasi — Wireframe ASCII (Rute: /pesan-investasi)

## Mobile (390px)

```
A. PRODUK & NOMINAL                    B. NOMINAL TIDAK VALID (A5)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Beli Reksa Dana                │     │ Beli Reksa Dana                │
│ Langkah 1 dari 4: Produk       │     │ Langkah 1 dari 4: Produk       │
│ ┌────────────────────────────┐ │     │                                │
│ │ (i) Mode simulasi: bukan   │ │     │ Pilih produk *                 │
│ │ transaksi sungguhan.       │ │     │ ┌────────────────────────────┐ │
│ └────────────────────────────┘ │     │ │ (•) {nama produk 1}        │ │
│ Pilih produk *                 │     │ │ Pasar Uang · {risiko}      │ │
│ ┌────────────────────────────┐ │     │ │ Min. Rp {min} [48px]       │ │
│ │ (•) {nama produk 1}        │ │     │ └────────────────────────────┘ │
│ │ Pasar Uang · {risiko}      │ │     │ [ Risiko & Info Penting ][48px]│
│ │ Min. Rp {min} [48px]       │ │     │                                │
│ └────────────────────────────┘ │     │ Nominal pembelian *            │
│ ┌────────────────────────────┐ │     │ Rp [ 50.000           ] [48px] │
│ │ ( ) {nama produk 2}        │ │     │ Nominal di bawah batas         │
│ │ Pasar Uang · {risiko}      │ │     │ minimum Rp {min}.              │
│ │ Min. Rp {min} [48px]       │ │     │ Border merah #EF4444           │
│ └────────────────────────────┘ │     │                                │
│ [ Risiko & Info Penting ][48px]│     │ [ Lanjutkan ]          [48px]  │
│                                │     │ [ Batalkan ]           [48px]  │
│ Nominal pembelian *            │     │                                │
│ Rp [ 1.000.000        ] [48px] │     │                                │
│ Min Rp {min} · kelipatan {k}   │     │                                │
│                                │     │                                │
│ [ Lanjutkan ]          [48px]  │     │                                │
│ [ Batalkan ]           [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

C. REFLEKSI SONAR                      D. PENGINGAT (ADA JAWABAN TIDAK)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Refleksi Singkat               │     │ Pengingat Edukatif             │
│ Langkah 2 dari 4: Orca Sonar   │     │ Langkah 2 dari 4: Orca Sonar   │
│                                │     │                                │
│ 1. Apakah pembelian ini sesuai │     │ ┌────────────────────────────┐ │
│ dengan tujuan investasi Anda?  │     │ │ (i) Anda menjawab Tidak    │ │
│ [ Iya | Tidak ]     [48px]     │     │ │ pada {n} pertanyaan.       │ │
│                                │     │ │ {konten edukatif Sonar}    │ │
│ 2. Apakah Anda sudah memahami  │     │ │ Tinjau kembali tujuan dan  │ │
│ risiko produk investasi yang   │     │ │ risiko sebelum memutuskan. │ │
│ akan dibeli?                   │     │ │ Ini bukan rekomendasi.     │ │
│ [ Iya | Tidak ]     [48px]     │     │ └────────────────────────────┘ │
│                                │     │                                │
│ 3. Apakah keputusan ini sudah  │     │ [ Ubah Jawaban ]       [48px]  │
│ dipertimbangkan, bukan sekadar │     │                                │
│ takut tertinggal tren (FOMO)?  │     │ [ ] Saya sudah membaca dan     │
│ [ Iya | Tidak ]     [48px]     │     │ ingin melanjutkan. [48px]      │
│                                │     │                                │
│ Jawab ketiga pertanyaan untuk  │     │ [ Lanjutkan ]          [48px]  │
│ melanjutkan.                   │     │                                │
│ [ Lanjutkan ]          [48px]  │     │                                │
│ [ Kembali ]            [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

E. RINGKASAN & KONFIRMASI              F. PESANAN DIBUAT
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Ringkasan Pesanan              │     │ Pesanan Dibuat                 │
│ Langkah 3 dari 4: Konfirmasi   │     │ Langkah 4 dari 4: Pesanan      │
│                                │     │                                │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ Produk {nama produk 1}     │ │     │ │ (Menunggu Pembayaran)      │ │
│ │ Nominal Rp 1.000.000       │ │     │ │ ID: {id pesanan}           │ │
│ │ Akun investor INV-****4821 │ │     │ │ Produk {nama produk 1}     │ │
│ │ Mitra {nama mitra}         │ │     │ │ Nominal Rp 1.000.000       │ │
│ └────────────────────────────┘ │     │ │ Dibuat {tgl,jam}           │ │
│ ┌────────────────────────────┐ │     │ └────────────────────────────┘ │
│ │ (i) Pesanan belum berarti  │ │     │ Pesanan belum menjadi          │
│ │ investasi berhasil. Bayar  │ │     │ investasi. Belum ada dana      │
│ │ di langkah berikutnya.     │ │     │ yang dipindahkan.              │
│ └────────────────────────────┘ │     │                                │
│                                │     │ [ Lanjutkan ke Pembayaran ]    │
│ [ Konfirmasi Pesanan ] [48px]  │     │   [48px]                       │
│ [ Ubah ]               [48px]  │     │                                │
│ [ Batalkan ]           [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

G. PERSYARATAN BELUM (A1-A3)           H. GAGAL MEMBUAT PESANAN (A11)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Beli Reksa Dana                │     │ Beli Reksa Dana                │
│ Persyaratan belum terpenuhi    │     │ ┌────────────────────────────┐ │
│ ┌────────────────────────────┐ │     │ │ (!) Pesanan belum berhasil │ │
│ │ KYC          (Belum)       │ │     │ │ dibuat. Silakan coba lagi. │ │
│ │ [ Selesaikan KYC ]  [48px] │ │     │ │ Anda belum diarahkan ke    │ │
│ └────────────────────────────┘ │     │ │ pembayaran.                │ │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ Akun investor  (Belum)     │ │     │ │ [ Coba Lagi ]        [48px]│ │
│ └────────────────────────────┘ │     │ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │     │                                │
│ │ Persetujuan    (Belum)     │ │     │ [ Kembali ]            [48px]  │
│ │ [ Perbarui Persetujuan ]   │ │     │                                │
│ │ [48px]                     │ │     │                                │
│ └────────────────────────────┘ │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────┬─────────────────────────────────────────────────────────────────────────────────┐
│ ≋ orca        │ Orca Stream  /  Investasi                                [Budi Santoso ▾][48px] │
│ WEALTHTECH    ├─────────────────────────────────────────────────────────────────────────────────┤
│ [B2B2C]       │ Beli Reksa Dana                                                                 │
│               │ (i) Mode simulasi: pesanan ini bukan transaksi sungguhan.                       │
│               │ 1 Produk & Nominal ─── 2 Refleksi Sonar ─── 3 Konfirmasi ─── 4 Pesanan          │
│ ▸ Dashboard   │                                                                                 │
│ ▸ Orca Stream │ ┌─ Pilih Produk ──────────────────────┐ ┌─ Nominal & Ringkasan ───────────────┐ │
│ ▸ Portofolio  │ │ Pilih produk *                      │ │ Nominal pembelian *                 │ │
│ ▸ Investasi   │ │ (•) {nama produk 1}                 │ │ Rp [ 1.000.000 ][48px]              │ │
│ ▸ Keluar Akun │ │     Pasar Uang · {tingkat risiko}   │ │ Min Rp {min} · kelipatan Rp {k}     │ │
│               │ │     Min. Rp {min}                   │ │                                     │ │
│  Sidebar 240px│ │ ( ) {nama produk 2}                 │ │ Ringkasan Pesanan                   │ │
│ menu [48px]   │ │     Pasar Uang · {tingkat risiko}   │ │ Produk   {nama produk 1}            │ │
│               │ │     Min. Rp {min}                   │ │ Nominal  Rp 1.000.000               │ │
│               │ │ (tiap pilihan [48px])               │ │ Akun     INV-****4821               │ │
│               │ │                                     │ │                                     │ │
│               │ │ [ Risiko & Info Penting ][48px]     │ │ Belum ada dana dipindahkan.         │ │
│               │ └─────────────────────────────────────┘ └─────────────────────────────────────┘ │
│               │                                                                                 │
│               │ ┌─ Refleksi Orca Sonar ───────────────────────────────────────────────────────┐ │
│               │ │ 1. Apakah pembelian ini sesuai dengan tujuan investasi Anda?                │ │
│               │ │    [ Iya | Tidak ][48px]                                                    │ │
│               │ │ 2. Apakah Anda sudah memahami risiko produk investasi yang akan dibeli?     │ │
│               │ │    [ Iya | Tidak ][48px]                                                    │ │
│               │ │ 3. Apakah keputusan ini sudah dipertimbangkan, bukan sekadar takut          │ │
│               │ │    tertinggal tren (FOMO)?                                                  │ │
│               │ │    [ Iya | Tidak ][48px]                                                    │ │
│               │ │ (i) Pengingat: Anda menjawab Tidak pada {n} pertanyaan. Tinjau kembali      │ │
│               │ │     tujuan dan risiko. Ini bukan rekomendasi investasi.                     │ │
│               │ │ [ ] Saya sudah membaca pengingat ini dan ingin melanjutkan. [48px]          │ │
│               │ │ [ Konfirmasi Pesanan ][48px]   [ Batalkan ][48px]                           │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
└───────────────┴─────────────────────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

* **\[AC-1 Produk tersedia\]**: Langkah 1, daftar produk RDPU dari sumber sah $\rightarrow$ "Pilih produk RDPU yang tersedia, lalu masukkan nominal pembelian."
* **\[Mode simulasi\]**: Banner info di atas halaman $\rightarrow$ "Mode simulasi: pesanan ini bukan transaksi sungguhan."
* **\[Empty: tidak ada produk tersedia\]**: Area daftar produk, ikon + CTA kembali $\rightarrow$ "Belum ada produk yang dapat dipesan. Silakan cek kembali nanti."
* **\[A4 Produk tidak tersedia\]**: Kartu produk disabled + banner $\rightarrow$ "Produk ini sedang tidak dapat dipesan. Silakan pilih produk lain."
* **\[Nominal kosong\]**: Di bawah kolom Nominal, border `#EF4444` $\rightarrow$ "Masukkan nominal pembelian."
* **\[A5 / AC-2 Nominal di bawah minimum\]**: Di bawah kolom Nominal, border `#EF4444` $\rightarrow$ "Nominal di bawah batas minimum Rp {min}."
* **\[A5 / AC-2 Nominal melebihi maksimum\]**: Di bawah kolom Nominal, border `#EF4444` $\rightarrow$ "Nominal melebihi batas maksimum Rp {maks}."
* **\[A5 / AC-2 Bukan kelipatan\]**: Di bawah kolom Nominal, border `#EF4444` $\rightarrow$ "Nominal harus kelipatan Rp {k}."
* **\[A1 KYC belum memenuhi syarat\]**: Kartu persyaratan + tombol ke PB-27, tanpa pesanan $\rightarrow$ "Verifikasi KYC Anda belum memenuhi syarat. Selesaikan KYC untuk melanjutkan."
* **\[A2 Akun investor belum aktif\]**: Kartu persyaratan + tombol ke PB-28 $\rightarrow$ "Akun investor Anda belum aktif. Selesaikan pembukaan atau pengaitan akun investor."
* **\[A3 Persetujuan belum diberikan/kedaluwarsa\]**: Kartu persyaratan + tombol ke PB-16 $\rightarrow$ "Persetujuan investasi belum diberikan atau sudah kedaluwarsa. Perbarui persetujuan Anda."
* **\[AC-6 Refleksi Sonar\]**: Judul langkah 2 dengan tiga pertanyaan Iya/Tidak $\rightarrow$ "Refleksi singkat sebelum membeli. Jawab semua pertanyaan."
* **\[A6 Sonar belum lengkap\]**: Tombol Lanjutkan disabled + teks bantu $\rightarrow$ "Jawab ketiga pertanyaan untuk melanjutkan."
* **\[A7 / AC-7 Ada jawaban Tidak\]**: Kartu info pengingat, tidak memblokir $\rightarrow$ "Anda menjawab Tidak pada {n} pertanyaan. Tinjau kembali tujuan dan risiko sebelum memutuskan. Ini bukan rekomendasi investasi."
* **\[AC-8 Lanjut setelah pengingat\]**: Kotak centang di bawah pengingat, Lanjutkan aktif setelah dicentang $\rightarrow$ "Saya sudah membaca pengingat ini dan ingin melanjutkan."
* **\[AC-9 Ringkasan pesanan\]**: Kartu info di langkah konfirmasi $\rightarrow$ "Pesanan belum berarti investasi berhasil. Pembayaran dilakukan di langkah berikutnya."
* **\[A8 Batal sebelum konfirmasi\]**: Modal konfirmasi, tidak ada pesanan dibuat $\rightarrow$ "Batalkan pesanan? Belum ada pesanan yang dibuat."
* **\[Loading buat pesanan\]**: Tombol Konfirmasi Pesanan disabled + spinner, cegah klik ganda $\rightarrow$ "Memproses Pesanan..."
* **\[AC-3 / AC-5 Pesanan dibuat\]**: Badge amber + detail pesanan, bukan investasi berhasil $\rightarrow$ "Pesanan dibuat dengan ID {id pesanan}. Status: Menunggu Pembayaran. Belum ada dana yang dipindahkan."
* **\[A9 Permintaan ganda\]**: Toast info, menampilkan pesanan yang sama $\rightarrow$ "Pesanan Anda sudah tercatat. Menampilkan pesanan yang sama."
* **\[A10 Sumber produk tidak merespons\]**: Banner error + Coba Lagi, pesanan tidak dibuat $\rightarrow$ "Informasi produk belum dapat dimuat. Silakan coba lagi."
* **\[A11 Gagal menyimpan pesanan\]**: Banner error di atas tombol, tanpa arahan ke pembayaran $\rightarrow$ "Pesanan belum berhasil dibuat. Silakan coba lagi."
* **\[A12 Sesi berakhir\]**: Redirect ke halaman Masuk, data sensitif disembunyikan $\rightarrow$ "Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan."
* **\[Akses pesanan pengguna lain\]**: Halaman penuh tanpa data pesanan $\rightarrow$ "Anda tidak memiliki akses ke pesanan ini."
* **\[Loading data\]**: Skeleton `#E2E8F0` pada daftar produk $\rightarrow$ "Memuat produk investasi..."