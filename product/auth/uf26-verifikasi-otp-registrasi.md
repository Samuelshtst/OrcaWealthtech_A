# User Flow: Verifikasi OTP Registrasi (PB-26)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-26 — Verifikasi OTP Registrasi
- **Aktor:** Calon pengguna (karyawan, perwakilan perusahaan, atau customer individu)
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu

## 2. Precondition
1. Calon pengguna telah mengisi dan mengirim formulir registrasi melalui PB-04.
2. Sistem telah menerima data kontak yang diperlukan dan membuat konteks akun/registrasi dengan status menunggu verifikasi.
3. Sistem memiliki konteks jenis akun dari PB-05.
4. Minimal satu kanal pengiriman OTP yang dikonfigurasi tersedia; kanal dapat berupa email atau SMS/WhatsApp.
5. Pengguna belum menyelesaikan verifikasi kontak untuk proses registrasi tersebut.

## 3. Main Flow
1. Pengguna menyelesaikan pengiriman formulir registrasi pada PB-04.
2. Sistem membuat konteks verifikasi yang terhubung dengan akun/registrasi yang masih menunggu verifikasi.
3. Sistem memeriksa kontak dan kanal pengiriman yang tersedia.
4. Sistem membuat OTP baru, menyimpan representasi hash dan metadata masa berlaku, serta menandai OTP sebelumnya untuk proses verifikasi yang sama sebagai tidak berlaku.
5. Sistem mengirim OTP melalui kanal yang dipilih atau tersedia.
6. Sistem menampilkan halaman verifikasi OTP dan tujuan pengiriman dalam bentuk tersamarkan.
7. Pengguna menerima OTP dan memasukkan kode pada halaman verifikasi.
8. Sistem memeriksa keberadaan OTP aktif, kecocokan kode, masa berlaku, status penggunaan, dan batas percobaan.
9. Jika valid, sistem menandai verifikasi kontak sebagai berhasil dan mencatat waktu verifikasi.
10. Sistem memperbarui status proses registrasi agar dapat melanjutkan tahapan aktivasi berikutnya sesuai alur akun.
11. Sistem menampilkan konfirmasi bahwa kontak berhasil diverifikasi dan mengarahkan pengguna ke tahapan berikutnya.

## 4. Alternative Flow dan Error Flow
- **A1 — OTP salah:** Sistem menolak kode, menambah penghitung percobaan, dan menampilkan pesan bahwa kode tidak sesuai tanpa membocorkan detail sensitif.
- **A2 — OTP kedaluwarsa:** Sistem menolak kode dan menawarkan pengiriman ulang jika batas pengiriman masih tersedia.
- **A3 — OTP sudah digunakan atau dibatalkan:** Sistem menolak penggunaan ulang dan meminta pengguna meminta kode baru.
- **A4 — Pengguna meminta pengiriman ulang:** Sistem memeriksa cooldown dan batas pengiriman. Jika diizinkan, sistem menerbitkan OTP baru dan membatalkan OTP sebelumnya.
- **A5 — Batas percobaan tercapai:** Sistem menonaktifkan OTP terkait dan meminta pengguna menunggu atau memulai proses pengiriman ulang sesuai kebijakan.
- **A6 — Provider gagal atau timeout:** Sistem mencatat kegagalan pengiriman, mempertahankan status belum terverifikasi, dan menyediakan kanal alternatif hanya jika kanal tersebut aktif.
- **A7 — Tidak ada kanal yang tersedia:** Sistem tidak membuat status berhasil, menampilkan bahwa verifikasi belum dapat dikirim, dan mengarahkan pengguna mencoba kembali nanti atau menghubungi bantuan.
- **A8 — Sesi atau konteks registrasi tidak valid:** Sistem menolak verifikasi dan meminta pengguna mengulang proses melalui alur registrasi yang sah.
- **A9 — Pengguna mencoba mengaktifkan akun tanpa verifikasi:** Sistem menahan aktivasi dan mengarahkan pengguna kembali ke tahap verifikasi kontak.

