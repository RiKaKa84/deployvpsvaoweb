<template>
  <section v-if="visible" class="welcome-card">
    <div class="flex items-start justify-between gap-4">
      <div>
        <h2 class="text-lg font-semibold text-white">
          Chào {{ firstName }}, hoàn thiện tài khoản nhé!
        </h2>
        <p class="text-sm text-gray-400 mt-0.5">
          {{ doneCount }}/{{ steps.length }} bước · hồ sơ đầy đủ giúp bạn bè dễ tìm thấy bạn hơn.
        </p>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button class="welcome-icon-btn" :title="collapsed ? 'Mở rộng' : 'Thu gọn'" @click="toggleCollapse">
          <a-icon :type="collapsed ? 'down' : 'up'" />
        </button>
        <button class="welcome-icon-btn" title="Ẩn thẻ này" @click="dismiss">
          <a-icon type="close" />
        </button>
      </div>
    </div>

    <div class="h-2 rounded-full mt-3 overflow-hidden" style="background:var(--input)">
      <div class="h-full rounded-full transition-all duration-700" style="background:var(--primary)" :style="{ width: percent + '%' }" />
    </div>

    <div v-if="!collapsed" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 mt-4">
      <nuxt-link
        v-for="s in steps"
        :key="s.key"
        :to="s.to"
        class="welcome-step"
        :class="{ 'welcome-step--done': s.done }"
      >
        <span class="welcome-step__icon" :class="s.done ? 'bg-green-500/20 text-green-400' : 'bg-indigo-500/20 text-indigo-300'">
          <a-icon :type="s.done ? 'check' : s.icon" />
        </span>
        <span class="min-w-0">
          <span class="block text-sm font-medium" :class="s.done ? 'text-gray-400 line-through' : 'text-white'">{{ s.title }}</span>
          <span class="block text-xs text-gray-500 truncate">{{ s.desc }}</span>
        </span>
      </nuxt-link>
    </div>
  </section>
</template>

<script>
export default {
  data () {
    return { overview: null, dismissed: true, collapsed: false }
  },
  computed: {
    user () { return this.$store.getters.userInfo },
    firstName () {
      const u = this.user || {}
      return u.firstName || (u.fullname || '').split(' ').slice(-1)[0] || 'bạn'
    },
    steps () {
      const u = this.user || {}
      const o = this.overview || {}
      const id = u._id
      let secSeen = false
      try { secSeen = localStorage.getItem('dcomm_security_seen') === '1' } catch (e) {}
      return [
        { key: 'avatar', title: 'Thêm ảnh đại diện', desc: 'Giúp bạn bè nhận ra bạn', icon: 'camera', to: '/user-setting/profile', done: !!u.avatar && !/defaultavatar/i.test(u.avatar) },
        { key: 'cover', title: 'Thêm ảnh bìa', desc: 'Làm trang cá nhân nổi bật', icon: 'picture', to: '/user-setting/profile', done: !!u.coverImage },
        { key: 'about', title: 'Viết giới thiệu', desc: 'Vài dòng về sở thích, công việc', icon: 'edit', to: '/user-setting/profile', done: !!(u.aboutMe && u.aboutMe.trim()) },
        { key: 'friends', title: 'Kết bạn đầu tiên', desc: 'Tìm người bạn có thể quen', icon: 'usergroup-add', to: '/explore/people', done: (o.friends || 0) > 0 },
        { key: 'post', title: 'Đăng bài đầu tiên', desc: 'Chia sẻ điều bạn đang nghĩ', icon: 'form', to: id ? `/profile_detail/${id}` : '/', done: (o.posts || 0) > 0 },
        { key: 'security', title: 'Kiểm tra bảo mật', desc: 'Xem thiết bị và lịch sử đăng nhập', icon: 'safety-certificate', to: '/user-setting/security', done: secSeen || !!o.securityReviewed }
      ]
    },
    doneCount () { return this.steps.filter(s => s.done).length },
    percent () { return Math.round((this.doneCount / this.steps.length) * 100) },
    storageKey () { return `dcomm_welcome_hidden_${(this.user && this.user._id) || ''}` },
    visible () {
      return this.user && this.overview && !this.dismissed && this.doneCount < this.steps.length
    }
  },
  watch: {
    user: { immediate: true, handler (u) { if (u) { this.init() } } }
  },
  methods: {
    async init () {
      try {
        this.dismissed = localStorage.getItem(this.storageKey) === '1'
        this.collapsed = localStorage.getItem('dcomm_welcome_collapsed') === '1'
      } catch (e) { this.dismissed = false }
      if (this.dismissed || this.overview) { return }
      try { this.overview = await this.$api.discover.overview() } catch (e) { this.overview = {} }
    },
    dismiss () {
      this.dismissed = true
      try { localStorage.setItem(this.storageKey, '1') } catch (e) {}
    },
    toggleCollapse () {
      this.collapsed = !this.collapsed
      try { localStorage.setItem('dcomm_welcome_collapsed', this.collapsed ? '1' : '0') } catch (e) {}
    }
  }
}
</script>

<style lang="scss">
.welcome-card {
  @apply rounded-2xl p-5 mb-4 border border-indigo-500/30 bg-gray_850;
  background-image: linear-gradient(135deg, rgba(99, 102, 241, 0.16), rgba(236, 72, 153, 0.08) 60%, transparent);
}
.welcome-icon-btn { @apply w-8 h-8 rounded-lg text-gray-400 hover:bg-gray-700 hover:text-white flex items-center justify-center; }
.welcome-step { @apply flex items-center gap-3 p-3 rounded-xl bg-gray-800/60 border border-gray-700 hover:border-indigo-400 transition-colors; }
.welcome-step--done { @apply opacity-70; }
.welcome-step__icon { @apply w-9 h-9 rounded-lg flex items-center justify-center text-base shrink-0; }
</style>
