# PB-30: Pengelolaan Metode Pembayaran dan Rekening Bank Utama — Wireframe ASCII (Rute: /pembayaran-rekening)

## Mobile (390px)

A. Tab Pembayaran — pilih kanal

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ Pembayaran & Rekening Bank               │
│ [ Pembayaran ▣ ][ Rekening Utama ] [48px]│
│ (i) MODE SIMULASI — bukan transaksi riil │
│                                          │
│ Pilih Kanal Pembayaran                   │
│ ┌──────────────────────────────────────┐ │
│ │ Order #PB29-0012                     │ │
│ │ Produk RDPU Pasar Uang               │ │
│ │ Nominal   Rp 1.500.000               │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ (●) Virtual Account / Transfer [48px]│ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ ( ) QRIS                       [48px]│ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ ( ) E-Wallet                   [48px]│ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Orca tidak menampung dana investasi.     │
│ [        Lanjutkan  [48px]             ] │
└──────────────────────────────────────────┘
```

B. Tab Pembayaran — instruksi & status

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ Pembayaran & Rekening Bank               │
│ [ Pembayaran ▣ ][ Rekening Utama ] [48px]│
│ (i) MODE SIMULASI — bukan transaksi riil │
│                                          │
│ Instruksi Pembayaran                     │
│ [● Menunggu Pembayaran]                  │
│ ┌──────────────────────────────────────┐ │
│ │ Referensi   VA-ORC-20261203-0012     │ │
│ │ Kanal       Virtual Account          │ │
│ │ Nominal     Rp 1.500.000             │ │
│ │ Batas Waktu 03 Des 2026, 23:59       │ │
│ │ Nomor VA    8801 2345 6789 0012      │ │
│ │ [Salin Nomor VA]  [48px]             │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ [  Periksa Status Pembayaran  [48px]   ] │
│                                          │
│ Status berhasil hanya setelah konfirmasi │
│ penyedia. Dana tidak ditampung Orca.     │
└──────────────────────────────────────────┘
```

