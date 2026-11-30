# User Story: Orca Sonar - Edukasi dan Pengingat Perilaku (PB-22)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-22 — Orca Sonar - Edukasi dan Pengingat Perilaku
- **Prioritas:** Low
- **Kategori MVP:** MVP - Could Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan peserta program atau customer individu

## 2. User Story
**As a** karyawan peserta program atau customer individu, **I want to** menerima materi edukasi dan pengingat netral terkait kebiasaan finansial, **so that** saya memahami risiko dan menjaga konsistensi tanpa rekomendasi beli/jual personal.

## 3. Acceptance Criteria
1. **Konten edukasi:** Given materi tersedia, When pengguna membuka Sonar, Then konten edukasi dan sumber/tanggal bila tersedia ditampilkan.
2. **Pengingat netral:** Given pengingat diterima, When notifikasi ditampilkan, Then bahasa bersifat edukatif dan tidak memerintahkan transaksi spesifik.
3. **Tidak menghalangi transaksi:** Given pengguna mengabaikan pengingat, When melanjutkan aktivitas, Then transaksi/instruksi valid tidak diblokir.
4. **Preferensi pengingat:** Given notifikasi dinonaktifkan, When preferensi disimpan, Then pengingat non-esensial dihentikan.

## 4. Aturan Bisnis
- Konten Sonar bersifat edukatif dan informatif, bukan rekomendasi investasi personal.
- Pengingat menggunakan bahasa netral, tidak memerintahkan pengguna membeli, menjual, atau mencairkan produk tertentu.
- Setiap materi menampilkan sumber dan tanggal jika informasi tersebut tersedia.
- Pengguna tetap bebas mengabaikan pengingat; pengingat tidak boleh memblokir atau menunda instruksi/transaksi yang valid.
- Preferensi nonaktif berlaku untuk pengingat non-esensial; pemberitahuan esensial terkait keamanan atau status layanan harus mengikuti kebijakan notifikasi yang ditetapkan.
- Materi dan pengingat yang ditampilkan harus sesuai preferensi serta hak akses pengguna.
- Jangan menampilkan klaim imbal hasil pasti, jaminan pencapaian tujuan, atau prediksi pasar sebagai kepastian.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Menampilkan materi edukasi finansial yang tersedia.
- Menampilkan sumber dan tanggal materi jika tersedia.
- Menampilkan pengingat netral terkait kebiasaan finansial.
- Menyimpan preferensi pengingat non-esensial pengguna.
- Menghentikan pengingat non-esensial ketika preferensi dinonaktifkan.

**Tidak termasuk:**
- Rekomendasi beli/jual atau pencairan produk secara personal.
- Prediksi pasar atau jaminan imbal hasil.
- Pengambilan keputusan investasi atas nama pengguna.
- Pemblokiran atau penundaan transaksi/instruksi yang valid.
- Penetapan profil risiko atau pemberian nasihat investasi personal.

## 6. Ketergantungan Fitur
- **PB-02 Login:** menyediakan identitas pengguna untuk mengambil preferensi.
- **PB-09 Profil dan Pengaturan Akun:** dapat menjadi lokasi pengaturan preferensi pengguna jika disepakati.
- **PB-15 Informasi Produk RDPU:** dapat menjadi referensi informasi produk, tanpa mengubah Sonar menjadi kanal rekomendasi.
- **PB-21 Orca Goals:** dapat menjadi konteks edukasi kebiasaan finansial, tanpa menjanjikan pencapaian tujuan.
- **PB-24 Notifikasi dan Pusat Pemberitahuan:** menangani kanal/pengiriman notifikasi; Sonar menyediakan konten dan aturan edukatif.
- **PB-25 Keamanan Akun, Privasi, dan Audit Aktivitas:** mendukung perlindungan preferensi dan aktivitas pengguna.

## 7. Catatan Implementasi
- Simpan preferensi pengingat non-esensial per pengguna agar dapat diterapkan secara konsisten.
- Konten edukasi sebaiknya dikelola sebagai materi terstruktur dengan status publikasi, sumber, tanggal, dan kategori bila tersedia.
- Pisahkan konten Sonar dari mekanisme pengiriman notifikasi PB-24 agar tidak terjadi duplikasi pengelolaan kanal.
- Jika konten memiliki masa berlaku atau perlu koreksi, perubahan/pencabutan materi perlu tercermin pada tampilan pengguna.
- Hindari personalisasi yang menghasilkan rekomendasi transaksi spesifik. Aturan segmentasi konten, bila kelak diperlukan, harus ditinjau dari sisi privasi dan kepatuhan.
