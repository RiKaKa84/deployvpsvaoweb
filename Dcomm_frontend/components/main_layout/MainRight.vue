<template>
  <div class="main-right flex flex-col w-full gap-3">
    <SubRight />
    <Birthdays />
    <TrendingTags />
    <SiteFooter />
  </div>
</template>

<script>
import SubRight from '../post/SubRight.vue'
import TrendingTags from '../widgets/TrendingTags.vue'
import Birthdays from '../widgets/Birthdays.vue'
import SiteFooter from '../widgets/SiteFooter.vue'
export default {
  components: { SubRight, TrendingTags, Birthdays, SiteFooter }
}
</script>

<style lang="scss">
.widget { @apply flex flex-col text-white rounded-xl text-base px-3 py-3 bg-gray_850; }
.widget__head { @apply flex justify-between items-center mb-2; }
.widget__head h3 { @apply font-semibold text-base text-white m-0 flex items-center; }
.trend-item { @apply flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white/10 transition-colors; }
</style>
