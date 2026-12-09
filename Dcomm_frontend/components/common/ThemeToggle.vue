<template>
  <!-- Nút đổi giao diện sáng / tối (dùng trên thanh tiêu đề, trang đăng nhập) -->
  <button
    type="button"
    class="theme-toggle"
    :title="isLight ? $language.t('Chuyển sang giao diện tối', 'Switch to dark mode') : $language.t('Chuyển sang giao diện sáng', 'Switch to light mode')"
    :aria-label="$language.t('Đổi giao diện', 'Toggle theme')"
    @click="toggle"
  >
    <svg v-if="isLight" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
    <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  </button>
</template>

<script>
export default {
  name: 'ThemeToggle',
  computed: {
    isLight () { return !!(this.$theme && this.$theme.isLight) }
  },
  methods: {
    toggle () { if (this.$theme) { this.$theme.toggle() } }
  }
}
</script>

<style lang="scss">
.theme-toggle {
  @apply flex items-center justify-center w-9 h-9 rounded-lg border border-gray-600 text-yellow-300 transition-colors;
  &:hover { @apply bg-gray-700; }
}
html.theme-light .theme-toggle {
  border-color: #d5dbe4;
  color: #4338ca;
}
html.theme-light .theme-toggle:hover { background-color: #e7eaf0; }
</style>
