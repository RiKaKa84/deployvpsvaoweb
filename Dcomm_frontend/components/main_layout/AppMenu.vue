<template>
  <!-- Nút ⋯ trên thanh tiêu đề: mở bảng menu chức năng (giống Facebook) -->
  <div ref="root" class="am">
    <button
      type="button"
      class="am-btn"
      :class="{ 'am-btn--open': open }"
      :title="t('Menu', 'Menu')"
      :aria-label="t('Mở menu chức năng', 'Open menu')"
      :aria-expanded="open ? 'true' : 'false'"
      aria-haspopup="true"
      @click="open = !open"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        <circle cx="5" cy="12" r="2.2" />
        <circle cx="12" cy="12" r="2.2" />
        <circle cx="19" cy="12" r="2.2" />
      </svg>
      <span v-if="totalBadge" class="am-btn__dot" />
    </button>

    <transition name="am-fade">
      <div v-if="open" class="am-panel" role="menu">
        <div class="am-head">
          <h3>{{ t('Menu', 'Menu') }}</h3>
          <button type="button" class="am-close" :aria-label="t('Đóng', 'Close')" @click="open = false">
            <a-icon type="close" />
          </button>
        </div>

        <!-- Thẻ người dùng -->
        <nuxt-link v-if="userInfo" :to="`/profile_detail/${userInfo._id}`" class="am-user">
          <img :src="userInfo.avatar" alt="avatar" class="am-user__avatar">
          <div class="min-w-0 flex-1">
            <p class="am-user__name notranslate">
              {{ userInfo.fullname || userInfo.email }}
            </p>
            <p class="am-user__sub">
              {{ t('Xem trang cá nhân', 'View profile') }}
            </p>
          </div>
          <a-icon type="right" class="am-user__arrow" />
        </nuxt-link>

        <section v-for="group in groups" :key="group.key" class="am-section">
          <p class="am-section__title">
            {{ group.title }}
          </p>
          <div class="am-grid">
            <nuxt-link
              v-for="item in group.items"
              :key="item.key"
              :to="item.to"
              class="am-tile"
              :class="{ 'am-tile--active': isActive(item) }"
              role="menuitem"
            >
              <span class="am-ico" :style="{ background: item.bg, color: item.fg }">
                <a-icon :type="item.icon" />
              </span>
              <span class="am-tile__label">{{ item.label }}</span>
              <span v-if="item.badge" class="am-badge">{{ item.badge > 99 ? '99+' : item.badge }}</span>
            </nuxt-link>
          </div>
        </section>

        <!-- Tùy chọn hiển thị -->
        <section class="am-section">
          <p class="am-section__title">
            {{ t('Tùy chọn hiển thị', 'Display') }}
          </p>
          <div class="am-row">
            <span class="am-ico am-ico--sm" :style="{ background: isLight ? '#fef3c7' : 'rgba(250,204,21,.15)', color: isLight ? '#b45309' : '#facc15' }">
              <a-icon :type="isLight ? 'bulb' : 'eye-invisible'" />
            </span>
            <span class="flex-1">{{ isLight ? t('Giao diện sáng', 'Light mode') : t('Giao diện tối', 'Dark mode') }}</span>
            <a-switch size="small" :checked="isLight" @change="setTheme" />
          </div>
          <div class="am-row am-row--col">
            <div class="flex items-center gap-3 w-full">
              <span class="am-ico am-ico--sm" style="background: rgba(99,102,241,.15); color: #818cf8">
                <a-icon type="global" />
              </span>
              <span class="flex-1">{{ t('Ngôn ngữ', 'Language') }}</span>
            </div>
            <LanguageSwitch variant="segmented" class="w-full" />
          </div>
        </section>
      </div>
    </transition>
  </div>
</template>

<script>
import LanguageSwitch from '@/components/common/LanguageSwitch.vue'

