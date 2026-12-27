const colors = require('./src/shared/theme/colors.json')

module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    fontFamily: {
      sans: ['SchibstedGrotesk_400Regular'],
      medium: ['SchibstedGrotesk_500Medium'],
      semibold: ['SchibstedGrotesk_700Bold'],
      bold: ['SchibstedGrotesk_700Bold'],
      heavy: ['SchibstedGrotesk_800ExtraBold'],
    },
    fontWeight: {},
    extend: {
      colors,
      fontSize: {
        title: ['28px', '34px'],
        figure: ['42px', '48px'],
        panel: ['52px', '56px'],
      },
    },
  },
  plugins: [],
}
