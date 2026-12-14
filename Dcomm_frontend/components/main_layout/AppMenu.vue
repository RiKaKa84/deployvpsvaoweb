<template>
  <!-- Nút ☰ cạnh logo: mở menu trượt từ bên trái (giống Facebook) -->
  <div class="am">
    <button
      type="button"
      class="am-btn"
      :class="{ 'am-btn--open': open }"
      :title="t('Menu', 'Menu')"
      :aria-label="t('Mở menu', 'Open menu')"
      :aria-expanded="open ? 'true' : 'false'"
      aria-controls="app-drawer"
      @click="open = !open"
    >
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
        <path d="M4 6.5h16M4 12h16M4 17.5h16" />
      </svg>
    </button>

    <transition name="am-fade">
      <div v-if="open" class="am-backdrop" @click="open = false" />
    </transition>

    <transition name="am-slide">
      <aside v-if="open" id="app-drawer" class="am-drawer" role="dialog" aria-modal="true" :aria-label="t('Menu', 'Menu')">
        <div class="am-drawer__top">
          <h2>{{ t('Menu', 'Menu') }}</h2>
          <button type="button" class="am-close" :aria-label="t('Đóng', 'Close')" @click="open = false">
            <a-icon type="close" />
          </button>
        </div>

        <!-- Thẻ tài khoản -->
        <div v-if="userInfo" class="am-card">
          <nuxt-link :to="`/profile_detail/${userInfo._id}`" class="am-card__user">
            <img :src="userInfo.avatar" alt="avatar" class="am-card__avatar">
            <div class="min-w-0 flex-1">
              <p class="am-card__name notranslate">
                {{ userInfo.fullname || userInfo.email }}
              </p>
              <p class="am-card__sub">
                {{ t('Xem trang cá nhân', 'View profile') }}
              </p>
            </div>
            <span class="am-card__chev"><a-icon type="right" /></span>
          </nuxt-link>
          <nuxt-link to="/user-setting/profile" class="am-card__row">
            <span class="am-card__plus"><a-icon type="edit" /></span>
            <span>{{ t('Chỉnh sửa trang cá nhân', 'Edit profile') }}</span>
          </nuxt-link>
        </div>

        <!-- Lối tắt: hashtag xu hướng -->
        <template v-if="tags.length">
          <p class="am-title">
            {{ t('Lối tắt của bạn', 'Your shortcuts') }}
          </p>
          <div class="am-shortcuts">
            <nuxt-link v-for="(tag, i) in tags" :key="tag.tag" :to="`/hashtag/${encodeURIComponent(tag.tag)}`" class="am-shortcut">
              <span class="am-shortcut__thumb notranslate" :style="{ background: tileColors[i % tileColors.length] }">#{{ tag.tag.slice(0, 2) }}</span>
              <span class="am-shortcut__name notranslate">#{{ tag.tag }}</span>
            </nuxt-link>
          </div>
        </template>

        <!-- Danh sách chức năng -->
        <nav class="am-list">
          <nuxt-link
            v-for="item in visibleItems"
            :key="item.key"
            :to="item.to"
            class="am-item"
            :class="{ 'am-item--active': isActive(item) }"
          >
            <a-icon :type="item.icon" class="am-item__icon" />
            <span class="am-item__label">{{ item.label }}</span>
            <span v-if="item.badge" class="am-badge">{{ item.badge > 99 ? '99+' : item.badge }}</span>
          </nuxt-link>
        </nav>
        <button type="button" class="am-more" @click="showMore = !showMore">
          {{ showMore ? t('Ẩn bớt', 'See less') : t('Xem thêm', 'See more') }}
        </button>

        <!-- Nhóm thu gọn -->
        <div class="am-groups">
          <div v-for="g in groups" :key="g.key" class="am-group">
            <button type="button" class="am-group__head" :aria-expanded="expanded === g.key ? 'true' : 'false'" @click="toggleGroup(g.key)">
              <a-icon :type="g.icon" class="am-group__icon" />
              <span class="flex-1 text-left">{{ g.title }}</span>
              <a-icon type="down" class="am-group__chev" :class="{ 'am-group__chev--up': expanded === g.key }" />
            </button>
            <transition name="am-collapse">
              <div v-if="expanded === g.key" class="am-group__body">
                <nuxt-link v-for="item in g.items" :key="item.key" :to="item.to" class="am-sub" :class="{ 'am-sub--active': isActive(item) }">
                  <span class="am-sub__icon"><a-icon :type="item.icon" /></span>
                  <span>{{ item.label }}</span>
                </nuxt-link>
                <template v-if="g.key === 'settings'">
                  <div class="am-sub am-sub--static">
                    <span class="am-sub__icon"><a-icon :type="isLight ? 'bulb' : 'eye-invisible'" /></span>
                    <span class="flex-1">{{ isLight ? t('Giao diện sáng', 'Light mode') : t('Giao diện tối', 'Dark mode') }}</span>
                    <a-switch size="small" :checked="isLight" @change="setTheme" />
                  </div>
                  <div class="am-sub am-sub--static am-sub--col">
                    <div class="flex items-center gap-3 w-full">
                      <span class="am-sub__icon"><a-icon type="global" /></span>
                      <span class="flex-1">{{ t('Ngôn ngữ', 'Language') }}</span>
                    </div>
                    <LanguageSwitch variant="segmented" class="w-full" />
                  </div>
                </template>
              </div>
            </transition>
          </div>
          <button type="button" class="am-group__head am-logout" @click="logout">
            <a-icon type="logout" class="am-group__icon" />
            <span class="flex-1 text-left">{{ t('Đăng xuất', 'Log out') }}</span>
          </button>
        </div>
      </aside>
    </transition>
  </div>
