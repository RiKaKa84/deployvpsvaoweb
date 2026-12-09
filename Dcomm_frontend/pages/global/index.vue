<template>
  <div ref="home" class="grid grid-cols-8 w-full gap-6">
    <div class="lg:col-span-6 min-h-[100vh] col-span-8">
      <create-post class="mb-4" :on="on" />
      <Sort @sort="sortPost" />
      <div>
        <div v-if="isLoaded && feeds.length >0 && $route.path.split('/')[1]==='global'">
          <Post v-for="(item,index) in feeds" :key="`${item._id}+${index}`" :post="item" />
        </div>
        <PostSkeleton v-if="!isLoaded" :count="2" />
        <EmptyFeed v-if="feeds.length===0 && isLoaded" title="Chưa có bài viết công khai nào" description="Hãy là người đầu tiên chia sẻ với cộng đồng DCOMM!" />
      </div>
    </div>
    <div class="col-span-2 lg:flex hidden">
      <MainRight class="rounded-2xl sticky top-[142px] self-start" />
    </div>
  </div>
</template>
<script>

import MainRight from '@/components/main_layout/MainRight.vue'
import CreatePost from '~/components/post/CreatePost.vue'
import Post from '~/components/post/Post.vue'
import PostSkeleton from '~/components/home/PostSkeleton.vue'
import EmptyFeed from '~/components/home/EmptyFeed.vue'
import Sort from '~/components/sort-new/Sort.vue'
import { PostActionOn } from '@/constants/post'
export default {
  name: 'IndexPage',
  components: { MainRight, CreatePost, Post, Sort, PostSkeleton, EmptyFeed },
  data () {
    return {
      on: PostActionOn.PERSONAL,
      isLoadMore: false,
      isDebounce: null,
      count: 0,
      type: 'GLOBAL',
      sort: 'CREATED_AT',
      isLoaded: false
    }
  },
  computed: {
    feeds () {
      return this.$store.getters['post/feeds']
    },
    pageDetail () {
      return this.$store.getters['post/pageDetail']
    }
  },
  watch: {

  },
  mounted () {
    if (this.$route.path.split('/')[1] === 'global') {
      window.addEventListener('scroll', this.loadMore)
    }
  },
  async created () {
    this.isLoaded = false
    await this.getPostFeed({ limit: 5, page: 1, type: this.type, sort: this.sort, isLoadMore: this.isLoadMore })
    this.isLoaded = true
  },
  beforeDestroy () {
    window.removeEventListener('scroll', this.loadMore)
  },
  methods: {
    async sortPost (sort) {
      this.sort = sort
      await this.getPostFeed({ limit: 5, page: 1, sort: this.sort, type: this.type, isLoadMore: false })
    },
    async getPostFeed ({ limit, page, sort, type, isLoadMore }) {
      if (this.$route.path.split('/')[1] === 'global') {
        await this.$store.dispatch('post/getPostFeeds', { limit, page, sort, type: 'GLOBAL', isLoadMore })
      }
    },
    loadMore () {
      try {
        clearTimeout(this.isDebounce)
        this.isDebounce = setTimeout(async () => {
          if (this.$route.path.split('/')[1] === 'global' && this.pageDetail.nextPage && !this.isLoadMore) {
            if (!this.isLoadMore && this.pageDetail.nextPage && document.documentElement.scrollTop + document.documentElement.clientHeight >= document.documentElement.scrollHeight - 120) {
              this.isLoadMore = true
              await this.getPostFeed({ limit: 5, page: this.pageDetail.nextPage, isLoadMore: this.isLoadMore, sort: this.sort, type: this.type })
              this.isLoadMore = false
            }
          }
        }, 300)
      } catch (err) {
        //
      }
    }
  }
}
</script>
