# PB-25: Keamanan Akun, Privasi, dan Audit Aktivitas — Wireframe ASCII (Rute: /aktivitas)

## Mobile (390px)

```
┌──────────────────────────────────────┐
│ [≡ 48px]  orca WEALTHTECH  [B2B2C]   │
├──────────────────────────────────────┤
│ Aktivitas Akun                       │
│ Riwayat aktivitas penting akun Anda  │
│ ┌──────────────┬───────────────────┐ │
│ │ Aktivitas Saya│ Audit Sistem 🔒  │ │
│ │    [48px]    │      [48px]       │ │
│ └──────────────┴───────────────────┘ │
│ ⓘ Kata sandi, token, dan data       │
│   rahasia tidak pernah ditampilkan.  │
├──────────────────────────────────────┤
│ Jenis Aktivitas                      │
│ ┌──────────────────────────────────┐ │
│ │ Semua jenis              [v][48px]│ │
│ └──────────────────────────────────┘ │
│ Periode                              │
│ ┌──────────────────────────────────┐ │
│ │ 30 hari terakhir         [v][48px]│ │
│ └──────────────────────────────────┘ │
├──────────────────────────────────────┤
│ ┌──────────────────────────────────┐ │
│ │ ✓ Persetujuan diberikan [Berhasil]│ │
│ │ 27 Nov 2026, 08.15 WIB           │ │
│ │ Objek: Program Investasi         │ │
│ │ Perubahan: Belum → Disetujui     │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ ✓ Instruksi diubah     [Berhasil]│ │
│ │ 26 Nov 2026, 19.40 WIB           │ │
│ │ Objek: Instruksi Berkala         │ │
│ │ Perubahan: Nilai kontribusi ••••• │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ ✕ Akses ditolak         [Ditolak]│ │
│ │ 25 Nov 2026, 10.02 WIB           │ │
│ │ Objek: Data di luar kewenangan   │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │      Muat Lebih Banyak    [48px] │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

## Desktop (1200px)

```
┌────────────┬─────────────────────────────────────────────────────────────┐
│ orca       │ Aktivitas Akun                           [Sarah W. ▾][48px] │
│ WEALTHTECH │ Riwayat aktivitas penting sesuai hak akses Anda             │
│ [B2B2C]    │─────────────────────────────────────────────────────────────│
│            │ ┌────────────────┬──────────────────┐                       │
│ [Dashboard]│ │ Aktivitas Saya │ Audit Sistem 🔒  │                       │
│   [48px]   │ │     [48px]     │      [48px]      │                       │
│ [Peserta]  │ └────────────────┴──────────────────┘                       │
│   [48px]   │ ⓘ Kata sandi, token, dan data rahasia tidak pernah          │
│ [Aktivitas]◀│   ditampilkan. Catatan bersifat hanya-baca.                 │
│   [48px]   │                                                             │
│ [Pengaturan│ Jenis: [Semua jenis v][48px]  Periode: [30 hari terakhir v] │
│  Akun]     │                                                  [48px]     │
│   [48px]   │ ┌─────────────────────────────────────────────────────────┐ │
│            │ │ Waktu             Jenis Aktivitas   Objek        Hasil  │ │
│ [Keluar    │ │─────────────────────────────────────────────────────────│ │
│  Akun]     │ │ 27 Nov, 08.15 WIB Persetujuan       Program      [Berhasil]│ │
│   [48px]   │ │                   diberikan         Investasi           │ │
│            │ │ 26 Nov, 19.40 WIB Instruksi diubah  Instruksi    [Berhasil]│ │
│            │ │                                     Berkala             │ │
        │            │ │ 25 Nov, 10.02 WIB Akses ditolak     Data di luar [Ditolak]│ │
│            │ │                                     kewenangan          │ │
│            │ │ 24 Nov, 09.30 WIB Konfigurasi       Organisasi   [Berhasil]│ │
│            │ │                   perusahaan diubah                     │ │
│            │ └─────────────────────────────────────────────────────────┘ │
│            │ Menampilkan 4 dari [n] catatan   [← Sebelumnya][Berikutnya →]│
│            │                                           [48px]    [48px]  │
└────────────┴─────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

- `[Default]`: Halaman Aktivitas Akun -> "Lihat riwayat aktivitas penting sesuai hak akses Anda. Kata sandi, token, dan data rahasia tidak pernah ditampilkan."
- `[Focus/Active]`: Tab, filter jenis, dan filter periode -> "Border tosca 2px dengan focus ring lembut."
- `[Loading]`: Daftar catatan -> "Memuat catatan aktivitas..." (skeleton shimmer)
- `[Empty]`: Daftar catatan -> "Belum ada aktivitas pada periode ini. Pilih periode lain untuk melihat catatan."
- `[Sukses Muat]`: Daftar catatan -> "Menampilkan catatan aktivitas yang sesuai hak akses Anda."
- `[AF-01]`: Halaman penuh -> "Sesi Anda telah berakhir. Silakan masuk kembali." + tombol "Masuk ke Akun"
- `[AF-02]`: Halaman penuh -> "Anda tidak memiliki izin untuk membuka halaman ini. Percobaan akses ini telah dicatat."
- `[AF-03]`: Banner hasil tindakan -> "Perubahan tidak valid dan tidak disimpan. Periksa kembali data Anda lalu coba lagi."
- `[AF-04]`: Banner hasil tindakan -> "Perubahan belum dapat disimpan karena pencatatan aktivitas belum tersedia. Silakan coba lagi." + tombol "Coba Lagi"
- `[AF-05]`: Banner di atas daftar -> "Sebagian catatan tidak ditampilkan karena di luar kewenangan Anda."
- `[AF-06]`: Kolom ringkasan perubahan -> "Sebagian data sensitif disamarkan demi keamanan."