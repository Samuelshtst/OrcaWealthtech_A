# User Flow: Koneksi HRIS/Payroll (Mode Sandbox) — PB-14

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-14 — Koneksi HRIS/Payroll (Mode Sandbox)
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Admin perusahaan / petugas integrasi berwenang
- **Sistem eksternal:** HRIS/payroll sandbox perusahaan
- **Tujuan:** Memungkinkan perusahaan mengonfigurasi, menguji, dan memantau koneksi HRIS/payroll pada lingkungan sandbox dengan aman.

## 2. User Story
As a admin perusahaan atau petugas integrasi berwenang, I want to menghubungkan HRIS/payroll perusahaan ke lingkungan sandbox Orca, so that integrasi dapat diuji tanpa pemotongan gaji atau transaksi uang nyata.

## 3. Precondition
1. Pengguna telah login melalui PB-02 dan sesi masih valid.
2. Perusahaan telah terdaftar pada master `companies` melalui PB-07.
3. Pengguna memiliki kewenangan aktif terhadap perusahaan melalui PB-12 atau permission integrasi yang ditetapkan.
4. Perusahaan telah disetujui untuk melakukan uji integrasi.
5. Endpoint dan kredensial sandbox disediakan oleh vendor HRIS/payroll.
6. Secret vault/credential manager tersedia untuk menyimpan secret secara aman.
7. Layanan konektivitas sandbox dapat dijangkau oleh sistem Orca.

## 4. Main Flow

### 4.1 Membuka Menu Integrasi
1. Pengguna membuka menu **Integrasi HRIS/Payroll**.
2. Sistem memeriksa validitas sesi login.
3. Server membaca identitas pengguna dari sesi terautentikasi.
4. Server memeriksa role dan permission integrasi pengguna untuk perusahaan yang dipilih.
5. Server memvalidasi bahwa perusahaan telah disetujui untuk uji integrasi.
6. Sistem mengambil konfigurasi dan status integrasi milik perusahaan tersebut.
7. Sistem menampilkan daftar koneksi, environment, status, dan waktu pengujian/sinkronisasi terakhir tanpa menampilkan secret.

### 4.2 Membuat atau Memperbarui Konfigurasi Sandbox
1. Pengguna memilih **Tambah Integrasi** atau memilih konfigurasi untuk diperbarui.
2. Sistem menampilkan formulir konfigurasi sandbox.
3. Pengguna mengisi nama integrasi, penyedia HRIS/payroll, endpoint sandbox, metode autentikasi, dan kredensial sandbox.
4. Sistem memastikan environment bernilai `sandbox`.
5. Pengguna menyimpan konfigurasi dan memilih **Uji Koneksi**.
6. Server memvalidasi field wajib, format URL, HTTPS, domain/allowlist, dan metode autentikasi.
7. Server menolak endpoint produksi atau konfigurasi yang tidak memenuhi kebijakan keamanan.
8. Server mengirim secret ke secret vault dan menerima `credential_secret_ref`; secret tidak ditulis ke database aplikasi.
9. Sistem mengirim permintaan uji koneksi ke endpoint sandbox.

### 4.3 Menampilkan Hasil Uji Koneksi
1. HRIS/payroll sandbox mengembalikan respons uji.
2. Sistem membuat catatan `connection_test` pada `hris_payroll_sync_runs`.
3. Jika respons valid, sistem menyimpan/memperbarui konfigurasi pada `hris_payroll_integrations` dengan status `connected` dan waktu `last_tested_at`.
4. Jika respons gagal, sistem mencatat status percobaan `failed`, memperbarui status koneksi menjadi `error` atau tetap `disconnected`, dan menampilkan pesan aman.
5. Sistem menampilkan hasil uji tanpa mengungkap secret atau detail sensitif.

### 4.4 Menjalankan Sinkronisasi Data Uji
1. Pengguna memilih **Sinkronisasi Uji** pada koneksi berstatus `connected`.
2. Sistem memvalidasi ulang permission, status koneksi, dan environment `sandbox`.
3. Sistem menyiapkan/mengirim payload simulasi sesuai kontrak integrasi yang disepakati.
4. HRIS/payroll sandbox memproses permintaan uji dan mengembalikan respons.
5. Sistem memvalidasi respons dan memastikan data yang diterima merupakan data uji.
6. Sistem menyimpan catatan `sandbox_sync` pada `hris_payroll_sync_runs`, termasuk waktu mulai/selesai, jumlah record yang diterima/ditolak, serta ringkasan yang telah disanitasi.
7. Sistem memperbarui `last_sync_at` pada konfigurasi integrasi.
8. Sistem menampilkan ringkasan hasil sinkronisasi dan waktu pembaruan.

