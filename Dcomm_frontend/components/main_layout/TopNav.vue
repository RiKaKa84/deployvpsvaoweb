<template>
  <!-- Điều hướng chính ở giữa header: icon, gạch dưới 3px khi đang mở, tooltip khi rê chuột -->
  <nav class="dcn" :aria-label="t('Điều hướng chính', 'Main navigation')">
    <nuxt-link
      v-for="item in items"
      :key="item.key"
      :to="item.to"
      class="dcn__item"
      :class="{ 'dcn__item--active': isActive(item) }"
      :aria-label="item.label"
      :aria-current="isActive(item) ? 'page' : null"
    >
      <DIcon :name="item.icon" :size="24" />
      <span class="dcn__tip">{{ item.label }}</span>
    </nuxt-link>
  </nav>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import { navItems } from '@/constants/nav'

export default {
  name: 'TopNav',
  components: { DIcon },
  computed: {
    items () { return navItems(this) }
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
