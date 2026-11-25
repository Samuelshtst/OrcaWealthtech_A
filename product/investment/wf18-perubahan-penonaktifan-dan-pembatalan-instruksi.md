# PB-18: Perubahan, Penonaktifan, dan Pembatalan Instruksi — Wireframe ASCII (Rute: /orca-stream/instruksi/[id])

## Mobile (390px)

```
A. DETAIL INSTRUKSI                    B. UBAH INSTRUKSI + RINGKASAN
┌────────────────────────────────┐     ┌────────────────────────────────┐
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ ≋ orca WEALTHTECH     [B2B2C]  │
│ [← Orca Stream]         [48px] │     │ [← Kembali]             [48px] │
├────────────────────────────────┤     ├────────────────────────────────┤
│ Kelola Instruksi Investasi     │     │ Ubah Instruksi                 │
│ ┌────────────────────────────┐ │     │ Metode kontribusi              │
│ │ Instruksi #INS-0001        │ │     │ [ Nominal | Persentase ] [48px]│
│ │ (● Aktif)                  │ │     │ Nominal kontribusi *           │
│ │ Kontribusi  Rp 500.000     │ │     │ [ Rp 750.000          ] [48px] │
│ │ Jadwal   Setiap tgl 25     │ │     │ Min Rp {min} – maks Rp {maks}  │
│ │ Berlaku sejak  Periode ini │ │     │ Frekuensi *                    │
│ │ Versi 2 · Diubah {tanggal} │ │     │ [ Bulanan             ▾ ] [48px]│
│ └────────────────────────────┘ │     │ Tanggal potongan *             │
│ (i) Batas pengajuan periode    │     │ [ 25                  ▾ ] [48px]│
│     ini: {tanggal cut-off}     │     │ (!) Cut-off terlewati. Perubahan│
│ [ Ubah Instruksi        ][48px]│     │     berlaku periode berikutnya. │
│ [ Nonaktifkan Instruksi ][48px]│     │ ┌ Ringkasan Perubahan ───────┐ │
│ [ Lihat status proses > ][48px]│     │ │ Kontribusi Rp 500.000 →    │ │
└────────────────────────────────┘     │ │            Rp 750.000      │ │
                                       │ │ Berlaku mulai {periode/tgl}│ │
C. NONAKTIFKAN INSTRUKSI               │ └────────────────────────────┘ │
┌────────────────────────────────┐     │ [ Simpan Perubahan      ][48px]│
│ ≋ orca WEALTHTECH     [B2B2C]  │     │ [ Batalkan              ][48px]│
│ [← Kembali]             [48px] │     └────────────────────────────────┘
├────────────────────────────────┤
│ Nonaktifkan Instruksi          │     D. MODAL BATALKAN
│ (!) Hanya menghentikan periode │     ┌────────────────────────────────┐
│ mendatang. Proses yang sudah   │     │ (!) Batalkan perubahan?        │
│ berjalan tidak ikut dibatalkan.│     │ Data yang Anda isi tidak       │
│ ┌ Ringkasan Penonaktifan ────┐ │     │ akan disimpan.                 │
│ │ Instruksi #INS-0001        │ │     │ [ Ya, Batalkan   ][48px] merah │
│ │ Berhenti mulai {periode}   │ │     │ [ Lanjutkan Mengubah ][48px]   │
│ └────────────────────────────┘ │     └────────────────────────────────┘
│ [ Ya, Nonaktifkan ][48px] merah│
│ [ Batalkan        ][48px]      │
└────────────────────────────────┘
```

## Desktop (1200px)

```
┌───────────────┬──────────────────────────────────────────────────────────────────────────────┐
│ ≋ orca        │ Orca Stream  /  Instruksi #INS-0001  /  Kelola                  [Sarah ▾]    │
│ WEALTHTECH    ├──────────────────────────────────────────────────────────────────────────────┤
│ [B2B2C]       │ Kelola Instruksi Investasi                              (● Aktif)            │
│               │                                                                              │
│ ▸ Dashboard   │ ┌─ Instruksi Saat Ini ───────────────┐ ┌─ Ubah Instruksi ─────────────────┐ │
│ ▸ Orca Stream │ │ Kontribusi    Rp 500.000           │ │ Metode  [ Nominal | Persentase ] │ │
│   [48px]      │ │ Jadwal        Setiap tgl 25        │ │                           [48px] │ │
│ ▸ Keluar Akun │ │ Berlaku sejak Periode berjalan     │ │ Nominal kontribusi *             │ │
│   [48px]      │ │ Versi 2 · Diubah {tanggal}         │ │ [ Rp 750.000              ][48px]│ │
│               │ │ (i) Batas pengajuan periode ini:   │ │ Min Rp {min} – maks Rp {maks}    │ │
│  (sidebar     │ │     {tanggal cut-off}              │ │ Frekuensi *                      │ │
│   240px,      │ │                                    │ │ [ Bulanan               ▾ ][48px]│ │
│   #0B192C)    │ │ [ Nonaktifkan Instruksi    ][48px] │ │ Tanggal potongan *               │ │
│               │ │ [ Lihat status proses >    ][48px] │ │ [ 25                    ▾ ][48px]│ │
│               │ └────────────────────────────────────┘ │ ┌ Ringkasan Perubahan ─────────┐ │ │
│               │                                        │ │ Rp 500.000 → Rp 750.000      │ │ │
│               │                                        │ │ Berlaku mulai {periode/tgl}  │ │ │
│               │                                        │ │ Dampak: {penjelasan periode} │ │ │
│               │                                        │ └──────────────────────────────┘ │ │
│               │                                        │ [ Simpan Perubahan ][48px]       │ │
│               │                                        │ [ Batalkan         ][48px]       │ │
│               │                                        └──────────────────────────────────┘ │
└───────────────┴──────────────────────────────────────────────────────────────────────────────┘

MODAL NONAKTIFKAN (overlay #0B192C 55%, kartu 480px)
┌──────────────────────────────────────────────┐
│ (!) Nonaktifkan instruksi investasi?         │
│ Berhenti mulai {periode/tanggal efektif}.    │
│ Proses yang sudah berjalan tidak dibatalkan. │
│ [ Ya, Nonaktifkan ][48px] merah              │
│ [ Batalkan        ][48px]                    │
└──────────────────────────────────────────────┘
```