### 4.5 Melihat Status dan Riwayat
1. Pengguna membuka detail integrasi.
2. Sistem mengambil status koneksi dan riwayat run berdasarkan `integration_id`.
3. Sistem menampilkan status, waktu uji terakhir, waktu sinkronisasi terakhir, jenis percobaan, hasil, serta kode error aman jika ada.
4. Pengguna dapat memilih uji ulang setelah memperbaiki konfigurasi atau penyebab kegagalan.

## 5. Alternative Flow dan Error Flow
- **AF-01 — Sesi tidak valid:** Sistem tidak menampilkan data integrasi dan mengarahkan pengguna untuk login kembali melalui PB-02.
- **AF-02 — Tidak memiliki kewenangan:** Sistem menolak akses dan tidak mengembalikan konfigurasi atau riwayat perusahaan.
- **AF-03 — Perusahaan belum disetujui:** Sistem menolak pembuatan/aktivasi koneksi dan menampilkan bahwa persetujuan uji integrasi diperlukan.
- **AF-04 — Field tidak lengkap atau format salah:** Sistem menandai field yang perlu diperbaiki; konfigurasi tidak diaktifkan.
- **AF-05 — Endpoint produksi/non-sandbox:** Sistem menolak endpoint atau credential yang bukan sandbox; tidak ada permintaan koneksi yang diteruskan.
- **AF-06 — Endpoint/kredensial tidak valid:** Sistem mencatat uji gagal, tidak menetapkan status `connected`, dan menampilkan pesan tanpa membocorkan secret.
- **AF-07 — Secret vault gagal:** Sistem tidak menyimpan konfigurasi aktif dan meminta pengguna mencoba kembali; secret tidak dicatat ke log.
- **AF-08 — Sinkronisasi gagal/timeout:** Sistem menyimpan run berstatus `failed`, ringkasan aman, dan waktu percobaan; pengguna dapat mencoba kembali.
- **AF-09 — Koneksi terputus:** Sistem memperbarui status menjadi `disconnected` atau `error`; hasil payroll/investasi tidak boleh dianggap berhasil.
- **AF-10 — Data bukan data uji:** Sistem menolak atau mengarantina data yang tidak sesuai kebijakan sandbox; data tidak diteruskan ke proses payroll atau investasi nyata.
- **EF-01 — Database gagal:** Sistem menampilkan pesan bahwa proses belum berhasil; tidak menampilkan konfirmasi penyimpanan atau sinkronisasi berhasil jika transaksi database gagal.
- **EF-02 — Akses lintas perusahaan:** Server menolak permintaan dan tidak mengembalikan konfigurasi maupun riwayat milik perusahaan lain.

## 6. Flowchart
Diagram berikut menggambarkan alur utama dan percabangan kegagalan PB-14. Mermaid ini menjadi acuan untuk file PNG, Mermaid, dan Graphviz terpisah.

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka menu Integrasi HRIS/Payroll]
    B --> C{Sesi login valid?}
    C -- Tidak --> D[Arahkan ke Login PB-02]
    D --> Z([Selesai])
    C -- Ya --> E[Server membaca identitas dan memeriksa permission perusahaan]
    E --> F{Pengguna berwenang?}
    F -- Tidak --> G[Tolak akses dan jangan tampilkan data perusahaan]
    G --> Z
    F -- Ya --> H{Perusahaan disetujui untuk uji integrasi?}
    H -- Tidak --> I[Tolak aktivasi dan minta persetujuan uji]
    I --> Z
    H -- Ya --> J[Tampilkan konfigurasi dan status tanpa secret]
    J --> K{Pilih tindakan?}

    K -- Lihat status/riwayat --> L[Ambil status dan riwayat berdasarkan integration_id]
    L --> M[Tampilkan status, waktu, hasil, dan kode error aman]
    M --> Z

    K -- Tambah/perbarui konfigurasi --> N[Input provider, endpoint sandbox, auth, dan credential]
    N --> O{Environment sandbox dan input valid?}
    O -- Tidak --> P[Tampilkan kesalahan; minta perbaikan input]
    P --> N
    O -- Ya --> Q[Kirim secret ke vault dan terima credential_secret_ref]
    Q --> R{Secret vault berhasil?}
    R -- Tidak --> S[Tolak penyimpanan aktif; tampilkan kegagalan aman]
    S --> Z
    R -- Ya --> T[Kirim uji koneksi ke endpoint sandbox]
    T --> U[Catat connection_test pada hris_payroll_sync_runs]
    U --> V{Respons koneksi valid?}
    V -- Tidak --> W[Simpan run failed; status error/disconnected]
    W --> X[Tampilkan hasil uji gagal tanpa secret]
    X --> Z
    V -- Ya --> Y[Simpan konfigurasi; status connected; perbarui last_tested_at]
    Y --> AA[Tampilkan koneksi berhasil]
    AA --> AB{Jalankan sinkronisasi uji?}
    AB -- Tidak --> AC[Tampilkan status dan riwayat]
    AC --> Z
    AB -- Ya --> AD[Validasi ulang permission, status connected, dan sandbox]
    AD --> AE[Kirim payload data simulasi ke HRIS/payroll sandbox]
    AE --> AF{Respons valid dan data merupakan data uji?}
    AF -- Tidak --> AG[Catat run failed; sanitasi ringkasan; status error/disconnected bila perlu]
    AG --> AH[Tampilkan kegagalan sinkronisasi]
    AH --> Z
    AF -- Ya --> AI[Simpan hasil sandbox_sync dan perbarui last_sync_at]
    AI --> AJ[Tampilkan ringkasan hasil sinkronisasi]
    AJ --> Z
