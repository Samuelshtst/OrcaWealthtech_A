# PB-31: Pemrosesan Pesanan dan Konfirmasi Investasi — Wireframe ASCII (Rute: /pesanan/status)

## Mobile (390px)

A. Status pemrosesan (diproses mitra)

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Pesanan Saya]  [48px]                 │
│ Status Pemrosesan Investasi              │
│ (i) SIMULASI — respons mitra bukan riil  │
│                                          │
│ [● Diproses Mitra]                       │
│ ┌──────────────────────────────────────┐ │
│ │ Order #PB29-0012                     │ │
│ │ Produk RDPU Pasar Uang               │ │
│ │ Nominal    Rp 1.500.000              │ │
│ │ Sumber     Pembelian langsung        │ │
│ │ Ref. Mitra MTR-20261203-0045         │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Tahapan Pemrosesan                   │ │
│ │ (✓) Dana terkonfirmasi               │ │
│ │ (✓) Diteruskan ke mitra              │ │
│ │ (●) Diproses mitra                   │ │
│ │ ( ) Alokasi unit                     │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Investasi berhasil setelah mitra         │
│ mengonfirmasi alokasi unit.              │
│ [  Periksa Status  [48px]              ] │
│ Diperbarui 03 Des 2026, 14:05            │
└──────────────────────────────────────────┘
```

B. Alokasi terkonfirmasi

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Pesanan Saya]  [48px]                 │
│ Status Pemrosesan Investasi              │
│ (i) SIMULASI — respons mitra bukan riil  │
│                                          │
│ [✓ Investasi Terkonfirmasi]              │
│ ┌──────────────────────────────────────┐ │
│ │ Order #PB29-0012                     │ │
│ │ Produk RDPU Pasar Uang               │ │
│ │ Nominal    Rp 1.500.000              │ │
│ │ Sumber     Pembelian langsung        │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Tahapan Pemrosesan                   │ │
│ │ (✓) Dana terkonfirmasi               │ │
│ │ (✓) Diteruskan ke mitra              │ │
│ │ (✓) Diproses mitra                   │ │
│ │ (✓) Alokasi unit                     │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Alokasi Unit (dari mitra)            │ │
│ │ Jumlah Unit  1.482,2800              │ │
│ │ NAB/Unit     Rp 1.011,9500           │ │
│ │ Tanggal      03 Des 2026             │ │
│ │ Ref. Mitra   MTR-20261203-0045       │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Unit telah masuk ke portofolio.          │
│ [  Lihat Riwayat  [48px]               ] │
│ [  Lihat Portofolio  [48px]            ] │
│ Diperbarui 03 Des 2026, 14:20            │
└──────────────────────────────────────────┘
```

## Desktop (1200px)

A. Diproses mitra

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Pesanan Investasi › #PB29-0012                    [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ (i) MODE SIMULASI — respons mitra bukan transaksi riil.           │
│ ▶ Pesanan Investasi      [48px]│                                                                   │
│ Portofolio               [48px]│ ┌───────────────────────────────────────────────────────────────┐ │
│ Notifikasi               [48px]│ │ Order #PB29-0012   Produk RDPU Pasar Uang                     │ │
│ Pengaturan Akun          [48px]│ │ [● Diproses Mitra]                                            │ │
│                                │ │ Nominal Rp 1.500.000    Sumber Pembelian langsung             │ │
│ Keluar Akun              [48px]│ │ Ref. Mitra MTR-20261203-0045                                  │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
│                                │ ┌────────────────────────────┐ ┌────────────────────────────────┐ │
│                                │ │ Tahapan Pemrosesan         │ │ Alokasi Unit                   │ │
│                                │ │ (✓) Dana terkonfirmasi     │ │ Belum ada alokasi dari mitra.  │ │
│                                │ │ (✓) Diteruskan ke mitra    │ │ Unit belum ditambahkan ke      │ │
│                                │ │ (●) Diproses mitra         │ │ portofolio.                    │ │
│                                │ │ ( ) Alokasi unit           │ │ [Periksa Status 48px]          │ │
│                                │ └────────────────────────────┘ └────────────────────────────────┘ │
│                                │ ┌───────────────────────────────────────────────────────────────┐ │
│                                │ │ Ringkasan Dashboard                                           │ │
│                                │ │ Hanya memuat investasi yang sudah terkonfirmasi.              │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

