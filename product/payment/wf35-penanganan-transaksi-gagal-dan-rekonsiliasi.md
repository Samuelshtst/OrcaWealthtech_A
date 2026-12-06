# PB-35: Penanganan Transaksi Gagal dan Rekonsiliasi — Wireframe ASCII (Rute: /penanganan-transaksi)

## Mobile (390px)

```
A. DAFTAR TRANSAKSI BERMASALAH         B. DETAIL GAGAL + TINDAK LANJUT
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Transaksi Bermasalah           │     │ [← Transaksi]           [48px] │
│ ┌────────────────────────────┐ │     │ Detail Transaksi               │
│ │ (i) Mode simulasi: bukan   │ │     │ ┌────────────────────────────┐ │
│ │ transaksi finansial riil.  │ │     │ │ Pembayaran pembelian       │ │
│ └────────────────────────────┘ │     │ │ (Gagal)                    │ │
│ ┌────────────────────────────┐ │     │ │ Alasan: {alasan aman}      │ │
│ │ Pembayaran pembelian       │ │     │ │ Waktu {tgl,jam}            │ │
│ │ (Gagal)                    │ │     │ │ Ref: {ref internal}        │ │
│ │ Ref: {ref 001}             │ │     │ │ Ref penyedia: {ref mitra}  │ │
│ │ {tgl,jam}                  │ │     │ └────────────────────────────┘ │
│ │ Lihat Detail >      [48px] │ │     │ Langkah tindak lanjut:         │
│ └────────────────────────────┘ │     │ {langkah dari sumber}          │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ Payroll settlement         │ │     │ │ Status Refund              │ │
│ │ (Gagal)                    │ │     │ │ (Belum Diajukan)           │ │
│ │ Ref: {ref 002}             │ │     │ └────────────────────────────┘ │
│ │ {tgl,jam}                  │ │     │ [ Ajukan Refund ]      [48px]  │
│ │ Lihat Detail >      [48px] │ │     │ Status refund terpisah dari    │
│ └────────────────────────────┘ │     │ status investasi.              │
└────────────────────────────────┘     └────────────────────────────────┘

C. AJUKAN REFUND                       D. REFUND DIPROSES
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ [← Transaksi]           [48px] │     │ [← Transaksi]           [48px] │
│ Ajukan Refund                  │     │ Status Permintaan Refund       │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ Transaksi {ref 001}        │ │     │ │ (Diproses)                 │ │
│ │ Nominal Rp 500.000         │ │     │ │ ID: {id permintaan}        │ │
│ └────────────────────────────┘ │     │ │ Diajukan {tgl,jam}         │ │
│ Dana dikembalikan oleh         │     │ └────────────────────────────┘ │
│ {penyedia}, bukan Orca.        │     │ Riwayat Status                 │
│                                │     │ ● {tgl,jam} Diproses           │
│ [ Ya, Ajukan Refund ]  [48px]  │     │ ○ {tgl,jam} Dikirim ke penyedia│
│ [ Batalkan ]           [48px]  │     │ ○ {tgl,jam} Diajukan           │
│                                │     │                                │
│                                │     │ Refund belum selesai. Dana     │
│                                │     │ belum dikembalikan.            │
│                                │     │ [ Muat Ulang Status ]  [48px]  │
└────────────────────────────────┘     └────────────────────────────────┘

E. REFUND SELESAI                      F. REFUND DITOLAK
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ [← Transaksi]           [48px] │     │ [← Transaksi]           [48px] │
│ Status Permintaan Refund       │     │ Status Permintaan Refund       │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (Refund Selesai)           │ │     │ │ (Refund Ditolak)           │ │
│ │ Dikonfirmasi {penyedia}    │ │     │ │ Alasan: {alasan aman}      │ │
│ │ Nominal Rp 500.000         │ │     │ │ {tgl,jam}                  │ │
│ │ {tgl,jam}                  │ │     │ └────────────────────────────┘ │
│ └────────────────────────────┘ │     │ Status transaksi tetap         │
│ Refund dicatat terpisah dari   │     │ mengikuti sumber.              │
│ status investasi.              │     │                                │
│                                │     │ [ Hubungi Bantuan ]    [48px]  │
└────────────────────────────────┘     └────────────────────────────────┘

G. TIDAK MEMENUHI SYARAT               H. EMPTY STATE
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ [← Transaksi]           [48px] │     │ Transaksi Bermasalah           │
│ Ajukan Refund                  │     │                                │
│ ┌────────────────────────────┐ │     │      [ikon CheckCircle2]       │
│ │ (!) Transaksi ini belum    │ │     │                                │
│ │ memenuhi syarat refund.    │ │     │ Tidak ada transaksi            │
│ │ {alasan penyedia}          │ │     │ bermasalah                     │
│ └────────────────────────────┘ │     │ Transaksi gagal tampil di      │
│                                │     │ sini beserta tindak lanjut.    │
│ [ Kembali ]            [48px]  │     │                                │
│                                │     │ [ Ke Riwayat ]         [48px]  │
└────────────────────────────────┘     └────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────┬─────────────────────────────────────────────────────────────────────────────────┐
│ ≋ orca        │ Operasional  /  Rekonsiliasi                        [Admin Operasional ▾][48px] │
│ WEALTHTECH    ├─────────────────────────────────────────────────────────────────────────────────┤
│ [B2B2C]       │ Rekonsiliasi Transaksi                                                          │
│               │ (i) Mode simulasi: data simulator, bukan transaksi finansial riil.              │
│               │                                                                                 │
│ ▸ Dashboard   │ ┌─ Batch Terakhir ────────────────────────────────────────────────────────────┐ │
│ ▸ Transaksi   │ │ Batch {id batch} · {tgl, jam} · Sumber: {penyedia/mitra}                    │ │
│ ▸ Rekonsiliasi│ │ Cocok: 38     Perlu Pemeriksaan: 3     Tidak Lengkap: 0                     │ │
│ ▸ Keluar Akun │ │ [ Jalankan Rekonsiliasi ][48px]                                             │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│  Sidebar 240px│                                                                                 │
│ menu [48px]   │ ┌─ Item Rekonsiliasi ─────────────────────────────────────────────────────────┐ │
│               │ │ [ Semua | Cocok | Perlu Pemeriksaan | Tidak Lengkap ][48px]                 │ │
│               │ │ Referensi Nom. Orca   Nom. Mitra     Stat. O  Stat. M  Hasil                │ │
│               │ ├─────────────────────────────────────────────────────────────────────────────┤ │
│               │ │ {ref 001} Rp 500.000  Rp 500.000     Berhasil Berhasil (Cocok)              │ │
│               │ │ {ref 002} Rp 500.000  Rp 450.000     Berhasil Berhasil (Perlu Pemeriksaan)  │ │
│               │ │ {ref 003} Rp 500.000  Tidak tersedia Gagal    Berhasil (Perlu Pemeriksaan)  │ │
│               │ │ {ref 004} Rp 500.000  Tidak tersedia Gagal    -        (Tidak Lengkap)      │ │
│               │ │ Tiap baris [48px]                                                           │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
│               │ ┌─ Pemeriksaan · {ref 002} ───────────────────────────────────────────────────┐ │
│               │ │ Item         Orca          Eksternal    │ Catatan pemeriksaan *             │ │
│               │ │ Referensi    {ref orca}    {ref mitra}  │ [ Tulis alasan ][48px]            │ │
│               │ │ Nominal      Rp 500.000    Rp 450.000   │                                   │ │
│               │ │ Selisih      Rp 50.000                  │ [ Simpan Catatan ][48px]          │ │
│               │ │ Status       Berhasil      Berhasil     │                                   │ │
│               │ │ Waktu        {tgl, jam}    {tgl, jam}   │ Status final menunggu             │ │
│               │ │ Diambil      {tgl, jam}    {tgl, jam}   │ konfirmasi sumber berwenang.      │ │
│               │ │ (i) Data asli kedua sumber tersimpan.   │                                   │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
└───────────────┴─────────────────────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

* **\[Mode simulasi\]**: Banner info di semua halaman $\rightarrow$ "Mode simulasi: ini bukan transaksi finansial riil dan bukan pengembalian dana sungguhan."

* **\[AC-1 Kegagalan tercatat\]**: Kartu detail pengguna (alasan, waktu, referensi, tindak lanjut) $\rightarrow$ "Transaksi gagal. Alasan: {alasan aman}. Langkah berikutnya: {tindak lanjut dari sumber}."

* **\[Empty pengguna\]**: Daftar transaksi bermasalah, ikon + CTA $\rightarrow$ "Tidak ada transaksi bermasalah. Transaksi gagal akan tampil di sini beserta langkah tindak lanjutnya."

* **\[AC-2 Status refund terpisah\]**: Kartu Status Refund di bawah kartu transaksi $\rightarrow$ "Status refund dicatat terpisah dari status investasi."

* **\[Batas peran Orca\]**: Teks di halaman Ajukan Refund $\rightarrow$ "Dana dikembalikan oleh {penyedia}, bukan Orca."

* **\[E Tidak memenuhi syarat\]**: Banner warning, tombol Ajukan disembunyikan $\rightarrow$ "Transaksi ini belum memenuhi syarat pembatalan atau refund. {alasan penyedia}."

* **\[Refund diajukan\]**: Toast success + status Diajukan $\rightarrow$ "Permintaan refund diajukan dengan ID {id permintaan}. Refund belum selesai."

* **\[Loading ajukan\]**: Tombol Ya, Ajukan Refund disabled + spinner, cegah permintaan ganda $\rightarrow$ "Mengirim Permintaan..."

* **\[F Refund diproses\]**: Badge amber + teks bantu $\rightarrow$ "Refund sedang diproses penyedia. Dana belum dikembalikan. Pembaruan terakhir {tgl, jam}."

* **\[F Refund ditolak/gagal\]**: Badge merah + alasan aman $\rightarrow$ "Permintaan refund ditolak. Alasan: {alasan aman}. Status transaksi tetap mengikuti sumber."

* **\[Refund selesai\]**: Badge hijau, hanya setelah konfirmasi penyedia/mitra $\rightarrow$ "Refund dikonfirmasi oleh {penyedia}."

* **\[A Referensi tidak ditemukan (admin)\]**: Baris item, hasil Perlu Pemeriksaan, tanpa transaksi baru $\rightarrow$ "Data eksternal dengan referensi {ref} tidak ditemukan di Orca. Ditandai untuk pemeriksaan; tidak ada transaksi baru dibuat."

* **\[B Nominal berbeda (admin)\]**: Panel Pemeriksaan, kolom Selisih $\rightarrow$ "Nominal berbeda: Orca Rp {a}, eksternal Rp {b}, selisih Rp {selisih}. Perlu pemeriksaan."

* **\[C Status berbeda (admin)\]**: Panel Pemeriksaan $\rightarrow$ "Status berbeda: Orca {status Orca}, eksternal {status eksternal}. Transaksi ditahan untuk pemeriksaan."

* **\[D Waktu tidak konsisten (admin)\]**: Panel Pemeriksaan $\rightarrow$ "Waktu transaksi di luar toleransi. Waktu asli kedua sumber tersimpan. Perlu pemeriksaan."

* **\[AC-3 Cocok\]**: Badge hijau pada hasil, status final belum berubah $\rightarrow$ "Data cocok. Menunggu konfirmasi penyelesaian dari sumber berwenang."

* **\[AC-4 Mismatch tidak jadi berhasil\]**: Teks di panel Pemeriksaan $\rightarrow$ "Status final menunggu konfirmasi sumber berwenang."

* **\[Catatan pemeriksaan kosong\]**: Di bawah kolom Catatan, border `#EF4444` $\rightarrow$ "Catatan pemeriksaan wajib diisi."

