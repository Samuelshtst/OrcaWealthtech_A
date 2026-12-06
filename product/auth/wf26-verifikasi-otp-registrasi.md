# PB-26: Verifikasi OTP Registrasi — Wireframe ASCII (Rute: /verifikasi-otp)

## Mobile (390px)

```
A. DEFAULT (OTP TERKIRIM)              B. OTP SALAH (A1)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Verifikasi Kontak Anda         │     │ Verifikasi Kontak Anda         │
│ Kami mengirim kode 6 digit ke  │     │ Kami mengirim kode 6 digit ke  │
│ b***@email.com                 │     │ b***@email.com                 │
│                                │     │                                │
│ Kirim lewat                    │     │ Kirim lewat                    │
│ [ Email | SMS/WhatsApp ] [48px]│     │ [ Email | SMS/WhatsApp ] [48px]│
│                                │     │                                │
│ Kode OTP *                     │     │ Kode OTP *                     │
│ [ ] [ ] [ ] [ ] [ ] [ ] [48px] │     │ [3] [8] [1] [4] [0] [7] [48px] │
│ Kode berlaku {mm:ss}           │     │ Border merah #EF4444           │
│                                │     │ ┌────────────────────────────┐ │
│ [ Verifikasi ]         [48px]  │     │ │ (!) Kode tidak sesuai.     │ │
│ [ Kirim Ulang Kode ]   [48px]  │     │ │ Periksa kembali kode Anda. │ │
│ Tersedia dalam {detik} detik   │     │ │ Sisa percobaan: {n}.       │ │
│                                │     │ └────────────────────────────┘ │
│ [ Hubungi Bantuan ]    [48px]  │     │ [ Verifikasi ]         [48px]  │
│                                │     │ [ Kirim Ulang Kode ]   [48px]  │
│                                │     │ Tersedia dalam {detik} detik   │
│                                │     │                                │
│                                │     │ [ Hubungi Bantuan ]    [48px]  │
└────────────────────────────────┘     └────────────────────────────────┘

C. OTP KEDALUWARSA (A2)                D. BERHASIL
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Verifikasi Kontak Anda         │     │                                │
│ Kami mengirim kode 6 digit ke  │     │                                │
│ b***@email.com                 │     │      [ikon CheckCircle2]       │
│                                │     │                                │
│ Kirim lewat                    │     │ Kontak berhasil diverifikasi   │
│ [ Email | SMS/WhatsApp ] [48px]│     │ Lanjutkan ke tahap berikutnya. │
│                                │     │                                │
│ Kode OTP *                     │     │ [ Lanjutkan ]           [48px] │
│ [ ] [ ] [ ] [ ] [ ] [ ] [48px] │     │                                │
│ ┌────────────────────────────┐ │     │                                │
│ │ (!) Kode kedaluwarsa.      │ │     │                                │
│ │ Kirim ulang kode baru.     │ │     │                                │
│ └────────────────────────────┘ │     │                                │
│                                │     │                                │
│ [ Verifikasi ]         [48px]  │     │                                │
│ [ Kirim Ulang Kode ]   [48px]  │     │                                │
│                                │     │                                │
│ [ Hubungi Bantuan ]    [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

E. KANAL TIDAK TERSEDIA (A7)           F. BATAS PERCOBAAN (A5)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Verifikasi Kontak Anda         │     │ Verifikasi Kontak Anda         │
│                                │     │                                │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (!) Verifikasi belum dapat │ │     │ │ (!) Percobaan terlalu      │ │
│ │ dikirim saat ini. Silakan  │ │     │ │ banyak. Kode dinonaktifkan.│ │
│ │ coba lagi nanti atau       │ │     │ │ Kirim ulang: {mm:ss}.      │ │
│ │ hubungi bantuan.           │ │     │ └────────────────────────────┘ │
│ └────────────────────────────┘ │     │                                │
│                                │     │  [ Kirim Ulang Kode ] [48px]   │
│ [ Coba Lagi ]          [48px]  │     │ Tersedia dalam {detik} detik   │
│ [ Hubungi Bantuan ]    [48px]  │     │                                │
│                                │     │ [ Hubungi Bantuan ]    [48px]  │
└────────────────────────────────┘     └────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────────────────────────────────┬─────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]                 │ ┌─────────────────────────────────────────────────┐ │
│                                           │ │ Verifikasi Kontak Anda                          │ │
│ Satu langkah lagi                         │ │ Kami mengirim kode 6 digit ke b***@email.com    │ │
│ Verifikasi kontak Anda agar akun          │ │                                                 │ │
│ dapat diaktifkan dengan aman.             │ │ Kirim lewat                                     │ │
│                                           │ │ [ Email | SMS/WhatsApp ] [48px]                 │ │
│ ✓ Kode hanya dikirim ke kontak Anda       │ │                                                 │ │
│ ✓ Kode berlaku singkat ({durasi})         │ │ Kode OTP *                                      │ │
│ ✓ Ini bukan verifikasi identitas (KYC)    │ │ [ ] [ ] [ ] [ ] [ ] [ ]  [48px]                 │ │
│                                           │ │ Kode berlaku {mm:ss}                            │ │
│                                           │ │                                                 │ │
│ [ilustrasi isometrik]                     │ │ [ Verifikasi ][48px]                            │ │
│                                           │ │ [ Kirim Ulang Kode ][48px]                      │ │
│                                           │ │ Tersedia dalam {detik} detik                    │ │
│                                           │ │                                                 │ │
│ (panel #0B192C)                           │ │ Butuh bantuan? [ Hubungi Bantuan ][48px]        │ │
│                                           │ │                                                 │ │
│                                           │ └─────────────────────────────────────────────────┘ │
└───────────────────────────────────────────┴─────────────────────────────────────────────────────┘
```

