# User Story: Verifikasi KYC melalui Mitra (PB-27)

## 1. Informasi Fitur
- **Produk:** Orca Wealthtech
- **Product Backlog:** PB-27 — Verifikasi KYC melalui Mitra
- **Urutan:** 27
- **Prioritas:** High
- **Kategori MVP:** MVP - Must Have
- **Kebutuhan Database:** Perlu
- **Aktor:** Karyawan atau customer individu yang akan melakukan investasi
- **Tujuan:** Memfasilitasi verifikasi identitas pengguna melalui mitra KYC berwenang agar status kelayakan pengguna dapat diketahui sebelum melakukan transaksi investasi.

## 2. User Story
As a karyawan atau customer individu yang akan melakukan investasi, I want to menyelesaikan verifikasi identitas melalui alur KYC mitra berwenang, so that status kelayakan investor saya dapat diketahui sebelum melakukan transaksi investasi.

## 3. Acceptance Criteria
1. **Informasi dan persetujuan KYC:** Given pengguna telah login dan memenuhi prasyarat onboarding, When memulai KYC, Then sistem menampilkan informasi data dan persetujuan yang diperlukan sebelum data dikirim.
2. **Pengiriman dan pencatatan hasil KYC:** Given data KYC dikirim ke layanan mitra simulasi, When mitra mengembalikan hasil, Then sistem menyimpan referensi dan status KYC seperti menunggu, berhasil, perlu perbaikan, atau ditolak.
3. **KYC perlu perbaikan:** Given KYC memerlukan perbaikan, When pengguna membuka status KYC, Then sistem menampilkan alasan atau data yang perlu dilengkapi tanpa mengungkap informasi yang tidak diperlukan.
4. **Transaksi mensyaratkan KYC berhasil:** Given KYC belum berhasil, When pengguna mencoba memulai transaksi yang mensyaratkan KYC, Then sistem menahan proses transaksi dan menampilkan langkah berikutnya.
5. **Mitra tidak tersedia atau timeout:** Given layanan KYC tidak tersedia atau mengalami timeout, When permintaan diproses, Then status tidak boleh ditampilkan sebagai berhasil.

## 4. Aturan Bisnis
- PB-27 merupakan tahapan verifikasi identitas setelah pengguna memiliki akun Orca dan memenuhi prasyarat onboarding. Fitur ini melengkapi proses PB sebelumnya tanpa mengubah proses registrasi yang sudah ada.
- KYC dilakukan melalui mitra berwenang. Orca berperan sebagai penghubung alur teknologi dan pencatat status, bukan sebagai pihak yang menetapkan hasil pemeriksaan identitas secara mandiri.
- Sebelum data dikirim kepada mitra, sistem harus menampilkan informasi mengenai tujuan pemrosesan, data yang diperlukan, dan persetujuan pengguna.
- Sistem hanya boleh mengirim data yang diperlukan untuk proses KYC sesuai kebutuhan mitra dan persetujuan pengguna.
- Status KYC yang digunakan pada Orca sekurang-kurangnya mencakup menunggu, berhasil, perlu perbaikan, dan ditolak. Gangguan teknis seperti timeout harus dibedakan dari keputusan hasil pemeriksaan mitra.
- Status berhasil hanya boleh diberikan berdasarkan respons mitra yang valid dan terhubung dengan pengajuan KYC pengguna yang benar.
- Jika mitra meminta perbaikan, sistem menampilkan alasan atau informasi yang perlu dilengkapi sebatas informasi yang aman dan diperlukan pengguna.
- Jika KYC belum berhasil, fitur transaksi yang mensyaratkan KYC berhasil tidak boleh dilanjutkan. Sistem harus menampilkan status dan langkah berikutnya kepada pengguna.
- Kegagalan komunikasi, timeout, atau respons mitra yang tidak valid tidak boleh membuat status KYC menjadi berhasil.
- Data identitas dan dokumen KYC merupakan data sensitif. Akses harus dibatasi sesuai kewenangan, dilindungi, dan tidak ditampilkan secara berlebihan.
- Respons KYC dari layanan simulasi pada prototype tidak boleh dinyatakan sebagai hasil pemeriksaan identitas resmi.