// Màu biểu tượng cho từng mục (nền nhạt + chữ đậm cùng tông)
const C = {
  indigo: ['rgba(99,102,241,.16)', '#818cf8'],
  sky: ['rgba(14,165,233,.16)', '#38bdf8'],
  emerald: ['rgba(16,185,129,.16)', '#34d399'],
  amber: ['rgba(245,158,11,.16)', '#fbbf24'],
  blue: ['rgba(59,130,246,.16)', '#60a5fa'],
  pink: ['rgba(236,72,153,.16)', '#f472b6'],
  violet: ['rgba(139,92,246,.16)', '#a78bfa'],
  red: ['rgba(239,68,68,.16)', '#f87171'],
  slate: ['rgba(148,163,184,.18)', '#cbd5e1'],
  green: ['rgba(34,197,94,.16)', '#4ade80'],
  yellow: ['rgba(234,179,8,.16)', '#facc15'],
  teal: ['rgba(20,184,166,.16)', '#2dd4bf']
}
const CL = {
  indigo: ['#eef2ff', '#4f46e5'],
  sky: ['#e0f2fe', '#0284c7'],
  emerald: ['#d1fae5', '#059669'],
  amber: ['#fef3c7', '#d97706'],
  blue: ['#dbeafe', '#2563eb'],
  pink: ['#fce7f3', '#db2777'],
  violet: ['#ede9fe', '#7c3aed'],
  red: ['#fee2e2', '#dc2626'],
  slate: ['#f1f5f9', '#475569'],
  green: ['#dcfce7', '#16a34a'],
  yellow: ['#fef9c3', '#ca8a04'],
  teal: ['#ccfbf1', '#0d9488']
}

export default {
  name: 'AppMenu',
  components: { LanguageSwitch },
  data () {
    return { open: false, isAdmin: false }
  },
  computed: {
    userInfo () { return this.$store.getters.userInfo },
    isLight () { return !!(this.$theme && this.$theme.isLight) },
    countMessage () { return this.$store.getters['conversation/countMessageOutSide'] || 0 },
    countNotification () { return this.$store.getters['notification/countNotification'] || 0 },
    totalBadge () { return this.countMessage + this.countNotification },
    groups () {
      const t = this.t
      const id = this.userInfo && this.userInfo._id
      const pal = this.isLight ? CL : C
      const mk = (key, to, label, icon, color, extra = {}) => ({ key, to, label, icon, bg: pal[color][0], fg: pal[color][1], ...extra })
      const system = [
        mk('settings', '/user-setting/profile', t('Cài đặt', 'Settings'), 'setting', 'slate', { match: p => p.startsWith('/user-setting/profile') }),
        mk('security', '/user-setting/security', t('Bảo mật tài khoản', 'Account security'), 'safety-certificate', 'green'),
        mk('policy', '/policy', t('Chính sách & An toàn', 'Policy & Safety'), 'read', 'teal')
      ]
      if (this.isAdmin) {
        system.splice(2, 0, mk('admin', '/admin', t('Trang quản trị', 'Admin panel'), 'crown', 'yellow'))
      }
      return [
        {
          key: 'feed',
          title: t('Bảng tin', 'Feed'),
          items: [
            mk('home', '/', t('Trang chủ', 'Home'), 'home', 'indigo', { match: p => p === '/' }),
            mk('following', '/following', t('Đang theo dõi', 'Following'), 'team', 'sky'),
            mk('global', '/global', t('Tất cả bài viết', 'All posts'), 'global', 'emerald'),
            mk('explore', '/explore', t('Khám phá', 'Explore'), 'compass', 'amber')
          ]
        },
        {
          key: 'personal',
          title: t('Cá nhân', 'Personal'),
          items: [
            mk('profile', id ? `/profile_detail/${id}` : '/', t('Trang cá nhân', 'Profile'), 'user', 'blue', { match: p => p.startsWith('/profile_detail') && !p.endsWith('/friends') }),
            mk('friends', id ? `/profile_detail/${id}/friends` : '/', t('Bạn bè', 'Friends'), 'usergroup-add', 'pink', { match: p => p.endsWith('/friends') }),
            mk('messages', '/conversation', t('Tin nhắn', 'Messages'), 'message', 'violet', { badge: this.countMessage }),
            mk('notifications', '/notification', t('Thông báo', 'Notifications'), 'bell', 'red', { badge: this.countNotification })
          ]
        },
        { key: 'system', title: t('Hệ thống', 'System'), items: system }
      ]
    }
  },
  watch: {
    $route () { this.open = false },
    open (v) {
      if (v) {
        document.addEventListener('mousedown', this.onOutside)
        document.addEventListener('touchstart', this.onOutside, { passive: true })
        document.addEventListener('keydown', this.onKey)
      } else {
        this.unbind()
      }
    }
  },
  mounted () {
    try { this.isAdmin = localStorage.getItem('isAdmin') === 'true' } catch (e) {}
  },
  beforeDestroy () {
    this.unbind()
  },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi },
    isActive (item) {
      const p = this.$route.path
      return item.match ? item.match(p) : p.startsWith(item.to)
    },
    setTheme (checked) {
      if (this.$theme) { this.$theme.set(checked ? 'light' : 'dark') }
    },
    onOutside (e) {
      if (this.$refs.root && !this.$refs.root.contains(e.target)) { this.open = false }
    },
    onKey (e) {
      if (e.key === 'Escape') { this.open = false }
    },
    unbind () {
      document.removeEventListener('mousedown', this.onOutside)
      document.removeEventListener('touchstart', this.onOutside)
      document.removeEventListener('keydown', this.onKey)
    }
  }
}
</script>

