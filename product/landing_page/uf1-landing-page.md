# UF1: User Flow Landing Page

**Product Backlog:** PB-01  
**User Story:** US1 - Landing Page  
**Prioritas:** High  
**Kategori MVP:** MVP - Must Have  
**Aktor:** Pengunjung (calon karyawan, perwakilan perusahaan, atau customer individu)

## Tujuan
Membantu pengunjung memahami Orca Wealthtech dan manfaat layanan berdasarkan perannya, kemudian melanjutkan ke Login atau Register jika diperlukan.

## Precondition
1. Pengunjung dapat mengakses URL Orca Wealthtech melalui browser.
2. Pengunjung tidak perlu login untuk melihat landing page.
3. Halaman hanya menampilkan informasi umum, bukan data pribadi atau portofolio pengguna.

## Main Flow
1. Pengunjung membuka URL Orca Wealthtech.
2. Sistem memuat landing page.
3. Sistem menampilkan identitas dan ringkasan Orca sebagai platform wealthtech B2B2C.
4. Pengunjung membaca penjelasan layanan dan manfaat Orca.
5. Pengunjung melihat manfaat berdasarkan kelompok pengguna:
   - **Karyawan:** akses ke program investasi berkala melalui perusahaan yang berpartisipasi.
   - **Perusahaan:** dukungan program kesejahteraan finansial karyawan dan ringkasan partisipasi secara agregat.
   - **Customer Individu:** informasi layanan yang tersedia untuk pengguna individu beserta batasan aksesnya.
6. Pengunjung dapat membaca bagian layanan atau FAQ.
7. Sistem menyediakan pilihan Login dan Register.
8. Jika memilih Login, sistem mengarahkan ke halaman Login (PB-02).
9. Jika memilih Register, sistem mengarahkan ke halaman Register (PB-04).
10. Alur PB-01 berakhir ketika pengunjung meninggalkan landing page menuju Login/Register atau selesai membaca informasi.

## Alternative Flow

### AF-01 - Membaca informasi layanan atau FAQ
1. Pengunjung memilih bagian layanan atau FAQ.
2. Sistem menampilkan informasi tambahan.
3. Pengunjung kembali ke navigasi utama dan dapat memilih Login, Register, atau mengakhiri kunjungan.

### AF-02 - Memilih Login
1. Pengunjung menekan tombol Login.
2. Sistem mengarahkan pengunjung ke halaman Login (PB-02).
3. Proses autentikasi berada di luar cakupan PB-01.

### AF-03 - Memilih Register
1. Pengunjung menekan tombol Register.
2. Sistem mengarahkan pengunjung ke halaman Register (PB-04).
3. Pemilihan jenis akun dilakukan pada proses Register, bukan pada PB-01.

## Error Flow

### EF-01 - Landing page gagal dimuat
1. Pengunjung membuka URL Orca Wealthtech.
2. Sistem gagal memuat halaman karena gangguan jaringan atau server.
3. Sistem menampilkan pesan gangguan dan opsi Muat Ulang.
4. Pengunjung memilih Muat Ulang untuk mencoba kembali.

## Diagram User Flow

```mermaid
flowchart TD
    A([Mulai]) --> B[Pengunjung membuka URL Orca Wealthtech]
    B --> C{Landing page berhasil dimuat?}
    C -- Tidak --> D[Tampilkan pesan gangguan dan opsi Muat Ulang]
    D --> B
    C -- Ya --> E[Tampilkan landing page Orca Wealthtech]
    E --> F[Pengunjung membaca ringkasan Orca dan manfaat B2B2C]
    F --> G[Melihat manfaat untuk Karyawan]
    G --> H[Melihat manfaat untuk Perusahaan]
    H --> I[Melihat informasi untuk Customer Individu]
    I --> J{Apa tindakan selanjutnya?}
    J -- Login --> K[Arahkan ke halaman Login - PB-02]
    J -- Register --> L[Arahkan ke halaman Register - PB-04]
    J -- Pelajari layanan --> M[Membaca bagian layanan atau FAQ]
    M --> J
    K --> N([Selesai pada batas PB-01])
    L --> N
```

## Hasil Akhir
- Pengunjung memahami gambaran umum Orca Wealthtech dan manfaatnya berdasarkan peran.
- Pengunjung dapat melanjutkan ke PB-02 Login atau PB-04 Register.
- Jika hanya membaca informasi, kunjungan berakhir pada landing page.

## Batasan Scope PB-01

**Termasuk:** halaman publik, informasi manfaat berdasarkan tiga kelompok pengguna, informasi layanan/FAQ, dan navigasi Login/Register.

**Tidak termasuk:** autentikasi, pendaftaran akun, pemilihan jenis akun, dashboard, instruksi investasi, pemotongan payroll, dan transaksi investasi.

## Referensi
- Product Backlog Orca Wealthtech: PB-01 Landing Page.
- PRD Orca Wealthtech.
- Panduan Proyek Scrum: materi User Flow, simbol flowchart, hubungan User Story dengan User Flow, dan sintaks Mermaid.
