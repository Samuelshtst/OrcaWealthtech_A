# PB-34: Penjualan Kembali dan Pencairan Investasi — Wireframe ASCII (Rute: /portofolio/penjualan-kembali)

## Mobile (390px)

A. Ajukan penjualan kembali

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Portofolio]  [48px]                   │
│ Penjualan Kembali                        │
│ (i) SIMULASI — respons mitra bukan riil  │
│                                          │
│ (●) Ajukan  ( ) Refleksi  ( ) Konfirmasi │
│                                          │
│ ┌──────────────────────────────────────┐ │
│ │ Posisi Unit RDPU                     │ │
│ │ Unit tersedia   1.482,2800           │ │
│ │ Nilai indikatif Rp 1.500.000         │ │
│ │ Diperbarui      03 Des 2026, 14:20   │ │
│ │ Ketentuan       Min. 10 unit         │ │
│ │                 Cut-off 13.00        │ │
│ └──────────────────────────────────────┘ │
│ [ Jumlah Unit ▣ ][ Nominal ] [48px]      │
│ Jumlah Unit *                            │
│ ┌──────────────────────────────────────┐ │
│ │ Contoh: 100,0000                     │ │
│ └──────────────────────────────────────┘ │
│ Tersedia 1.482,2800 unit. Min. 10 unit.  │
│ ┌──────────────────────────────────────┐ │
│ │ Rekening Tujuan Pencairan            │ │
│ │ Bank Syariah Indonesia               │ │
│ │ •••• •••• 7890 · a.n. Budi Santoso   │ │
│ │ [✓ Aktif · Terverifikasi]            │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Pencairan mengikuti mitra. Orca tidak    │
│ menampung dana atau menjamin nilai/waktu.│
│ [  Lanjutkan  [48px]                   ] │
└──────────────────────────────────────────┘
```

B. Orca Sonar — refleksi (ada jawaban Tidak)

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Portofolio]  [48px]                   │
│ Penjualan Kembali                        │
│ (i) SIMULASI — respons mitra bukan riil  │
│                                          │
│ (✓) Ajukan  (●) Refleksi  ( ) Konfirmasi │
│                                          │
│ Orca Sonar — Refleksi Sebelum Menjual    │
│ ┌──────────────────────────────────────┐ │
│ │ 1. Apakah keputusan menjual ini      │ │
│ │    sudah sesuai dengan tujuan        │ │
│ │    investasi Anda?                   │ │
│ │    [ Iya ● ][ Tidak ]        [48px]  │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ 2. Apakah Anda sudah                 │ │
│ │    mempertimbangkan kondisi investasi│ │
│ │    sebelum memutuskan untuk menjual? │ │
│ │    [ Iya ● ][ Tidak ]        [48px]  │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ 3. Apakah keputusan menjual ini      │ │
│ │    sudah dipertimbangkan dan bukan   │ │
│ │    semata-mata karena panik atau     │ │
│ │    takut mengalami kerugian?         │ │
│ │    [ Iya ][ Tidak ● ]        [48px]  │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ (i) Pengingat Orca Sonar             │ │
│ │ Pertimbangkan kembali keputusan Anda.│ │
│ │ Anda tetap dapat melanjutkan.        │ │
│ └──────────────────────────────────────┘ │
│ [  Lanjutkan  [48px]                   ] │
└──────────────────────────────────────────┘
```

