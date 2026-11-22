import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './modules/**/*.{js,ts,jsx,tsx,mdx}',
    './shared/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        orca: {
          // Brand Colors
          primary: {
            DEFAULT: '#0B192C',
            hover: '#162B47',
          },
          secondary: {
            DEFAULT: '#1A5F7A',
            hover: '#227B9B',
          },
          accent: {
            DEFAULT: '#48CFCB',
            hover: '#38B5B1',
            ring: 'rgba(72, 207, 203, 0.25)',
          },
          // Surface Colors
          surface: {
            canvas: '#F8FAFC',
            card: '#FFFFFF',
            muted: '#F1F5F9',
          },
          // Border Colors
          border: {
            DEFAULT: '#CBD5E1',
            subtle: '#E2E8F0',
          },
          // Typography Colors
          ink: {
            heading: '#0F172A',
            body: '#334155',
            muted: '#64748B',
          },
          // Semantic Status Colors
          status: {
            success: {
              DEFAULT: '#10B981',
              bg: '#ECFDF5',
            },
            warning: {
              DEFAULT: '#F59E0B',
              bg: '#FFFBEB',
            },
            error: {
              DEFAULT: '#EF4444',
              bg: '#FEF2F2',
            },
            info: {
              DEFAULT: '#0284C7',
              bg: '#F0F9FF',
            },
          },
        },
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'orca-card': '0 4px 20px -2px rgba(11, 25, 44, 0.06)',
        'orca-modal': '0 20px 25px -5px rgba(11, 25, 44, 0.15)',
      },
      borderRadius: {
        'orca-input': '8px',
        'orca-btn': '12px',
        'orca-card': '16px',
        'orca-pill': '9999px',
      },
      minHeight: {
        touch: '48px',
      },
    },
  },
  plugins: [],
};

export default config;
