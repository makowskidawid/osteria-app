/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'] },
      colors: {
        canvas: '#F7F7F5', line: '#E8E7E3', ink: '#141416', mute: '#6E6E76', faint: '#A1A1A8',
        ok: '#2F7D4F', warn: '#B4690E', hot: '#C2410C',
      },
      boxShadow: { card: '0 1px 2px rgba(16,16,20,.04), 0 1px 1px rgba(16,16,20,.02)', pop: '0 12px 40px rgba(16,16,20,.12), 0 2px 6px rgba(16,16,20,.06)' },
    },
  },
  safelist: ['fill-ok','fill-warn','fill-faint'],
  plugins: [],
};
