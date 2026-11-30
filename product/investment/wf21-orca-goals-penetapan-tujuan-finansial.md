# PB-21: Orca Goals - Penetapan Tujuan Finansial — Wireframe ASCII (Rute: /orca-goals)

## Mobile (390px)

```
A. DAFTAR TUJUAN                       B. FORMULIR TAMBAH/UBAH
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Orca Goals                     │     │ [← Kembali]             [48px] │
│ [ + Tambah Tujuan ]     [48px] │     │ Tambah Tujuan                  │
│                                │     │                                │
│ ┌────────────────────────────┐ │     │ Nama tujuan *                  │
│ │ Dana Darurat               │ │     │ [ Dana Darurat        ][48px]  │
│ │ Target Rp 30.000.000       │ │     │ Target nominal *               │
│ │ Target waktu 31 Des 2027   │ │     │ [ Rp 30.000.000      ][48px]   │
│ │ Lihat Detail >      [48px] │ │     │ Harus lebih dari Rp 0          │
│ └────────────────────────────┘ │     │ Target waktu *                 │
│ ┌────────────────────────────┐ │     │ [ 31/12/2027        ▾ ][48px]  │
│ │ Liburan Keluarga           │ │     │                                │
│ │ Target Rp 15.000.000       │ │     │ ┌────────────────────────────┐ │
│ │ Target waktu 30 Jun 2027   │ │     │ │ (i) Hanya alat perencanaan.│ │
│ │ Lihat Detail >      [48px] │ │     │ │ Tidak menjamin hasil.      │ │
│ └────────────────────────────┘ │     │ └────────────────────────────┘ │
│ Tujuan hanya alat perencanaan, │     │                                │
│ bukan jaminan hasil investasi. │     │                                │
│ [Dashboard][Goals][Portofolio] │     │ [ Simpan ]             [48px]  │
│      (tiap menu [48px])        │     │ [ Batalkan ]           [48px]  │
└────────────────────────────────┘     └────────────────────────────────┘

C. DETAIL TUJUAN                       D. MODAL HAPUS
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ [← Orca Goals]          [48px] │     │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│ Detail Tujuan                  │     │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│ ┌────────────────────────────┐ │     │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│ │ Dana Darurat               │ │     │ ┌────────────────────────────┐ │
│ │ Target nominal             │ │     │ │ (!) Hapus tujuan ini?      │ │
│ │ Rp 30.000.000              │ │     │ │ Tujuan "Dana Darurat" akan │ │
│ │ Target waktu               │ │     │ │ dihapus dari daftar Anda.  │ │
│ │ 31 Des 2027                │ │     │ │ [ Ya, Hapus ] merah  [48px]│ │
│ └────────────────────────────┘ │     │ │ [ Batalkan ]         [48px]│ │
│ ┌────────────────────────────┐ │     │ └────────────────────────────┘ │
│ │ (i) Hanya alat perencanaan.│ │     │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│ │ Tidak menjamin target      │ │     │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│ │ tercapai atau hasil.       │ │     │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│ └────────────────────────────┘ │     │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│ [ Ubah Tujuan ]        [48px]  │     │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│ [ Hapus Tujuan ] merah [48px]  │     │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
└────────────────────────────────┘     └────────────────────────────────┘

E. EMPTY STATE                         F. GAGAL MEMUAT (A7)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Orca Goals                     │     │ Orca Goals                     │
│                                │     │ ┌────────────────────────────┐ │
│      [ikon Target]             │     │ │ (!) Tujuan belum dapat     │ │
│                                │     │ │ dimuat. Silakan coba lagi. │ │
│ Belum ada tujuan finansial     │     │ │ [ Coba Lagi ]        [48px]│ │
│ Buat tujuan pertama Anda       │     │ └────────────────────────────┘ │
│ untuk merencanakan target.     │     │                                │
│                                │     │                                │
│ [ Buat Tujuan Pertama ]  [48px]│     │                                │
│                                │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────┬─────────────────────────────────────────────────────────────────────────────────┐
│ ≋ orca        │ Orca Stream  /  Orca Goals                               [Budi Santoso ▾][48px] │
│ WEALTHTECH    ├─────────────────────────────────────────────────────────────────────────────────┤
│ [B2B2C]       │ Orca Goals                                            [ + Tambah Tujuan ][48px] │
│               │ (i) Orca Goals hanya alat perencanaan dan tidak menjamin hasil investasi.       │
│               │                                                                                 │
│ ▸ Dashboard   │ ┌─ Tujuan Saya ───────────────────────────────────────────────────────────────┐ │
│ ▸ Orca Stream │ │ Nama Tujuan             Target Nominal    Target Waktu    Aksi              │ │
│ ▸ Portofolio  │ ├─────────────────────────────────────────────────────────────────────────────┤ │
│ ▸ Orca Goals  │ │ Dana Darurat            Rp 30.000.000     31 Des 2027     [Ubah] [Hapus]    │ │
│ ▸ Keluar Akun │ │ Liburan Keluarga        Rp 15.000.000     30 Jun 2027     [Ubah] [Hapus]    │ │
│               │ │ Dana Pendidikan         Rp 100.000.000    31 Des 2030     [Ubah] [Hapus]    │ │
│  Sidebar 240px│ │ Tiap baris dan tombol aksi [48px]                                           │ │
│ menu [48px]   │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
│               │ ┌─ Tambah Tujuan ─────────────────────────────────────────────────────────────┐ │
│               │ │ Nama tujuan *            Target nominal *         Target waktu *            │ │
│               │ │ [ Dana Darurat ][48px]   [ Rp 30.000.000 ][48px]  [ 31/12/2027 ▾ ][48px]    │ │
│               │ │ Wajib diisi              Harus lebih dari Rp 0    Gunakan tanggal yang valid│ │
│               │ │                                                                             │ │
│               │ │ (i) Tujuan hanya alat perencanaan, bukan transaksi atau jaminan hasil.      │ │
│               │ │ [ Simpan ][48px]   [ Batalkan ][48px]                                       │ │
│               │ └─────────────────────────────────────────────────────────────────────────────┘ │
│               │                                                                                 │
└───────────────┴─────────────────────────────────────────────────────────────────────────────────┘

MODAL HAPUS (overlay #0B192C 55%, kartu 480px)
┌────────────────────────────────────────────┐
│ (!) Hapus tujuan ini?                      │
│ Tujuan "Dana Darurat" akan dihapus dari    │
│ daftar Anda.                               │
│ [ Ya, Hapus ][48px] merah                  │
│ [ Batalkan ][48px]                         │
└────────────────────────────────────────────┘
```