C. Ringkasan final & konfirmasi

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Portofolio]  [48px]                   │
│ Penjualan Kembali                        │
│ (i) SIMULASI — respons mitra bukan riil  │
│                                          │
│ (✓) Ajukan  (✓) Refleksi  (●) Konfirmasi │
│                                          │
│ ┌──────────────────────────────────────┐ │
│ │ Ringkasan Final                      │ │
│ │ Produk          RDPU Pasar Uang      │ │
│ │ Jumlah          100,0000 unit        │ │
│ │ Nilai indikatif Rp 101.195           │ │
│ │ Biaya           Sesuai mitra         │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Rekening Tujuan (terikat)            │ │
│ │ Bank Syariah Indonesia               │ │
│ │ •••• •••• 7890 · a.n. Budi Santoso   │ │
│ │ Tidak berubah otomatis jika rekening │ │
│ │ utama diganti.                       │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Penyelesaian mengikuti mitra. Orca tidak │
│ menjamin nilai atau waktu pencairan.     │
│ [  Konfirmasi Penjualan  [48px]        ] │
│ [  Kembali  [48px]                     ] │
└──────────────────────────────────────────┘
```

D. Status penjualan kembali

```
┌──────────────────────────────────────────┐
│ ≋ orca WEALTHTECH  [B2B2C]   [☰ 48px]    │
│                                          │
│ [← Portofolio]  [48px]                   │
│ Status Penjualan Kembali                 │
│ (i) SIMULASI — respons mitra bukan riil  │
│                                          │
│ [● Diproses Mitra]                       │
│ ┌──────────────────────────────────────┐ │
│ │ ID Permintaan   RDM-20261205-0031    │ │
│ │ Jumlah          100,0000 unit        │ │
│ │ Ref. Mitra      —                    │ │
│ │ Diperbarui      05 Des 2026, 14:35   │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Rekening Tujuan (terikat)            │ │
│ │ Bank Syariah Indonesia •••• 7890     │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ Tahapan Penjualan Kembali            │ │
│ │ (✓) Diajukan                         │ │
│ │ (✓) Diteruskan ke mitra              │ │
│ │ (●) Diproses mitra                   │ │
│ │ ( ) Pencairan dikonfirmasi           │ │
│ └──────────────────────────────────────┘ │
│                                          │
│ Dana belum dianggap diterima sampai      │
│ mitra mengonfirmasi pencairan.           │
│ [  Periksa Status  [48px]              ] │
└──────────────────────────────────────────┘
```

## Desktop (1200px)

A. Ajukan penjualan kembali

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Penjualan Kembali                                 [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ (i) MODE SIMULASI — respons mitra bukan transaksi riil.           │
│ Portofolio               [48px]│                                                                   │
│ ▶ Penjualan Kembali      [48px]│ (●) Ajukan  ( ) Refleksi  ( ) Konfirmasi                          │
│ Riwayat                  [48px]│                                                                   │
│ Notifikasi               [48px]│ ┌──────────────────────────────┐ ┌──────────────────────────────┐ │
│ Pengaturan Akun          [48px]│ │ Posisi Unit RDPU             │ │ Rekening Tujuan Pencairan    │ │
│                                │ │ Unit tersedia 1.482,2800     │ │ Bank Syariah Indonesia       │ │
│ Keluar Akun              [48px]│ │ Nilai indikatif Rp 1.500.000 │ │ •••• •••• 7890               │ │
│                                │ │ Diperbarui 03 Des 2026, 14:20│ │ a.n. Budi Santoso            │ │
│                                │ │ Min. 10 unit · cut-off 13.00 │ │ [✓ Aktif · Terverifikasi]    │ │
│                                │ │                              │ │                              │ │
│                                │ │ [ Jumlah Unit ▣ ][ Nominal ] │ │ Pencairan mengikuti mitra.   │ │
│                                │ │ Jumlah Unit *          [48px]│ │ Orca tidak menampung dana    │ │
│                                │ │ [ Contoh: 100,0000          ]│ │ atau menjamin nilai/waktu.   │ │
│                                │ │ Tersedia 1.482,2800 unit.    │ │                              │ │
│                                │ │                              │ │ [Lanjutkan 48px]             │ │
│                                │ └──────────────────────────────┘ └──────────────────────────────┘ │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

B. Status penjualan kembali

```
┌────────────────────────────────┬───────────────────────────────────────────────────────────────────┐
│ ≋ orca WEALTHTECH [B2B2C]      │ Penjualan Kembali › RDM-20261205-0031             [Profil ▾ 48px] │
│                                │                                                                   │
│ Dashboard                [48px]│ (i) MODE SIMULASI — respons mitra bukan transaksi riil.           │
│ Portofolio               [48px]│                                                                   │
│ ▶ Penjualan Kembali      [48px]│ ┌────────────────────────────┐ ┌────────────────────────────────┐ │
│ Riwayat                  [48px]│ │ Tahapan Penjualan Kembali  │ │ Detail Permintaan              │ │
│ Notifikasi               [48px]│ │ (✓) Diajukan               │ │ [● Diproses Mitra]             │ │
│ Pengaturan Akun          [48px]│ │ (✓) Diteruskan ke mitra    │ │ ID Permintaan RDM-20261205-0031│ │
│                                │ │ (●) Diproses mitra         │ │ Jumlah      100,0000 unit      │ │
│ Keluar Akun              [48px]│ │ ( ) Pencairan dikonfirmasi │ │ Ref. Mitra  —                  │ │
│                                │ │                            │ │ Diperbarui  05 Des 2026, 14:35 │ │
│                                │ │                            │ │ Rekening Tujuan                │ │
│                                │ │                            │ │ Bank Syariah Indonesia         │ │
│                                │ │                            │ │ •••• •••• 7890                 │ │
│                                │ │                            │ │ [Periksa Status 48px]          │ │
│                                │ └────────────────────────────┘ └────────────────────────────────┘ │
│                                │ ┌───────────────────────────────────────────────────────────────┐ │
│                                │ │ Dana belum dianggap diterima sampai mitra mengonfirmasi       │ │
│                                │ │ pencairan. Rekening tujuan tidak berubah otomatis.            │ │
│                                │ └───────────────────────────────────────────────────────────────┘ │
└────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

