# PB-17: Pengaturan Instruksi Investasi Berkala (Orca Stream) — Wireframe ASCII (Rute: /orca-stream)

## Mobile (390px)
┌──────────────────────────────────────┐
│ [≡ 48px]  orca WEALTHTECH  [B2B2C]   │
├──────────────────────────────────────┤
│ Orca Stream                          │
│ Atur Investasi Berkala               │
│ Program: PT Contoh Sejahtera [Aktif] │
│ ✓ Persetujuan program berlaku        │
├──────────────────────────────────────┤
│ 1. Metode Kontribusi *               │
│ ┌────────────────┬─────────────────┐ │
│ │ Nominal Tetap  │ Persentase Gaji │ │
│ │     [48px]     │      [48px]     │ │
│ └────────────────┴─────────────────┘ │
│ Nilai Kontribusi *                   │
│ ┌──────────────────────────────────┐ │
│ │ Rp  500.000                [48px]│ │
│ └──────────────────────────────────┘ │
│ Batas: Rp 100.000 – Rp 2.000.000     │
│                                      │
│ 2. Produk RDPU *                     │
│ ┌──────────────────────────────────┐ │
│ │ Pilih produk RDPU        [v][48px]│ │
│ └──────────────────────────────────┘ │
│                                      │
│ 3. Jadwal Kontribusi *               │
│ ┌──────────────────────────────────┐ │
│ │ Setiap bulan             [v][48px]│ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ ◔ Tanggal efektif: 25 Des 2026   │ │
│ │   Batas pengajuan (cut-off):     │ │
│ │   20 Des 2026                    │ │
│ └──────────────────────────────────┘ │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │      Tinjau Instruksi     [48px] │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │          Batal            [48px] │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘

── Layar Ringkasan & Konfirmasi (Mobile) ──
┌──────────────────────────────────────┐
│ [← 48px]  Ringkasan Instruksi        │
├──────────────────────────────────────┤
│ Metode        Nominal Tetap          │
│ Nilai         Rp 500.000             │
│ Produk        [Nama Produk RDPU]     │
│ Frekuensi     Setiap bulan           │
│ Tanggal efektif   25 Des 2026        │
│ ⓘ Instruksi disimpan sebagai         │
│   konfigurasi. Pemotongan gaji dan   │
│   investasi diproses pihak berwenang.│
│ ┌──────────────────────────────────┐ │
│ │     Konfirmasi & Simpan   [48px] │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │      Ubah Pengaturan      [48px] │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘

── Layar Hasil (Mobile) ──
┌──────────────────────────────────────┐
│        ✓ Instruksi Tersimpan         │
│ Referensi: ORS-2026-000123           │
│ Status: [Menunggu Diproses]          │
│ ┌──────────────────────────────────┐ │
│ │       Kembali ke Dashboard [48px]│ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘

## Desktop (1200px)
┌────────────┬─────────────────────────────────────────────────────────────┐
│ orca       │ Orca Stream › Atur Investasi Berkala     [Budi S. ▾][48px] │
│ WEALTHTECH │─────────────────────────────────────────────────────────────│
│ [B2B2C]    │ Program: PT Contoh Sejahtera [Aktif]  ✓ Persetujuan berlaku │
│            │                                                             │
│ [Dashboard]│ ┌─────────────────────────────┬───────────────────────────┐ │
│   [48px]   │ │ 1. Metode Kontribusi *      │ Ringkasan Instruksi       │ │
│ [Produk    │ │ ┌──────────────┬──────────┐ │ ───────────────────────── │ │
│  RDPU]     │ │ │Nominal Tetap │Persentase│ │ Metode    Nominal Tetap   │ │
│   [48px]   │ │ │    [48px]    │Gaji[48px]│ │ Nilai     Rp 500.000      │ │
│ [Persetu-  │ │ └──────────────┴──────────┘ │ Produk    [Nama RDPU]     │ │
│  juan]     │ │ Nilai Kontribusi *          │ Frekuensi Setiap bulan    │ │
│   [48px]   │ │ [Rp 500.000          48px ] │ Tgl efektif 25 Des 2026   │ │
│ [Orca      │ │ Batas: Rp 100.000–2.000.000 │ Cut-off     20 Des 2026   │ │
│  Stream]◀  │ │                             │                           │ │
│   [48px]   │ │ 2. Produk RDPU *            │ ⓘ Pemotongan gaji dan     │ │
│ [Profil]   │ │ [Pilih produk RDPU  v 48px] │ investasi diproses pihak  │ │
│   [48px]   │ │                             │ berwenang.                │ │
│            │ │ 3. Jadwal Kontribusi *      │                           │ │
│ [Keluar    │ │ [Setiap bulan       v 48px] │ [Konfirmasi & Simpan 48px]│ │
│  Akun]     │ │                             │ [Batal              48px] │ │
│   [48px]   │ │ [Tinjau Instruksi     48px] │                           │ │
│            │ └─────────────────────────────┴───────────────────────────┘ │
└────────────┴─────────────────────────────────────────────────────────────┘

