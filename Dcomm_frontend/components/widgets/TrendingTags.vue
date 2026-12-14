<template>
  <section class="dc-card">
    <div class="dcr__head">
      <h3 class="dc-card__title">
        {{ t('Xu hướng 7 ngày', 'Trending this week') }}
      </h3>
      <DIcon name="trending-up" :size="18" class="text-[color:var(--primary)]" />
    </div>
    <div v-if="loading" class="space-y-2">
      <div v-for="i in 4" :key="i" class="dc-skel" style="height:36px" />
    </div>
    <p v-else-if="!tags.length" class="dc-muted px-1 py-2 leading-5">
      {{ t('Chưa có hashtag nào. Thêm #chủ_đề vào bài viết để tạo xu hướng.', 'No hashtags yet. Add #topic to a post to start a trend.') }}
    </p>
    <nuxt-link
      v-for="tg in tags"
      v-else
      :key="tg.tag"
      :to="`/hashtag/${encodeURIComponent(tg.tag)}`"
      class="dcr__row"
    >
      <span class="dcs__thumb" style="width:32px;height:32px"><DIcon name="hash" :size="16" /></span>
      <span class="dcr__name">
        <span class="dcr__tag notranslate">#{{ tg.tag }}</span>
        <small>{{ tg.posts }} {{ t('bài viết', 'posts') }}</small>
      </span>
    </nuxt-link>
  </section>
</template>

<script>
import DIcon from '../common/DIcon.vue'

export default {
  components: { DIcon },
  data () { return { tags: [], loading: true } },
  async mounted () {
    try { this.tags = (await this.$api.discover.trendingTags({ days: 7, limit: 6 })) || [] } catch (e) { this.tags = [] }
    this.loading = false
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi }
  }
}
</script>
