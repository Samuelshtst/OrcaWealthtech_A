# PB-33: Penyaluran dan Penyelesaian Dana Payroll — Wireframe ASCII (Rute: /payroll/penyelesaian-dana)

## Mobile (390px)

A. Karyawan — dana diterima & riwayat

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Dashboard]  [48px]                    │
│ Penyelesaian Dana Payroll                │
│ (i) SANDBOX — bukan bukti transfer riil  │
│                                          │
│ ┌──────────────────────────────────────┐ │
│ │ Periode  Des 2026        [▼] [48px]  │ │
│ └──────────────────────────────────────┘ │
│ [✓ Dana Diterima]                        │
│ ┌──────────────────────────────────────┐ │
│ │ Periode     Des 2026                 │ │
│ │ Nominal     Rp 500.000               │ │
│ │ Referensi   STL-20261201-0087        │ │
│ │ Ref. Mitra  EXT-88213                │ │
│ │ Diperbarui  03 Des 2026, 10:05       │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Tahapan Penyelesaian                 │ │
│ │ (✓) Kontribusi terkonfirmasi         │ │
│ │ (✓) Penyaluran dikirim               │ │
│ │ (✓) Diproses mitra                   │ │
│ │ (✓) Dana diterima                    │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Dana disalurkan melalui mitra. Orca      │
│ tidak menampung dana.                    │
│ Dana diterima diteruskan ke pemrosesan   │
│ investasi.                               │
│                                          │
│ Riwayat Periode                          │
│ ┌──────────────────────────────────────┐ │
│ │ Nov 2026  [✓ Dana Diterima]  [48px]  │ │
│ │ Okt 2026  [! Perlu Periksa]  [48px]  │ │
│ └──────────────────────────────────────┘ │
└──────────────────────────────────────────┘
```

B. Karyawan — diproses mitra (belum diterima)

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Dashboard]  [48px]                    │
│ Penyelesaian Dana Payroll                │
│ (i) SANDBOX — bukan bukti transfer riil  │
│                                          │
│ ┌──────────────────────────────────────┐ │
│ │ Periode  Des 2026        [▼] [48px]  │ │
│ └──────────────────────────────────────┘ │
│ [● Diproses Mitra]                       │
│ ┌──────────────────────────────────────┐ │
│ │ Periode     Des 2026                 │ │
│ │ Nominal     Rp 500.000               │ │
│ │ Referensi   STL-20261201-0087        │ │
│ │ Ref. Mitra  —                        │ │
│ │ Diperbarui  03 Des 2026, 09:40       │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Tahapan Penyelesaian                 │ │
│ │ (✓) Kontribusi terkonfirmasi         │ │
│ │ (✓) Penyaluran dikirim               │ │
│ │ (●) Diproses mitra                   │ │
│ │ ( ) Dana diterima                    │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Dana belum dianggap diterima sampai      │
│ mitra mengonfirmasi penerimaan.          │
│ [  Periksa Status  [48px]              ] │
└──────────────────────────────────────────┘
```

## Desktop (1200px)

