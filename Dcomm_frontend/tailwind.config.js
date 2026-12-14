/** @type {import('tailwindcss').Config} */
const colors = require('tailwindcss/colors')
module.exports = {
  // Biến thể dark: theo lựa chọn giao diện trong app (class 'dark' trên <html>), không theo hệ điều hành
  darkMode: 'class',

  content: [
    './components/**/*.{js,vue,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './plugins/**/*.{js,ts}',
    './nuxt.config.{js,ts}'
  ],
  theme: {
    extend: {},
    colors: {
      // Configure your color palette here
      grey_dark: '#f7f9f9',
      btn_hover: '#20242F',
      transparent: 'transparent',
      current: 'currentColor',
      black: colors.black,
      white: colors.white,
      gray: colors.gray,
      gray_850: '#181B24',
      emerald: colors.emerald,
      indigo: colors.indigo,
      yellow: colors.yellow,
      red: colors.red,
      blue: colors.blue,
      pink: colors.pink,
      slate: colors.slate,
      primary: '#5B5BF6',
      green: colors.green,
      drak_chat: '#3a3b3c',
      body: '#25074d'
    }
  },
  plugins: []
}
