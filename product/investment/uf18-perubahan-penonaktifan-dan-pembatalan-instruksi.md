# User Flow: Perubahan, Penonaktifan, dan Pembatalan Instruksi — PB-18

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-18 — Perubahan, Penonaktifan, dan Pembatalan Instruksi
- **Urutan:** 18
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan peserta program yang memiliki instruksi investasi berkala
- **Sistem pendukung:** Instruksi PB-17, status persetujuan PB-16, konfigurasi program dan payroll cut-off, integrasi HRIS/payroll atau partner sesuai kesiapan, serta pencatatan aktivitas
- **Tujuan:** Memungkinkan karyawan mengubah atau menonaktifkan instruksi dengan ringkasan, konfirmasi, periode efektif, dan pencatatan perubahan yang dapat ditelusuri.

## 2. Precondition
1. Karyawan telah login melalui PB-02 dan sesi masih valid.
2. Akun karyawan aktif dan memiliki keanggotaan program yang relevan.
3. Karyawan merupakan pemilik instruksi PB-17 yang akan dikelola.
4. Instruksi tersedia dan statusnya mengizinkan perubahan atau penonaktifan.
5. Aturan program, payroll cut-off, kalender periode, dan batas kontribusi tersedia serta tervalidasi.
6. Status persetujuan PB-16 dapat diperiksa dan kebijakan pencabutan persetujuan telah ditetapkan.
7. Jika perubahan harus diteruskan ke HRIS/payroll atau partner, koneksi dan lingkungan integrasi telah dikonfigurasi sesuai kewenangan. Penggunaan sandbox bukan bukti pemrosesan payroll nyata.

## 3. Main Flow

### 3.1 Membuka Instruksi
1. Karyawan membuka menu Orca Stream dan memilih instruksi yang ingin dikelola.
2. Sistem memvalidasi sesi, status akun, peran, dan kepemilikan instruksi.
3. Server mengambil data instruksi, versi terakhir, status pemrosesan, dan periode efektif.
4. Server memeriksa apakah instruksi masih dapat diubah atau dinonaktifkan.
5. Sistem menampilkan ringkasan instruksi dan tindakan yang tersedia.

### 3.2 Mengubah Instruksi
1. Karyawan memilih tindakan **Ubah Instruksi**.
2. Sistem menampilkan field yang dapat diubah sesuai konfigurasi program, misalnya nominal/persentase kontribusi dan jadwal.
3. Karyawan mengubah nilai yang diperlukan.
4. Server memvalidasi format, batas kontribusi, metode, frekuensi, tanggal efektif, status persetujuan, dan payroll cut-off.
5. Sistem menentukan periode efektif. Jika cut-off periode berjalan telah terlewati, perubahan dijadwalkan untuk periode berikutnya sesuai aturan program.
6. Sistem menampilkan ringkasan nilai lama, nilai baru, tanggal efektif, dan dampak periode.
7. Karyawan meninjau ringkasan sebelum konfirmasi.

### 3.3 Menonaktifkan Instruksi
1. Karyawan memilih tindakan **Nonaktifkan Instruksi**.
2. Sistem menjelaskan dampak penonaktifan, termasuk periode mulai berhenti dan kemungkinan proses yang sudah melewati batas pemrosesan.
3. Server memeriksa cut-off dan status pemrosesan terakhir.
4. Sistem menampilkan ringkasan permintaan penonaktifan serta tanggal/periode efektif.
5. Karyawan mengonfirmasi permintaan.

### 3.4 Menyimpan dan Memproses Permintaan
1. Setelah konfirmasi, server memvalidasi ulang sesi, kepemilikan, status instruksi, persetujuan, aturan program, dan cut-off.
2. Server menyimpan permintaan perubahan/penonaktifan sebagai versi atau catatan perubahan baru tanpa menghapus versi sebelumnya.
3. Sistem memeriksa hasil penyimpanan dan membuat referensi permintaan.
4. Jika integrasi tersedia dan diizinkan, permintaan diteruskan ke sistem pemroses/partner sesuai mekanisme yang disepakati; jika belum, status menunggu tindak lanjut ditampilkan.
5. Sistem hanya memperbarui status menjadi terkonfirmasi setelah menerima respons yang sah.
6. Status dan riwayat pemrosesan selanjutnya ditampilkan melalui PB-19.

