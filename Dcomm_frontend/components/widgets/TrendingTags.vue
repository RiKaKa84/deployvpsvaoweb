<template>
  <section class="widget">
    <div class="widget__head">
      <h3><a-icon type="fire" class="text-orange-400 mr-1" /> Xu hướng 7 ngày</h3>
    </div>
    <div v-if="loading" class="space-y-3 animate-pulse">
      <div v-for="i in 4" :key="i" class="h-8 rounded bg-gray-700/60" />
    </div>
    <p v-else-if="!tags.length" class="text-xs text-gray-400 leading-5">
      Chưa có hashtag nào. Thêm <span class="text-indigo-300">#chủ_đề</span> vào bài viết để tạo xu hướng.
    </p>
    <ol v-else class="space-y-1">
      <li v-for="(t, i) in tags" :key="t.tag">
        <nuxt-link :to="`/hashtag/${encodeURIComponent(t.tag)}`" class="trend-item">
          <span class="text-xs text-gray-500 w-4">{{ i + 1 }}</span>
          <span class="flex-1 min-w-0">
            <span class="block font-medium text-white truncate">#{{ t.tag }}</span>
            <span class="block text-xs text-gray-500">{{ t.posts }} bài viết</span>
          </span>
        </nuxt-link>
      </li>
    </ol>
  </section>
</template>

<script>
export default {
  data () { return { tags: [], loading: true } },
  async mounted () {
    try { this.tags = await this.$api.discover.trendingTags({ days: 7, limit: 6 }) || [] } catch (e) { this.tags = [] }
    this.loading = false
  }
}
</script>
