<template>
  <!-- Điện thoại (< 640px): điều hướng chính chuyển xuống đáy màn hình -->
  <nav class="dcb" :aria-label="t('Điều hướng', 'Navigation')">
    <nuxt-link
      v-for="item in items"
      :key="item.key"
      :to="item.to"
      class="dcb__item"
      :class="{ 'dcb__item--active': isActive(item) }"
      :aria-current="isActive(item) ? 'page' : null"
    >
      <DIcon :name="item.icon" :size="22" />
      <span>{{ item.label }}</span>
      <span v-if="item.badge" class="dc-badge">{{ item.badge > 99 ? '99+' : item.badge }}</span>
    </nuxt-link>
  </nav>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import { navItems } from '@/constants/nav'

export default {
  name: 'MobileNav',
  components: { DIcon },
  computed: {
    items () {
      const t = this.t
      return [
        ...navItems(this),
        { key: 'notification', to: '/notification', label: t('Thông báo', 'Alerts'), icon: 'bell', badge: this.$store.getters['notification/countNotification'] },
        { key: 'messages', to: '/conversation', label: t('Tin nhắn', 'Chats'), icon: 'message-circle', badge: this.$store.getters['conversation/countMessageOutSide'] }
      ]
    }
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    isActive (item) {
      const p = this.$route.path
      return item.match ? item.match(p) : p.startsWith(item.to)
    }
  }
}
</script>