## 4. Alternative Flow dan Error Flow
- **AF-01 — Sesi tidak valid/akun tidak aktif:** Sistem meminta login kembali atau menolak akses. Tidak ada perubahan tersimpan.
- **AF-02 — Bukan pemilik instruksi:** Sistem menolak akses dan tidak menampilkan atau mengubah data instruksi milik pengguna lain.
- **AF-03 — Instruksi tidak dapat diubah:** Sistem menjelaskan bahwa status instruksi atau tahap pemrosesan tidak lagi mengizinkan perubahan.
- **AF-04 — Input perubahan tidak valid:** Sistem menampilkan field dan aturan yang dilanggar; instruksi lama tetap berlaku.
- **AF-05 — Cut-off telah terlewati:** Sistem menjelaskan bahwa perubahan atau penonaktifan berlaku pada periode berikutnya sesuai aturan program.
- **AF-06 — Karyawan membatalkan sebelum konfirmasi:** Permintaan tidak dibuat dan instruksi yang ada tidak berubah.
- **AF-07 — Persetujuan tidak valid/dicabut:** Sistem menerapkan kebijakan program yang telah ditetapkan dan tidak mengaktifkan perubahan yang bertentangan dengan persetujuan.
- **EF-01 — Status pemrosesan tidak dapat diperoleh:** Sistem tidak mengasumsikan instruksi dapat diubah; tampilkan status terakhir dan minta pengguna mencoba kembali.
- **EF-02 — Penyimpanan gagal:** Permintaan ditandai gagal dan instruksi lama tidak dinyatakan berubah.
- **EF-03 — Respons partner gagal/timeout:** Sistem menampilkan menunggu konfirmasi atau gagal sesuai respons yang benar-benar diterima; tidak menampilkan berhasil.
- **EF-04 — Permintaan terkirim berulang:** Gunakan idempotency key atau deduplikasi agar tidak tercipta beberapa perubahan untuk tindakan yang sama.
- **EF-05 — Cut-off berubah saat konfirmasi:** Server menghitung ulang periode efektif; jika ringkasan berubah, minta konfirmasi ulang.
- **EF-06 — Penonaktifan diminta setelah proses periode berjalan dimulai:** Sistem menjelaskan bahwa penonaktifan hanya menghentikan periode mendatang sesuai batas pemrosesan dan tidak otomatis membatalkan proses yang sudah berjalan.

## 5. Flowchart
Flowchart menggambarkan pemeriksaan kepemilikan dan status instruksi, pemilihan perubahan atau penonaktifan, perhitungan cut-off, konfirmasi, penyimpanan versi, dan pembaruan status berdasarkan respons yang diterima.

```mermaid
flowchart TD
    A([Mulai]) --> B[Karyawan membuka instruksi Orca Stream]
    B --> C{Sesi valid dan pemilik instruksi?}
    C -- Tidak --> D[Tolak akses dan tampilkan pesan]
    C -- Ya --> E[Ambil instruksi dan status terbaru]
    E --> F{Instruksi dapat diubah?}
    F -- Tidak --> G[Tampilkan alasan/status instruksi]
    G --> Z([Selesai])
    F -- Ya --> H{Pilih tindakan}
    H -- Ubah --> I[Ubah nominal/persentase atau jadwal]
    H -- Nonaktifkan --> J[Ajukan penonaktifan]
    I --> K[Periksa aturan program dan payroll cut-off]
    J --> K
    K --> L{Cut-off periode berjalan terlewati?}
    L -- Ya --> M[Tetapkan efektif periode berikutnya]
    L -- Tidak --> N[Tetapkan efektif sesuai periode berjalan]
    M --> O[Tampilkan ringkasan perubahan dan tanggal efektif]
    N --> O
    O --> P{Karyawan mengonfirmasi?}
    P -- Tidak --> Q[Batalkan permintaan; instruksi tetap]
    Q --> Z
    P -- Ya --> R[Simpan permintaan dan versi perubahan]
    R --> S{Penyimpanan berhasil?}
    S -- Tidak --> T[Tampilkan gagal; jangan klaim berhasil]
    T --> Z
    S -- Ya --> U[Kirim/serahkan sesuai kesiapan integrasi]
    U --> V{Konfirmasi pemroses/partner diterima?}
    V -- Tidak --> W[Tampilkan menunggu konfirmasi/gagal sesuai respons]
    V -- Ya --> X[Perbarui status dan riwayat instruksi]
    W --> Y[Handoff status lanjutan ke PB-19]
    X --> Y
    Y --> Z

```

