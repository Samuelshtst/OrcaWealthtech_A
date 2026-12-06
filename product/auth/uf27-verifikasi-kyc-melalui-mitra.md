# UF27 – Verifikasi KYC melalui Mitra

## 1. Informasi Fitur
- **ID:** PB-27
- **Nama fitur:** Verifikasi KYC melalui Mitra
- **Aktor utama:** Karyawan dan customer individu
- **Aktor pendukung:** Orca System dan mitra KYC
- **Prioritas:** High
- **Kategori MVP:** Must Have
- **Database:** Perlu

Fitur ini mengelola pengajuan verifikasi identitas kepada mitra KYC, pencatatan respons mitra, serta penyajian status dan tindak lanjut kepada pengguna.

## 2. Precondition
1. Pengguna telah memiliki akun Orca dan berhasil login.
2. Pengguna merupakan karyawan atau customer individu yang akan menggunakan fitur investasi.
3. Data dasar profil pengguna tersedia dari proses registrasi dan onboarding sebelumnya.
4. Pengguna belum memiliki status KYC berhasil yang masih berlaku, atau mitra meminta verifikasi ulang.
5. Layanan mitra KYC tersedia; pada prototype, layanan dapat menggunakan simulator.

## 3. Main Flow
1. Pengguna membuka menu atau bagian verifikasi identitas pada proses onboarding.
2. Sistem menampilkan tujuan KYC, jenis data yang akan digunakan, mitra pemroses, serta informasi privasi dan persetujuan.
3. Pengguna membaca informasi dan memberikan persetujuan eksplisit untuk melanjutkan.
4. Sistem memeriksa kelengkapan data minimum yang dibutuhkan.
5. Pengguna melengkapi data atau mengunggah dokumen identitas sesuai kebutuhan alur mitra.
6. Sistem membuat permintaan KYC dengan ID referensi internal dan mengirimkan data yang diperlukan ke mitra melalui integrasi yang tersedia.
7. Sistem menyimpan referensi permintaan mitra dan mengatur status awal menjadi **Menunggu**.
8. Mitra memproses pemeriksaan dan mengirimkan hasil atau pembaruan status.
9. Sistem memvalidasi keterkaitan respons dengan permintaan KYC pengguna yang benar.
10. Sistem memperbarui status menjadi **Berhasil**, **Perlu Perbaikan**, atau **Ditolak** sesuai respons mitra yang tervalidasi.
11. Pengguna melihat status dan instruksi tindak lanjut pada halaman verifikasi identitas.

## 4. Alternative Flow dan Error Flow
### A. Pengguna tidak menyetujui pemrosesan data
1. Pengguna tidak memberikan persetujuan.
2. Sistem tidak mengirim data ke mitra.
3. Status pengajuan tidak dibuat sebagai pengajuan aktif; pengguna tetap dapat kembali ke halaman informasi KYC.

### B. Data belum lengkap
1. Sistem menemukan data wajib belum tersedia atau format tidak sesuai.
2. Sistem menampilkan bagian yang perlu dilengkapi.
3. Pengguna memperbaiki data dan mengirim ulang setelah validasi lokal berhasil.

### C. Mitra meminta perbaikan
1. Mitra mengembalikan status **Perlu Perbaikan** beserta kode/alasan yang aman ditampilkan.
2. Sistem menyimpan respons dan menampilkan informasi yang diperlukan kepada pengguna.
3. Pengguna memperbarui data/dokumen yang diminta dan mengajukan pemeriksaan ulang.
4. Riwayat pengajuan sebelumnya tetap tersimpan.

### D. Mitra menolak verifikasi
1. Mitra mengembalikan status **Ditolak**.
2. Sistem menyimpan status dan alasan yang boleh diinformasikan.
3. Sistem menampilkan bahwa pengguna belum dapat melanjutkan transaksi yang mensyaratkan KYC berhasil.
4. Pengajuan ulang hanya tersedia jika diperbolehkan oleh kebijakan mitra.

### E. Timeout atau layanan mitra tidak tersedia
1. Sistem tidak menerima respons yang dapat diverifikasi dalam batas waktu.
2. Sistem mencatat kegagalan komunikasi dan mempertahankan status **Menunggu** atau menandai gangguan teknis secara terpisah.
3. Sistem tidak mengubah status menjadi berhasil.
4. Pengguna mendapat informasi untuk mencoba kembali nanti; pengiriman ulang harus menggunakan kontrol idempotensi agar tidak membuat pengajuan ganda.

### F. Respons mitra tidak valid atau tidak cocok
1. Sistem mendeteksi referensi tidak dikenal, signature tidak valid, atau identitas permintaan tidak cocok.
2. Sistem menolak pembaruan status, mencatat kejadian untuk pemeriksaan, dan tidak menampilkan status berhasil.
3. Kasus diteruskan ke proses penanganan teknis/operasional.

