<template>
  <!-- Chọn ngôn ngữ: 2 lựa chọn Tiếng Việt / English -->
  <div v-if="variant === 'segmented'" class="lang-seg notranslate" role="radiogroup" :aria-label="$language.t('Ngôn ngữ', 'Language')">
    <button
      v-for="opt in options"
      :key="opt.code"
      type="button"
      role="radio"
      class="lang-seg__btn"
      :class="{ 'lang-seg__btn--active': current === opt.code }"
      :aria-checked="current === opt.code ? 'true' : 'false'"
      @click="choose(opt.code)"
    >
      <span class="lang-code">{{ opt.short }}</span>
      <span>{{ opt.label }}</span>
    </button>
  </div>

  <div v-else class="lang-drop notranslate" @focusout="onBlur">
    <button
      type="button"
      class="lang-drop__toggle"
      :title="$language.t('Ngôn ngữ', 'Language')"
      :aria-expanded="open ? 'true' : 'false'"
      @click="open = !open"
    >
      <a-icon type="global" />
      <span class="text-xs font-semibold">{{ current.toUpperCase() }}</span>
    </button>
    <div v-if="open" class="lang-drop__menu" role="menu">
      <p class="lang-drop__title">
        {{ $language.t('Ngôn ngữ', 'Language') }}
      </p>
      <button
        v-for="opt in options"
        :key="opt.code"
        type="button"
        role="menuitemradio"
        class="lang-drop__item"
        :class="{ 'lang-drop__item--active': current === opt.code }"
        :aria-checked="current === opt.code ? 'true' : 'false'"
        @mousedown.prevent
        @click="choose(opt.code)"
      >
        <span class="lang-code">{{ opt.short }}</span>
        <span class="flex-1 text-left">{{ opt.label }}</span>
        <a-icon v-if="current === opt.code" type="check" />
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'LanguageSwitch',
  props: {
    // segmented: hai nút cạnh nhau (menu trái, trang đăng nhập)
    // dropdown : nút nhỏ trên thanh tiêu đề, bấm để chọn
    variant: { type: String, default: 'segmented' }
  },
  data () {
    return {
      open: false,
      options: [
        { code: 'vi', short: 'VI', label: 'Tiếng Việt' },
        { code: 'en', short: 'EN', label: 'English' }
      ]
    }
  },
  computed: {
    current () { return this.$language ? this.$language.current : 'vi' }
  },
  methods: {
    choose (code) {
      if (this.$language) { this.$language.set(code) }
      this.open = false
    },
    onBlur (e) {
      if (!this.$el.contains(e.relatedTarget)) { this.open = false }
    }
  }
}
</script>

<style lang="scss">
.lang-code {
  @apply inline-flex items-center justify-center min-w-[26px] h-[18px] px-1 rounded text-[10px] font-bold tracking-wide bg-indigo-500/20 text-indigo-300;
}
.lang-seg {
  @apply grid grid-cols-2 gap-1 p-1 rounded-lg border border-gray-700;
  &__btn {
    @apply flex items-center justify-center gap-1.5 h-8 rounded-md text-[13px] text-gray-300 transition-colors;
    &:hover { @apply bg-gray-700 text-white; }
    &--active,
    &--active:hover { @apply bg-primary text-white font-semibold; }
    &--active .lang-code { @apply bg-white/20 text-white; }
  }
}
.lang-drop {
  @apply relative;
  &__toggle {
    @apply flex items-center gap-1 h-9 px-2 rounded-lg border border-gray-600 text-gray-200 transition-colors;
    &:hover { @apply bg-gray-700; }
  }
  &__menu {
    @apply absolute right-0 top-11 z-50 w-48 p-1 rounded-xl bg-gray-800 border border-gray-700 shadow-xl;
  }
  &__title {
    @apply px-3 pt-1.5 pb-1 text-[11px] uppercase tracking-wider text-gray-400 font-semibold;
  }
  &__item {
    @apply w-full flex items-center gap-2 px-3 h-9 rounded-lg text-sm text-gray-200;
    &:hover { @apply bg-gray-700; }
    &--active { @apply text-white font-semibold; }
  }
}
html.theme-light {
  .lang-seg { border-color: #e3e7ee; }
  .lang-seg__btn { color: #374151; }
  .lang-seg__btn:hover { background-color: #e7eaf0; color: #111827; }
  .lang-seg__btn--active,
  .lang-seg__btn--active:hover { background-color: #4f46e5; color: #fff; }
  .lang-code { background-color: #eef2ff; color: #4338ca; }
  .lang-seg__btn--active .lang-code { background-color: rgba(255, 255, 255, 0.22); color: #fff; }
  .lang-drop__toggle { border-color: #d5dbe4; color: #374151; }
  .lang-drop__toggle:hover { background-color: #e7eaf0; }
  .lang-drop__menu { background-color: #fff; border-color: #e3e7ee; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12); }
  .lang-drop__item { color: #374151; }
  .lang-drop__item:hover { background-color: #f3f4f6; }
  .lang-drop__item--active { color: #111827; }
}
</style>