## State & Validasi SA
- [Default]: Formulir Orca Stream -> "Atur nominal atau persentase kontribusi, pilih produk RDPU, lalu tentukan jadwal investasi berkala Anda."
- [Focus/Active]: Kolom input & tab metode aktif -> "Border tosca 2px dengan focus ring lembut."
- [Loading Halaman]: Skeleton formulir -> "Memeriksa persetujuan dan aturan program Anda..."
- [Loading Simpan]: Tombol Konfirmasi & Simpan -> "Menyimpan Instruksi..." (disabled + spinner, cegah kirim ganda)
- [Empty]: Area produk RDPU -> "Belum ada produk yang dapat dipilih untuk program Anda." + tombol "Lihat Informasi Produk"
- [Sukses]: Layar hasil -> "Instruksi tersimpan dengan referensi ORS-2026-000123. Status: Menunggu Diproses."
- [AF-01]: Halaman penuh -> "Sesi Anda telah berakhir atau akun tidak aktif. Silakan masuk kembali." + tombol "Masuk ke Akun"
- [AF-02]: Banner di atas formulir -> "Keanggotaan atau program Anda belum aktif, sehingga instruksi belum dapat dibuat."
- [AF-03]: Banner warning -> "Anda perlu memberikan persetujuan program terlebih dahulu." + tombol "Beri Persetujuan"
- [AF-04]: Modal/banner saat simpan -> "Persetujuan Anda telah dicabut atau kedaluwarsa. Instruksi tidak disimpan."
- [AF-05]: Pemilih produk -> "Produk RDPU belum tersedia untuk program ini, jadi belum dapat dipilih."
- [AF-06]: Segmented metode -> "Hanya metode kontribusi yang diizinkan program Anda yang ditampilkan."
- [AF-07]: Bawah kolom nilai -> "Nilai di luar batas. Masukkan antara Rp 100.000 dan Rp 2.000.000."
- [AF-08]: Bawah pilihan jadwal -> "Jadwal melewati batas pengajuan. Gunakan tanggal efektif berikutnya: 25 Jan 2027."
- [AF-09]: Modal konfirmasi batal -> "Batalkan pengaturan? Instruksi baru tidak akan disimpan." (Ya, Batalkan / Lanjutkan Mengisi)
- [EF-01]: Tab Persentase Gaji -> "Data gaji belum tersedia atau belum terbaru. Gunakan nominal tetap atau hubungi HR Anda."
- [EF-02]: Banner error saat simpan -> "Instruksi belum tersimpan karena gangguan sistem. Silakan coba lagi." + tombol "Coba Lagi"
- [EF-03]: Modal saat simpan -> "Aturan program atau produk berubah. Mohon tinjau ulang pengaturan Anda."
- [EF-04]: Lencana status hasil -> "Instruksi tersimpan, belum diproses. Pemotongan gaji belum terkonfirmasi."
- [EF-05]: Tombol simpan -> "Permintaan Anda sedang diproses. Mohon tidak menekan tombol berulang kali."