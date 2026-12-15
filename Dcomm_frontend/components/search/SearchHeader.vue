<template>
  <div ref="root" class="dcs" :class="{ 'dcs--focus': open, 'dcs--column': variant === 'column' }">
    <div class="dcs__box">
      <label class="dcs__field">
        <DIcon name="search" :size="18" />
        <input
          ref="input"
          v-model="search"
          class="dc-field"
          type="search"
          :placeholder="t('Tìm kiếm trên DCOMM', 'Search DCOMM')"
          autocomplete="off"
          maxlength="100"
          :aria-label="t('Tìm kiếm', 'Search')"
          @focus="onFocus"
          @input="onInput"
          @keydown.down.prevent="move(1)"
          @keydown.up.prevent="move(-1)"
          @keydown.enter.prevent="onEnter"
          @keydown.esc="close"
        >
        <button v-if="search" type="button" class="dcs__clear" :aria-label="t('Xóa', 'Clear')" @click="clear">
          <DIcon name="x" :size="16" />
        </button>
      </label>

      <div v-if="open" class="dcs__drop" role="listbox">
        <!-- Chưa gõ: tìm gần đây -->
        <template v-if="!keyword">
          <div class="dcs__group">
            <span>{{ t('Tìm kiếm gần đây', 'Recent searches') }}</span>
            <button v-if="recent.length" type="button" class="dc-link" @click="clearRecent">
              {{ t('Xóa tất cả', 'Clear all') }}
            </button>
          </div>
          <p v-if="!recent.length" class="dcs__empty">
            {{ t('Chưa có lượt tìm kiếm nào. Thử tìm tên bạn bè, bài viết hoặc #hashtag.', 'No recent searches yet. Try a friend\'s name, a post or a #hashtag.') }}
          </p>
          <button
            v-for="(r, i) in recent"
            :key="'r' + r"
            type="button"
            class="dcs__item"
            :class="{ 'dcs__item--hl': hl === i }"
            @click="goKeyword(r)"
          >
            <span class="dcs__thumb"><DIcon name="clock" :size="18" /></span>
            <span class="dcs__main"><b class="notranslate">{{ r }}</b></span>
            <span class="dcs__thumb" style="background:transparent" @click.stop="removeRecent(r)">
              <DIcon name="x" :size="16" />
            </span>
          </button>
        </template>

        <!-- Đã gõ: gợi ý theo nhóm -->
        <template v-else>
          <div class="dcs__group">
            <span>{{ t('Người dùng', 'People') }}</span>
            <DIcon v-if="loading" name="loader-circle" :size="16" class="dcs__spin" />
          </div>
          <nuxt-link
            v-for="u in users"
            :key="'u' + u._id"
            :to="`/profile_detail/${u._id}`"
            class="dcs__item"
            :class="{ 'dcs__item--hl': hl === flatIndex('u', u) }"
            @click.native="remember(keyword); close()"
          >
            <DAvatar :src="u.avatar" :name="u.fullname || ''" :size="36" />
            <span class="dcs__main">
              <b class="notranslate">{{ u.fullname }}</b>
              <small>{{ u.isFriend ? t('Bạn bè', 'Friend') : t('Người dùng', 'Person') }}</small>
            </span>
          </nuxt-link>
          <p v-if="!loading && !users.length" class="dcs__empty">
            {{ t('Không tìm thấy người dùng.', 'No people found.') }}
          </p>

          <template v-if="posts.length">
            <div class="dcs__group">
              {{ t('Bài viết', 'Posts') }}
            </div>
            <nuxt-link
              v-for="p in posts"
              :key="'p' + p._id"
              :to="`/post/${p._id}`"
              class="dcs__item"
              :class="{ 'dcs__item--hl': hl === flatIndex('p', p) }"
              @click.native="remember(keyword); close()"
            >
              <span class="dcs__thumb"><DIcon name="newspaper" :size="18" /></span>
              <span class="dcs__main">
                <b>{{ snippet(p) }}</b>
                <small class="notranslate">{{ ownerName(p) }}</small>
              </span>
            </nuxt-link>
          </template>

          <template v-if="tags.length">
            <div class="dcs__group">
              Hashtag
            </div>
            <nuxt-link
              v-for="tg in tags"
              :key="'t' + tg.tag"
              :to="`/hashtag/${encodeURIComponent(tg.tag)}`"
              class="dcs__item"
              :class="{ 'dcs__item--hl': hl === flatIndex('t', tg) }"
              @click.native="remember('#' + tg.tag); close()"
            >
              <span class="dcs__thumb"><DIcon name="hash" :size="18" /></span>
              <span class="dcs__main">
                <b class="notranslate">#{{ tg.tag }}</b>
                <small>{{ tg.posts }} {{ t('bài viết', 'posts') }}</small>
              </span>
            </nuxt-link>
          </template>

          <button type="button" class="dcs__all" @click="pushRouteSearch">
            {{ t('Xem tất cả kết quả cho', 'See all results for') }} “<span class="notranslate">{{ keyword }}</span>”
          </button>
        </template>
      </div>
    </div>
  </div>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'

const RECENT_KEY = 'dcomm_recent_search'

