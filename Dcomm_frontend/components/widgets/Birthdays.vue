<template>
  <section v-if="list.length" class="widget">
    <div class="widget__head">
      <h3><DIcon name="gift" :size="18" class="mr-2" style="color:var(--like)" /> Sinh nhật hôm nay</h3>
    </div>
    <ul class="space-y-2">
      <li v-for="u in list" :key="u._id">
        <nuxt-link :to="`/profile_detail/${u._id}`" class="dcr__row">
          <img :src="u.avatar" alt="avatar" class="w-9 h-9 rounded-full object-cover">
          <span class="text-sm" style="color:var(--text-2)">Chúc mừng sinh nhật <b style="color:var(--text)">{{ u.fullname }}</b></span>
        </nuxt-link>
      </li>
    </ul>
  </section>
</template>

<script>
import DIcon from '../common/DIcon.vue'
export default {
  components: { DIcon },
  data () { return { list: [] } },
  async mounted () {
    try { this.list = await this.$api.discover.birthdays() || [] } catch (e) { this.list = [] }
  }
}
</script>
