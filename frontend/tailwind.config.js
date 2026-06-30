export default {
  content: ['./index.html','./src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      animation: {
        'blink-red': 'blinkRed 0.7s ease-in-out infinite',
        'slide-up':  'slideUp 0.25s ease-out',
        'fade-in':   'fadeIn 0.2s ease-out',
      },
      keyframes: {
        blinkRed: {
          '0%,100%': { backgroundColor: 'rgb(254 226 226)', borderColor: 'rgb(252 165 165)' },
          '50%':     { backgroundColor: 'rgb(254 202 202)', borderColor: 'rgb(248 113 113)' },
        },
        slideUp: { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        fadeIn:  { from: { opacity: 0 }, to: { opacity: 1 } },
      }
    }
  },
  plugins: []
};
