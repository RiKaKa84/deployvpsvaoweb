<template>
  <section v-if="list.length" class="widget">
    <div class="widget__head">
      <h3><a-icon type="gift" class="text-pink-400 mr-1" /> Sinh nhật hôm nay</h3>
    </div>
    <ul class="space-y-2">
      <li v-for="u in list" :key="u._id">
        <nuxt-link :to="`/profile_detail/${u._id}`" class="flex items-center gap-3 hover:bg-white/10 rounded-lg p-1 transition-colors">
          <img :src="u.avatar" alt="avatar" class="w-9 h-9 rounded-full object-cover">
          <span class="text-sm text-gray-200">Chúc mừng sinh nhật <b class="text-white">{{ u.fullname }}</b> 🎉</span>
        </nuxt-link>
      </li>
    </ul>
  </section>
</template>

<script>
export default {
  data () { return { list: [] } },
  async mounted () {
    try { this.list = await this.$api.discover.birthdays() || [] } catch (e) { this.list = [] }
  }
}
</script>
