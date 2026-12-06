# PB-32: Pemrosesan Siklus Investasi Payroll — Wireframe ASCII (Rute: /payroll/siklus)

## Mobile (390px)

A. Karyawan — kontribusi terkonfirmasi & riwayat

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Dashboard]  [48px]                    │
│ Kontribusi Payroll Saya                  │
│ (i) SANDBOX — data payroll simulasi      │
│                                          │
│ ┌──────────────────────────────────────┐ │
│ │ Periode  Des 2026        [▼] [48px]  │ │
│ └──────────────────────────────────────┘ │
│ [✓ Terkonfirmasi]                        │
│ ┌──────────────────────────────────────┐ │
│ │ Periode     Des 2026                 │ │
│ │ Instruksi   Rp 500.000               │ │
│ │ Hasil       Rp 500.000               │ │
│ │ Referensi   PAY-20261201-0087        │ │
│ │ Diproses    03 Des 2026, 09:12       │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Tahapan Siklus                       │ │
│ │ (✓) Instruksi aktif                  │ │
│ │ (✓) Data payroll dicocokkan          │ │
│ │ (✓) Pemotongan simulasi              │ │
│ │ (✓) Kontribusi terkonfirmasi         │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Terkonfirmasi hanya berarti potongan     │
│ simulasi berhasil, bukan dana diterima   │
│ mitra atau investasi berhasil.           │
│                                          │
│ Riwayat Periode                          │
│ ┌──────────────────────────────────────┐ │
│ │ Nov 2026  [✓ Terkonfirmasi]  [48px]  │ │
│ │ Okt 2026  [✕ Gagal]          [48px]  │ │
│ │ Sep 2026  [✓ Terkonfirmasi]  [48px]  │ │
│ └──────────────────────────────────────┘ │
└──────────────────────────────────────────┘
```

B. Karyawan — kontribusi gagal (nominal tidak sesuai)

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Dashboard]  [48px]                    │
│ Kontribusi Payroll Saya                  │
│ (i) SANDBOX — data payroll simulasi      │
│                                          │
│ ┌──────────────────────────────────────┐ │
│ │ Periode  Okt 2026        [▼] [48px]  │ │
│ └──────────────────────────────────────┘ │
│ [✕ Gagal — Nominal Tidak Sesuai]         │
│ ┌──────────────────────────────────────┐ │
│ │ Periode     Okt 2026                 │ │
│ │ Instruksi   Rp 500.000               │ │
│ │ Diterima    Rp 450.000               │ │
│ │ Selisih     Rp 50.000                │ │
│ │ Referensi   PAY-20261001-0087        │ │
│ │ Diproses    03 Okt 2026, 09:10       │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Tahapan Siklus                       │ │
│ │ (✓) Instruksi aktif                  │ │
│ │ (✕) Data payroll dicocokkan          │ │
│ │ ( ) Pemotongan simulasi              │ │
│ │ ( ) Kontribusi terkonfirmasi         │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Kontribusi ini tidak dianggap berhasil.  │
│ Admin perusahaan akan memeriksanya.      │
│ [  Kembali ke Riwayat  [48px]          ] │
└──────────────────────────────────────────┘
```

## Desktop (1200px)