## State & Validasi SA

- **[AC-1 OTP terkirim]**: Subjudul halaman verifikasi, kontak tersamarkan $\rightarrow$ "Kami mengirim kode 6 digit ke {kontak tersamarkan}."
- **[Validasi format kode]**: Di bawah kotak OTP, tombol Verifikasi disabled sampai 6 digit terisi $\rightarrow$ "Masukkan 6 digit kode OTP."
- **[Loading kirim awal]**: Skeleton `#E2E8F0` pada kartu verifikasi $\rightarrow$ "Mengirim kode..."
- **[Loading verifikasi]**: Tombol Verifikasi disabled + spinner, mencegah double submit $\rightarrow$ "Memverifikasi..."
- **[AC-2 Berhasil]**: Kartu sukses, tampil hanya setelah konfirmasi server $\rightarrow$ "Kontak berhasil diverifikasi. Lanjutkan ke tahap berikutnya."
- **[A1 OTP salah]**: Banner error di bawah kotak OTP, border `#EF4444` $\rightarrow$ "Kode tidak sesuai. Periksa kembali kode Anda. Sisa percobaan: {n}."
- **[A2 OTP kedaluwarsa]**: Banner error + tombol Kirim Ulang Kode aktif $\rightarrow$ "Kode sudah kedaluwarsa. Silakan kirim ulang kode baru."
- **[A3 OTP sudah digunakan/dibatalkan]**: Banner error di bawah kotak OTP $\rightarrow$ "Kode ini sudah tidak berlaku. Silakan minta kode baru."
- **[A4 Kirim ulang berhasil]**: Toast success, kotak OTP dikosongkan $\rightarrow$ "Kode baru telah dikirim ke {kontak tersamarkan}. Kode sebelumnya tidak berlaku lagi."
- **[A4 Cooldown kirim ulang]**: Tombol Kirim Ulang Kode disabled + teks bantu $\rightarrow$ "Tersedia dalam {detik} detik"
- **[A4 Loading kirim ulang]**: Tombol Kirim Ulang Kode disabled + spinner $\rightarrow$ "Mengirim..."
- **[A4 Batas kirim ulang tercapai]**: Banner warning, tombol Kirim Ulang disabled $\rightarrow$ "Batas pengiriman ulang tercapai. Silakan coba lagi nanti atau hubungi bantuan."
- **[A5 Batas percobaan tercapai]**: Banner error, kotak OTP disabled $\rightarrow$ "Percobaan terlalu banyak. Kode dinonaktifkan. Kirim ulang kode setelah {mm:ss}."
- **[A6 Provider gagal/timeout]**: Banner error + Coba Lagi; kanal lain hanya bila aktif $\rightarrow$ "Kode belum dapat dikirim. Silakan coba lagi atau gunakan kanal lain: {kanal aktif}."
- **[A7 Tidak ada kanal tersedia]**: Banner error + Coba Lagi + Hubungi Bantuan, tanpa status berhasil $\rightarrow$ "Verifikasi belum dapat dikirim saat ini. Silakan coba lagi nanti atau hubungi bantuan."
- **[A8 Konteks registrasi tidak valid]**: Halaman penuh + CTA Ke Pendaftaran $\rightarrow$ "Sesi pendaftaran tidak valid. Silakan ulangi pendaftaran."
- **[A9 / AC-5 Aktivasi tanpa verifikasi]**: Redirect ke halaman ini + banner warning $\rightarrow$ "Kontak Anda belum terverifikasi. Masukkan kode OTP untuk melanjutkan."
- **[Mode simulasi]**: Banner info, hanya di lingkungan pengembangan $\rightarrow$ "Mode simulasi: kode uji hanya tampil di lingkungan pengembangan."
- **[Batasan verifikasi]**: Teks bantu di panel info $\rightarrow$ "Langkah ini hanya memverifikasi kepemilikan kontak Anda."