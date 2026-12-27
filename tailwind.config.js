module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: '#EDEDED',
        surface: '#0F1115',
        card: '#1B1E24',
        border: '#3C4048',
        subtle: '#8A8D94',
        danger: '#E5766D',
        success: '#6FCB74',
        muted: '#9AA0A8',
        primary: 'var(--color-primary)',
        'primary-dark': 'var(--color-primary-dark)',
        'primary-soft': 'var(--color-primary-soft)',
      },
      fontFamily: {
        title: ['RealisticNature'],
        body: ['Sleggie'],
      },
    },
  },
  plugins: [],
}