A. Admin perusahaan — daftar kontribusi peserta

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Siklus Payroll Simulasi                           [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ (i) SANDBOX — data payroll simulasi, bukan potongan gaji nyata.   │
│ Peserta                  [48px]│                                                                   │
│ ▶ Siklus Payroll         [48px]│ [Periode: Des 2026 ▼ 48px]  [Cari peserta... 48px]                │
│ Notifikasi               [48px]│                                                                   │
│ Pengaturan Akun          [48px]│ ┌───────────────────────────────────────────────────────────────┐ │
│                                │ │ Terkonfirmasi 238    Menunggu 5    Gagal / Perlu Periksa 7    │ │
│ Keluar Akun              [48px]│ └───────────────────────────────────────────────────────────────┘ │
│                                │ ┌───────────────────────────────────────────────────────────────┐ │
│                                │ │ Peserta          Instruksi   Hasil       Status               │ │
│                                │ │ Budi Santoso     Rp 500.000  Rp 500.000  [✓ Terkonfirmasi]    │ │
│                                │ │ Dewi Lestari     Rp 750.000  Rp 750.000  [✓ Terkonfirmasi]    │ │
│                                │ │ Agus Salim       Rp 500.000  Rp 450.000  [✕ Perlu Periksa]    │ │
│                                │ │ Maya Putri       Rp 300.000  —           [◔ Menunggu]         │ │
│                                │ │ Rudi Hartono     Rp 400.000  —           [✕ Gagal]            │ │
│                                │ │ Setiap baris [48px] — klik untuk lihat detail                 │ │
│                                │ │ Menampilkan 5 dari 250 peserta        [‹ 48px] [› 48px]       │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
│                                │ Terkonfirmasi hanya berarti potongan simulasi berhasil.           │
│                                │ Anda hanya melihat peserta dalam cakupan perusahaan Anda.         │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

B. Admin perusahaan — detail & validasi peserta

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Siklus Payroll › Agus Salim                       [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ (i) SANDBOX — data payroll simulasi, bukan potongan gaji nyata.   │
│ Peserta                  [48px]│                                                                   │
│ ▶ Siklus Payroll         [48px]│ ┌────────────────────────────┐ ┌────────────────────────────────┐ │
│ Notifikasi               [48px]│ │ Validasi Data              │ │ Detail Kontribusi              │ │
│ Pengaturan Akun          [48px]│ │ (✓) Peserta cocok          │ │ [✕ Perlu Pemeriksaan]          │ │
│                                │ │ (✓) Perusahaan cocok       │ │ Periode     Des 2026           │ │
│ Keluar Akun              [48px]│ │ (✓) Periode cocok          │ │ Instruksi   Rp 500.000         │ │
│                                │ │ (✓) Instruksi aktif        │ │ Diterima    Rp 450.000         │ │
│                                │ │ (✕) Nominal sesuai         │ │ Selisih     Rp 50.000          │ │
│                                │ │                            │ │ Referensi   PAY-20261201-0112  │ │
│                                │ │                            │ │ [Kembali ke Daftar 48px]       │ │
│                                │ └────────────────────────────┘ └────────────────────────────────┘ │
│                                │ ┌───────────────────────────────────────────────────────────────┐ │
│                                │ │ Kontribusi tidak dianggap berhasil dan tidak diteruskan       │ │
│                                │ │ ke penyelesaian dana.                                         │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

* `[Default]`: Kartu periode berjalan -> "Kontribusi payroll periode ini sedang diproses. Status diperbarui setelah hasil simulasi diterima."
* `[Focus]`: Filter periode & kolom pencarian peserta -> "Cari peserta..." (border tosca 2px, ring lembut)
* `[Loading-Data]`: Kartu kontribusi & tabel peserta -> "Memuat data kontribusi..." (skeleton shimmer)
* `[Loading-Proses]`: Badge status siklus -> "Memproses siklus payroll simulasi..."
* `[Simulasi]`: Banner atas halaman -> "Mode sandbox: data payroll simulasi, bukan pemotongan gaji nyata."
* `[Empty]`: Halaman karyawan tanpa kontribusi -> "Belum ada kontribusi payroll. Kontribusi muncul setelah jadwal payroll tercapai dan instruksi Anda aktif."
* `[A Tanpa Instruksi]`: Banner info -> "Tidak ada instruksi aktif yang memenuhi syarat untuk periode ini, sehingga tidak ada kontribusi yang diproses."
* `[B Peserta Tidak Cocok]`: Banner error & validasi data -> "Data peserta tidak cocok dengan keanggotaan perusahaan. Kontribusi tidak dianggap berhasil dan perlu diperiksa."
* `[C Periode Tidak Cocok]`: Banner error & validasi data -> "Periode data payroll tidak cocok dengan periode siklus. Kontribusi belum dikonfirmasi."
* `[D Nominal Tidak Sesuai]`: Banner error & kartu detail -> "Nominal tidak sesuai instruksi (selisih Rp 50.000). Kontribusi ditandai perlu pemeriksaan, bukan berhasil."
* `[E Potongan Gagal]`: Banner error -> "Pemotongan simulasi gagal. Alasan dari sandbox: [kode/alasan, jika tersedia]. Kontribusi tidak diteruskan."
* `[F Sandbox Tertunda]`: Banner peringatan -> "Menunggu Konfirmasi. Sandbox belum merespons; kontribusi belum dianggap berhasil." (CTA "Muat Ulang")
* `[G Periode Ganda]`: Banner info -> "Kontribusi periode ini sudah tercatat dan tidak diproses ulang."
* `[H Instruksi Nonaktif]`: Banner info -> "Instruksi dinonaktifkan atau dibatalkan sebelum pemrosesan, jadi tidak ada kontribusi untuk periode ini."
* `[Success]`: Badge hijau & tahapan siklus -> "Terkonfirmasi. Potongan simulasi berhasil; ini belum berarti dana diterima mitra atau investasi berhasil."
* `[Hak-Akses-Karyawan]`: Halaman karyawan -> "Anda hanya dapat melihat kontribusi milik Anda sendiri."
* `[Hak-Akses-Admin]`: Daftar peserta admin -> "Anda hanya dapat melihat peserta dalam cakupan perusahaan dan kewenangan Anda."