## 5. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna membuka verifikasi KYC]
    B --> C[Sistem menampilkan informasi dan persetujuan]
    C --> D{Pengguna setuju?}
    D -- Tidak --> E[Tidak mengirim data ke mitra]
    E --> Z([Selesai])
    D -- Ya --> F[Validasi kelengkapan data]
    F --> G{Data lengkap?}
    G -- Tidak --> H[Tampilkan data yang perlu dilengkapi]
    H --> F
    G -- Ya --> I[Buat referensi dan kirim permintaan KYC]
    I --> J{Respons mitra diterima dan valid?}
    J -- Tidak/timeout --> K[Catat gangguan, status bukan berhasil]
    K --> L[Tampilkan status menunggu/gangguan]
    L --> Z
    J -- Ya --> M{Hasil KYC}
    M -- Berhasil --> N[Simpan status berhasil]
    M -- Perlu perbaikan --> O[Simpan alasan dan minta perbaikan]
    M -- Ditolak --> P[Simpan status ditolak]
    N --> Q[Tampilkan status kepada pengguna]
    O --> Q
    P --> Q
    Q --> Z
```

## 6. Postcondition
- Permintaan KYC dan referensi mitra tersimpan serta terhubung dengan akun pengguna.
- Status terakhir KYC tercatat sesuai respons mitra yang tervalidasi.
- Riwayat perubahan status dan pengajuan ulang dapat ditelusuri.
- Status KYC berhasil hanya diberikan berdasarkan konfirmasi mitra yang valid.
- Fitur transaksi yang mensyaratkan KYC dapat memeriksa status ini sebelum melanjutkan.

## 7. Acceptance Criteria
1. Given pengguna telah login dan memenuhi prasyarat onboarding, When memulai KYC, Then sistem menampilkan informasi data dan persetujuan yang diperlukan sebelum data dikirim.
2. Given data KYC dikirim ke layanan mitra simulasi, When mitra mengembalikan hasil, Then sistem menyimpan referensi dan status KYC seperti menunggu, berhasil, perlu perbaikan, atau ditolak.
3. Given KYC memerlukan perbaikan, When pengguna membuka status KYC, Then sistem menampilkan alasan atau data yang perlu dilengkapi tanpa mengungkap informasi yang tidak diperlukan.
4. Given KYC belum berhasil, When pengguna mencoba memulai transaksi yang mensyaratkan KYC, Then sistem menahan proses transaksi dan menampilkan langkah berikutnya.
5. Given layanan KYC tidak tersedia atau mengalami timeout, When permintaan diproses, Then status tidak boleh ditampilkan sebagai berhasil.

## 8. Scope Boundary
### Termasuk
- Informasi dan persetujuan pemrosesan data KYC.
- Validasi kelengkapan data sebelum pengiriman.
- Pengiriman permintaan dan pencatatan referensi mitra.
- Penerimaan dan pemetaan status KYC.
- Tampilan status, alasan perbaikan, dan tindak lanjut.
- Penanganan timeout, respons tidak valid, dan pengajuan ulang sesuai aturan mitra.

### Tidak termasuk
- Menentukan sendiri kelayakan identitas atau menggantikan pemeriksaan mitra.
- Menyimpan data biometrik mentah atau dokumen sensitif melebihi kebutuhan dan kebijakan retensi.
- Membuka akun investor pada mitra (PB-28).
- Memberikan rekomendasi investasi.
- Menjamin hasil KYC dalam jangka waktu tertentu.
- Integrasi produksi dengan mitra tertentu sebelum pemilihan, kontrak, dan kesiapan kepatuhan disetujui.

## 9. Dependencies
- **PB-04 – Register:** sumber akun dan data dasar pengguna.
- **PB-05 – Pemilihan dan Validasi Jenis Akun:** menentukan tipe pengguna.
- **PB-06 – Pendaftaran dan Verifikasi Karyawan:** mendukung data karyawan bila relevan.
- **PB-08 – Pendaftaran Customer Individu:** mendukung data customer individu.
- **PB-09 – Profil dan Pengaturan Akun:** sumber data profil yang dapat dilengkapi.
- **PB-26 – Verifikasi OTP Registrasi:** memastikan kontak terverifikasi sesuai aturan onboarding.
- **PB-28 – Pembukaan dan Pengaitan Akun Investor:** menggunakan status KYC yang memenuhi syarat.
- **PB-29 dan fitur transaksi berikutnya:** memeriksa status KYC sebelum transaksi yang mensyaratkannya.
- **PB-25 – Keamanan Akun, Privasi, dan Audit Aktivitas:** perlindungan akses dan pencatatan aktivitas.

## 10. Catatan Implementasi
- Status minimal: `NOT_STARTED`, `PENDING`, `APPROVED`, `NEEDS_CORRECTION`, `REJECTED`, dan `ERROR` (gangguan teknis sebaiknya dibedakan dari keputusan mitra).
- Simpan status internal yang terstandar dan status asli dari mitra secara terpisah.
- Gunakan request ID unik, idempotency key, validasi webhook/callback, dan pencatatan waktu.
- Batasi akses ke dokumen identitas dan data pribadi berdasarkan role; hindari menampilkan data sensitif penuh pada layar status.
- Terapkan enkripsi saat transit dan saat tersimpan, kebijakan retensi/penghapusan, serta audit akses.
- Untuk prototype, hasil mitra dapat disimulasikan melalui skenario status. UI harus memberi penanda simulasi dan tidak menyebutnya sebagai KYC resmi.
- Nama mitra, atribut data wajib, format dokumen, masa berlaku hasil, dan aturan pengajuan ulang harus dikonfirmasi pada mitra yang dipilih sebelum produksi.
