<template>
  <div class="empty-feed">
    <svg viewBox="0 0 200 140" class="w-44 h-32 mx-auto" aria-hidden="true">
      <rect x="30" y="20" width="140" height="100" rx="14" fill="#1f2937" stroke="#374151" />
      <circle cx="58" cy="48" r="12" fill="#4f46e5" opacity="0.6" />
      <rect x="78" y="40" width="70" height="8" rx="4" fill="#374151" />
      <rect x="78" y="54" width="46" height="6" rx="3" fill="#2d3748" />
      <rect x="46" y="74" width="108" height="8" rx="4" fill="#374151" />
      <rect x="46" y="88" width="84" height="8" rx="4" fill="#2d3748" />
      <circle cx="160" cy="26" r="16" fill="#ec4899" opacity="0.85" />
      <path d="M153 26h14M160 19v14" stroke="#fff" stroke-width="3" stroke-linecap="round" />
    </svg>
    <h3 class="text-lg font-semibold text-white mt-3">
      {{ title }}
    </h3>
    <p class="text-sm text-gray-400 mt-1 max-w-md mx-auto">
      {{ description }}
    </p>
    <div class="flex flex-wrap justify-center gap-2 mt-5">
      <button class="ef-btn ef-btn--primary" @click="compose">
        <a-icon type="form" class="mr-1" /> Viết bài đầu tiên
      </button>
      <nuxt-link to="/explore/people" class="ef-btn">
        <a-icon type="usergroup-add" class="mr-1" /> Tìm bạn bè
      </nuxt-link>
      <nuxt-link to="/global" class="ef-btn">
        <a-icon type="global" class="mr-1" /> Xem bài viết công khai
      </nuxt-link>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    title: { type: String, default: 'Bảng tin của bạn đang trống' },
    description: { type: String, default: 'Kết bạn và theo dõi mọi người để bài viết của họ xuất hiện ở đây, hoặc bắt đầu bằng một bài viết của chính bạn.' }
  },
  methods: {
    compose () {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      this.$nextTick(() => {
        const el = document.querySelector('.create-post-input, .create-post textarea, .create-post input, [contenteditable="true"]')
        if (el && el.focus) { el.focus() }
        this.$emit('compose')
      })
    }
  }
}
</script>

<style lang="scss">
.empty-feed { @apply w-full text-center py-10 px-6 mt-4 rounded-2xl bg-gray_850 border border-dashed border-gray-700; }
.ef-btn { @apply inline-flex items-center h-10 px-4 rounded-lg text-sm font-medium border border-gray-600 text-gray-200 hover:bg-gray-700 hover:text-white transition-colors; }
.ef-btn--primary { @apply bg-primary border-primary text-white hover:opacity-90; }
</style>
