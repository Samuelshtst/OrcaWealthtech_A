# User Story: Keamanan Akun, Privasi, dan Audit Aktivitas (PB-25)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas
- **Urutan:** 25
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Pengguna Orca dan admin sistem yang berwenang
- **Tujuan:** Melindungi akun, persetujuan, dan data pribadi serta memastikan aktivitas penting dapat ditelusuri.

## 2. User Story
As a pengguna Orca dan admin sistem yang berwenang, I want to menggunakan kontrol keamanan serta melihat catatan aktivitas sesuai hak akses, so that akun, persetujuan, dan data pribadi terlindungi serta aktivitas penting dapat ditelusuri.

## 3. Acceptance Criteria
1. Given pengguna mengakses fitur atau data, When permintaan diproses, Then autentikasi dan otorisasi berdasarkan peran diperiksa.
2. Given pengguna memberikan atau mencabut persetujuan, When tindakan dilakukan, Then waktu, jenis, dan perubahan status dicatat.
3. Given instruksi atau konfigurasi perusahaan diubah, When perubahan disimpan, Then pelaku, waktu, dan jenis perubahan dicatat tanpa menyimpan rahasia autentikasi.
4. Given pengguna meminta data di luar kewenangannya, When permintaan diproses, Then akses ditolak dan peristiwa relevan dicatat.
5. Given data pribadi tidak diperlukan, When fungsi berjalan, Then data tersebut tidak diminta atau ditampilkan.

## 4. Aturan Bisnis
- Autentikasi memastikan identitas pengguna, sedangkan otorisasi memastikan tindakan dan data yang boleh diakses oleh peran tersebut.
- Pemeriksaan hak akses dilakukan di sisi server pada setiap permintaan yang dilindungi; menyembunyikan menu pada antarmuka bukan pengganti otorisasi.
- Pengguna hanya dapat melihat aktivitas yang memang menjadi haknya. Admin sistem hanya dapat mengakses catatan audit sesuai kewenangan dan kebutuhan tugas.
- Catatan audit merekam metadata minimum: aktor, waktu, jenis peristiwa, objek terkait, hasil, dan ringkasan perubahan yang aman.
- Catatan audit tidak boleh memuat password, token sesi, secret, kredensial, atau payload pribadi yang tidak diperlukan.
- Catatan audit penting bersifat append-only bagi aplikasi; koreksi dilakukan melalui catatan baru, bukan mengubah jejak lama tanpa jejak.
- Riwayat persetujuan rinci tetap menjadi tanggung jawab PB-16. PB-25 dapat merekam referensi peristiwa persetujuan untuk penelusuran.
- Data pribadi harus mengikuti prinsip minimisasi, pembatasan akses, dan kebijakan retensi yang ditetapkan organisasi.

## 5. Batasan Ruang Lingkup
**Termasuk:** pemeriksaan autentikasi dan otorisasi; pencatatan aktivitas penting; pencatatan percobaan akses yang ditolak; perlindungan metadata audit; dan penayangan catatan aktivitas sesuai hak akses.

**Tidak termasuk:** implementasi autentikasi dasar dan pengelolaan sesi (PB-02); pengelolaan profil dan preferensi akun (PB-09); pengelolaan rinci persetujuan investasi (PB-16); pengelolaan instruksi investasi (PB-17/PB-18); serta penetapan kebijakan retensi dan respons insiden tingkat organisasi yang belum ditentukan.

## 6. Ketergantungan Fitur
- **PB-02:** identitas pengguna, autentikasi, dan sesi.
- **PB-09:** profil dan pengaturan akun.
- **PB-12:** perubahan konfigurasi organisasi dan pengelolaan admin perusahaan yang perlu dicatat.
- **PB-16:** sumber bukti persetujuan eksplisit; PB-25 mencatat jejak peristiwanya tanpa menduplikasi catatan persetujuan.
- **PB-17/PB-18:** sumber perubahan instruksi investasi yang perlu diaudit.
- **PB-24:** notifikasi terkait peristiwa keamanan bila kebijakan mengaktifkannya.

## 7. Catatan Implementasi
- Terapkan pemeriksaan otorisasi server-side dengan prinsip least privilege dan cakupan organisasi.
- Gunakan satu mekanisme audit terpusat agar fitur lain dapat mengirimkan event dengan format konsisten.
- Minimalisasi data pada `before/after` atau metadata perubahan; simpan hanya field yang relevan dan aman.
- Rahasia autentikasi dan token tidak boleh ditulis ke log, termasuk pada pesan error.
- Terapkan kontrol akses ketat, proteksi integritas, pencatatan akses ke log, serta kebijakan retensi yang disetujui.
- Nama event, daftar event wajib, retensi, kebutuhan ekspor, dan siapa yang boleh melihat audit perlu dikonfirmasi sebelum implementasi.