## 6. Postconditions
- **Perubahan berhasil disimpan:** Permintaan perubahan memiliki referensi, versi/snapshot, aktor, waktu, dan periode efektif.
- **Penonaktifan diajukan:** Permintaan penghentian periode mendatang tercatat; status akhir mengikuti konfirmasi pemroses/partner.
- **Cut-off terlewati:** Perubahan/penonaktifan dijadwalkan sesuai periode berikutnya yang berlaku.
- **Permintaan gagal:** Instruksi tidak ditampilkan sebagai berhasil diubah atau dinonaktifkan.
- **Versi lama:** Tetap dapat ditelusuri dan tidak ditimpa secara destruktif.
- **Handoff:** Status dan riwayat proses lanjutan ditampilkan melalui PB-19.

## 7. Acceptance Criteria
1. Given instruksi masih dapat diubah sebelum cut-off, When nominal/jadwal diubah, Then ringkasan perubahan ditampilkan sebelum konfirmasi.
2. Given perubahan dikonfirmasi, When tersimpan, Then status dan riwayat instruksi diperbarui.
3. Given karyawan menonaktifkan instruksi, When permintaan diterima, Then instruksi periode berikutnya dihentikan sesuai batas pemrosesan.
4. Given cut-off payroll terlewati, When perubahan diajukan, Then sistem menjelaskan perubahan berlaku periode berikutnya.
5. Given permintaan gagal, When respons gagal diterima, Then status tidak ditampilkan sebagai berhasil.

## 8. Scope Boundary
**Termasuk:** melihat instruksi sendiri, perubahan nominal/persentase/jadwal yang diizinkan, penonaktifan, pemeriksaan payroll cut-off, penentuan periode efektif, ringkasan dan konfirmasi, pencatatan versi/riwayat perubahan, serta penerusan permintaan sesuai kesiapan integrasi.

**Tidak termasuk:** pembuatan instruksi baru (PB-17), pemantauan lengkap riwayat transaksi dan rekonsiliasi partner (PB-19), pemotongan gaji nyata, transfer dana, transaksi investasi oleh Orca, dan ringkasan portofolio (PB-20).

## 9. Handoff / Ketergantungan
- **PB-02:** autentikasi dan sesi pengguna.
- **PB-06/PB-13:** status keanggotaan karyawan dan peserta program.
- **PB-14:** koneksi HRIS/payroll sandbox untuk pengujian integrasi; bukan bukti pemotongan payroll nyata.
- **PB-16:** status persetujuan dan kebijakan pencabutan persetujuan.
- **PB-17:** sumber instruksi investasi berkala yang dikelola.
- **PB-19:** menampilkan status dan riwayat permintaan/perubahan serta pembaruan dari sistem pemroses/partner.
- **PB-25:** keamanan, privasi, dan audit aktivitas perubahan.

## 10. Asumsi dan Klarifikasi
1. Nilai minimum/maksimum, metode kontribusi, frekuensi, dan field yang boleh diubah mengikuti konfigurasi program PB-17.
2. Definisi payroll cut-off, zona waktu, kalender payroll, hari libur, dan batas pemrosesan harus ditetapkan oleh perusahaan serta penyedia HRIS/payroll.
3. Perlu dipastikan apakah penonaktifan dapat dibatalkan atau instruksi harus dibuat ulang melalui PB-17.
4. Perlu ditetapkan status instruksi dan status permintaan perubahan secara terpisah agar konsisten dengan PB-19.
5. Perlu dipastikan kapan perubahan dianggap diterima: saat tersimpan di Orca, saat terkirim, atau setelah dikonfirmasi sistem pemroses/partner.
6. Kebijakan pencabutan persetujuan PB-16 dan dampaknya pada instruksi aktif serta periode berjalan harus ditetapkan.
7. Perlu dipastikan apakah pembatalan berarti membatalkan permintaan yang belum diproses, menonaktifkan instruksi mendatang, atau keduanya. Backlog user story menyebut mengubah/menonaktifkan; perilaku pembatalan perlu dikonfirmasi.
8. Pengiriman ke integrasi pada MVP diasumsikan sandbox/simulasi sampai kesiapan legal, operasional, keamanan, dan partner produksi tervalidasi.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-18.
- Matriks 25 fitur Orca Wealthtech — PB-18: High, MVP - Must Have, database perlu.
- PRD Orca Wealthtech — Orca Stream, persetujuan eksplisit, payroll cut-off, dan batas peran Orca.
- PB-14 — Koneksi HRIS/Payroll (Mode Sandbox).
- PB-16 — Persetujuan Eksplisit Program Investasi.
- PB-17 — Pengaturan Instruksi Investasi Berkala.
- PB-19 — Status dan Riwayat Instruksi/Transaksi.
- PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas.
