# PB-22: Orca Sonar - Edukasi dan Pengingat Perilaku — Wireframe ASCII (Rute: /orca-sonar)

## Mobile (390px)

```
A. DAFTAR MATERI                       B. DETAIL MATERI + PENGINGAT
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Orca Sonar                     │     │ [← Orca Sonar]         [48px]  │
│ Edukasi finansial netral       │     │ Kebiasaan Menabung Rutin       │
│ ┌────────────────────────────┐ │     │ Sumber: {sumber} · {tgl}       │
│ │ (i) Materi edukatif, bukan │ │     │                                │
│ │ rekomendasi beli/jual.     │ │     │ Menyisihkan sebagian dana      │
│ └────────────────────────────┘ │     │ secara rutin membantu membangun│
│ ┌────────────────────────────┐ │     │ kebiasaan finansial. Nilai     │
│ │ Pengingat Non-Esensial     │ │     │ investasi dapat naik dan turun.│
│ │ Status: Aktif              │ │     │                                │
│ │ [ Atur Pengingat ]   [48px]│ │     │ ┌────────────────────────────┐ │
│ └────────────────────────────┘ │     │ │ (i) Pengingat              │ │
│ ┌────────────────────────────┐ │     │ │ Meninjau tujuan finansial  │ │
│ │ Kebiasaan Menabung Rutin   │ │     │ │ secara berkala dapat       │ │
│ │ Sumber: {sumber} · {tgl}   │ │     │ │ membantu konsistensi.      │ │
│ │ Baca Materi >       [48px] │ │     │ │ [ Tutup ]           [48px] │ │
│ └────────────────────────────┘ │     │ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │     │ Anda tetap dapat melanjutkan   │
│ │ Mengenal Risiko Investasi  │ │     │ instruksi tanpa membaca ini.   │
│ │ Sumber: Tidak tersedia     │ │     │                                │
│ │ Baca Materi >       [48px] │ │     │ Bukan rekomendasi beli/jual    │
│ └────────────────────────────┘ │     │ atau jaminan imbal hasil.      │
│ [Dashboard][Sonar][Portofolio] │     │                                │
│      (tiap menu [48px])        │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

C. PREFERENSI PENGINGAT                D. EMPTY STATE
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ [← Orca Sonar]         [48px]  │     │ Orca Sonar                     │
│ Preferensi Pengingat           │     │                                │
│ ┌────────────────────────────┐ │     │      [ikon BookOpen]           │
│ │ Pengingat non-esensial     │ │     │                                │
│ │ [ ◉ Aktif ]          [48px]│ │     │ Belum ada materi edukasi       │
│ └────────────────────────────┘ │     │ Materi akan tampil di sini     │
│ Pemberitahuan keamanan dan     │     │ setelah tersedia.              │
│ status layanan tetap dikirim.  │     │                                │
│                                │     │ [ Kembali ke Dashboard ][48px] │
│ [ Simpan Perubahan ]    [48px] │     │                                │
│ [ Batalkan ]            [48px] │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘

E. GAGAL MEMUAT (A6)                   F. MATERI TIDAK TERSEDIA (A5)
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Orca Sonar                     │     │ [← Orca Sonar]         [48px]  │
│ ┌────────────────────────────┐ │     │ ┌────────────────────────────┐ │
│ │ (!) Materi belum dapat     │ │     │ │ (!) Materi ini sudah tidak │ │
│ │ dimuat. Silakan coba lagi. │ │     │ │ tersedia. Silakan pilih    │ │
│ │ [ Coba Lagi ]        [48px]│ │     │ │ materi lain.               │ │
│ └────────────────────────────┘ │     │ │ [ Ke Daftar ]       [48px] │ │
│                                │     │ └────────────────────────────┘ │
│                                │     │                                │
└────────────────────────────────┘     └────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────┬─────────────────────────────────────────────────────────────────────────────────┐
│ ≋ orca        │ Orca Stream  /  Orca Sonar                               [Budi Santoso ▾][48px] │
│ WEALTHTECH    ├─────────────────────────────────────────────────────────────────────────────────┤
│ [B2B2C]       │ Orca Sonar                                                                      │
│               │ (i) Materi edukatif, bukan rekomendasi beli/jual atau jaminan imbal hasil.      │
│               │                                                                                 │
│ ▸ Dashboard   │ ┌─ Preferensi Pengingat ──────────────────────────────────────────────────────┐ │
│ ▸ Orca Stream │ │ Pengingat non-esensial                                    [ ◉ Aktif ][48px] │ │
│ ▸ Portofolio  │ │ Pemberitahuan keamanan dan status layanan tetap dikirim.                    │ │
│ ▸ Orca Goals  │ │ [ Simpan Perubahan ][48px]                                                  │ │
│ ▸ Orca Sonar  │ └─────────────────────────────────────────────────────────────────────────────┘ │
│ ▸ Keluar Akun │                                                                                 │
│               │ ┌─ Materi Edukasi ────────────┐ ┌─ Detail Materi ─────────────────────────────┐ │
│  Sidebar 240px│ │ Kebiasaan Menabung Rutin    │ │ Kebiasaan Menabung Rutin                    │ │
│ menu [48px]   │ │ {sumber} · {tgl}            │ │ Sumber: {sumber} · {tgl}                    │ │
│               │ │ [ Baca Materi ][48px]       │ │                                             │ │
│               │ │                             │ │ Menyisihkan sebagian dana secara rutin      │ │
│               │ │ Mengenal Risiko Investasi   │ │ membantu membangun kebiasaan finansial.     │ │
│               │ │ Sumber: Tidak tersedia      │ │ Nilai investasi dapat naik dan turun.       │ │
│               │ │ [ Baca Materi ][48px]       │ │                                             │ │
│               │ │                             │ │ (i) Pengingat: meninjau tujuan finansial    │ │
│               │ │ Tujuan dan Kebiasaan        │ │ secara berkala dapat membantu konsistensi.  │ │
│               │ │ {sumber} · {tgl}            │ │ Anda tetap dapat melanjutkan instruksi.     │ │
│               │ │ [ Baca Materi ][48px]       │ │ [ Tutup Pengingat ][48px]                   │ │
│               │ │                             │ │                                             │ │
│               │ │                             │ │ Bukan rekomendasi beli/jual.                │ │
│               │ └─────────────────────────────┘ └─────────────────────────────────────────────┘ │
│               │                                                                                 │
└───────────────┴─────────────────────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

* **\[A8 Sesi tidak valid\]**: Redirect ke halaman Masuk $\rightarrow$ "Sesi Anda telah berakhir. Silakan masuk kembali untuk membuka Orca Sonar."

* **\[Tipe akun/hak akses tidak sesuai\]**: Halaman penuh tanpa materi $\rightarrow$ "Orca Sonar hanya tersedia untuk karyawan peserta program dan customer individu."

* **\[A1 Materi belum tersedia / Empty\]**: Area daftar, ikon BookOpen + CTA $\rightarrow$ "Belum ada materi edukasi. Materi akan tampil di sini setelah tersedia."

* **\[A2 Sumber/tanggal tidak tersedia\]**: Baris meta pada kartu dan detail materi, tanpa nilai karangan $\rightarrow$ "Sumber: Tidak tersedia"

* **\[AC-1 Materi tersedia\]**: Daftar materi + detail $\rightarrow$ "Sumber: {sumber} · {tgl}"

* **\[AC-2 Pengingat netral\]**: Kartu pengingat di detail materi (bahasa edukatif, tanpa perintah transaksi) $\rightarrow$ "Meninjau tujuan finansial secara berkala dapat membantu konsistensi."

* **\[A4 / AC-3 Pengingat diabaikan/ditutup\]**: Kartu pengingat hilang, instruksi tetap bisa dilanjutkan $\rightarrow$ "Anda tetap dapat melanjutkan instruksi tanpa membaca pengingat ini."

* **\[A3 Preferensi nonaktif\]**: Kartu Pengingat Non-Esensial di daftar, status Nonaktif $\rightarrow$ "Pengingat non-esensial sedang dinonaktifkan. Pemberitahuan keamanan dan status layanan tetap dikirim."

* **\[AC-4 Preferensi tersimpan\]**: Toast success + status kartu diperbarui $\rightarrow$ "Preferensi pengingat berhasil disimpan."

* **\[AC-4 Pengingat dinonaktifkan\]**: Toast success setelah toggle Nonaktif disimpan $\rightarrow$ "Pengingat non-esensial telah dinonaktifkan."

* **\[Gagal menyimpan preferensi\]**: Banner error di atas tombol Simpan Perubahan $\rightarrow$ "Preferensi belum tersimpan. Silakan coba lagi."

* **\[A5 Materi tidak lagi tersedia\]**: Banner warning di detail + tombol ke daftar $\rightarrow$ "Materi ini sudah tidak tersedia. Silakan pilih materi lain."

* **\[A6 Gagal memuat materi\]**: Banner error di area daftar + tombol Coba Lagi $\rightarrow$ "Materi belum dapat dimuat. Silakan coba lagi."

* **\[A7 Gagal mengambil preferensi\]**: Banner warning di atas daftar; materi tetap tampil, pengingat non-esensial tidak dikirim $\rightarrow$ "Preferensi pengingat belum dapat dipastikan. Materi tetap ditampilkan tanpa pengingat non-esensial."

* **\[Disclaimer edukatif\]**: Banner info di atas daftar (desktop) / kaki detail materi (mobile) $\rightarrow$ "Materi edukatif, bukan rekomendasi beli/jual atau jaminan imbal hasil."

* **\[Loading data\]**: Skeleton `#E2E8F0` pada kartu materi $\rightarrow$ "Memuat materi edukasi..."

* **\[Loading simpan\]**: Tombol Simpan Perubahan disabled + spinner $\rightarrow$ "Menyimpan..."