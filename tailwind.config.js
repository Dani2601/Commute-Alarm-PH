/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: 'var(--primary)',
        canvas: 'var(--bg)',
        surface: 'var(--card)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        accent: 'var(--accent)',
        tint: 'var(--tint)',
        divider: 'var(--line)',
        skyPanel: '#E0EDFF',
        skyTitle: '#102C5B',
        skySubtitle: '#34527E',
      },
      fontFamily: {
        poppins: ['Poppins-Regular'],
        'poppins-medium': ['Poppins-Medium'],
        'poppins-semi': ['Poppins-SemiBold'],
        'poppins-bold': ['Poppins-Bold'],
      },
      borderRadius: { panel: '18px', control: '16px' },
    },
  },
};
