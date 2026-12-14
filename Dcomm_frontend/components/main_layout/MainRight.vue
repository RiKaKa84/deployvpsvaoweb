<template>
  <!-- Cột phải 300px: Bạn bè đang hoạt động, Xu hướng (dính khi cuộn) -->
  <aside class="dcr" :aria-label="t('Bạn bè đang hoạt động', 'Active friends')">
    <OnlineFriends />
    <TrendingTags />
    <Birthdays />
    <SiteFooter />
  </aside>
</template>

<script>
import OnlineFriends from '../widgets/OnlineFriends.vue'
import TrendingTags from '../widgets/TrendingTags.vue'
import Birthdays from '../widgets/Birthdays.vue'
import SiteFooter from '../widgets/SiteFooter.vue'
export default {
  components: { OnlineFriends, TrendingTags, Birthdays, SiteFooter },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi }
  }
}
</script>

<style lang="scss">
.widget { @apply flex flex-col rounded-xl text-base px-3 py-3; background: var(--card); color: var(--text); border: 1px solid var(--border); }
.widget__head { @apply flex justify-between items-center mb-2; }
.widget__head h3 { @apply font-semibold text-base m-0 flex items-center; color: var(--text); }
.trend-item { @apply flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors; }
.trend-item:hover { background: var(--card-hover); }
</style>