</template>

<script>
import LanguageSwitch from '@/components/common/LanguageSwitch.vue'

export default {
  name: 'AppMenu',
  components: { LanguageSwitch },
  data () {
    return {
      open: false,
      showMore: false,
      expanded: null,
      isAdmin: false,
      onlineCount: 0,
      tags: [],
      tagsLoaded: false,
      tileColors: [
        'linear-gradient(135deg,#6366f1,#a855f7)',
        'linear-gradient(135deg,#0ea5e9,#22d3ee)',
        'linear-gradient(135deg,#f43f5e,#fb923c)',
        'linear-gradient(135deg,#10b981,#84cc16)',
        'linear-gradient(135deg,#f59e0b,#ef4444)'
      ]
    }
  },
  computed: {
    userInfo () { return this.$store.getters.userInfo },
    isLight () { return !!(this.$theme && this.$theme.isLight) },
    countMessage () { return this.$store.getters['conversation/countMessageOutSide'] || 0 },
    countNotification () { return this.$store.getters['notification/countNotification'] || 0 },
    totalBadge () { return this.countMessage + this.countNotification },
    userId () { return this.userInfo && this.userInfo._id },
    mainItems () {
      const t = this.t
      const id = this.userId
      const friends = this.onlineCount
        ? t(`Bạn bè (${this.onlineCount} người online)`, `Friends (${this.onlineCount} online)`)
        : t('Bạn bè', 'Friends')
      return [
        { key: 'home', to: '/', label: t('Trang chủ (Dành cho bạn)', 'Home (For you)'), icon: 'home', match: p => p === '/' },
        { key: 'friends', to: id ? `/profile_detail/${id}/friends` : '/', label: friends, icon: 'team', match: p => p.endsWith('/friends') },
        { key: 'following', to: '/following', label: t('Đang theo dõi', 'Following'), icon: 'user-add' },
        { key: 'global', to: '/global', label: t('Tất cả bài viết', 'All posts'), icon: 'global' },
        { key: 'explore', to: '/explore', label: t('Khám phá', 'Explore'), icon: 'compass' },
        { key: 'messages', to: '/conversation', label: t('Tin nhắn', 'Messages'), icon: 'message', badge: this.countMessage },
        { key: 'notifications', to: '/notification', label: t('Thông báo', 'Notifications'), icon: 'bell', badge: this.countNotification },
        // Ví token gồm cả nạp token và lịch sử giao dịch (gộp 2 mục cũ)
        { key: 'wallet', to: '/wallet', label: t('Ví token & lịch sử giao dịch', 'Token wallet & history'), icon: 'wallet', match: p => p.startsWith('/wallet') },
        // "Xem thêm"
        { key: 'medias', more: true, to: id ? `/profile_detail/${id}/medias` : '/', label: t('Ảnh và video', 'Photos and videos'), icon: 'picture' },
        { key: 'people', more: true, to: '/user-setting/people', label: t('Người theo dõi & đã chặn', 'Followers & blocked'), icon: 'contacts' }
      ]
    },
    visibleItems () { return this.showMore ? this.mainItems : this.mainItems.filter(i => !i.more) },
    groups () {
      const t = this.t
      const settings = [
        { key: 'settings', to: '/user-setting/profile', label: t('Cài đặt', 'Settings'), icon: 'setting', match: p => p.startsWith('/user-setting/profile') },
        { key: 'security', to: '/user-setting/security', label: t('Bảo mật tài khoản', 'Account security'), icon: 'safety-certificate' }
      ]
      if (this.isAdmin) {
        settings.push({ key: 'admin', to: '/admin', label: t('Trang quản trị', 'Admin panel'), icon: 'crown' })
      }
      return [
        {
          key: 'help',
          title: t('Trợ giúp và hỗ trợ', 'Help & support'),
          icon: 'question-circle',
          items: [
            { key: 'policy', to: '/policy', label: t('Chính sách bảo mật', 'Privacy policy'), icon: 'read', match: p => p === '/policy' },
            { key: 'scam', to: '/policy#an-toan', label: t('Nhận diện lừa đảo & giữ an toàn', 'Spotting scams & staying safe'), icon: 'alert', match: () => false },
            { key: 'incident', to: '/policy#su-co', label: t('Khi tài khoản gặp sự cố', 'If your account has a problem'), icon: 'warning', match: () => false }
          ]
        },
        { key: 'settings', title: t('Cài đặt và quyền riêng tư', 'Settings & privacy'), icon: 'setting', items: settings }
      ]
    }
  },
  watch: {
    $route () { this.open = false },
    open (v) {
      if (v) {
        document.addEventListener('keydown', this.onKey)
        document.documentElement.classList.add('am-lock')
        this.loadExtras()
      } else {
        document.removeEventListener('keydown', this.onKey)
        document.documentElement.classList.remove('am-lock')
        this.stopOnline()
      }
    }
  },
  mounted () {
    try { this.isAdmin = localStorage.getItem('isAdmin') === 'true' } catch (e) {}
  },
  beforeDestroy () {
    document.removeEventListener('keydown', this.onKey)
    document.documentElement.classList.remove('am-lock')
    this.stopOnline()
  },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi },
    isActive (item) {
      const p = this.$route.path
      return item.match ? item.match(p) : p.startsWith(item.to)
    },
    toggleGroup (key) { this.expanded = this.expanded === key ? null : key },
    setTheme (checked) { if (this.$theme) { this.$theme.set(checked ? 'light' : 'dark') } },
    onKey (e) { if (e.key === 'Escape') { this.open = false } },
    async loadExtras () {
      // Số bạn bè đang online (qua socket, giống khung "Liên hệ")
      if (window.socket) {
        window.socket.on('user:friend-online', this.onOnline)
        window.socket.emit('user:friend-online')
      }
      if (!this.tagsLoaded && this.$api && this.$api.discover) {
        this.tagsLoaded = true
        try { this.tags = (await this.$api.discover.trendingTags({ days: 7, limit: 5 })) || [] } catch (e) { this.tags = [] }
      }
    },
    stopOnline () { if (window.socket) { window.socket.off('user:friend-online', this.onOnline) } },
    onOnline (data) { this.onlineCount = (data && data.listUserOnline && data.listUserOnline.length) || 0 },
    logout () {
      window.localStorage.removeItem('access_token')
      window.localStorage.removeItem('refresh_token')
      window.localStorage.removeItem('isAdmin')
      this.open = false
      this.$router.push('/auth/login')
    }
  }
}
</script>

