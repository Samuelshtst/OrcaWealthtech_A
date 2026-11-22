/**
 * Master Brand Tokens & Guidelines Dictionary: Orca Wealthtech
 * Diekstrak langsung dari product/general/brand-guideline-orca-wealthtech.md
 * Digunakan sebagai single source of truth untuk token, konstanta, dan kamus UX.
 */

export const ORCA_BRAND = {
  name: 'Orca Wealthtech',
  tagline: 'Platform Kesejahteraan Finansial B2B2C',
  model: 'B2B2C Fintech (Employee Financial Wellness, HR Benefit Management & Individual Investment)',
  
  // Sistem Warna (Hex Code)
  colors: {
    primary: '#0B192C',
    primaryHover: '#162B47',
    secondary: '#1A5F7A',
    secondaryHover: '#227B9B',
    accent: '#48CFCB',
    accentHover: '#38B5B1',
    accentRing: 'rgba(72, 207, 203, 0.25)',
    
    surface: {
      canvas: '#F8FAFC',
      card: '#FFFFFF',
      muted: '#F1F5F9',
    },
    
    border: {
      default: '#CBD5E1',
      subtle: '#E2E8F0',
    },
    
    ink: {
      heading: '#0F172A',
      body: '#334155',
      muted: '#64748B',
    },
    
    status: {
      success: '#10B981',
      successBg: '#ECFDF5',
      warning: '#F59E0B',
      warningBg: '#FFFBEB',
      error: '#EF4444',
      errorBg: '#FEF2F2',
      info: '#0284C7',
      infoBg: '#F0F9FF',
    },
  },
  
  // Tipografi
  typography: {
    fontHeading: 'Plus Jakarta Sans',
    fontBody: 'Inter',
    weights: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  
  // Standar Ergonomi Spasial & Sentuh
  layout: {
    minTouchHeight: 48, // px
    minTargetGap: 8, // px
    cardRadius: 16, // px
    buttonRadius: 12, // px
    inputRadius: 8, // px
    badgeRadius: 9999, // px (pill)
  },
  
  // Standar Kamus Istilah UX Bahasa Indonesia Baku
  terminology: {
    login: 'Masuk',
    loginAction: 'Masuk ke Akun',
    register: 'Daftar Gratis',
    createAccount: 'Buat Akun',
    logout: 'Keluar Akun',
    logoutConfirm: 'Ya, Keluar',
    proceed: 'Lanjutkan',
    submitRegistration: 'Ajukan Pendaftaran',
    saveChanges: 'Simpan Perubahan',
    statusPendingReview: 'Menunggu Verifikasi',
    statusActive: 'Aktif',
    statusUnavailable: 'Belum Tersedia',
    tryAgain: 'Coba Lagi',
    processing: 'Memproses...',
  },
  
  // Pengaturan Format Mata Uang
  currency: {
    locale: 'id-ID',
    code: 'IDR',
    prefix: 'Rp ',
  },
} as const;
