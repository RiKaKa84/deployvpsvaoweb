<template>
  <aside class="dl-left flex flex-col gap-1 text-white pb-24">
    <!-- Thẻ người dùng -->
    <nuxt-link v-if="userInfo" :to="`/profile_detail/${userInfo._id}`" class="dl-user">
      <img :src="userInfo.avatar" alt="avatar" class="w-11 h-11 rounded-full object-cover ring-2 ring-indigo-500/40">
      <div class="min-w-0">
        <p class="font-semibold truncate leading-5">
          {{ userInfo.fullname || userInfo.email }}
        </p>
        <p class="text-xs text-gray-400 truncate">
          Xem trang cá nhân
        </p>
      </div>
    </nuxt-link>
    <div v-else class="dl-user">
      <div class="w-11 h-11 rounded-full bg-gray-700 animate-pulse" />
      <div class="flex-1 space-y-2">
        <div class="h-3 w-24 rounded bg-gray-700 animate-pulse" />
        <div class="h-2 w-16 rounded bg-gray-700 animate-pulse" />
      </div>
    </div>

    <template v-for="group in groups">
      <p :key="group.title" class="dl-section">
        {{ group.title }}
      </p>
      <nuxt-link
        v-for="item in group.items"
        :key="item.label"
        :to="item.to"
        class="dl-item"
        :class="{ 'dl-item--active': isActive(item) }"
      >
        <a-icon :type="item.icon" class="dl-icon" />
        <span class="flex-1">{{ item.label }}</span>
        <span v-if="item.badge" class="dl-badge">{{ item.badge > 99 ? '99+' : item.badge }}</span>
      </nuxt-link>
    </template>

    <div class="dl-theme">
      <a-icon :type="isLight ? 'bulb' : 'eye-invisible'" class="dl-icon" />
      <span class="flex-1">{{ tr(isLight ? 'Giao diện sáng' : 'Giao diện tối', isLight ? 'Light mode' : 'Dark mode') }}</span>
      <a-switch size="small" :checked="isLight" @change="toggleTheme" />
    </div>
    <button class="dl-theme text-left" type="button" @click="toggleLanguage">
      <a-icon type="global" class="dl-icon" />
      <span class="flex-1">{{ languageLabel }}</span>
      <span class="text-xs font-semibold">{{ languageCode }}</span>
    </button>
  </aside>
</template>

<script>
export default {
  data () {
    return { isAdmin: false, isLight: false, languageCode: 'VI' }
  },
  computed: {
    languageLabel () { return this.tr('Ngôn ngữ', 'Language') },
    userInfo () {
      return this.$store.getters.userInfo
    },
    countNotification () {
      return this.$store.getters['notification/countNotification'] || 0
    },
    countMessage () {
      return this.$store.getters['conversation/countMessageOutSide'] || 0
    },
    groups () {
      const id = this.userInfo && this.userInfo._id
      const system = [
        { to: '/user-setting/profile', label: this.tr('Cài đặt', 'Settings'), icon: 'setting', match: p => p.startsWith('/user-setting/profile') },
        { to: '/user-setting/security', label: this.tr('Bảo mật tài khoản', 'Account security'), icon: 'safety-certificate' },
        { to: '/policy', label: this.tr('Chính sách & An toàn', 'Policy & Safety'), icon: 'read' }
      ]
      if (this.isAdmin) {
        system.splice(2, 0, { to: '/admin', label: this.tr('Trang quản trị', 'Admin'), icon: 'crown', match: p => p.startsWith('/admin') })
      }
      return [
        {
          title: this.tr('Bảng tin', 'Feed'),
          items: [
            { to: '/', label: this.tr('Trang chủ', 'Home'), icon: 'home', match: p => p === '/' },
            { to: '/following', label: this.tr('Đang theo dõi', 'Following'), icon: 'team' },
            { to: '/global', label: this.tr('Tất cả bài viết', 'All posts'), icon: 'global' },
            { to: '/explore', label: this.tr('Khám phá', 'Explore'), icon: 'compass' }
          ]
        },
        {
          title: this.tr('Cá nhân', 'Personal'),
          items: [
            { to: id ? `/profile_detail/${id}` : '/', label: this.tr('Trang cá nhân', 'Profile'), icon: 'user', match: p => p.startsWith('/profile_detail') && !p.endsWith('/friends') },
            { to: id ? `/profile_detail/${id}/friends` : '/', label: this.tr('Bạn bè', 'Friends'), icon: 'usergroup-add', match: p => p.endsWith('/friends') },
            { to: '/conversation', label: this.tr('Tin nhắn', 'Messages'), icon: 'message', badge: this.countMessage },
            { to: '/notification', label: this.tr('Thông báo', 'Notifications'), icon: 'bell', badge: this.countNotification }
          ]
        },
        { title: this.tr('Hệ thống', 'System'), items: system }
      ]
    }
  },
  mounted () {
    this.isAdmin = localStorage.getItem('isAdmin') === 'true'
    this.isLight = !!(this.$theme && this.$theme.isLight)
    this.languageCode = this.$language.current.toUpperCase()
    window.addEventListener('dcomm-language-change', this.onLanguageChange)
  },
  beforeDestroy () {
    window.removeEventListener('dcomm-language-change', this.onLanguageChange)
  },
  methods: {
    tr (vi, en) { return this.languageCode === 'EN' ? en : vi },
    isActive (item) {
      const p = this.$route.path
      return item.match ? item.match(p) : p.startsWith(item.to)
    },
    toggleTheme (checked) {
      if (this.$theme) { this.$theme.set(checked ? 'light' : 'dark') }
      this.isLight = checked
    },
    toggleLanguage () {
      this.$language.set(this.languageCode === 'VI' ? 'en' : 'vi')
    },
    onLanguageChange (event) {
      this.languageCode = event.detail.toUpperCase()
    }
  }
}
</script>

<style lang="scss">
.dl-left {
  scrollbar-width: thin;
  scrollbar-color: #4b5563 transparent;
  overscroll-behavior: contain;
  &::-webkit-scrollbar { width: 8px; }
  &::-webkit-scrollbar-track { background: transparent; }
  &::-webkit-scrollbar-thumb { background: #4b5563; border-radius: 9999px; border: 2px solid #131720; }
  &::-webkit-scrollbar-thumb:hover { background: #6b7280; }
  .dl-user { @apply flex items-center gap-3 p-3 mb-2 rounded-xl bg-gray_850 border border-gray-700 hover:border-indigo-500 transition-colors; }
  .dl-section { @apply text-[11px] uppercase tracking-wider text-gray-500 font-semibold px-3 mt-4 mb-1; }
  .dl-item { @apply flex items-center gap-3 px-3 py-[9px] rounded-lg text-[15px] text-gray-200 hover:bg-gray-700 hover:text-white transition-colors; }
  .dl-item--active { @apply bg-gradient-to-r from-pink-800 to-transparent text-white font-semibold; }
  .dl-icon { @apply text-[18px] w-5; }
  .dl-badge { @apply min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-semibold flex items-center justify-center; }
  .dl-theme { @apply flex items-center gap-3 px-3 py-[9px] mt-4 rounded-lg text-[15px] text-gray-300 border border-gray-700; }
}
</style>
