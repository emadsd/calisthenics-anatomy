// Colours come from the same JSON the SVG layers use — one source of truth for the palette.
const palette = require('./src/theme/palette.json');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: palette.ink,
        fg: palette.fg,
        pain: palette.pain,
        stab: palette.stab,
        mob: palette.mob,
        focus: palette.focus,
        caution: palette.caution,
        emergency: palette.emergency,
      },
    },
  },
  plugins: [],
};