export default {
  components: { DIcon, DAvatar },
  props: {
    // header (mặc định) | column: nằm trong cột trái, rộng hết cột
    variant: { type: String, default: 'header' }
  },
  data () {
    return {
      search: '',
      open: false,
      loading: false,
      users: [],
      posts: [],
      allTags: null,
      recent: [],
      hl: -1,
      timer: null,
      seq: 0
    }
  },
  computed: {
    keyword () {
      return this.search.trim()
    },
    tags () {
      const k = this.keyword.replace(/^#/, '').toLowerCase()
      if (!k || !this.allTags) { return [] }
      return this.allTags.filter(x => String(x.tag).toLowerCase().includes(k)).slice(0, 3)
    },
    // Danh sách phẳng để di chuyển bằng phím ↑ ↓
    flat () {
      if (!this.keyword) { return this.recent.map(r => ({ k: 'r', v: r })) }
      return [
        ...this.users.map(v => ({ k: 'u', v })),
        ...this.posts.map(v => ({ k: 'p', v })),
        ...this.tags.map(v => ({ k: 't', v }))
      ]
    }
  },
  watch: {
    $route () {
      this.close()
    }
  },
  mounted () {
    document.addEventListener('click', this.onDocClick, true)
    try { this.recent = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 6) } catch (e) { this.recent = [] }
  },
  beforeDestroy () {
    document.removeEventListener('click', this.onDocClick, true)
    clearTimeout(this.timer)
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    onDocClick (e) {
      if (this.open && this.$refs.root && !this.$refs.root.contains(e.target)) {
        this.open = false
      }
    },
    async onFocus () {
      this.open = true
      this.hl = -1
      if (this.allTags === null) {
        this.allTags = []
        try { this.allTags = (await this.$api.discover.trendingTags({ days: 30, limit: 30 })) || [] } catch (e) { this.allTags = [] }
      }
    },
    onInput () {
      this.open = true
      this.hl = -1
      clearTimeout(this.timer)
      if (!this.keyword) {
        this.users = []
        this.posts = []
        this.loading = false
        return
      }
      this.loading = true
      this.timer = setTimeout(this.fetchSuggest, 300)
    },
    async fetchSuggest () {
      const keyword = this.keyword.replace(/^#/, '')
      const mySeq = ++this.seq
      if (!keyword) { this.loading = false; return }
      const [u, p] = await Promise.all([
        this.$api.search.searchGlobalUser({ limit: 4, page: 1, keyword }).catch(() => null),
        this.$api.search.searchGlobalPost({ limit: 3, page: 1, keyword }).catch(() => null)
      ])
      if (mySeq !== this.seq) { return } // bỏ kết quả cũ khi người dùng gõ tiếp
      this.users = (u && u.data && u.data.users) || []
      this.posts = (p && p.data && p.data.posts) || []
      this.loading = false
    },
    flatIndex (k, v) {
      return this.flat.findIndex(x => x.k === k && x.v === v)
    },
    move (d) {
      if (!this.open || !this.flat.length) { return }
      const n = this.flat.length
      this.hl = (this.hl + d + n) % n
    },
    onEnter () {
      const item = this.flat[this.hl]
      if (!item) { return this.pushRouteSearch() }
      if (item.k === 'r') { return this.goKeyword(item.v) }
      this.remember(this.keyword)
      if (item.k === 'u') { this.$router.push(`/profile_detail/${item.v._id}`) }
      if (item.k === 'p') { this.$router.push(`/post/${item.v._id}`) }
      if (item.k === 't') { this.$router.push(`/hashtag/${encodeURIComponent(item.v.tag)}`) }
      this.close()
    },
    goKeyword (k) {
      this.search = k
      if (k.startsWith('#') && k.length > 1) {
        this.remember(k)
        this.close()
        return this.$router.push(`/hashtag/${encodeURIComponent(k.slice(1))}`)
      }
      this.pushRouteSearch()
    },
    pushRouteSearch () {
      if (!this.keyword) { return }
      this.remember(this.keyword)
      this.close()
      this.$router.push({ path: '/search', query: { keyword: this.keyword } })
    },
    remember (k) {
      const v = String(k || '').trim().slice(0, 100)
      if (!v) { return }
      this.recent = [v, ...this.recent.filter(x => x !== v)].slice(0, 6)
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(this.recent)) } catch (e) {}
    },
    removeRecent (k) {
      this.recent = this.recent.filter(x => x !== k)
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(this.recent)) } catch (e) {}
    },
    clearRecent () {
      this.recent = []
      try { localStorage.removeItem(RECENT_KEY) } catch (e) {}
    },
    clear () {
      this.search = ''
      this.users = []
      this.posts = []
      this.$refs.input && this.$refs.input.focus()
    },
    close () {
      this.open = false
      this.hl = -1
      if (this.$refs.input) { this.$refs.input.blur() }
    },
    snippet (p) {
      // DOMParser không chạy script / không tải ảnh (an toàn hơn innerHTML)
      const doc = new DOMParser().parseFromString(String(p.content || ''), 'text/html')
      const text = (doc.body.textContent || '').replace(/\s+/g, ' ').trim()
      return text ? (text.length > 60 ? text.slice(0, 60) + '…' : text) : this.t('Bài viết có ảnh/video', 'Photo/video post')
    },
    ownerName (p) {
      const o = p.owner || p.user || {}
      return o.fullname || ''
    }
  }
}
</script>

<style lang="scss">
.dcs__clear {
  border: 0;
  background: transparent;
  color: var(--text-2);
  display: inline-flex;
  padding: 2px;
  border-radius: 50%;
  cursor: pointer;
  &:hover {
    color: var(--text);
    background: var(--card-hover);
  }
}
.dcs__spin {
  animation: dcs-spin 0.8s linear infinite;
}
@keyframes dcs-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
