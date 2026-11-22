import { NavItem, BenefitItem, WhyItem, FAQItem } from '../types';

export const NAV_LINKS: NavItem[] = [
  { label: 'Tentang', href: '#tentang' },
  { label: 'Karyawan', href: '#karyawan' },
  { label: 'Perusahaan', href: '#perusahaan' },
  { label: 'Customer Individu', href: '#individu' },
  { label: 'FAQ', href: '#faq' },
];

export const BENEFIT_ITEMS: BenefitItem[] = [
  {
    id: 'karyawan',
    title: 'Karyawan',
    description: 'Ikuti program investasi berkala lewat perusahaan Anda yang berpartisipasi.',
    iconName: 'briefcase',
  },
  {
    id: 'perusahaan',
    title: 'Perusahaan',
    description: 'Dukung program kesejahteraan finansial karyawan dengan ringkasan partisipasi secara agregat.',
    iconName: 'building-2',
  },
  {
    id: 'individu',
    title: 'Customer Individu',
    description: 'Lihat layanan yang tersedia untuk pengguna individu beserta batasan aksesnya.',
    iconName: 'user-check',
  },
];

export const WHY_ITEMS: WhyItem[] = [
  {
    title: 'Terpercaya',
    description: 'Tampilan bersih dan standar keamanan finansial.',
    iconName: 'shield-check',
  },
  {
    title: 'Mudah Dijangkau',
    description: 'Bahasa sederhana tanpa istilah rumit.',
    iconName: 'users',
  },
  {
    title: 'Ringkas',
    description: 'Alur terstruktur sesuai peran Anda.',
    iconName: 'route',
  },
  {
    title: 'Transparan',
    description: 'Status dan proses tampil jelas.',
    iconName: 'eye',
  },
];

export const FAQ_ITEMS: FAQItem[] = [
  {
    question: 'Apa itu Orca Wealthtech?',
    answer:
      'Orca Wealthtech adalah platform wealthtech B2B2C yang menghubungkan perusahaan, karyawan, dan investor individu dalam satu platform kesejahteraan finansial.',
  },
  {
    question: 'Siapa yang dapat bergabung?',
    answer:
      'Karyawan perusahaan mitra, perwakilan perusahaan, dan investor individu dapat bergabung sesuai jenis akun masing-masing.',
  },
  {
    question: 'Apa bedanya akun Karyawan, Perusahaan, dan Individu?',
    answer:
      'Karyawan mengikuti program investasi berkala lewat perusahaan. Perusahaan mendukung program kesejahteraan karyawan. Customer Individu berinvestasi pribadi tanpa kode perusahaan.',
  },
  {
    question: 'Apakah saya perlu masuk untuk melihat halaman ini?',
    answer:
      'Tidak perlu. Halaman ini hanya berisi informasi umum, bukan data pribadi atau portofolio Anda.',
  },
];