## 5. Flowchart
```mermaid
flowchart TD
    A([Mulai]) --> B[Pengguna mengirim formulir registrasi PB-04]
    B --> C[Sistem membuat konteks registrasi menunggu verifikasi]
    C --> D{Kontak dan kanal tersedia?}
    D -- Tidak --> E[Tampilkan informasi kanal tidak tersedia]
    E --> F([Selesai sementara: belum terverifikasi])
    D -- Ya --> G[Buat OTP dan simpan hash serta masa berlaku]
    G --> H[Batalkan OTP lama untuk proses yang sama]
    H --> I[Kirim OTP melalui email atau SMS/WhatsApp]
    I --> J{Pengiriman berhasil?}
    J -- Tidak --> K[Catat kegagalan provider]
    K --> L[Tawarkan coba lagi atau kanal aktif lain]
    L --> D
    J -- Ya --> M[Tampilkan halaman verifikasi dan kontak tersamarkan]
    M --> N[Pengguna memasukkan OTP]
    N --> O{OTP valid, aktif, dan belum kedaluwarsa?}
    O -- Tidak --> P[Tambah percobaan dan tampilkan pesan]
    P --> Q{Batas percobaan tercapai?}
    Q -- Ya --> R[Nonaktifkan OTP dan tunggu pengiriman ulang]
    R --> S{Boleh kirim ulang?}
    Q -- Tidak --> N
    S -- Tidak --> T[Tampilkan waktu tunggu]
    T --> S
    S -- Ya --> G
    O -- Ya --> U[Tandai kontak terverifikasi]
    U --> V[Perbarui status registrasi]
    V --> W[Arahkan ke tahapan aktivasi berikutnya]
    W --> X([Selesai])
```

## 6. Postcondition
- Jika verifikasi berhasil, kontak yang diverifikasi memiliki status terverifikasi dan waktu verifikasinya tercatat.
- Status registrasi diperbarui agar proses aktivasi berikutnya dapat dilanjutkan.
- OTP yang berhasil digunakan tidak dapat digunakan kembali.
- OTP lama yang digantikan, kedaluwarsa, atau mencapai batas percobaan tidak dapat dipakai.
- Jika pengiriman atau verifikasi gagal, akun tetap belum terverifikasi.
- Metadata pengiriman dan hasil verifikasi tersedia untuk penelusuran tanpa menyimpan OTP asli.

## 7. Acceptance Criteria
1. Given pengguna mengirim formulir registrasi dengan kontak yang valid, When proses registrasi dilanjutkan, Then sistem membuat dan mengirim kode OTP melalui kanal yang dipilih atau tersedia.
2. Given pengguna memasukkan OTP yang benar dan belum kedaluwarsa, When kode diverifikasi, Then status kontak berubah menjadi terverifikasi dan proses registrasi dapat dilanjutkan.
3. Given pengguna memasukkan OTP yang salah atau kedaluwarsa, When verifikasi dilakukan, Then sistem menolak verifikasi dan menampilkan instruksi yang sesuai.
4. Given pengguna belum menerima OTP, When meminta pengiriman ulang dalam batas yang diizinkan, Then sistem menerbitkan OTP baru dan membatasi percobaan serta frekuensi pengiriman.
5. Given kontak belum terverifikasi, When pengguna mencoba menyelesaikan aktivasi akun, Then sistem tidak menganggap registrasi terverifikasi.

## 8. Scope Boundary
**Termasuk:** penerbitan, pengiriman, validasi, kedaluwarsa, pembatasan percobaan, pengiriman ulang OTP, pembaruan status verifikasi kontak, dan handoff ke tahapan aktivasi akun.

**Tidak termasuk:** perubahan proses registrasi PB-04, validasi jenis akun PB-05, KYC PB-27, pembukaan akun investor PB-28, dan autentikasi login rutin.

## 9. Handoff / Ketergantungan
- **PB-04:** mengirim konteks registrasi dan kontak calon pengguna untuk memulai verifikasi.
- **PB-05:** menyediakan konteks jenis akun yang dipilih.
- **PB-25:** menjadi acuan keamanan, privasi, dan audit aktivitas.
- **Provider email/SMS/WhatsApp:** mengirim OTP dan mengembalikan status pengiriman.
- **Tahapan aktivasi akun:** hanya dapat dilanjutkan setelah syarat verifikasi yang ditetapkan Product Owner terpenuhi.

## 10. Asumsi dan Klarifikasi
1. Perlu diputuskan apakah verifikasi satu kanal cukup atau email dan nomor telepon keduanya wajib diverifikasi.
2. Kanal yang ditawarkan harus berdasarkan provider yang aktif dan berhasil dikonfigurasi.
3. Durasi OTP, batas percobaan, cooldown, dan batas pengiriman ulang merupakan konfigurasi yang harus ditetapkan Product Owner/operasional.
4. Jika provider belum terintegrasi, prototipe dapat memakai provider simulasi. Status simulasi harus dibedakan dari pengiriman produksi.
5. Alur dan nama status akun harus diselaraskan dengan implementasi PB-04 yang sudah berjalan tanpa mengubah perilaku PB-04 yang ada.

## 11. Referensi
- Product Backlog Orca Wealthtech — PB-26 Verifikasi OTP Registrasi.
- PB-04 Register, PB-05 Pemilihan dan Validasi Jenis Akun, dan PB-25 Keamanan Akun, Privasi, dan Audit Aktivitas.
