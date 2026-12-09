<template>
  <div class="grid grid-cols-8 w-full gap-6">
    <div class="lg:col-span-6 col-span-8 min-h-[100vh]">
      <section class="hashtag-hero">
        <div class="w-14 h-14 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center text-3xl font-bold">
          #
        </div>
        <div class="min-w-0">
          <h1 class="text-2xl font-bold text-white truncate">
            #{{ tag }}
          </h1>
          <p class="text-sm text-gray-400">
            {{ loading ? 'Đang tải...' : `${total} bài viết có hashtag này` }}
          </p>
        </div>
      </section>
      <PostSkeleton v-if="loading" :count="2" />
      <template v-else>
        <Post v-for="(item, index) in posts" :key="`${item._id}+${index}`" :post="item" class="mt-4" />
        <EmptyFeed
          v-if="!posts.length"
          :title="`Chưa có bài viết nào với #${tag}`"
          description="Hãy là người đầu tiên! Viết bài và thêm hashtag này vào nội dung."
        />
        <div v-if="pageDetail && pageDetail.nextPage" class="flex justify-center my-6">
          <button class="ef-btn" :disabled="loadingMore" @click="loadMore">
            <a-icon v-if="loadingMore" type="loading" class="mr-1" /> Xem thêm
          </button>
        </div>
      </template>
    </div>
    <div class="col-span-2 lg:flex hidden">
      <MainRight class="sticky top-[142px] self-start" />
    </div>
  </div>
</template>

<script>
import Post from '~/components/post/Post.vue'
import MainRight from '~/components/main_layout/MainRight.vue'
import PostSkeleton from '~/components/home/PostSkeleton.vue'
import EmptyFeed from '~/components/home/EmptyFeed.vue'

export default {
  components: { Post, MainRight, PostSkeleton, EmptyFeed },
  data () {
    return { loading: true, loadingMore: false }
  },
  head () {
    return { title: `#${this.tag} · DCOMM` }
  },
  computed: {
    tag () { return String(this.$route.params.tag || '').replace(/^#/, '') },
    posts () { return this.$store.getters['post/postSearch'] || [] },
    pageDetail () { return this.$store.getters['post/pageDetailPostSearch'] || {} },
    total () { return this.pageDetail.totalDocs || this.posts.length }
  },
  watch: {
    '$route.params.tag' () { this.load() }
  },
  mounted () { this.load() },
  methods: {
    async load () {
      this.loading = true
      try {
        await this.$store.dispatch('post/searchGlobalPost', { limit: 10, page: 1, keyword: `#${this.tag}`, isLoadMore: false })
      } catch (e) {}
      this.loading = false
    },
    async loadMore () {
      this.loadingMore = true
      try {
        await this.$store.dispatch('post/searchGlobalPost', { limit: 10, page: this.pageDetail.nextPage, keyword: `#${this.tag}`, isLoadMore: true })
      } catch (e) {}
      this.loadingMore = false
    }
  }
}
</script>

<style lang="scss">
.hashtag-hero { @apply flex items-center gap-4 p-5 rounded-2xl bg-gray_850 border border-gray-700; }
</style>
