# PB-24: Notifikasi dan pusat pemberitahuan— Wireframe ASCII (Rute: /notifikasi)

## Mobile (390px)

```
┌────────────────────────────────────────┐
│ (Menu)[48px]  orca WEALTHTECH  [B2B2C] │
├────────────────────────────────────────┤
│ Pusat Pemberitahuan                    │
│ Pantau perubahan penting akun Anda.    │
│                                        │
│ ┌──────────────┬─────────────────────┐ │
│ │ Semua [48px] │ Belum Dibaca [48px] │ │
│ └──────────────┴─────────────────────┘ │
│                                        │
│ ┌────────────────────────────────────┐ │
│ │ (Bell) Preferensi Notifikasi       │ │
│ │ Notifikasi non-esensial   [●━] 48px│ │
│ │ Notifikasi penting tetap diterima. │ │
│ └────────────────────────────────────┘ │
│                                        │
│ ┌────────────────────────────────────┐ │
│ │ ● (Bell) Status program diperbarui │ │
│ │   Buka untuk melihat detailnya.    │ │
│ │   2 jam lalu          [Kartu 48px] │ │
│ └────────────────────────────────────┘ │
│ ┌────────────────────────────────────┐ │
│ │ ○ (Clock) Pengajuan sedang ditinjau│ │
│ │   Buka untuk melihat statusnya.    │ │
│ │   Kemarin             [Kartu 48px] │ │
│ └────────────────────────────────────┘ │
│ ┌────────────────────────────────────┐ │
│ │ ○ (Users) Undangan peserta baru    │ │
│ │   Buka untuk melihat detailnya.    │ │
│ │   3 hari lalu         [Kartu 48px] │ │
│ └────────────────────────────────────┘ │
│                                        │
│ Catatan: ● belum dibaca, ○ sudah dibaca│
│ Detail finansial hanya dibuka di dalam │
│ aplikasi setelah Anda masuk.           │
├────────────────────────────────────────┤
│ (Home)  (Bell)●  (User)  (LogOut) [48px]│
└────────────────────────────────────────┘
```

## Desktop (1200px)

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ orca WEALTHTECH [B2B2C]                                         Sarah Wijaya  (User) [48px]   │
├──────────────────────┬───────────────────────────────────────────────────────────────────────┤
│ Sidebar 240px        │ Pusat Pemberitahuan                                                   │
│                      │ Pantau perubahan penting akun dan program sesuai peran Anda.          │
│ (Home)   Dashboard   │                                                                       │
│          [48px]      │ ┌──────────────┬─────────────────────┐                                │
│ (Bell)   Notifikasi  │ │ Semua [48px] │ Belum Dibaca [48px] │                                │
│  ◄ aktif [48px]      │ └──────────────┴─────────────────────┘                                │
│ (User)   Profil Akun │                                                                       │
│          [48px]      │ ┌───────────────────────────────────────────┐ ┌─────────────────────┐ │
│                      │ │ ● (Bell) Status program diperbarui        │ │ (Settings)          │ │
│                      │ │   Buka untuk melihat detailnya.           │ │ Preferensi          │ │
│                      │ │   2 jam lalu              [Baris 48px]    │ │ Notifikasi          │ │
│                      │ ├───────────────────────────────────────────┤ │                     │ │
│                      │ │ ○ (Clock) Pengajuan sedang ditinjau       │ │ Non-esensial  [●━]  │ │
│                      │ │   Buka untuk melihat statusnya.           │ │          [48px]     │ │
│                      │ │   Kemarin                 [Baris 48px]    │ │                     │ │
│                      │ ├───────────────────────────────────────────┤ │ Notifikasi penting  │ │
│                      │ │ ○ (Users) Undangan peserta baru           │ │ tetap diterima.     │ │
│                      │ │   Buka untuk melihat detailnya.           │ │                     │ │
│                      │ │   3 hari lalu             [Baris 48px]    │ │ Detail finansial    │ │
│                      │ └───────────────────────────────────────────┘ │ hanya dibuka di     │ │
│                      │                                               │ dalam aplikasi.     │ │
│ ──────────────────── │                                               └─────────────────────┘ │
│ (LogOut) Keluar Akun │                                                                       │
│          [48px]      │                                                                       │
└──────────────────────┴───────────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

