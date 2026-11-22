# PB-03: Logout — Wireframe ASCII (Rute: /keluar)

## Mobile (390px)

```text
Layar 1 · Menu profil terbuka (Default)
┌──────────────────────────────────────┐
│  [Logo] orca WEALTHTECH     [ BS ]   │  ◄ Tombol profil [48px]
├──────────────────────────────────────┤
│                                      │
│      ┌────────────────────────────┐  │
│      │ Budi Santoso               │  │
│      │ budi.santoso@contoh.co.id  │  │
│      ├────────────────────────────┤  │
│      │ (LogOut) Keluar Akun       │  │  ◄ Keluar Akun [48px] · teks/ikon #EF4444
│      └────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │ Ringkasan Portofolio           │  │
│  │ [Konten dashboard]             │  │
│  └────────────────────────────────┘  │
│                                      │
└──────────────────────────────────────┘

Layar 2 · Dialog konfirmasi
┌──────────────────────────────────────┐
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░┌────────────────────────────────┐░░│
│░░│ (AlertTriangle)                │░░│
│░░│ Keluar dari akun?              │░░│
│░░│ Sesi Anda di perangkat ini akan│░░│
│░░│ diakhiri. Anda perlu masuk lagi│░░│
│░░│ untuk membuka dashboard.       │░░│
│░░│                                │░░│
│░░│ ┌────────────────────────────┐ │░░│  ◄ Banner galat E1/E2 (opsional)
│░░│ │ (!) Banner galat           │ │░░│
│░░│ └────────────────────────────┘ │░░│
│░░│                                │░░│
│░░│ ┌────────────────────────────┐ │░░│
│░░│ │         Ya, Keluar         │ │░░│  ◄ Destruktif #EF4444 [48px]
│░░│ └────────────────────────────┘ │░░│
│░░│ ┌────────────────────────────┐ │░░│
│░░│ │           Batal            │ │░░│  ◄ Sekunder [48px]
│░░│ └────────────────────────────┘ │░░│
│░░│                                │░░│
│░░└────────────────────────────────┘░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
└──────────────────────────────────────┘
```

## Desktop (1200px)

```text
Layar 1 · Menu profil terbuka (Default)
┌────────────────────────┬─────────────────────────────────────────────────────────────────────────┐
│  [Logo putih] orca     │  Dashboard                                     [ BS  Budi Santoso  v ]  │  ◄ Tombol profil [48px]
│  WEALTHTECH  [B2B2C]   │                                                                         │
│                        ├─────────────────────────────────────────────────────────────────────────┤
│  [Item menu]           │                                     ┌────────────────────────────────┐  │  ◄ Item menu dashboard [48px]
│  [Item menu]           │                                     │ Budi Santoso                   │  │
│                        │                                     │ budi.santoso@contoh.co.id      │  │
│                        │                                     ├────────────────────────────────┤  │
│                        │                                     │ (LogOut) Keluar Akun           │  │  ◄ Keluar Akun [48px] · teks/ikon #EF4444
│                        │                                     └────────────────────────────────┘  │
│                        │  ┌────────────────────────────────────────┐                             │
│                        │  │ Ringkasan Portofolio                   │                             │
│                        │  │ [Konten dashboard]                     │                             │
│                        │  └────────────────────────────────────────┘                             │
│                        │                                                                         │
└────────────────────────┴─────────────────────────────────────────────────────────────────────────┘
  Sidebar: bg #0B192C (lebar 240px)

Layar 2 · Dialog konfirmasi
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░┌──────────────────────────────────────────────────┐░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│  (AlertTriangle)  Keluar dari akun?              │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│  Sesi Anda di perangkat ini akan diakhiri. Anda  │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│  perlu masuk lagi untuk membuka dashboard.       │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│                                                  │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│  ┌────────────────────────────────────────────┐  │░░░░░░░░░░░░░░░░░░░░░░░│  ◄ Banner galat E1/E2 (opsional)
│░░░░░░░░░░░░░░░░░░░░░░░│  │ (!) Banner galat                           │  │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│  └────────────────────────────────────────────┘  │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│                                                  │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│              ┌────────────┐  ┌────────────────┐  │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│              │   Batal    │  │   Ya, Keluar   │  │░░░░░░░░░░░░░░░░░░░░░░░│  ◄ Batal [48px] · Ya, Keluar (destruktif #EF4444) [48px]
│░░░░░░░░░░░░░░░░░░░░░░░│              └────────────┘  └────────────────┘  │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░│                                                  │░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░└──────────────────────────────────────────────────┘░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

## State & Validasi SA

- [Default]: Menu profil, item terbawah -> "Keluar Akun"
- [Focus]: Tombol profil, "Keluar Akun", dan tombol dialog -> (tanpa teks, ring #48CFCB 2px)
- [Dialog Konfirmasi]: Modal tengah di atas scrim #0B192C 55% -> "Keluar dari akun?" · "Sesi Anda di perangkat ini akan diakhiri. Anda perlu masuk lagi untuk membuka dashboard." · "Ya, Keluar" / "Batal"
- [Batal]: Dialog tertutup, pengguna tetap di dashboard, sesi tetap aktif -> (tanpa pesan)
- [Loading]: Tombol "Ya, Keluar" disabled + spinner, "Batal" disabled -> "Memproses..."
- [Berhasil · AC1/AC3/AC6]: Redirect ke /masuk (PB-02), toast sukses #10B981 hanya setelah server mengonfirmasi sesi dicabut -> "Anda telah keluar dari akun."
- [A1 Sesi kedaluwarsa/tidak valid · AC4]: Tanpa galat di dialog; sesi lokal dibersihkan, redirect ke /masuk, banner info #0284C7 -> "Sesi Anda telah berakhir. Silakan masuk kembali."
- [A2 Permintaan berulang]: Tombol disabled selama proses; hasil idempotent sama dengan Berhasil -> "Anda telah keluar dari akun."
- [E1 Gangguan layanan · AC5]: Banner error #FEF2F2 di dalam dialog, dialog tetap terbuka, "Ya, Keluar" berganti "Coba Lagi" -> "Keluar belum dapat dikonfirmasi karena layanan sedang terganggu. Silakan coba lagi."
- [E2 Gagal mengakhiri sesi di server]: Banner error di dalam dialog, tanpa redirect, "Ya, Keluar" berganti "Coba Lagi" -> "Keluar belum berhasil. Sesi Anda belum dapat diakhiri. Silakan coba lagi."
- [Akses privat setelah Logout · AC2]: Redirect ke /masuk, banner info -> "Silakan masuk untuk melanjutkan."
- [Empty]: Tidak berlaku (tidak ada daftar data pada fitur ini) -> (tanpa teks)