* **\[AC-5 Hasil tersimpan\]**: Toast success setelah konfirmasi penyelesaian $\rightarrow$ "Hasil rekonsiliasi tersimpan. Riwayat transaksi dan audit aktivitas diperbarui."

* **\[G Event duplikat/terlambat\]**: Riwayat status, tanpa entri ganda $\rightarrow$ "(tanpa pesan; riwayat tidak digandakan dan status final tidak diturunkan)"

* **\[H Data pembanding tidak tersedia/timeout\]**: Banner error di kartu Batch + tombol Jalankan Ulang $\rightarrow$ "Data pembanding belum dapat diambil. Rekonsiliasi ditandai tidak lengkap dan dapat dijalankan ulang."

* **\[Loading rekonsiliasi\]**: Tombol Jalankan Rekonsiliasi disabled + spinner $\rightarrow$ "Menjalankan rekonsiliasi..."

* **\[I Admin tidak berwenang\]**: Halaman penuh tanpa data operasional $\rightarrow$ "Anda tidak memiliki akses untuk tindakan ini."

* **\[Akses transaksi pengguna lain\]**: Halaman penuh tanpa data transaksi $\rightarrow$ "Anda tidak memiliki akses ke transaksi ini."

* **\[Sesi tidak valid\]**: Redirect ke halaman Masuk $\rightarrow$ "Sesi Anda telah berakhir. Silakan masuk kembali."

* **\[Gagal memuat\]**: Banner error di daftar + Coba Lagi $\rightarrow$ "Data transaksi belum dapat dimuat. Silakan coba lagi."

* **\[Loading data\]**: Skeleton `#E2E8F0` pada daftar dan tabel $\rightarrow$ "Memuat data transaksi..."