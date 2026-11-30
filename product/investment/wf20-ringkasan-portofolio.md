# PB-20: Ringkasan Portofolio — Wireframe ASCII (Rute: /orca-stream/portofolio)

## Mobile (390px)

```
A. RINGKASAN (DEFAULT)                 B. DATA LAMA + FIELD HILANG
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Portofolio                     │     │ Portofolio                     │
│ [ Muat Ulang ]          [48px] │     │ ┌────────────────────────────┐ │
│                                │     │ │ (!) Data lama. Menampilkan │ │
│ ┌────────────────────────────┐ │     │ │ data per {tgl,jam}.        │ │
│ │ Total Nilai Portofolio     │ │     │ │ [ Coba Lagi ]        [48px]│ │
│ │ Rp 12.500.000              │ │     │ └────────────────────────────┘ │
│ │ Data per {tgl,jam}         │ │     │ ┌────────────────────────────┐ │
│ │ Diterima Orca {tgl,jam}    │ │     │ │ Total Nilai Portofolio     │ │
│ │ Sumber: {nama partner}     │ │     │ │ Rp 12.500.000              │ │
│ └────────────────────────────┘ │     │ │ (Data Lama)                │ │
│ ┌────────────────────────────┐ │     │ │ Data per {tgl,jam}         │ │
│ │ Komposisi                  │ │     │ └────────────────────────────┘ │
│ │ {klasifikasi 1}        {x}%│ │     │ ┌────────────────────────────┐ │
│ │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░│ │     │ │ Komposisi                  │ │
│ │ {klasifikasi 2}        {x}%│ │     │ │ Tidak tersedia             │ │
│ │ ▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░│ │     │ └────────────────────────────┘ │
│ └────────────────────────────┘ │     │ ┌────────────────────────────┐ │
│ ┌────────────────────────────┐ │     │ │ Produk Dimiliki            │ │
│ │ Produk Dimiliki            │ │     │ │ {nama produk}              │ │
│ │ {nama produk}              │ │     │ │ {unit} unit · NAB          │ │
│ │ {unit} unit · NAB {nab}    │ │     │ │ Tidak tersedia             │ │
│ │ Nilai Rp {nilai}           │ │     │ └────────────────────────────┘ │
│ └────────────────────────────┘ │     │ [ Lihat Riwayat ]       [48px] │
│ [ Lihat Riwayat ]       [48px] │     │ Informasi ini bukan rekomendasi│
│ Informasi ini bukan rekomendasi│     │ investasi dan bukan jaminan    │
│ investasi dan bukan jaminan    │     │ imbal hasil.                   │
│ imbal hasil.                   │     │                                │
│ [Dashboard][Portofolio][Menu]  │     │ [Dashboard][Portofolio][Menu]  │
│      (tiap menu [48px])        │     │      (tiap menu [48px])        │
└────────────────────────────────┘     └────────────────────────────────┘

C. EMPTY STATE                         D. DATA TIDAK TERSEDIA
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Portofolio                     │     │ Portofolio                     │
│                                │     │                                │
│      [ikon PieChart]           │     │      [ikon CloudOff]           │
│                                │     │                                │
│ Belum ada data portofolio      │     │ Data portofolio tidak          │
│ Portofolio akan tampil setelah │     │ tersedia                       │
│ Anda bertransaksi melalui      │     │ Kami belum dapat menerima      │
│ partner berizin.               │     │ data dari partner. Nilai tidak │
│                                │     │ ditampilkan agar tidak keliru. │
│ [ Lihat Produk ]       [48px]  │     │                                │
│                                │     │ [ Coba Lagi ]          [48px]  │
│                                │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────┬─────────────────────────────────────────────────────────────────────────────────┐
│ ≋ orca        │ Orca Stream  /  Portofolio                               [Budi Santoso ▾][48px] │
│ WEALTHTECH    ├─────────────────────────────────────────────────────────────────────────────────┤
│ [B2B2C]       │ Portofolio                                                                      │
│               │ (i) Informasi ini bukan rekomendasi investasi dan bukan jaminan imbal hasil.    │
│               │                                                                                 │
│ ▸ Dashboard   │ ┌─ Total Nilai Portofolio ────────────┐ ┌─ Komposisi ─────────────────────────┐ │
│ ▸ Orca Stream │ │ Rp 12.500.000                       │ │ {klasifikasi 1}                {x}% │ │
│ ▸ Portofolio  │ │ Sesuai data dari partner            │ │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░ │ │
│ ▸ Riwayat     │ │ Data per {tgl, jam}                 │ │ {klasifikasi 2}                {x}% │ │
│ ▸ Keluar Akun │ │ Diterima Orca {tgl, jam}            │ │ ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░ │ │
│               │ │ Sumber: {nama partner}              │ │ {klasifikasi 3}                {x}% │ │
│ Sidebar 240px │ │ [ Muat Ulang ][48px]                │ │ ▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ │
│ menu [48px]   │ └─────────────────────────────────────┘ └─────────────────────────────────────┘ │
│               │                                                                                 │
│               │ ┌─ Produk Dimiliki ───────────────────────────────────────────────────────────┐ │
│               │ │ Produk            Unit            NAB            Nilai          Diperbarui  │ │
│               │ ├─────────────────────────────────────────────────────────────────────────────┤ │
│               │ │ {nama produk}     {unit}          Rp {nab}       Rp {nilai}     {tgl,jam}   │ │
│               │ │ {nama produk}     Tidak tersedia  Tidak tersedia Rp {nilai}     {tgl,jam}   │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
│               │ [ Lihat Riwayat Transaksi ][48px]                                               │
│               │                                                                                 │
└───────────────┴─────────────────────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

* **\[AF-01 Sesi tidak valid\]**: Redirect ke halaman Masuk $\rightarrow$ "Sesi Anda telah berakhir. Silakan masuk kembali untuk melihat portofolio."

* **\[AF-02 Tipe akun tidak sesuai\]**: Halaman penuh tanpa data portofolio $\rightarrow$ "Portofolio hanya tersedia untuk karyawan dan customer individu."

* **\[Tidak berhak / relasi akun partner belum valid\]**: Halaman penuh tanpa nilai $\rightarrow$ "Portofolio belum dapat ditampilkan karena hak akses Anda belum tervalidasi."

* **\[EF-06 / AC-4 Admin perusahaan mengakses portofolio individu\]**: Halaman penuh, tanpa nilai/komposisi/kepemilikan $\rightarrow$ "Anda tidak memiliki akses ke portofolio ini."

* **\[EF-03 Identitas pemilik tidak cocok\]**: Halaman penuh, data ditolak $\rightarrow$ "Data portofolio tidak dapat ditampilkan karena identitas akun tidak sesuai."

* **\[AF-03 Belum memiliki portofolio / Empty\]**: Area konten, ikon PieChart + CTA $\rightarrow$ "Belum ada data portofolio. Portofolio akan tampil setelah Anda bertransaksi melalui partner berizin."

* **\[AF-04 / EF-01 / AC-3 Partner gagal atau timeout, tanpa snapshot\]**: Layar penuh + tombol Coba Lagi, tanpa angka perkiraan $\rightarrow$ "Data portofolio tidak tersedia. Kami belum dapat menerima data dari partner. Nilai tidak ditampilkan agar tidak keliru."

* **\[AF-05 Snapshot terakhir layak tampil\]**: Banner warning + label (Data Lama) di kartu Total $\rightarrow$ "Menampilkan data terakhir per {tgl, jam}. Data terbaru belum tersedia."

* **\[AF-05 Snapshot melewati batas kesegaran\]**: Diperlakukan seperti AF-04, nilai lama disembunyikan $\rightarrow$ "Data portofolio tidak tersedia. Data terakhir sudah terlalu lama untuk ditampilkan."

* **\[AF-06 Field tidak disediakan partner\]**: Sel/kartu terkait (Unit, NAB, Komposisi, Produk) $\rightarrow$ "Tidak tersedia"

* **\[EF-02 Respons partner tidak valid\]**: Banner warning, ringkasan tidak diperbarui $\rightarrow$ "Data terbaru tidak dapat digunakan. Ringkasan belum diperbarui."

* **\[EF-04 Timestamp sumber tidak tersedia\]**: Caption waktu di kartu Total $\rightarrow$ "Waktu valuasi dari partner tidak tersedia. Diterima Orca {tgl, jam}."

* **\[EF-05 Database/cache gagal\]**: Caption kartu Total, tanpa klaim penyimpanan $\rightarrow$ "Data ditampilkan langsung dari partner."

* **\[AC-1 Data tersedia dan pengguna berhak\]**: Kartu Total, Komposisi, dan Produk Dimiliki $\rightarrow$ "Sesuai data dari {nama partner}."

* **\[AC-2 Waktu pembaruan\]**: Kartu Total Nilai Portofolio $\rightarrow$ "Data per {tgl, jam} · Diterima Orca {tgl, jam}"

* **\[Disclaimer informasional\]**: Banner info di atas kartu (desktop) / bawah halaman (mobile) $\rightarrow$ "Informasi ini bukan rekomendasi investasi dan bukan jaminan imbal hasil."

* **\[Loading data\]**: Skeleton `#E2E8F0` pada kartu Total, Komposisi, dan Produk $\rightarrow$ "Memuat portofolio Anda..."

* **\[Loading muat ulang\]**: Tombol Muat Ulang disabled + spinner $\rightarrow$ "Memperbarui..."