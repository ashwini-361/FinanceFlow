/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Hanken Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        // Velocity Modern design tokens
        'surface-base':             '#000000',
        'surface-raised':           '#D2F52C',
        'surface-strong':           '#F7F7F5',
        'surface-container-lowest': '#ffffff',
        'surface-container-low':    '#f6f3f2',
        'surface-container':        '#f0eded',
        'surface-container-high':   '#eae7e7',
        'on-surface':               '#1c1b1b',
        'on-surface-variant':       '#4c4546',
        'text-primary':             '#1A1A1A',
        'text-secondary':           '#666666',
        'outline':                  '#7e7576',
        'outline-variant':          '#cfc4c5',
        'primary':                  '#000000',
        'on-primary':               '#ffffff',
        'secondary':                '#556500',
        'secondary-container':      '#cef127',
        'error':                    '#ba1a1a',
        'success-ramp':             '#228641',
        'border-glass':             'rgba(255, 255, 255, 0.4)',
      },
      borderRadius: {
        sm:  '0.25rem',
        DEFAULT: '0.5rem',
        md:  '0.75rem',
        lg:  '1rem',
        xl:  '1.5rem',
        full: '9999px',
      },
    },
  },
  plugins: [],
};