## State & Validasi SA

- **[AF-01 Sesi tidak valid/akun nonaktif]**: Redirect ke Masuk $\rightarrow$ "Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan."
- **[AF-02 Bukan pemilik instruksi]**: Halaman penuh, tanpa data instruksi $\rightarrow$ "Anda tidak memiliki akses ke instruksi ini."
- **[AF-03 Instruksi tidak dapat diubah]**: Banner info + tombol Ubah/Nonaktifkan disabled $\rightarrow$ "Instruksi ini sedang diproses dan tidak dapat diubah saat ini."
- **[AF-04 Input tidak valid]**: Di bawah field terkait, border `#EF4444` $\rightarrow$ "Nominal harus antara Rp {min} dan Rp {maks}. Instruksi lama Anda tetap berlaku."
- **[AF-05 Cut-off terlewati]**: Banner warning di atas ringkasan $\rightarrow$ "Batas pengajuan periode ini sudah lewat. Perubahan Anda berlaku mulai periode berikutnya."
- **[AF-06 Batal sebelum konfirmasi]**: Modal Batalkan $\rightarrow$ "Batalkan perubahan? Data yang Anda isi tidak akan disimpan."
- **[AF-07 Persetujuan tidak valid/dicabut]**: Banner error + aksi disabled $\rightarrow$ "Persetujuan program Anda tidak berlaku, sehingga perubahan belum dapat diproses."
- **[EF-01 Status pemrosesan gagal dimuat]**: Banner error di kartu instruksi $\rightarrow$ "Status terbaru belum dapat dimuat. Coba Lagi."
- **[EF-02 Penyimpanan gagal]**: Banner error di atas tombol $\rightarrow$ "Permintaan belum tersimpan. Instruksi Anda sebelumnya tetap berlaku. Coba Lagi."
- **[EF-03 Respons partner gagal/timeout]**: Badge amber pada kartu $\rightarrow$ "Menunggu Verifikasi dari sistem pemroses. Kami belum dapat memastikan perubahan Anda berlaku."
- **[EF-04 Permintaan berulang]**: Tombol loading disabled $\rightarrow$ "Memproses... Mohon tunggu, jangan kirim ulang."
- **[EF-05 Cut-off berubah saat konfirmasi]**: Modal ringkasan diperbarui $\rightarrow$ "Periode berlaku berubah. Silakan tinjau ringkasan terbaru lalu konfirmasi kembali."
- **[EF-06 Nonaktif setelah proses berjalan]**: Teks dampak di halaman/modal Nonaktifkan $\rightarrow$ "Penonaktifan hanya menghentikan periode mendatang. Proses yang sudah berjalan tidak dibatalkan."
- **[AC-1 Ringkasan sebelum konfirmasi]**: Kartu Ringkasan Perubahan $\rightarrow$ "Periksa kembali perubahan Anda sebelum disimpan."
- **[AC-2 Perubahan tersimpan & terkonfirmasi]**: Toast success + badge (● Aktif) + versi baru $\rightarrow$ "Perubahan berhasil disimpan. Versi {n} kini tercatat di riwayat."
- **[AC-3 Penonaktifan diterima]**: Toast success + badge status $\rightarrow$ "Permintaan penonaktifan diterima. Instruksi berhenti mulai {periode}."
- **[AC-5 Gagal tidak tampil berhasil]**: Badge merah (Gagal), tanpa ikon sukses $\rightarrow$ "Perubahan belum berhasil. Silakan coba lagi."
- **[Loading data]**: Skeleton `#E2E8F0` pada kartu instruksi $\rightarrow$ "Memuat instruksi Anda..."
- **[Loading submit]**: Tombol Simpan Perubahan disabled + spinner $\rightarrow$ "Memproses..."