C. Tab Rekening Utama — tambah rekening

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ Pembayaran & Rekening Bank               │
│ [ Pembayaran ][ Rekening Utama ▣ ] [48px]│
│ (i) MODE SIMULASI — bukan transaksi riil │
│                                          │
│ Rekening Bank Utama                      │
│ [○ Belum Tersedia]                       │
│ Nama Bank *                        [48px]│
│ ┌──────────────────────────────────────┐ │
│ │ Pilih bank                       [▼] │ │
│ └──────────────────────────────────────┘ │
│ Nomor Rekening *                   [48px]│
│ ┌──────────────────────────────────────┐ │
│ │ Contoh: 1234567890                   │ │
│ └──────────────────────────────────────┘ │
│ Hanya angka, tanpa spasi.                │
│ Nama Pemilik Rekening *            [48px]│
│ ┌──────────────────────────────────────┐ │
│ │ Sesuai KTP/KYC Anda                  │ │
│ └──────────────────────────────────────┘ │
│ Nama harus sama dengan identitas KYC.    │
│ [  Ajukan Verifikasi Rekening [48px]   ] │
│                                          │
│ Rekening hanya aktif setelah nama        │
│ cocok dengan KYC dan terverifikasi.      │
└──────────────────────────────────────────┘
```

## Desktop (1200px)

A. Tab Pembayaran

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Pembayaran & Rekening Bank                        [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ [ Pembayaran ▣ ][ Rekening Utama ] [48px]                         │
│ Pesanan Investasi        [48px]│ (i) MODE SIMULASI — respons penyedia bersifat simulasi.           │
│ ▶ Pembayaran & Rekening  [48px]│                                                                   │
│ Notifikasi               [48px]│ ┌───────────────────────────────────────────────────────────────┐ │
│ Pengaturan Akun          [48px]│ │ Detail Order   Order #PB29-0012   Produk RDPU Pasar Uang      │ │
│                                │ │ Nominal  Rp 1.500.000        Status  [● Menunggu Pembayaran]  │ │
│ Keluar Akun              [48px]│ └───────────────────────────────────────────────────────────────┘ │
│                                │ Pilih Kanal Pembayaran                                            │
│                                │ ┌───────────────────┐ ┌───────────────────┐ ┌───────────────────┐ │
│                                │ │(●) Virtual Account│ │( ) QRIS           │ │( ) E-Wallet       │ │
│                                │ │    Transfer [48px]│ │         [48px]    │ │         [48px]    │ │
│                                │ └───────────────────┘ └───────────────────┘ └───────────────────┘ │
│                                │ [  Lanjutkan  [48px]     ]                                        │
│                                │                                                                   │
│                                │ Instruksi Pembayaran (muncul setelah kanal dipilih)               │
│                                │ ┌───────────────────────────────────────────────────────────────┐ │
│                                │ │ Referensi  VA-ORC-20261203-0012 Kanal   Virtual Account       │ │
│                                │ │ Nomor VA   8801 2345 6789 0012  Batas Waktu 03 Des 2026, 23:59│ │
│                                │ │ Nominal    Rp 1.500.000         Status [● Menunggu Pembayaran]│ │
│                                │ │ [Salin Nomor VA 48px]  [Periksa Status Pembayaran 48px]       │ │
│                                │ │ Status berhasil hanya setelah konfirmasi penyedia.            │ │
│                                │ │ Orca tidak menampung dana investasi.                          │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

B. Tab Rekening Utama

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Pembayaran & Rekening Bank                        [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ [ Pembayaran ][ Rekening Utama ▣ ] [48px]                         │
│ Pesanan Investasi        [48px]│ (i) MODE SIMULASI — respons penyedia bersifat simulasi.           │
│ ▶ Pembayaran & Rekening  [48px]│                                                                   │
│ Notifikasi               [48px]│ ┌────────────────────────────┐ ┌────────────────────────────────┐ │
│ Pengaturan Akun          [48px]│ │ Rekening Utama Aktif       │ │ Verifikasi Rekening Baru       │ │
│                                │ │ [● Aktif]                  │ │ Nama Bank *              [48px]│ │
│ Keluar Akun              [48px]│ │ Bank Syariah Indonesia     │ │ [ Pilih bank                ▼ ]│ │
│                                │ │ •••• •••• 7890             │ │ Nomor Rekening *         [48px]│ │
│                                │ │ a.n. Budi Santoso          │ │ [ Contoh: 1234567890          ]│ │
│                                │ │ Terverifikasi · cocok KYC  │ │ Nama Pemilik Rekening *  [48px]│ │
│                                │ │                            │ │ [ Sesuai KTP/KYC Anda         ]│ │
│                                │ │ [Ganti Rekening Utama 48px]│ │ [  Ajukan Verifikasi  [48px]  ]│ │
│                                │ │                            │ │ Rekening lama tetap aktif      │ │
│                                │ │                            │ │ sampai yang baru terverifikasi.│ │
│                                │ └────────────────────────────┘ └────────────────────────────────┘ │
│                                │                                                                   │
│                                │ (i) Pencairan berjalan tetap memakai rekening lama.               │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

- `[Default]`: Tab Pembayaran, daftar kanal -> "Pilih kanal pembayaran untuk order Anda. Orca tidak menampung dana investasi."
- `[Focus]`: Kartu kanal & input rekening -> "Contoh: 1234567890" (border tosca 2px, ring lembut)
- `[Loading-Instruksi]`: Tombol Lanjutkan -> "Membuat instruksi..." (spinner, disabled, idempotency key)
- `[Loading-Data]`: Kartu order & rekening -> "Memuat data..." (skeleton shimmer)
- `[Simulasi]`: Banner atas halaman -> "Mode simulasi: respons penyedia dan verifikasi rekening bukan transaksi riil."
- `[Sukses-Instruksi]`: Detail order -> "Instruksi pembayaran dibuat. Selesaikan sebelum batas waktu; status diperbarui setelah penyedia mengonfirmasi."
- `[Status-Menunggu]`: Badge detail order -> "Menunggu Pembayaran"
- `[Status-Terkonfirmasi]`: Badge hijau detail order -> "Pembayaran terkonfirmasi. Pemrosesan investasi berjalan terpisah dan belum berarti berhasil."
- `[Empty-Kanal / A1]`: Tab Pembayaran -> "Metode pembayaran belum tersedia. Silakan coba lagi nanti." (CTA "Muat Ulang")
- `[A2]`: Kartu kanal -> "Kanal ini sudah tidak tersedia. Silakan pilih kanal lain yang masih aktif."
- `[A3]`: Detail order -> "Order ini tidak lagi menunggu pembayaran. Berikut status terbaru order Anda."
- `[A4]`: Banner error instruksi -> "Instruksi pembayaran gagal dibuat dan belum ada pembayaran tercatat. Silakan Coba Lagi."
- `[A5]`: Status instruksi -> "Belum terkonfirmasi. Penyedia belum merespons, jadi pembayaran belum kami anggap berhasil. Coba Lagi."
- `[A6]`: Detail order -> "Instruksi pembayaran kedaluwarsa. Buat instruksi baru jika order Anda masih memenuhi syarat."
- `[A7]`: Notifikasi status -> "Konfirmasi pembayaran ini sudah diterima dan hanya dihitung satu kali."
- `[Empty-Rekening]`: Tab Rekening Utama -> "Belum ada rekening utama. Tambah Rekening untuk menerima hasil pencairan."
- `[A8]`: Field nomor rekening & bank -> "Nomor rekening hanya berisi angka. Lengkapi kolom bertanda * untuk melanjutkan."
- `[A9]`: Field nama pemilik -> "Nama pemilik rekening tidak sesuai identitas Anda. Gunakan rekening atas nama sendiri."
- `[A10]`: Badge kartu rekening -> "Menunggu Verifikasi. Rekening belum dapat digunakan sebagai rekening utama."
- `[A11]`: Banner error verifikasi -> "Verifikasi rekening belum berhasil dan rekening belum diaktifkan. Silakan Coba Lagi."
- `[Sukses-Rekening]`: Kartu rekening utama -> "Rekening utama Aktif. Nomor rekening ditampilkan tersamarkan."
- `[Konfirmasi-Ganti]`: Modal Ganti Rekening Utama -> "Ganti rekening utama? Rekening lama tetap aktif sampai rekening baru berhasil diverifikasi." (Lanjutkan / Batal)
- `[A12]`: Banner error penggantian -> "Penggantian rekening belum berhasil. Rekening utama lama Anda tetap aktif."
- `[A13]`: Info setelah penggantian -> "Permintaan pencairan yang sedang berjalan tetap memakai rekening sebelumnya."
- `[Audit]`: Toast sukses penggantian -> "Perubahan rekening utama tercatat pada riwayat aktivitas akun Anda."
- `[A14]`: Halaman/kartu rekening -> "Anda tidak memiliki akses ke data rekening ini."
- `[A15]`: Modal sesi -> "Sesi Anda berakhir. Silakan Masuk kembali untuk melanjutkan."