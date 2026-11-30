# PB-23: Orca Pod Dashboard — Wireframe ASCII (Rute: /orca-pod)

## Mobile (390px)

```text
┌──────────────────────────────────────┐
│ [≡ 48px]  orca WEALTHTECH  [B2B2C]   │
├──────────────────────────────────────┤
│ Orca Pod                             │
│ Insight Agregat Program              │
│ PT Contoh Sejahtera        [Aktif]   │
│ ⓘ Data bersifat agregat. Identitas,  │
│   saldo, dan transaksi individu      │
│   tidak ditampilkan.                 │
├──────────────────────────────────────┤
│ Periode Laporan                      │
│ ┌──────────────────────────────────┐ │
│ │ November 2026            [v][48px]│ │
│ └──────────────────────────────────┘ │
│ Diperbarui: 27 Nov 2026, 08.00 WIB   │
│ [● Data Terkini]                     │
├──────────────────────────────────────┤
│ ┌──────────────────────────────────┐ │
│ │ Peserta Program Aktif            │ │
│ │ [n] orang                        │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ Tingkat Partisipasi              │ │
│ │ [n] %                            │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ Instruksi Berkala Aktif (agregat)│ │
│ │ [n] instruksi                    │ │
│ └──────────────────────────────────┘ │
├──────────────────────────────────────┤
│ Partisipasi per Kelompok             │
│ Filter: [Semua Kelompok  v][48px]    │
│ ┌──────────────────────────────────┐ │
│ │ Kelompok A      ▓▓▓▓▓▓░░  [n]%   │ │
│ │ Kelompok B      ▓▓▓▓░░░░  [n]%   │ │
│ │ Kelompok Lainnya ▓▓░░░░░░ [n]%   │ │
│ │ 🔒 Beberapa kelompok digabung    │ │
│ │    demi menjaga privasi.         │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │       Muat Ulang Data     [48px] │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

## Desktop (1200px)

```text
┌────────────┬─────────────────────────────────────────────────────────────┐
│ orca       │ Orca Pod                                  [Sarah W. ▾][48px]│
│ WEALTHTECH │ Insight Agregat Program · PT Contoh Sejahtera [Aktif]       │
│ [B2B2C]    │─────────────────────────────────────────────────────────────│
│            │ ⓘ Data bersifat agregat. Identitas, saldo, portofolio, dan  │
│ [Dashboard]│   transaksi individu tidak ditampilkan.                     │
│   [48px]   │                                                             │
│ [Peserta]  │ Periode: [November 2026 v][48px]  Filter: [Semua Kelompok v]│
│   [48px]   │                                                  [48px]     │
│ [Orca Pod]◀│ Diperbarui: 27 Nov 2026, 08.00 WIB   [● Data Terkini]       │
│   [48px]   │                                                             │
│ [Pengaturan│ ┌─────────────────┬─────────────────┬─────────────────────┐ │
│  Akun]     │ │ Peserta Aktif   │ Tingkat         │ Instruksi Berkala   │ │
│   [48px]   │ │ [n] orang       │ Partisipasi     │ Aktif (agregat)     │ │
│            │ │                 │ [n] %           │ [n] instruksi       │ │
│ [Keluar    │ └─────────────────┴─────────────────┴─────────────────────┘ │
│  Akun]     │ ┌─────────────────────────────────────────────────────────┐ │
│   [48px]   │ │ Partisipasi per Kelompok                                │ │
│            │ │ Kelompok A        ▓▓▓▓▓▓▓▓▓░░░░░   [n]%                 │ │
│            │ │ Kelompok B        ▓▓▓▓▓▓░░░░░░░░   [n]%                 │ │
│            │ │ Kelompok Lainnya  ▓▓▓▓░░░░░░░░░░   [n]%  🔒 Digabung    │ │
│            │ │ 🔒 Kelompok kecil disembunyikan atau digabung demi      │ │
│            │ │    menjaga privasi karyawan.                            │ │
│            │ └─────────────────────────────────────────────────────────┘ │
└────────────┴─────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

- `[Default]`: Dashboard Orca Pod -> "Lihat ringkasan partisipasi dan indikator program tanpa mengakses data pribadi karyawan."
- `[Focus/Active]`: Filter periode & kelompok -> "Border tosca 2px dengan focus ring lembut."
- `[Loading]`: Kartu metrik & grafik -> "Memuat data agregat program..." (skeleton shimmer)
- `[Empty]`: Area metrik -> "Belum ada data program pada periode ini. Pilih periode lain untuk melihat ringkasan."
- `[Sukses Muat]`: Banner waktu pembaruan -> "Diperbarui: 27 Nov 2026, 08.00 WIB. Data Terkini."
- `[A1]`: Halaman penuh -> "Sesi Anda telah berakhir. Silakan masuk kembali." + tombol "Masuk ke Akun"
- `[A2]`: Halaman penuh -> "Anda tidak memiliki kewenangan atas organisasi ini, sehingga Orca Pod tidak dapat dibuka."
- `[A3]`: Baris kelompok kecil -> "Kelompok ini disembunyikan atau digabung demi menjaga privasi karyawan."
- `[A4]`: Banner di atas filter -> "Kombinasi filter ini dapat mengungkap data individu. Silakan ubah pilihan filter Anda."
- `[A5]`: Kartu metrik -> "Data belum tersedia saat ini. Silakan coba lagi nanti." + tombol "Coba Lagi"
- `[A6]`: Lencana waktu pembaruan -> "Data belum diperbarui. Pembaruan terakhir: 25 Nov 2026, 08.00 WIB."
- `[A7]`: Modal peringatan -> "Akses ditolak. Orca Pod hanya menampilkan data agregat, bukan identitas, saldo, atau transaksi individu."
- `[A8]`: Banner error -> "Metrik gagal dimuat. Silakan coba lagi." + tombol "Coba Lagi"