<style lang="scss">
html.am-lock,
html.am-lock body { overflow: hidden; }

/* ================= Giao diện tối (mặc định) ================= */
.am-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 9999px;
  color: #e4e6eb;
  transition: background-color 0.15s ease;
}
.am-btn:hover { background-color: #2a2f3a; }
.am-btn--open { background-color: rgba(99, 102, 241, 0.22); color: #a5b4fc; }
.am-btn__badge {
  position: absolute;
  top: 2px;
  right: 0;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 9999px;
  background-color: #ef4444;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  line-height: 17px;
  text-align: center;
  box-shadow: 0 0 0 2px #121212;
}
.am-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  background-color: rgba(0, 0, 0, 0.55);
}
.am-drawer {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 100;
  width: 360px;
  max-width: 88vw;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 14px 12px 28px;
  background-color: #18191a;
  border-right: 1px solid #2f3136;
  box-shadow: 12px 0 32px rgba(0, 0, 0, 0.45);
  color: #e4e6eb;
  text-align: left;
  scrollbar-width: thin;
}
.am-drawer__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 4px 12px;
}
.am-drawer__top h2 { margin: 0; font-size: 24px; font-weight: 700; color: #e4e6eb; }
.am-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 9999px;
  background-color: #3a3b3c;
  color: #e4e6eb;
}
.am-close:hover { background-color: #4e4f50; }

/* Thẻ tài khoản */
.am-card {
  border-radius: 14px;
  background-color: #242526;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}
.am-card__user,
.am-card__row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  color: #e4e6eb;
  transition: background-color 0.15s ease;
}
.am-card__user:hover,
.am-card__row:hover { background-color: #303133; color: #e4e6eb; }
.am-card__row { border-top: 1px solid #3a3b3c; color: #b0b3b8; font-size: 15px; }
.am-card__avatar { width: 44px; height: 44px; border-radius: 9999px; object-fit: cover; }
.am-card__name { margin: 0; font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.am-card__sub { margin: 0; font-size: 12.5px; color: #b0b3b8; }
.am-card__chev,
.am-card__plus {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  background-color: #3a3b3c;
  color: #e4e6eb;
  font-size: 13px;
  flex-shrink: 0;
}
.am-card__plus { width: 36px; height: 36px; font-size: 15px; }

/* Lối tắt */
.am-title { margin: 18px 4px 10px; font-size: 16px; font-weight: 600; color: #e4e6eb; }
.am-shortcuts {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding: 0 2px 6px;
  scrollbar-width: none;
}
.am-shortcuts::-webkit-scrollbar { display: none; }
.am-shortcut { flex: 0 0 80px; display: flex; flex-direction: column; gap: 6px; color: #e4e6eb; }
.am-shortcut:hover { color: #fff; }
.am-shortcut__thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 80px;
  border-radius: 12px;
  color: #fff;
  font-size: 22px;
  font-weight: 800;
  text-transform: uppercase;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}
.am-shortcut__name { font-size: 12.5px; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Danh sách chức năng */
.am-list { margin-top: 14px; }
.am-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 13px 12px;
  border-radius: 10px;
  color: #e4e6eb;
  font-size: 16px;
  font-weight: 500;
  transition: background-color 0.15s ease;
}
.am-item:hover { background-color: #2a2b2d; color: #e4e6eb; }
.am-item--active { background-color: rgba(99, 102, 241, 0.16); color: #c7d2fe; }
.am-item--active:hover { background-color: rgba(99, 102, 241, 0.22); color: #c7d2fe; }
.am-item__icon { font-size: 24px; width: 28px; }
.am-item__label { flex: 1; min-width: 0; }
.am-badge {
  min-width: 22px;
  height: 22px;
  padding: 0 7px;
  border-radius: 9999px;
  background-color: #ef4444;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  line-height: 22px;
  text-align: center;
}
.am-more {
  display: block;
  width: 100%;
  height: 42px;
  margin-top: 10px;
  border-radius: 10px;
  background-color: #3a3b3c;
  color: #e4e6eb;
  font-size: 15px;
  font-weight: 600;
  transition: background-color 0.15s ease;
}
.am-more:hover { background-color: #4e4f50; }

/* Nhóm thu gọn */
.am-groups { margin: 16px -12px 0; border-top: 1px solid #3a3b3c; }
.am-group { border-bottom: 1px solid #3a3b3c; }
.am-group__head {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 14px 18px;
  color: #e4e6eb;
  font-size: 16px;
  font-weight: 600;
  transition: background-color 0.15s ease;
}
.am-group__head:hover { background-color: #242526; }
.am-group__icon { font-size: 24px; width: 28px; }
.am-group__chev { font-size: 14px; color: #b0b3b8; transition: transform 0.2s ease; }
.am-group__chev--up { transform: rotate(180deg); }
.am-group__body { padding: 0 12px 10px; }
.am-sub {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 8px;
  border-radius: 10px;
  color: #e4e6eb;
  font-size: 15px;
}
.am-sub:hover { background-color: #2a2b2d; color: #e4e6eb; }
.am-sub--active { color: #c7d2fe; }
.am-sub--static:hover { background-color: transparent; }
.am-sub--col { flex-direction: column; align-items: stretch; gap: 10px; }
.am-sub__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 9999px;
  background-color: #3a3b3c;
  font-size: 17px;
  flex-shrink: 0;
}
.am-logout { color: #f87171; }
.am-logout:hover { color: #fca5a5; }

/* Hiệu ứng */
.am-fade-enter-active,
.am-fade-leave-active { transition: opacity 0.22s ease; }
.am-fade-enter,
.am-fade-leave-to { opacity: 0; }
.am-slide-enter-active { transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
.am-slide-leave-active { transition: transform 0.2s ease-in; }
.am-slide-enter,
.am-slide-leave-to { transform: translateX(-100%); }
.am-collapse-enter-active,
.am-collapse-leave-active { transition: opacity 0.18s ease, transform 0.18s ease; }
.am-collapse-enter,
.am-collapse-leave-to { opacity: 0; transform: translateY(-4px); }

/* ================= Giao diện sáng ================= */
html.theme-light {
  .am-btn { color: #050505; }
  .am-btn:hover { background-color: #f0f2f5; }
  .am-btn--open { background-color: #e7f0ff; color: #4338ca; }
  .am-btn__badge { box-shadow: 0 0 0 2px #ffffff; }
  .am-backdrop { background-color: rgba(15, 23, 42, 0.35); }
  .am-drawer {
    background-color: #f0f2f5;
    border-right-color: #e4e6eb;
    box-shadow: 12px 0 32px rgba(15, 23, 42, 0.18);
    color: #050505;
  }
  .am-drawer__top h2 { color: #050505; }
  .am-close { background-color: #e4e6eb; color: #050505; }
  .am-close:hover { background-color: #d8dadf; }
  .am-card { background-color: #ffffff; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12); }
  .am-card__user,
  .am-card__row { color: #050505; }
  .am-card__user:hover,
  .am-card__row:hover { background-color: #f2f3f5; color: #050505; }
  .am-card__row { border-top-color: #e4e6eb; color: #65676b; }
  .am-card__sub { color: #65676b; }
  .am-card__chev,
  .am-card__plus { background-color: #e4e6eb; color: #050505; }
  .am-title { color: #050505; }
  .am-shortcut { color: #050505; }
  .am-item { color: #050505; }
  .am-item:hover { background-color: #e4e6eb; color: #050505; }
  .am-item--active,
  .am-item--active:hover { background-color: #e7f0ff; color: #3730a3; }
  .am-more { background-color: #e4e6eb; color: #050505; }
  .am-more:hover { background-color: #d8dadf; }
  .am-groups { border-top-color: #dadde1; }
  .am-group { border-bottom-color: #dadde1; }
  .am-group__head { color: #050505; }
  .am-group__head:hover { background-color: #e4e6eb; }
  .am-group__chev { color: #65676b; }
  .am-sub { color: #050505; }
  .am-sub:hover { background-color: #e4e6eb; color: #050505; }
  .am-sub--active { color: #3730a3; }
  .am-sub--static:hover { background-color: transparent; }
  .am-sub__icon { background-color: #e4e6eb; }
  .am-logout { color: #dc2626; }
  .am-logout:hover { color: #b91c1c; }
}
</style>