<style lang="scss">
/* ================= Giao diện tối (mặc định) ================= */
.am { position: relative; }
.am-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 9999px;
  background-color: #2a2f3a;
  color: #e5e7eb;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.am-btn:hover { background-color: #363c4a; }
.am-btn--open,
.am-btn--open:hover {
  background-color: rgba(99, 102, 241, 0.22);
  color: #a5b4fc;
}
.am-btn__dot {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 9px;
  height: 9px;
  border-radius: 9999px;
  background-color: #ef4444;
  box-shadow: 0 0 0 2px #121212;
}
.am-panel {
  position: absolute;
  top: 54px;
  right: -8px;
  z-index: 60;
  width: 400px;
  max-width: calc(100vw - 16px);
  max-height: calc(100vh - 90px);
  overflow-y: auto;
  padding: 14px;
  border-radius: 16px;
  background-color: #181c26;
  border: 1px solid #2a3140;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
  color: #e5e7eb;
  text-align: left;
  scrollbar-width: thin;
}
.am-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.am-head h3 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #f9fafb;
}
.am-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  color: #9ca3af;
}
.am-close:hover { background-color: #2a2f3a; color: #f3f4f6; }
.am-user {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 14px;
  background-color: #1f2430;
  border: 1px solid #2a3140;
  color: #f3f4f6;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}
.am-user:hover { border-color: #6366f1; color: #f3f4f6; }
.am-user__avatar {
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  object-fit: cover;
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.45);
}
.am-user__name {
  margin: 0;
  font-weight: 600;
  font-size: 15px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.am-user__sub { margin: 0; font-size: 12px; color: #9ca3af; }
.am-user__arrow { color: #6b7280; }
.am-section { margin-top: 14px; }
.am-section__title {
  margin: 0 0 8px 4px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #6b7280;
}
.am-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.am-tile {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 8px 10px;
  border-radius: 12px;
  background-color: #1f2430;
  border: 1px solid #2a3140;
  color: #e5e7eb;
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.25;
  transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
}
.am-tile:hover {
  background-color: #262c3a;
  border-color: #3a4256;
  color: #fff;
  transform: translateY(-1px);
}
.am-tile--active,
.am-tile--active:hover {
  border-color: #6366f1;
  background-color: rgba(99, 102, 241, 0.12);
  color: #fff;
}
.am-tile__label { flex: 1; min-width: 0; }
.am-ico {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  font-size: 17px;
}
.am-ico--sm { width: 30px; height: 30px; border-radius: 9px; font-size: 15px; }
.am-badge {
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 9999px;
  background-color: #ef4444;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  line-height: 20px;
  text-align: center;
}
.am-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  margin-top: 8px;
  border-radius: 12px;
  background-color: #1f2430;
  border: 1px solid #2a3140;
  font-size: 14px;
}
.am-row--col { flex-direction: column; align-items: stretch; gap: 10px; }
.am-fade-enter-active,
.am-fade-leave-active { transition: opacity 0.15s ease, transform 0.15s ease; }
.am-fade-enter,
.am-fade-leave-to { opacity: 0; transform: translateY(-6px) scale(0.98); }

/* ================= Giao diện sáng ================= */
html.theme-light {
  .am-btn { background-color: #e4e6eb; color: #111827; }
  .am-btn:hover { background-color: #d8dbe1; }
  .am-btn--open,
  .am-btn--open:hover { background-color: #e0e7ff; color: #4338ca; }
  .am-btn__dot { box-shadow: 0 0 0 2px #ffffff; }
  .am-panel {
    background-color: #ffffff;
    border-color: #e3e7ee;
    box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06);
    color: #111827;
  }
  .am-head h3 { color: #111827; }
  .am-close { color: #6b7280; }
  .am-close:hover { background-color: #f0f2f5; color: #111827; }
  .am-user,
  .am-tile,
  .am-row {
    background-color: #f7f8fa;
    border-color: #eceff3;
    color: #111827;
  }
  .am-user:hover { border-color: #a5b4fc; color: #111827; }
  .am-user__sub { color: #6b7280; }
  .am-user__arrow { color: #9ca3af; }
  .am-section__title { color: #6b7280; }
  .am-tile:hover { background-color: #eef1f5; border-color: #dfe3ea; color: #111827; }
  .am-tile--active,
  .am-tile--active:hover { background-color: #eef2ff; border-color: #a5b4fc; color: #3730a3; }
}
</style>
