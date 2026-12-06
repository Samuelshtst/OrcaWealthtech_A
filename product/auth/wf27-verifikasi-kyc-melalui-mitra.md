# PB-27: Verifikasi KYC melalui Mitra — Wireframe ASCII (Rute: /verifikasi-kyc)

## Mobile (390px)

```
A. INFO & PERSETUJUAN                  B. DATA & DOKUMEN
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Verifikasi Identitas (KYC)     │     │ [← Informasi]          [48px]  │
│ ┌────────────────────────────┐ │     │ Data Identitas                 │
│ │ (i) Mode simulasi: bukan   │ │     │ Nama sesuai identitas *        │
│ │ verifikasi KYC resmi.      │ │     │ [ Budi Santoso      ] [48px]   │
│ └────────────────────────────┘ │     │ Nomor identitas *              │
│ Tujuan: memastikan identitas   │     │ [ 16 digit          ] [48px]   │
│ Anda diverifikasi oleh         │     │ Tanggal lahir *                │
│ {nama mitra}.                  │     │ [ dd/mm/yyyy      ▾ ] [48px]   │
│ Data yang digunakan:           │     │ Dokumen identitas *            │
│ • Nama dan nomor identitas     │     │ [ Unggah Foto Dokumen ][48px]  │
│ • Tanggal lahir                │     │ JPG/PNG, maks {ukuran} MB      │
│ • Foto dokumen identitas       │     │                                │
│                                │     │ [ Ajukan Verifikasi ]  [48px]  │
│ [ ] Saya menyetujui pemrosesan │     │ [ Batalkan ]           [48px]  │
│ data identitas saya. [48px]    │     │                                │
│                                │     │                                │
│ [ Lanjutkan ]          [48px]  │     │                                │
│ [ Kembali ]            [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

C. MENUNGGU VERIFIKASI                 D. BERHASIL
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Verifikasi Identitas (KYC)     │     │ Verifikasi Identitas (KYC)     │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (Menunggu Verifikasi)      │ │     │ │ (Berhasil)                 │ │
│ │ Ref: {id referensi}        │ │     │ │ Identitas Anda dinyatakan  │ │
│ │ Diajukan {tgl,jam}         │ │     │ │ berhasil oleh {nama mitra}.│ │
│ └────────────────────────────┘ │     │ │ Diperbarui {tgl,jam}       │ │
│ Hasil pemeriksaan ditentukan   │     │ └────────────────────────────┘ │
│ oleh mitra KYC.                │     │                                │
│                                │     │ [ Ke Dashboard ]       [48px]  │
│ [ Muat Ulang Status ]  [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

E. PERLU PERBAIKAN                     F. DITOLAK
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Verifikasi Identitas (KYC)     │     │ Verifikasi Identitas (KYC)     │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (Perlu Perbaikan)          │ │     │ │ (Ditolak)                  │ │
│ │ Lengkapi data berikut:     │ │     │ │ Verifikasi tidak dapat     │ │
│ │ • {data yang diperlukan}   │ │     │ │ dilanjutkan. {alasan aman} │ │
│ │ • {alasan aman dari mitra} │ │     │ └────────────────────────────┘ │
│ └────────────────────────────┘ │     │ Anda belum dapat melanjutkan   │
│ Riwayat pengajuan tetap        │     │ transaksi yang mensyaratkan    │
│ tersimpan.                     │     │ KYC.                           │
│                                │     │                                │
│ [ Perbarui Data ]      [48px]  │     │ [ Ajukan Ulang ]       [48px]  │
│                                │     │ (hanya jika diizinkan mitra)   │
│                                │     │ [ Hubungi Bantuan ]    [48px]  │
└────────────────────────────────┘     └────────────────────────────────┘

G. GANGGUAN/TIMEOUT                    H. TRANSAKSI TERTAHAN (AC-4)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Verifikasi Identitas (KYC)     │     │ Mulai Investasi                │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (!) Layanan belum dapat    │ │     │ │ (!) Transaksi belum dapat  │ │
│ │ dihubungi. Status Anda     │ │     │ │ dilanjutkan. Selesaikan    │ │
│ │ belum berhasil. Coba lagi  │ │     │ │ verifikasi KYC terlebih    │ │
│ │ nanti.                     │ │     │ │ dahulu.                    │ │
│ └────────────────────────────┘ │     │ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │     │                                │
│ │ (Menunggu Verifikasi)      │ │     │ [ Mulai Verifikasi ]   [48px]  │
│ │ Ref: {id referensi}        │ │     │ [ Kembali ]            [48px]  │
│ └────────────────────────────┘ │     │                                │
│                                │     │                                │
│ [ Coba Lagi ]          [48px]  │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────┬─────────────────────────────────────────────────────────────────────────────────┐
│ ≋ orca        │ Orca Stream  /  Verifikasi KYC                           [Budi Santoso ▾][48px] │
│ WEALTHTECH    ├─────────────────────────────────────────────────────────────────────────────────┤
│ [B2B2C]       │ Verifikasi Identitas (KYC)                                (Menunggu Verifikasi) │
│               │ (i) Mode simulasi: bukan hasil verifikasi KYC resmi.                            │
│               │ 1 Informasi ──── 2 Data & Dokumen ──── 3 Status                                 │
│ ▸ Dashboard   │                                                                                 │
│ ▸ Orca Stream │ ┌─ Informasi dan Persetujuan ─────────┐ ┌─ Data Identitas ────────────────────┐ │
│ ▸ Portofolio  │ │ Tujuan: memastikan identitas Anda   │ │ Nama sesuai identitas *             │ │
│ ▸ KYC         │ │ diverifikasi oleh {nama mitra}.     │ │ [ Budi Santoso ][48px]              │ │
│ ▸ Keluar Akun │ │ Data yang digunakan:                │ │ Nomor identitas *                   │ │
│               │ │ • Nama dan nomor identitas          │ │ [ 16 digit ][48px]                  │ │
│  Sidebar 240px│ │ • Tanggal lahir                     │ │ Tanggal lahir *                     │ │
│ menu [48px]   │ │ • Foto dokumen identitas            │ │ [ dd/mm/yyyy ▾ ][48px]              │ │
│               │ │                                     │ │ Dokumen identitas *                 │ │
│               │ │ [ ] Saya menyetujui pemrosesan      │ │ [ Unggah Foto Dokumen ][48px]       │ │
│               │ │ data identitas saya. [48px]         │ │ JPG/PNG, maks {ukuran} MB           │ │
│               │ │                                     │ │                                     │ │
│               │ │ [ Lanjutkan ][48px]                 │ │ [ Ajukan Verifikasi ][48px]         │ │
│               │ └─────────────────────────────────────┘ └─────────────────────────────────────┘ │
│               │                                                                                 │
│               │ ┌─ Status Verifikasi ─────────────────────────────────────────────────────────┐ │
│               │ │ (Menunggu Verifikasi)   Ref: {id referensi}   Diajukan: {tgl, jam}          │ │
│               │ │ Hasil pemeriksaan ditentukan oleh mitra KYC.                                │ │
│               │ │ Riwayat pengajuan                                                           │ │
│               │ │ {tgl, jam}   Diajukan                    (Menunggu Verifikasi)              │ │
│               │ │ {tgl, jam}   Perlu perbaikan             (Perlu Perbaikan)                  │ │
│               │ │ [ Muat Ulang Status ][48px]                                                 │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
└───────────────┴─────────────────────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

- **[AC-1 Informasi & persetujuan]**: Halaman awal sebelum data dikirim -> "Tinjau tujuan dan data yang digunakan, lalu setujui pemrosesan data identitas Anda."
- **[Mode simulasi]**: Banner info di atas halaman KYC dan status -> "Mode simulasi: hasil ini bukan verifikasi KYC resmi."
- **[Privasi data]**: Teks bantu di bawah kotak persetujuan -> "Data identitas Anda dilindungi dan hanya digunakan untuk verifikasi KYC."
- **[A Tidak menyetujui]**: Tombol Lanjutkan disabled, tidak ada data terkirim -> "Centang persetujuan untuk melanjutkan. Data Anda belum dikirim ke mitra."
- **[B Nama kosong]**: Di bawah kolom Nama, border `#EF4444` -> "Nama sesuai identitas wajib diisi."
- **[B Nomor identitas tidak valid]**: Di bawah kolom Nomor identitas, border `#EF4444` -> "Nomor identitas harus 16 digit angka."
- **[B Tanggal lahir tidak valid]**: Di bawah kolom Tanggal lahir, border `#EF4444` -> "Masukkan tanggal lahir yang valid."
- **[B Dokumen belum diunggah]**: Di bawah area unggah dokumen -> "Unggah foto dokumen identitas (JPG/PNG, maks {ukuran} MB)."
- **[B Format file tidak sesuai]**: Di bawah area unggah dokumen -> "Format file tidak didukung. Gunakan JPG atau PNG."
- **[Loading kirim]**: Tombol Ajukan Verifikasi disabled + spinner, cegah double submit -> "Mengirim Pengajuan..."
- **[Pengajuan berulang/idempotensi]**: Teks bantu di bawah tombol -> "Pengajuan Anda sudah tercatat. Mohon tunggu, jangan kirim ulang."
- **[Menunggu]**: Badge amber + Ref di kartu status -> "Pengajuan Anda sedang diperiksa oleh mitra. Hasil pemeriksaan ditentukan oleh mitra KYC."
- **[Berhasil]**: Badge hijau, hanya setelah respons mitra valid -> "Verifikasi identitas Anda dinyatakan berhasil oleh {nama mitra}."
- **[Perlu Perbaikan]**: Badge merah + daftar alasan aman + tombol Perbarui Data -> "Verifikasi memerlukan perbaikan. Lengkapi: {data yang perlu dilengkapi}."
- **[Ditolak]**: Badge merah + penjelasan, tanpa detail sensitif -> "Verifikasi identitas tidak dapat dilanjutkan. Anda belum dapat melanjutkan transaksi yang mensyaratkan KYC."
- **[Ditolak, ajukan ulang tidak diizinkan]**: Tombol Ajukan Ulang disembunyikan -> "Pengajuan ulang belum tersedia untuk status ini."
- **[Riwayat pengajuan]**: Daftar di kartu Status Verifikasi -> "Riwayat pengajuan sebelumnya tetap tersimpan."
- **[Timeout/layanan mitra tidak tersedia]**: Banner error di atas kartu status, status tetap Menunggu -> "Layanan verifikasi belum dapat dihubungi. Status Anda belum berhasil. Silakan coba lagi nanti."
- **[Respons mitra tidak valid/tidak cocok]**: Banner warning, status tidak berubah -> "Pembaruan status tidak dapat diverifikasi dan belum kami gunakan. Status Anda belum berhasil."
- **[AC-4 Transaksi tertahan]**: Banner warning di halaman transaksi + tombol Mulai Verifikasi -> "Transaksi belum dapat dilanjutkan. Selesaikan verifikasi KYC terlebih dahulu."
- **[Data sensitif tersamarkan]**: Ringkasan di layar status -> "Nomor identitas: 3174********0001"
- **[Loading data]**: Skeleton `#E2E8F0` pada kartu status -> "Memuat status verifikasi..."
- **[Loading muat ulang]**: Tombol Muat Ulang Status disabled + spinner -> "Memperbarui..."