```

## 7. Postconditions
- Konfigurasi valid tersimpan dengan environment `sandbox`.
- Referensi secret tersimpan; nilai secret tidak berada di database aplikasi, UI, maupun log.
- Status koneksi dan riwayat uji/sinkronisasi dapat ditelusuri.
- Data hasil sinkronisasi hanya diperlakukan sebagai data simulasi.
- Tidak terjadi pemotongan gaji, transfer dana, atau transaksi investasi nyata.
- PB-16–PB-19 tidak menerima status keberhasilan transaksi hanya berdasarkan hasil uji PB-14.

## 8. Acceptance Criteria
1. Given perusahaan disetujui untuk uji integrasi dan pengguna berwenang, When konfigurasi sandbox valid dimasukkan dan uji koneksi berhasil, Then koneksi tersimpan dengan status terhubung.
2. Given kredensial atau endpoint tidak valid, When koneksi diuji, Then kegagalan ditampilkan tanpa mengekspos rahasia integrasi.
3. Given koneksi aktif, When sinkronisasi uji dijalankan, Then waktu dan hasil sinkronisasi ditampilkan.
4. Given koneksi terputus, When kegagalan terdeteksi, Then status diperbarui dan instruksi payroll tidak dianggap berhasil.

## 9. Scope Boundary
**Termasuk:** konfigurasi sandbox, uji koneksi, sinkronisasi data simulasi, status dan riwayat integrasi, serta pengamanan credential.

**Tidak termasuk:** koneksi produksi, payroll cut-off, pemotongan gaji, transfer uang, pembuatan instruksi investasi, eksekusi transaksi investasi, dan pemrosesan payroll nyata.

## 10. Handoff / Ketergantungan
- **PB-07:** master data perusahaan (`companies`).
- **PB-12:** kewenangan admin perusahaan (`company_admin_memberships`) dan permission pengelolaan integrasi.
- **PB-06:** keanggotaan karyawan (`employee_company_memberships`) hanya jika dibutuhkan dalam data simulasi.
- **PB-13:** pengelolaan undangan/peserta, bukan sumber credential.
- **PB-16–PB-19:** persetujuan, instruksi, dan status transaksi memiliki alur serta penyimpanan masing-masing.
- **PB-25:** audit aktivitas konfigurasi dan pengujian.

## 11. Asumsi dan Klarifikasi
1. Vendor HRIS/payroll, protokol, dan kontrak API belum ditentukan pada backlog.
2. Sumber final status persetujuan perusahaan untuk uji integrasi perlu ditentukan.
3. Permission petugas integrasi non-admin perlu ditetapkan, termasuk pihak yang memberi dan mencabut kewenangan.
4. Format payload sintetis, field minimum, dan pemetaan data perlu disepakati.
5. Secret vault, rotasi credential, timeout, rate limit, dan retensi riwayat perlu ditentukan bersama tim keamanan.
6. Status `error` dan `disconnected` perlu dipetakan secara konsisten terhadap jenis kegagalan.

## 12. Referensi
- Product Backlog Orca Wealthtech — PB-14.
- Matriks 25 fitur Orca Wealthtech — PB-14: Medium, MVP - Should Have, database perlu.
- PB-07, PB-12, PB-06, PB-13, PB-16–PB-19, dan PB-25.