## State & Validasi SA

* **\[A8 Sesi berakhir\]**: Redirect ke halaman Masuk $\rightarrow$ "Sesi Anda telah berakhir. Silakan masuk kembali untuk mengelola tujuan Anda."
* **\[Tipe akun tidak sesuai\]**: Halaman penuh tanpa data tujuan $\rightarrow$ "Orca Goals hanya tersedia untuk karyawan dan customer individu."
* **\[A1 Belum memiliki tujuan / Empty\]**: Area daftar, ikon Target + CTA $\rightarrow$ "Belum ada tujuan finansial. Buat tujuan pertama Anda untuk merencanakan target."
* **\[A2 Nama tujuan kosong\]**: Di bawah kolom Nama tujuan, border `#EF4444` $\rightarrow$ "Nama tujuan wajib diisi."
* **\[A2 Target nominal kosong/nol/negatif\]**: Di bawah kolom Target nominal, border `#EF4444` $\rightarrow$ "Target nominal harus lebih besar dari Rp 0."
* **\[A2 Target waktu kosong/tidak valid\]**: Di bawah kolom Target waktu, border `#EF4444` $\rightarrow$ "Masukkan tanggal target waktu yang valid."
* **\[A3 Batal sebelum menyimpan\]**: Modal konfirmasi bila ada data terisi, lalu kembali ke daftar $\rightarrow$ "Batalkan pengisian? Data yang Anda isi tidak akan disimpan."
* **\[AC-2 Tujuan tersimpan\]**: Toast success + kartu baru di daftar $\rightarrow$ "Tujuan berhasil disimpan dan kini muncul di daftar Anda."
* **\[A4 Tujuan diperbarui\]**: Toast success + kartu diperbarui $\rightarrow$ "Perubahan tujuan berhasil disimpan."
* **\[A5 Konfirmasi hapus\]**: Modal Hapus (tombol merah) $\rightarrow$ "Hapus tujuan ini? Tujuan {nama tujuan} akan dihapus dari daftar Anda."
* **\[A5 Tujuan dihapus\]**: Toast success + kartu hilang dari daftar $\rightarrow$ "Tujuan berhasil dihapus."
* **\[A6 / AC-4 Tujuan bukan milik pengguna\]**: Halaman penuh tanpa detail tujuan $\rightarrow$ "Anda tidak memiliki akses ke tujuan ini."
* **\[A7 Gagal memuat data\]**: Banner error di atas daftar + tombol Coba Lagi $\rightarrow$ "Tujuan belum dapat dimuat. Silakan coba lagi."
* **\[A7 Gagal menyimpan\]**: Banner error di atas tombol Simpan, formulir tetap terisi $\rightarrow$ "Tujuan belum tersimpan. Periksa koneksi Anda lalu coba lagi."
* **\[A7 Gagal menghapus\]**: Banner error di modal Hapus $\rightarrow$ "Tujuan belum berhasil dihapus. Silakan coba lagi."
* **\[AC-5 Batasan perencanaan\]**: Banner info di daftar, formulir, dan detail $\rightarrow$ "Orca Goals hanya alat perencanaan dan tidak menjamin hasil investasi."
* **\[Loading data\]**: Skeleton `#E2E8F0` pada kartu/baris tujuan $\rightarrow$ "Memuat tujuan Anda..."
* **\[Loading simpan\]**: Tombol Simpan disabled + spinner $\rightarrow$ "Menyimpan..."
* **\[Loading hapus\]**: Tombol Ya, Hapus disabled + spinner $\rightarrow$ "Menghapus..."