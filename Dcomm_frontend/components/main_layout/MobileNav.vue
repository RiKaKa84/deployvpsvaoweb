<template>
  <nav class="mobile-nav lg:hidden">
    <nuxt-link
      v-for="item in items"
      :key="item.label"
      :to="item.to"
      class="mobile-nav__item"
      :class="{ 'mobile-nav__item--active': isActive(item) }"
    >
      <span class="relative">
        <a-icon :type="item.icon" class="text-[22px]" />
        <span v-if="item.badge" class="mobile-nav__badge">{{ item.badge > 9 ? '9+' : item.badge }}</span>
      </span>
      <span class="text-[10px] mt-0.5">{{ item.label }}</span>
    </nuxt-link>
  </nav>
</template>

<script>
export default {
  computed: {
    userInfo () { return this.$store.getters.userInfo },
    items () {
      const id = this.userInfo && this.userInfo._id
      return [
        { to: '/', label: 'Trang chủ', icon: 'home', match: p => p === '/' },
        { to: '/explore', label: 'Khám phá', icon: 'compass' },
        { to: '/conversation', label: 'Tin nhắn', icon: 'message', badge: this.$store.getters['conversation/countMessageOutSide'] || 0 },
        { to: '/notification', label: 'Thông báo', icon: 'bell', badge: this.$store.getters['notification/countNotification'] || 0 },
        { to: id ? `/profile_detail/${id}` : '/', label: 'Tôi', icon: 'user', match: p => p.startsWith('/profile_detail') || p.startsWith('/user-setting') }
      ]
    }
  },
  methods: {
    isActive (item) {
      const p = this.$route.path
      return item.match ? item.match(p) : p.startsWith(item.to)
    }
  }
}
</script>

<style lang="scss">
.mobile-nav {
  @apply fixed bottom-0 left-0 right-0 z-20 h-16 flex items-stretch justify-around bg-[#121212] border-t border-[#303030];
  padding-bottom: env(safe-area-inset-bottom);
  &__item { @apply flex-1 flex flex-col items-center justify-center text-gray-400; }
  &__item--active { @apply text-white; }
  &__badge { @apply absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] leading-4 text-center; }
}
</style>