* `[Default]`: Posisi unit & form pengajuan -> "Pilih jumlah unit atau nominal yang ingin dijual kembali. Nilai indikatif mengikuti data mitra."
* `[Focus]`: Kolom jumlah unit/nominal -> "Contoh: 100,0000" (border tosca 2px, ring lembut)
* `[Loading-Data]`: Kartu posisi unit -> "Memuat posisi unit dari mitra..." (skeleton shimmer)
* `[Loading-Kirim]`: Tombol Konfirmasi Penjualan -> "Mengirim Permintaan..." (spinner, disabled)
* `[Simulasi]`: Banner atas halaman -> "Mode simulasi: respons mitra bukan transaksi penjualan riil."
* `[A Empty Tanpa Unit]`: Halaman pengajuan -> "Belum ada unit yang dapat dijual kembali. Keterangan dari mitra: unit tersedia 0." (CTA "Lihat Portofolio")
* `[B Input Tidak Valid]`: Kolom jumlah unit/nominal -> "Jumlah melebihi unit tersedia atau di bawah batas minimum 10 unit. Perbaiki jumlah Anda."
* `[C Rekening Belum Ada]`: Banner peringatan -> "Anda belum memiliki rekening bank utama terverifikasi. Daftarkan dan verifikasi rekening terlebih dahulu." (CTA "Daftarkan Rekening")
* `[D Rekening Tidak Sesuai]`: Banner error -> "Nama pemilik rekening tidak sesuai identitas Anda, jadi tidak dapat dipakai untuk pencairan. Selesaikan verifikasi rekening."
* `[E Sonar Belum Lengkap]`: Pesan di bawah pertanyaan -> "Jawab ketiga pertanyaan refleksi terlebih dahulu untuk melanjutkan."
* `[F Jawaban Tidak]`: Kartu pengingat Sonar -> "Pertimbangkan kembali keputusan Anda. Anda tetap dapat melanjutkan penjualan setelah membaca pengingat ini."
* `[Unit Tidak Cukup]`: Banner error pengajuan -> "Unit tidak mencukupi atau tidak memenuhi ketentuan, jadi permintaan ditolak."
* `[Sukses-Diajukan]`: Banner status -> "Permintaan penjualan kembali diajukan dan diteruskan ke mitra. Status diperbarui sesuai respons mitra."
* `[G Ditolak/Gagal]`: Banner error status -> "Permintaan ditolak mitra. Alasan: [keterangan dari mitra]. Pencairan belum terjadi dan unit Anda tidak berubah."
* `[H Diproses]`: Badge & tahapan -> "Diproses Mitra. Dana belum dianggap diterima. Pembaruan terakhir 05 Des 2026, 14:35."
* `[I Konfirmasi Tidak Cocok]`: Banner peringatan -> "Konfirmasi mitra tidak cocok dengan permintaan Anda. Transaksi ditahan untuk pemeriksaan dan belum dianggap selesai."
* `[J Rekening Diganti]`: Banner info -> "Rekening utama Anda berubah, tetapi permintaan ini tetap memakai rekening tujuan yang terikat sebelumnya."
* `[K Timeout/Duplikat]`: Banner peringatan -> "Belum terkonfirmasi. Mitra belum merespons; permintaan tidak dikirim ulang dan tidak diproses ganda." (CTA "Periksa Status")
* `[Success-Selesai]`: Badge hijau & kartu detail -> "Pencairan terkonfirmasi mitra. Nilai pencairan Rp 101.195 ke rekening tujuan Anda."