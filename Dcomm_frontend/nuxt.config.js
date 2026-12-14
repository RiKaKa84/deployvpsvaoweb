export default {
  // Disable server-side rendering: https://go.nuxtjs.dev/ssr-mode
  ssr: false,
  server: {
    port: 3000
  },
  // Đưa API_HOST vào bundle client (dùng cho axios + socket.io)
  env: {
    API_HOST: process.env.API_HOST || 'http://localhost:8000'
  },
  // Global page headers: https://go.nuxtjs.dev/config-head
  head: {
    title: 'Dcomm',
    htmlAttrs: {
      lang: 'vi'
    },
    // Áp dụng giao diện & ngôn ngữ đã lưu TRƯỚC khi trang hiển thị (tránh nháy màu)
    script: [
      {
        hid: 'dcomm-prefs',
        innerHTML: "(function(){try{var t=localStorage.getItem('dcomm_theme')==='light'?'light':'dark';var h=document.documentElement;h.classList.add('theme-'+t);h.setAttribute('data-theme',t);if(t==='dark'){h.classList.add('dark')}h.style.colorScheme=t;h.lang=localStorage.getItem('dcomm_language')==='en'?'en':'vi'}catch(e){}})()"
      }
    ],
    __dangerouslyDisableSanitizersByTagID: { 'dcomm-prefs': ['innerHTML'] },
    meta: [
      { charset: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { hid: 'description', name: 'description', content: '' },
      { name: 'format-detection', content: 'telephone=no' },
      { name: 'referrer', content: 'strict-origin-when-cross-origin' }
    ],
    link: [
      { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
      {
        rel: 'stylesheet',
        href:
          'https://fonts.googleapis.com/css?family=Roboto:300,400,500,700|Material+Icons'
      },
      {
        rel: 'stylesheet',
        integrity:
          'sha384-AYmEC3Yw5cVb3ZcuHtOA93w35dYTsvhLPVnYs9eStHfGJvOvKxVfELGroGkvsg+p',
        crossorigin: 'anonymous',
        href: 'https://pro.fontawesome.com/releases/v5.10.0/css/all.css'
      },
      { rel: 'stylesheet', href: 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.1.1/css/all.min.css' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@100;200;300;400;500;600;700;800;900&family=Open+Sans:ital,wght@0,300;0,400;0,600;0,700;0,800;1,500&display=swap'
      }
    ]
  },

  // Global CSS: https://go.nuxtjs.dev/config-css
  css: [
    'ant-design-vue/dist/antd.css',
    '@/assets/main.scss',
    '@/assets/theme-light.scss',
    '@/assets/mobile.scss',
    '@/assets/admin.scss',
    '@/assets/chat.scss',
    // Hệ thiết kế mới (màu, font, header, bố cục 3 cột) — nạp sau cùng
    '@/assets/design.scss'
  ],

  // Thanh tiến trình chuyển trang: màu primary
  loading: { color: '#5B5BF6', height: '2px' },

  // Plugins to run before rendering page: https://go.nuxtjs.dev/config-plugins
  plugins: [
    '@/plugins/antd-ui',
    '@/plugins/api.js',
    '@/plugins/toast.js',
    '@/plugins/axios.js',
    '@/plugins/emoji.js',
    '@/plugins/socket.io.js',
    '@/plugins/safe-html.js',
    { src: '~/plugins/img-fallback.client.js', mode: 'client' },
    { src: '~/plugins/theme.client.js', mode: 'client' },
    { src: '~/plugins/language.client.js', mode: 'client' },
    { src: '~/plugins/chart.js', mode: 'client' }
  ],

  // Auto import components: https://go.nuxtjs.dev/config-components
  components: true,

  // Modules for dev and build (recommended): https://go.nuxtjs.dev/config-modules
  buildModules: [
    // https://go.nuxtjs.dev/eslint
    // Lỗi lint chỉ cảnh báo, không làm hỏng bản build production
    ['@nuxtjs/eslint-module', { failOnError: false, failOnWarning: false }],
    '@nuxt/postcss8'
  ],

  // Modules: https://go.nuxtjs.dev/config-modules
  modules: [
    // https://go.nuxtjs.dev/axios
    '@nuxtjs/axios',
    'vue-toastification/nuxt',
    '@nuxtjs/dayjs'
  ],
  dayjs: {
    locales: ['en', 'vi'],
    defaultLocale: 'en',
    plugins: ['relativeTime', 'advancedFormat']
  },
  // Axios module configuration: https://go.nuxtjs.dev/config-axios
  axios: {
    // Workaround to avoid enforcing hard-coded localhost:3000: https://github.com/nuxt-community/axios-module/issues/308
    baseURL: process.env.API_HOST
  },

  // Build Configuration: https://go.nuxtjs.dev/config-build
  build: {
    postcss: {
      plugins: {
        tailwindcss: {},
        autoprefixer: {}
      }
    },
    loaders: {
      sass: {
        implementation: require('sass')
      },
      scss: {
        implementation: require('sass')
      }
    }
  }
}