## 5. Batasan Ruang Lingkup
**Termasuk:**
- Menampilkan informasi dan meminta persetujuan pengguna sebelum pemrosesan data KYC.
- Memeriksa kelengkapan data yang diperlukan sebelum pengajuan.
- Mengirim permintaan verifikasi identitas kepada mitra KYC melalui integrasi yang tersedia.
- Menyimpan referensi pengajuan dan status KYC dari mitra.
- Menampilkan status KYC kepada pengguna.
- Menampilkan alasan atau data yang perlu diperbaiki jika mitra meminta perbaikan.
- Menangani status menunggu, berhasil, perlu perbaikan, ditolak, serta gangguan teknis.
- Menyediakan pencatatan riwayat status dan pengajuan untuk kebutuhan penelusuran.

**Tidak termasuk:**
- Menetapkan hasil pemeriksaan identitas secara mandiri tanpa keputusan mitra KYC.
- Menggantikan kewenangan atau proses pemeriksaan yang dilakukan mitra.
- Pembukaan dan pengaitan akun investor pada mitra (PB-28).
- Pemesanan, pemrosesan, atau pencairan transaksi investasi.
- Memberikan rekomendasi investasi kepada pengguna.
- Integrasi produksi dengan mitra tertentu sebelum provider dipilih, kerja sama disepakati, dan kebutuhan kepatuhan dipenuhi.

## 6. Asumsi dan Klarifikasi
1. PB-27 ditujukan untuk karyawan dan customer individu yang akan melakukan investasi. Kebutuhan KYC untuk perwakilan perusahaan atau akun perusahaan perlu mengikuti kebijakan mitra dan model akun investor yang digunakan.
2. Jenis data, dokumen identitas, pemeriksaan tambahan, dan format pengajuan mengikuti ketentuan mitra KYC yang nantinya dipilih. Detail final belum dapat ditetapkan sebelum provider ditentukan.
3. Status dan alasan yang dikirim mitra perlu dipetakan ke status internal Orca agar konsisten digunakan oleh PB-28 dan fitur transaksi berikutnya.
4. Jika provider belum terhubung, prototype menggunakan layanan atau respons mitra simulasi. Tampilan harus membedakan proses simulasi dari verifikasi KYC resmi.
5. Struktur data mengikuti model pengguna, profil, persetujuan, dan audit yang sudah ada. Nama tabel, foreign key, serta kebutuhan penyimpanan dokumen final perlu diselaraskan dengan schema aplikasi yang berjalan.
6. Kebijakan retensi dan penghapusan data identitas, serta kewajiban penyimpanan dokumen, perlu dikonfirmasi bersama mitra dan pihak legal/compliance sebelum implementasi produksi.

## 7. Referensi dan Dependensi
- **PB-04 — Register:** sumber akun pengguna dan data dasar registrasi.
- **PB-06 — Pendaftaran dan Verifikasi Karyawan:** sumber data karyawan jika pengguna terdaftar melalui perusahaan.
- **PB-08 — Pendaftaran Customer Individu:** sumber data customer individu.
- **PB-09 — Profil dan Pengaturan Akun:** sumber dan pembaruan data profil pengguna.
- **PB-25 — Keamanan Akun, Privasi, dan Audit Aktivitas:** acuan perlindungan data, pembatasan akses, dan pencatatan aktivitas.
- **PB-26 — Verifikasi OTP Registrasi:** mendukung verifikasi kontak pada proses onboarding; OTP bukan pengganti KYC.
- **PB-28 — Pembukaan dan Pengaitan Akun Investor:** menggunakan status KYC yang memenuhi persyaratan sebagai prasyarat proses pembukaan/pengaitan akun investor.
- **Mitra KYC:** layanan eksternal yang melakukan pemeriksaan identitas dan mengembalikan status pengajuan.
