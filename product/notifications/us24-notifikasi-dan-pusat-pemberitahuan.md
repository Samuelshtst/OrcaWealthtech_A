# User Story: Notifikasi dan Pusat Pemberitahuan (PB-24)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-24 — Notifikasi dan Pusat Pemberitahuan
- **Prioritas:** Medium
- **Kategori MVP:** MVP - Should Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Pengguna Orca (karyawan, admin perusahaan, atau customer individu)

## 2. User Story
**As a** pengguna (karyawan, admin perusahaan, atau customer individu), **I want to** menerima notifikasi aktivitas akun dan status program yang relevan dengan peran saya, **so that** saya mengetahui perubahan penting dan dapat mengambil tindakan.

## 3. Acceptance Criteria
1. **Notifikasi sesuai peran:** Given terjadi peristiwa relevan, When sistem memprosesnya, Then notifikasi dikirim/ditampilkan kepada peran yang tepat.
2. **Navigasi ke detail yang diizinkan:** Given pengguna membuka notifikasi, When memilihnya, Then sistem mengarahkan ke detail yang sesuai dan diizinkan.
3. **Preferensi notifikasi non-esensial:** Given notifikasi non-esensial, When preferensi diubah, Then sistem mengikuti preferensi pengguna.
4. **Perlindungan informasi sensitif di kanal eksternal:** Given notifikasi dikirim ke kanal eksternal, When berisi informasi sensitif, Then isi dibatasi agar tidak membocorkan data finansial pribadi.

## 4. Aturan Bisnis
- Notifikasi hanya ditujukan kepada pengguna dan peran yang berhak menerima peristiwa terkait.
- Otorisasi penerima dan akses ke detail tujuan harus diperiksa di sisi server; tautan atau identifier dari notifikasi tidak boleh menjadi pengganti pemeriksaan hak akses.
- Notifikasi non-esensial mengikuti preferensi pengguna. Klasifikasi notifikasi esensial dan non-esensial perlu ditetapkan oleh Product Owner.
- Kanal eksternal (misalnya email atau push) hanya memuat informasi minimum yang aman. Detail finansial pribadi harus dibuka melalui aplikasi setelah autentikasi dan otorisasi.
- Notifikasi yang gagal dikirim tidak boleh ditampilkan sebagai berhasil terkirim.
- Status dibaca/tidak dibaca pada pusat pemberitahuan harus konsisten dengan tindakan pengguna.
- Peristiwa sumber dan notifikasi yang dihasilkan perlu memiliki identitas referensi agar pengiriman ulang tidak membuat duplikasi yang tidak disengaja.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Menerima peristiwa notifikasi dari fitur terkait.
- Menentukan penerima berdasarkan peran dan kewenangan.
- Menampilkan notifikasi pada pusat pemberitahuan.
- Mengarahkan pengguna ke detail yang sesuai dan diizinkan.
- Menyimpan serta menerapkan preferensi notifikasi non-esensial.
- Mengirim notifikasi melalui kanal yang disetujui dan membatasi konten sensitif pada kanal eksternal.

**Tidak termasuk:**
- Menentukan atau mengubah status transaksi/instruksi sumber.
- Mengirim instruksi investasi atau melakukan transaksi.
- Mengambil alih fungsi edukasi/konten PB-22.
- Menampilkan data finansial pribadi melalui pesan eksternal.
- Menjamin keberhasilan pengiriman pada kanal eksternal yang berada di luar kendali sistem.

## 6. Ketergantungan Fitur
- **PB-02:** autentikasi dan identitas pengguna.
- **PB-09:** profil/pengaturan akun dan kemungkinan preferensi kanal.
- **PB-12/PB-13:** relasi organisasi, admin, dan peserta untuk penentuan penerima.
- **PB-16 sampai PB-20:** peristiwa persetujuan, instruksi, status, dan ringkasan yang dapat memicu notifikasi sesuai kebutuhan.
- **PB-22:** menyerahkan pengingat edukatif netral kepada layanan notifikasi PB-24.
- **PB-25:** kontrol keamanan, privasi, dan audit aktivitas.

## 7. Catatan Implementasi
- Pisahkan peristiwa sumber, catatan notifikasi dalam inbox, preferensi pengguna, dan catatan percobaan pengiriman bila kanal eksternal diaktifkan.
- Gunakan identifier peristiwa/idempotency key untuk mengurangi duplikasi notifikasi.
- Jangan menyimpan token autentikasi, password, atau isi finansial rinci di payload notifikasi eksternal.
- Deep link hanya menyimpan referensi/rute yang aman; sistem tetap memvalidasi sesi dan izin ketika pengguna membukanya.
- Kanal yang benar-benar tersedia, aturan retry, retensi, klasifikasi esensial/non-esensial, dan SLA pengiriman perlu diputuskan sebelum implementasi.
