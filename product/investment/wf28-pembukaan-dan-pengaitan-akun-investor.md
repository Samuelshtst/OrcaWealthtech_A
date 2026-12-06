# PB-28: Pembukaan dan Pengaitan Akun Investor — Wireframe ASCII (Rute: /akun-investor)

## Mobile (390px)

```
A. PILIH ALUR & PERSETUJUAN            B. KYC BELUM MEMENUHI (A)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Akun Investor                  │     │ Akun Investor                  │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (i) Mode simulasi: bukan   │ │     │ │ (!) KYC Anda belum         │ │
│ │ akun investor sungguhan.   │ │     │ │ memenuhi syarat.           │ │
│ └────────────────────────────┘ │     │ │ Status KYC: (Menunggu)     │ │
│ KYC: (Berhasil)                │     │ └────────────────────────────┘ │
│ Pilih alur *                   │     │ Selesaikan verifikasi KYC      │
│ (•) Buka akun investor baru    │     │ terlebih dahulu untuk          │
│ ( ) Kaitkan akun yang ada      │     │ membuka atau mengaitkan        │
│ (tiap pilihan [48px])          │     │ akun investor.                 │
│ Mitra: {nama mitra}            │     │                                │
│ Data yang dikirim:             │     │ [ Selesaikan KYC ]     [48px]  │
│ • Nama dan nomor identitas     │     │                                │
│ • Tanggal lahir (dari KYC)     │     │                                │
│                                │     │                                │
│ [ ] Saya menyetujui pemrosesan │     │                                │
│ data saya. [48px]              │     │                                │
│                                │     │                                │
│ [ Ajukan Pembukaan Akun ][48px]│     │                                │
│ [ Kembali ]            [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

C. DATA TIDAK SESUAI (B)               D. MENUNGGU
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Akun Investor                  │     │ Akun Investor                  │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (!) Data perlu diperbaiki  │ │     │ │ (Menunggu)                 │ │
│ │ • Nama berbeda dari KYC    │ │     │ │ Mitra: {nama mitra}        │ │
│ │ • {data yang diperbaiki}   │ │     │ │ Ref: {id referensi}        │ │
│ └────────────────────────────┘ │     │ │ Diajukan {tgl,jam}         │ │
│ Pengajuan dapat dilanjutkan    │     │ └────────────────────────────┘ │
│ setelah data sesuai.           │     │ Akun investor belum aktif dan  │
│                                │     │ belum dapat dipakai untuk      │
│ [ Perbarui Data Profil ][48px] │     │ transaksi.                     │
│                                │     │                                │
│                                │     │ [ Muat Ulang Status ]  [48px]  │
└────────────────────────────────┘     └────────────────────────────────┘

E. AKTIF / TERHUBUNG                   F. TINDAK LANJUT / DITOLAK
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Akun Investor                  │     │ Akun Investor                  │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (Aktif)                    │ │     │ │ (Perlu Tindak Lanjut)      │ │
│ │ Mitra: {nama mitra}        │ │     │ │ atau (Ditolak)             │ │
│ │ Referensi: INV-****4821    │ │     │ │ {alasan aman dari mitra}   │ │
│ │ Terhubung {tgl,jam}        │ │     │ └────────────────────────────┘ │
│ └────────────────────────────┘ │     │ Akun investor belum aktif.     │
│ ┌────────────────────────────┐ │     │                                │
│ │ (i) Akun simulasi, bukan   │ │     │ [ Lengkapi Persyaratan ][48px] │
│ │ akun aktif pada mitra.     │ │     │ [ Ajukan Ulang ]       [48px]  │
│ └────────────────────────────┘ │     │ (hanya jika diizinkan mitra)   │
│                                │     │                                │
│ [ Ke Dashboard ]       [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

G. PENGAITAN DITOLAK (F)               H. GANGGUAN/TIMEOUT (G)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Akun Investor                  │     │ Akun Investor                  │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (!) Akun investor tidak    │ │     │ │ (!) Layanan mitra belum    │ │
│ │ dapat dikaitkan. Data tidak│ │     │ │ dapat dihubungi. Akun belum│ │
│ │ cocok atau sudah terhubung │ │     │ │ dibuka atau dikaitkan.     │ │
│ │ ke akun lain.              │ │     │ └────────────────────────────┘ │
│ └────────────────────────────┘ │     │ ┌────────────────────────────┐ │
│                                │     │ │ (Menunggu)                 │ │
│ [ Hubungi Bantuan ]    [48px]  │     │ │ Ref: {id referensi}        │ │
│ [ Kembali ]            [48px]  │     │ └────────────────────────────┘ │
│                                │     │                                │
│ [ Coba Lagi ]          [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────┬─────────────────────────────────────────────────────────────────────────────────┐
│ ≋ orca        │ Orca Stream  /  Akun Investor                            [Budi Santoso ▾][48px] │
│ WEALTHTECH    ├─────────────────────────────────────────────────────────────────────────────────┤
│ [B2B2C]       │ Akun Investor                                                        (Menunggu) │
│               │ (i) Mode simulasi: bukan akun investor sungguhan pada mitra.                    │
│               │ 1 Syarat KYC ──── 2 Pilih Alur & Persetujuan ──── 3 Status                      │
│ ▸ Dashboard   │                                                                                 │
│ ▸ Orca Stream │ ┌─ Pilih Alur ────────────────────────┐ ┌─ Data yang Dikirim ─────────────────┐ │
│ ▸ Portofolio  │ │ Pilih alur *                        │ │ Mitra pemroses: {nama mitra}        │ │
│ ▸ Investor    │ │ (•) Buka akun investor baru         │ │                                     │ │
│ ▸ Keluar Akun │ │ ( ) Kaitkan akun yang dimiliki      │ │ Nama: Budi Santoso                  │ │
│               │ │ (tiap pilihan [48px])               │ │ Nomor identitas: 3174********0001   │ │
│  Sidebar 240px│ │                                     │ │ Tanggal lahir: 25 Mar 1995          │ │
│ menu [48px]   │ │ [ ] Saya menyetujui pemrosesan      │ │ Data diambil dari KYC Anda.         │ │
│               │ │ data saya oleh {nama mitra}. [48px] │ │                                     │ │
│               │ │                                     │ │ Status KYC: (Berhasil)              │ │
│               │ │ [ Ajukan Pembukaan Akun ][48px]     │ │                                     │ │
│               │ │ [ Kembali ][48px]                   │ │ Hanya data yang diperlukan mitra    │ │
│               │ └─────────────────────────────────────┘ └─────────────────────────────────────┘ │
│               │                                                                                 │
│               │ ┌─ Profil Investasi ──────────────────────────────────────────────────────────┐ │
│               │ │ Status akun investor: (Menunggu)      Mitra: {nama mitra}                   │ │
│               │ │ Referensi akun: INV-****4821          Diajukan: {tgl, jam}                  │ │
│               │ │ Akun belum aktif dan belum dapat dipakai untuk transaksi.                   │ │
│               │ │ [ Muat Ulang Status ][48px]                                                 │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
└───────────────┴─────────────────────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

- **[AC-1 Pilih alur & persetujuan]**: Halaman awal setelah KYC memenuhi syarat $\rightarrow$ "Akun investor dibuka atau dikaitkan melalui {nama mitra}. Pilih alur dan setujui pemrosesan data Anda."
- **[Mode simulasi]**: Banner info di atas halaman dan di status Aktif $\rightarrow$ "Mode simulasi: ini bukan akun investor sungguhan pada mitra."
- **[Alur tidak didukung mitra]**: Opsi alur disabled $\rightarrow$ "Alur ini belum didukung oleh {nama mitra}."
- **[A KYC belum memenuhi syarat]**: Banner warning, tombol ajukan disembunyikan, CTA ke PB-27 $\rightarrow$ "KYC Anda belum memenuhi syarat. Selesaikan verifikasi KYC terlebih dahulu."
- **[C Tidak menyetujui]**: Tombol Ajukan disabled, tidak ada data terkirim $\rightarrow$ "Centang persetujuan untuk melanjutkan. Data Anda belum dikirim ke mitra."
- **[B Data tidak lengkap/tidak sesuai]**: Banner error + daftar data, CTA ke profil $\rightarrow$ "Data profil belum sesuai dengan data KYC: {data yang diperbaiki}. Perbarui data profil lalu ajukan kembali."
- **[Loading kirim]**: Tombol Ajukan disabled + spinner, cegah double submit $\rightarrow$ "Mengirim Pengajuan..."
- **[H Permintaan/callback duplikat]**: Teks bantu di bawah tombol; tidak ada akun ganda $\rightarrow$ "Permintaan Anda sudah tercatat. Mohon tunggu, jangan kirim ulang."
- **[D / AC-3 Menunggu]**: Badge amber + Ref di kartu status, bukan Aktif $\rightarrow$ "Menunggu proses dari {nama mitra}. Akun investor belum aktif dan belum dapat dipakai untuk transaksi."
- **[AC-2 / AC-4 Aktif/Terhubung]**: Badge hijau di Profil Investasi, hanya setelah mitra mengonfirmasi $\rightarrow$ "Akun investor terhubung dengan {nama mitra}. Referensi akun: INV-****4821."
- **[E Perlu tindak lanjut]**: Badge amber + instruksi aman dari mitra $\rightarrow$ "Mitra memerlukan tindak lanjut: {instruksi aman dari mitra}. Akun investor belum aktif."
- **[E Ditolak]**: Badge merah + alasan aman dari mitra $\rightarrow$ "Pengajuan tidak dapat dilanjutkan oleh mitra. Akun investor belum aktif."
- **[E Ajukan ulang tidak diizinkan]**: Tombol Ajukan Ulang disembunyikan $\rightarrow$ "Pengajuan ulang belum tersedia untuk status ini."
- **[F Pengaitan ditolak]**: Banner error tanpa data akun pihak lain $\rightarrow$ "Akun investor tidak dapat dikaitkan karena data tidak cocok atau sudah terhubung ke akun lain. Hubungi bantuan."
- **[AC-5 Akses akun investor milik pengguna lain]**: Halaman penuh tanpa data akun $\rightarrow$ "Anda tidak memiliki akses ke akun investor ini."
- **[G Timeout/layanan mitra tidak tersedia]**: Banner error di atas kartu status, status tetap Menunggu $\rightarrow$ "Layanan mitra belum dapat dihubungi. Akun investor belum dibuka atau dikaitkan. Silakan coba lagi nanti."
- **[Respons mitra tidak valid]**: Banner warning, status tidak berubah $\rightarrow$ "Pembaruan dari mitra tidak dapat diverifikasi dan belum kami gunakan. Akun investor belum aktif."
- **[Referensi tersamarkan]**: Kartu status dan Profil Investasi $\rightarrow$ "Referensi akun: INV-****4821"
- **[Loading data]**: Skeleton `#E2E8F0` pada kartu status $\rightarrow$ "Memuat status akun investor..."
- **[Loading muat ulang]**: Tombol Muat Ulang Status disabled + spinner $\rightarrow$ "Memperbarui..."