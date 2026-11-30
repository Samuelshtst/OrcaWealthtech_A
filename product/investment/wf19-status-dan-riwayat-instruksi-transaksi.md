# PB-19: Status dan Riwayat Instruksi/Transaksi — Wireframe ASCII (Rute: /orca-stream/riwayat)

## Mobile (390px)

```
A. DAFTAR RIWAYAT                      B. DETAIL RIWAYAT
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Status dan Riwayat             │     │ [← Riwayat]              [48px]│
│ Diperbarui {tgl, jam}          │     │ Detail Riwayat                 │
│ [ Muat Ulang ]          [48px] │     │ ┌────────────────────────────┐ │
│ [ Semua riwayat   ▾ ] [48px]   │     │ │ Tanggal    25 Nov 2026     │ │
│                                │     │ │ Produk     {nama produk}   │ │
│ ┌────────────────────────────┐ │     │ │ Nominal    Rp 500.000      │ │
│ │ 25 Nov 2026                │ │     │ │ Sumber     {nama partner}  │ │
│ │ (Tertunda)                 │ │     │ │ Diperbarui {tgl, jam}      │ │
│ │ {produk} · Rp 500.000      │ │     │ └────────────────────────────┘ │
│ │ Diperbarui {tgl,jam} [48px]│ │     │ ┌────────────────────────────┐ │
│ └────────────────────────────┘ │     │ │ Status Instruksi           │ │
│ ┌────────────────────────────┐ │     │ │ (Aktif)                    │ │
│ │ 25 Okt 2026                │ │     │ │ Status Payroll             │ │
│ │ (Belum Terkonfirmasi)      │ │     │ │ (Tertunda)                 │ │
│ │ {produk} · Tidak tersedia  │ │     │ │ Status Transaksi Partner   │ │
│ │ Diperbarui {tgl,jam} [48px]│ │     │ │ (Belum Terkonfirmasi)      │ │
│ └────────────────────────────┘ │     │ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ 25 Agu 2026                │ │     │ │ (!) Penjelasan             │ │
│ │ (Gagal)                    │ │     │ │ {penjelasan dari sumber}   │ │
│ │ {produk} · Rp 500.000      │ │     │ │ Langkah: {tindak lanjut}   │ │
│ │ Diperbarui {tgl,jam} [48px]│ │     │ │ Belum dikonfirmasi partner.│ │
│ └────────────────────────────┘ │     │ └────────────────────────────┘ │
│ [ Muat Lebih Banyak ] [48px]   │     │ Kronologi Status               │
│                                │     │ ● {tgl,jam} Menunggu konfirmasi│
│                                │     │ ○ {tgl,jam} Dikirim ke partner │
│ [Dashboard][Stream][Riwayat]   │     │ ○ {tgl,jam} Instruksi dibuat   │
│      (tiap menu [48px])        │     │ [ Kembali ke Riwayat ][48px]   │
└────────────────────────────────┘     └────────────────────────────────┘

C. EMPTY STATE                         D. SINKRONISASI GAGAL (EF-01)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Status dan Riwayat             │     │ Status dan Riwayat             │
│                                │     │ ┌────────────────────────────┐ │
│                                │     │ │ (!) Pembaruan terbaru belum│ │
│      [ikon Receipt]            │     │ │ dapat dimuat. Data terakhir│ │
│                                │     │ │ {tgl,jam}.                 │ │
│ Belum ada riwayat instruksi    │     │ │ [ Coba Lagi ]        [48px]│ │
│ Riwayat akan muncul setelah    │     │ └────────────────────────────┘ │
│ Anda membuat instruksi         │     │ ┌────────────────────────────┐ │
│ investasi berkala.             │     │ │ 25 Okt 2026                │ │
│                                │     │ │ (Belum Terkonfirmasi)      │ │
│ [ Ke Orca Stream ]     [48px]  │     │ │ {produk} · Tidak tersedia  │ │
│                                │     │ │ Diperbarui {tgl,jam} [48px]│ │
│                                │     │ └────────────────────────────┘ │
└────────────────────────────────┘     └────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────┬─────────────────────────────────────────────────────────────────────────────────┐
│ ≋ orca        │ Orca Stream  /  Status dan Riwayat                       [Budi Santoso ▾][48px] │
│ WEALTHTECH    ├─────────────────────────────────────────────────────────────────────────────────┤
│ [B2B2C]       │ Status dan Riwayat                                                              │
│               │ Diperbarui terakhir: {tgl, jam}   [ Muat Ulang ][48px]                          │
│               │ (i) Halaman ini hanya menampilkan data Anda dan tidak dapat diubah.             │
│ ▸ Dashboard   │                                                                                 │
│ ▸ Orca Stream │ ┌─ Daftar Riwayat ────────────────────────────────────────────────────────────┐ │
│ ▸ Riwayat     │ │ [ Semua | Instruksi | Transaksi ] [48px]  [ Cari produk/tanggal ] [48px]    │ │
│   [48px]      │ │ Tanggal     Produk        Nominal         Status                Diperbarui  │ │
│ ▸ Keluar Akun │ ├─────────────────────────────────────────────────────────────────────────────┤ │
│   [48px]      │ │ 25 Nov 2026 {produk}      Rp 500.000      (Tertunda)            {tgl, jam}  │ │
│ Sidebar 240px │ │ 25 Okt 2026 {produk}      Tidak tersedia  (Belum Terkonfirmasi) {tgl, jam}  │ │
│ menu [48px]   │ │ 25 Sep 2026 {produk}      Rp 500.000      (Terkonfirmasi)       {tgl, jam}  │ │
│               │ │ 25 Agu 2026 {produk}      Rp 500.000      (Gagal)               {tgl, jam}  │ │
│               │ │ [ < Sebelumnya ][48px]      Halaman 1 dari {n}       [ Berikutnya > ][48px] │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
│               │ ┌─ Detail Riwayat · 25 Nov 2026 ──────────────────────────────────────────────┐ │
│               │ │ Ringkasan                               │ Kronologi Status                  │ │
│               │ │ Tanggal       25 Nov 2026               │ ● {tgl, jam} Menunggu konfirmasi  │ │
│               │ │ Produk        {nama produk}             │ ○ {tgl, jam} Dikirim ke partner   │ │
│               │ │ Nominal       Rp 500.000                │ ○ {tgl, jam} Instruksi dibuat     │ │
│               │ │ Sumber        {nama partner}            │ Sumber status: {nama sumber}      │ │
│               │ │ Diperbarui    {tgl, jam}                │                                   │ │
│               │ │ Status Instruksi   (Aktif)              │ [ Tutup Detail ][48px]            │ │
│               │ │ Status Payroll     (Tertunda)           │                                   │ │
│               │ │ Status Transaksi   (Belum Terkonfirmasi)│                                   │ │
│               │ │ (!) Penjelasan dan tindak lanjut:       │                                   │ │
│               │ │ {penjelasan dari sumber resmi}          │                                   │ │
│               │ │ Langkah: {tindak lanjut sumber}         │                                   │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
└───────────────┴─────────────────────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

- **[AF-01 Sesi tidak valid/akun nonaktif]**: Redirect ke halaman Masuk $\rightarrow$ "Sesi Anda telah berakhir. Silakan masuk kembali untuk melihat riwayat."
- **[AF-02 Tidak ada riwayat / Empty]**: Area daftar, ikon Receipt + CTA $\rightarrow$ "Belum ada riwayat instruksi. Riwayat akan muncul setelah Anda membuat instruksi investasi berkala."
- **[AF-03 Nominal/produk tidak tersedia]**: Kolom Nominal/Produk (tanpa nilai perkiraan) $\rightarrow$ "Tidak tersedia"
- **[AF-04 / AC-5 Belum dikonfirmasi partner]**: Badge amber di daftar + detail, tanpa ikon sukses $\rightarrow$ "Belum Terkonfirmasi. Kami belum menerima konfirmasi dari partner. Pembaruan terakhir {tgl, jam}."
- **[AF-05 Status tertunda]**: Kartu penjelasan amber di detail $\rightarrow$ "Proses sedang tertunda. {penjelasan dari sumber}. Langkah berikutnya: {tindak lanjut dari sumber}."
- **[AF-06 Status gagal]**: Badge merah + kartu penjelasan di detail $\rightarrow$ "Proses belum berhasil. {penjelasan aman dari sumber}. Langkah berikutnya: {tindak lanjut dari sumber}."
- **[AF-07 Akses data orang lain]**: Halaman penuh tanpa detail data $\rightarrow$ "Anda tidak memiliki akses ke data ini."
- **[EF-01 Sinkronisasi gagal]**: Banner error di atas daftar, data terakhir tetap tampil $\rightarrow$ "Pembaruan terbaru belum dapat dimuat. Menampilkan data terakhir {tgl, jam}. Coba Lagi."
- **[EF-02 Event duplikat]**: Kronologi detail $\rightarrow$ "(tanpa pesan; kronologi tidak menampilkan entri ganda)"
- **[EF-03 Respons tidak valid/tidak dikenal]**: Badge amber + teks bantu di detail $\rightarrow$ "Pembaruan sedang kami periksa. Status Anda belum diubah."
- **[EF-04 Event tidak berurutan]**: Caption di bawah judul Kronologi $\rightarrow$ "Diurutkan menurut waktu dari sumber."
- **[EF-05 Data tidak cocok dengan instruksi]**: Baris di daftar, tanpa tautan ke instruksi $\rightarrow$ "Transaksi ini sedang kami cocokkan dan belum ditautkan ke instruksi Anda."
- **[EF-06 Database tidak tersedia]**: Banner error penuh di area daftar $\rightarrow$ "Riwayat belum dapat dimuat. Silakan coba lagi beberapa saat lagi. Coba Lagi"
- **[AC-1 Riwayat tampil]**: Daftar (tanggal, nominal bila tersedia, produk, status) $\rightarrow$ "Menampilkan {n} riwayat terbaru."
- **[AC-2 Status dari partner]**: Kartu Ringkasan di detail $\rightarrow$ "Status mengikuti respons terakhir dari {nama sumber}, diperbarui {tgl, jam}."
- **[Terkonfirmasi]**: Badge hijau, hanya bila sumber berwenang mengonfirmasi $\rightarrow$ "Terkonfirmasi oleh {nama sumber}"
- **[Read-only]**: Banner info di atas daftar $\rightarrow$ "Halaman ini hanya menampilkan data Anda dan tidak dapat diubah."
- **[Loading data]**: Skeleton `#E2E8F0` pada daftar dan detail $\rightarrow$ "Memuat riwayat Anda..."
- **[Loading muat ulang]**: Tombol Muat Ulang disabled + spinner $\rightarrow$ "Memperbarui..."