A. Admin perusahaan — daftar penyelesaian dana

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Penyelesaian Dana Payroll                         [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ (i) SANDBOX — status simulasi, bukan bukti transfer dana riil.    │
│ Peserta                  [48px]│                                                                   │
│ Siklus Payroll           [48px]│ [Periode: Des 2026 ▼ 48px]  [Status: Semua ▼ 48px]                │
│ ▶ Penyelesaian Dana      [48px]│                                                                   │
│ Notifikasi               [48px]│ ┌───────────────────────────────────────────────────────────────┐ │
│ Pengaturan Akun          [48px]│ │ Diterima 231    Diproses 8    Perlu Periksa 3    Gagal 2      │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
│ Keluar Akun              [48px]│ ┌───────────────────────────────────────────────────────────────┐ │
│                                │ │ Peserta          Nominal     Diperbarui   Status              │ │
│                                │ │ Budi Santoso     Rp 500.000  03 Des 10:05 [✓ Dana Diterima]   │ │
│                                │ │ Dewi Lestari     Rp 750.000  03 Des 10:05 [✓ Dana Diterima]   │ │
│                                │ │ Maya Putri       Rp 300.000  03 Des 09:40 [● Diproses]        │ │
│                                │ │ Rudi Hartono     Rp 400.000  03 Des 09:42 [✕ Gagal]           │ │
│                                │ │ Sinta Dewi       Rp 600.000  03 Des 10:01 [! Perlu Periksa]   │ │
│                                │ │ Setiap baris [48px] — klik untuk lihat detail                 │ │
│                                │ │ Menampilkan 5 dari 242 penyaluran    [‹ 48px] [› 48px]        │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
│                                │ Hanya dana berstatus diterima yang diteruskan                     │
│                                │ ke pemrosesan investasi. Orca tidak menampung dana.               │
│                                │ Anda hanya melihat data dalam cakupan perusahaan Anda.            │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

B. Admin perusahaan — detail & validasi konfirmasi

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Penyelesaian Dana › Sinta Dewi                    [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ (i) SANDBOX — status simulasi, bukan bukti transfer dana riil.    │
│ Peserta                  [48px]│                                                                   │
│ Siklus Payroll           [48px]│ ┌────────────────────────────┐ ┌────────────────────────────────┐ │
│ ▶ Penyelesaian Dana      [48px]│ │ Validasi Konfirmasi        │ │ Detail Penyelesaian            │ │
│ Notifikasi               [48px]│ │ (✓) Kontribusi valid       │ │ [! Perlu Pemeriksaan]          │ │
│ Pengaturan Akun          [48px]│ │ (✓) Referensi cocok        │ │ Periode     Des 2026           │ │
│                                │ │ (✕) Nominal cocok          │ │ Nominal     Rp 600.000         │ │
│ Keluar Akun              [48px]│ │ (✓) Mata uang cocok        │ │ Diterima    Rp 590.000         │ │
│                                │ │                            │ │ Referensi   STL-20261201-0144  │ │
│                                │ │                            │ │ Diperbarui  03 Des 2026, 10:01 │ │
│                                │ │                            │ │ [Kembali ke Daftar 48px]       │ │
│                                │ └────────────────────────────┘ └────────────────────────────────┘ │
│                                │ ┌───────────────────────────────────────────────────────────────┐ │
│                                │ │ Penyelesaian ditahan untuk pemeriksaan dan tidak diteruskan   │ │
│                                │ │ sebagai dana selesai.                                         │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

* `[Default]`: Kartu status penyelesaian -> "Penyelesaian dana payroll periode ini sedang diproses. Status diperbarui setelah mitra mengonfirmasi."
* `[Focus]`: Filter periode/status & tombol Periksa Status -> "Periksa Status" (border tosca 2px, ring lembut)
* `[Loading-Data]`: Kartu status & tabel penyelesaian -> "Memuat status penyelesaian dana..." (skeleton shimmer)
* `[Loading-Cek]`: Tombol Periksa Status -> "Memeriksa..." (spinner, disabled)
* `[Simulasi]`: Banner atas halaman -> "Mode sandbox: status penyaluran simulasi, bukan bukti transfer dana riil."
* `[Empty]`: Halaman tanpa penyelesaian -> "Belum ada penyelesaian dana. Penyaluran dimulai setelah kontribusi payroll terkonfirmasi."
* `[A Kontribusi Belum Terkonfirmasi]`: Banner peringatan -> "Kontribusi payroll belum terkonfirmasi, sehingga penyaluran dana belum dapat dimulai."
* `[B Referensi Tidak Ditemukan]`: Banner error & validasi konfirmasi -> "Konfirmasi dari mitra tidak cocok dengan catatan penyaluran. Penyelesaian ditahan untuk pemeriksaan."
* `[C Nominal/Mata Uang Tidak Cocok]`: Banner error & kartu detail -> "Nominal atau mata uang konfirmasi berbeda dari penyaluran (diterima Rp 590.000). Penyelesaian ditahan dan belum dianggap selesai."
* `[D Penyaluran Tertunda]`: Badge & tahapan -> "Diproses Mitra. Dana belum dianggap diterima. Pembaruan terakhir 03 Des 2026, 09:40." (CTA "Periksa Status")
* `[E Penyaluran Gagal]`: Banner error -> "Penyaluran gagal. Alasan dari mitra: kode SBX-310. Dana tidak diteruskan ke pemrosesan investasi."
* `[F Konfirmasi Ganda]`: Banner info -> "Konfirmasi dari mitra ini sudah diterima dan hanya dihitung satu kali."
* `[G Mitra Timeout]`: Banner peringatan -> "Menunggu Pemeriksaan. Mitra belum merespons; status belum final dan dana belum dianggap diterima." (CTA "Periksa Status")
* `[Success]`: Badge hijau & tahapan -> "Dana Diterima. Penyelesaian ini dapat diteruskan ke pemrosesan investasi."
* `[Hak-Akses-Karyawan]`: Halaman karyawan -> "Anda hanya dapat melihat penyelesaian dana milik Anda sendiri."
* `[Hak-Akses-Admin]`: Daftar admin perusahaan -> "Anda hanya dapat melihat penyelesaian dana dalam cakupan perusahaan Anda."