* `[Default]`: Daftar notifikasi milik pengguna login, ● belum dibaca -> "Pantau perubahan penting akun Anda."
* `[Focus/Active]`: Kartu notifikasi, tab filter, toggle preferensi -> border #48CFCB 2px + focus ring (tanpa teks)
* `[Loading]`: Daftar notifikasi -> Skeleton shimmer #E2E8F0 + "Memuat notifikasi..."
* `[Loading Buka Detail]`: Kartu notifikasi terpilih -> "Membuka detail..." (kartu nonaktif, cegah klik ganda)
* `[Empty Semua]`: Area daftar (ikon Bell) -> "Belum ada notifikasi. Pembaruan penting akun dan program Anda akan muncul di sini." + CTA "Kembali ke Dashboard"
* `[Empty Belum Dibaca]`: Area daftar filter Belum Dibaca -> "Semua notifikasi sudah Anda baca."
* `[Status Dibaca]`: Kartu setelah dibuka -> ● berubah ○ sesuai tindakan pengguna (tanpa teks)
* `[Preferensi Berhasil]`: Toast kartu preferensi (hijau) -> "Preferensi tersimpan. Notifikasi penting tetap Anda terima."
* `[Preferensi Gagal]`: Kartu preferensi (merah) -> "Preferensi belum tersimpan. Periksa koneksi Anda, lalu coba lagi." + tombol "Coba Lagi"
* `[A1 Sesi tidak valid]`: Layar penuh, tanpa daftar notifikasi pribadi -> "Sesi Anda telah berakhir. Silakan masuk kembali." + tombol "Masuk ke Akun"
* `[A2 Peristiwa tidak valid]`: Sistem (tanpa tampilan ke pengguna) -> "(Ditolak dan dicatat di log operasional)"
* `[A3 Peristiwa duplikat]`: Sistem; daftar hanya memuat 1 notifikasi per peristiwa -> "(Tidak ada notifikasi ganda)"
* `[A4 Bukan penerima]`: Daftar notifikasi -> "(Notifikasi tidak muncul bagi pengguna yang tidak berhak)"
* `[A5 Non-esensial nonaktif]`: Kartu preferensi -> "Notifikasi non-esensial tidak akan dikirim kepada Anda. Notifikasi penting tetap diterima."
* `[A6 Kanal eksternal gagal]`: Banner info (biru) di atas daftar -> "Pengiriman ke kanal lain belum berhasil. Notifikasi tetap dapat Anda baca di sini."
* `[A7 Konten sensitif]`: Pratinjau pesan kanal eksternal -> "Ada pembaruan di akun Orca Anda. Masuk ke aplikasi untuk melihat detailnya."
* `[A8 Detail tidak tersedia]`: Halaman tujuan (ikon AlertCircle) -> "Detail ini sudah tidak tersedia." + tombol "Kembali ke Pusat Pemberitahuan"
* `[A9 Akses detail ditolak]`: Halaman tujuan (merah) -> "Anda tidak lagi memiliki akses ke halaman ini." + tombol "Kembali ke Pusat Pemberitahuan"
* `[A10 Gagal memuat]`: Area daftar (merah) -> "Pusat pemberitahuan belum dapat dimuat. Periksa koneksi Anda, lalu coba lagi." + tombol "Coba Lagi"
* `[A11 Notifikasi milik orang lain]`: Halaman penolakan -> "Notifikasi ini tidak dapat dibuka dari akun Anda." + tombol "Kembali ke Pusat Pemberitahuan"