B. Alokasi terkonfirmasi

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Pesanan Investasi › #PB29-0012                    [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ (i) MODE SIMULASI — respons mitra bukan transaksi riil.           │
│ ▶ Pesanan Investasi      [48px]│                                                                   │
│ Portofolio               [48px]│ ┌───────────────────────────────────────────────────────────────┐ │
│ Notifikasi               [48px]│ │ Order #PB29-0012   Produk RDPU Pasar Uang                     │ │
│ Pengaturan Akun          [48px]│ │ [✓ Investasi Terkonfirmasi]                                   │ │
│                                │ │ Nominal Rp 1.500.000    Sumber Pembelian langsung             │ │
│ Keluar Akun              [48px]│ └───────────────────────────────────────────────────────────────┘ │
│                                │ ┌────────────────────────────┐ ┌────────────────────────────────┐ │
│                                │ │ Tahapan Pemrosesan         │ │ Alokasi Unit (dari mitra)      │ │
│                                │ │ (✓) Dana terkonfirmasi     │ │ Jumlah Unit  1.482,2800        │ │
│                                │ │ (✓) Diteruskan ke mitra    │ │ NAB/Unit     Rp 1.011,9500     │ │
│                                │ │ (✓) Diproses mitra         │ │ Tanggal      03 Des 2026       │ │
│                                │ │ (✓) Alokasi unit           │ │ Ref. Mitra   MTR-20261203-0045 │ │
│                                │ │                            │ │ [Lihat Riwayat 48px]           │ │
│                                │ │                            │ │ [Lihat Portofolio 48px]        │ │
│                                │ └────────────────────────────┘ └────────────────────────────────┘ │
│                                │ ┌───────────────────────────────────────────────────────────────┐ │
│                                │ │ Ringkasan Dashboard                                           │ │
│                                │ │ Investasi terkonfirmasi: 1 transaksi                          │ │
│                                │ │ Diperbarui 03 Des 2026, 14:20                                 │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

* `[Default]`: Halaman status order -> "Pesanan Anda sedang diproses. Status diperbarui sesuai respons mitra investasi."
* `[Focus]`: Tombol Periksa Status -> "Periksa Status" (border tosca 2px, ring lembut)
* `[Loading-Data]`: Kartu order & tahapan -> "Memuat status pesanan..." (skeleton shimmer)
* `[Loading-Cek]`: Tombol Periksa Status -> "Memeriksa..." (spinner, disabled)
* `[Simulasi]`: Banner atas halaman -> "Mode simulasi: respons mitra bukan transaksi investasi riil."
* `[Empty]`: Halaman tanpa pesanan terproses -> "Belum ada pesanan yang diproses. Pesanan muncul di sini setelah pembayaran terkonfirmasi." (CTA "Lihat Pesanan Saya")
* `[A1]`: Badge & tahapan sumber dana -> "Menunggu Pembayaran. Pesanan baru diproses setelah pembayaran terkonfirmasi."
* `[A2]`: Badge & tahapan payroll -> "Menunggu Penyelesaian Dana. Investasi payroll baru diproses setelah dana diterima."
* `[A3]`: Banner peringatan -> "Pemrosesan ditahan karena data pesanan belum lengkap atau tidak cocok. Kami sedang memeriksanya."
* `[A4]`: Banner error -> "Akun investor Anda belum aktif atau tidak cocok. Selesaikan pendaftaran akun investor untuk melanjutkan." (CTA "Lengkapi Akun Investor")
* `[A5]`: Banner peringatan -> "Produk belum tersedia untuk pesanan ini. Pesanan ditandai untuk tindak lanjut dan belum berhasil."
* `[A6]`: Banner info -> "Pesanan ini sudah pernah dikirim ke mitra dan tidak dikirim ulang."
* `[A7 Diterima]`: Badge tahapan -> "Diterima Mitra. Portofolio belum diperbarui."
* `[A8 Diproses]`: Badge tahapan -> "Diproses Mitra. Kami menunggu konfirmasi alokasi unit."
* `[A9 Ditolak/Gagal]`: Banner error -> "Pesanan ditolak mitra. Alasan: [alasan dari mitra, jika tersedia]. Portofolio Anda tidak berubah."
* `[A10 Timeout]`: Banner peringatan -> "Belum terkonfirmasi. Mitra belum merespons; kami memeriksa ulang tanpa membuat pesanan baru." (CTA "Periksa Status")
* `[A11]`: Banner peringatan -> "Data alokasi dari mitra belum lengkap atau belum valid. Unit belum ditambahkan ke portofolio."
* `[A12]`: Banner info -> "Konfirmasi dari mitra ini sudah diterima dan hanya dihitung satu kali."
* `[A13]`: Banner info -> "Pembaruan status tidak sesuai urutan dan diabaikan. Status sah terakhir tetap ditampilkan."
* `[A14 Sinkronisasi]`: Badge & kartu alokasi -> "Hasil sedang disinkronkan ke riwayat dan portofolio. Investasi belum ditampilkan berhasil."
* `[Success]`: Badge hijau & kartu alokasi -> "Investasi terkonfirmasi. Unit telah ditambahkan ke portofolio Anda."
* `[Dashboard]`: Kartu ringkasan -> "Ringkasan hanya memuat investasi terkonfirmasi. Diperbarui 03 Des 2026, 14:20."
* `[Hak-Akses]`: Dashboard admin perusahaan -> "Anda hanya dapat melihat metrik agregat, bukan portofolio individu."
* `[A15]`: Halaman status -> "Anda tidak memiliki akses ke transaksi atau portofolio ini."
* `[A16]`: Modal sesi -> "Sesi Anda berakhir. Silakan Masuk kembali untuk melihat detail transaksi."