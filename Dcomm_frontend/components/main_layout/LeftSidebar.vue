<template>
  <!-- Cột trái 260px (màn hình ≥ 1200px). Nhỏ hơn: dùng menu ☰ trên header -->
  <aside class="dcl" :aria-label="t('Lối tắt', 'Shortcuts')">
    <nav>
      <nuxt-link
        v-if="user && user._id"
        :to="`/profile_detail/${user._id}`"
        class="dcl__item"
        :class="{ 'dcl__item--active': isProfile }"
      >
        <DAvatar :src="user.avatar" :name="user.fullname || ''" :size="32" />
        <span class="notranslate">{{ user.fullname || t('Trang cá nhân', 'Profile') }}</span>
      </nuxt-link>
      <nuxt-link
        v-for="item in items"
        :key="item.key"
        :to="item.to"
        class="dcl__item"
        :class="{ 'dcl__item--active': isActive(item) }"
      >
        <span class="dcl__ic"><DIcon :name="item.icon" /></span>
        <span>{{ item.label }}</span>
      </nuxt-link>
    </nav>
    <div class="dcl__sep" />
    <p class="dcl__title">
      {{ t('Bảng tin', 'Feeds') }}
    </p>
    <nav>
      <nuxt-link
        v-for="item in feeds"
        :key="item.key"
        :to="item.to"
        class="dcl__item"
        :class="{ 'dcl__item--active': $route.path === item.to }"
      >
        <span class="dcl__ic"><DIcon :name="item.icon" /></span>
        <span>{{ item.label }}</span>
      </nuxt-link>
    </nav>
  </aside>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'

export default {
  name: 'LeftSidebar',
  components: { DIcon, DAvatar },
  computed: {
    user () { return this.$store.getters.userInfo },
    isProfile () {
      const p = this.$route.path
      return !!(this.user && p === `/profile_detail/${this.user._id}`)
    },
    items () {
      const t = this.t
      const id = this.user && this.user._id
      return [
        { key: 'friends', to: id ? `/profile_detail/${id}/friends` : '/', label: t('Bạn bè', 'Friends'), icon: 'users', match: p => p.endsWith('/friends') },
        { key: 'wallet', to: '/user-setting/balance', label: t('Ví token', 'Token wallet'), icon: 'wallet', match: p => p.startsWith('/user-setting/balance') || p === '/wallet' },
        { key: 'history', to: id ? `/profile_detail/${id}/tokens` : '/', label: t('Lịch sử giao dịch', 'Transaction history'), icon: 'history', match: p => p.endsWith('/tokens') },
        { key: 'settings', to: '/user-setting/profile', label: t('Cài đặt', 'Settings'), icon: 'settings', match: p => p.startsWith('/user-setting/profile') || p.startsWith('/user-setting/security') }
      ]
    },
    feeds () {
      const t = this.t
      return [
        { key: 'home', to: '/', label: t('Dành cho bạn', 'For you'), icon: 'house' },
        { key: 'following', to: '/following', label: t('Đang theo dõi', 'Following'), icon: 'user-check' },
        { key: 'global', to: '/global', label: t('Tất cả bài viết', 'All posts'), icon: 'newspaper' }
      ]
    }
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    isActive (item) {
      return item.match ? item.match(this.$route.path) : this.$route.path.startsWith(item.to)
    }
  }
}
</script>
