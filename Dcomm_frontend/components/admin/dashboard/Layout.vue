<template>
  <!-- Khung trang quản trị: menu bên trái, thanh trên cùng, nội dung -->
  <div class="adm admin-shell" :class="{ 'adm--nav-open': navOpen }">
    <aside class="adm-side" :aria-label="t('Menu quản trị', 'Admin menu')">
      <nuxt-link to="/admin" class="adm-brand">
        <img src="@/static/logo/dscvr-logo.png" alt="DCOMM" class="adm-brand__logo">
        <span class="adm-brand__text">
          <strong>DCOMM</strong>
          <small>{{ t('Trang quản trị', 'Admin panel') }}</small>
        </span>
      </nuxt-link>

      <nav class="adm-nav">
        <p class="adm-nav__label">
          {{ t('Quản lý', 'Manage') }}
        </p>
        <nuxt-link
          v-for="item in items"
          :key="item.to"
          :to="item.to"
          class="adm-nav__item"
          :class="{ 'adm-nav__item--active': isActive(item) }"
        >
          <a-icon :type="item.icon" class="adm-nav__icon" />
          <span>{{ item.label }}</span>
        </nuxt-link>
      </nav>

      <div class="adm-side__foot">
        <nuxt-link to="/" class="adm-nav__item">
          <a-icon type="arrow-left" class="adm-nav__icon" />
          <span>{{ t('Về mạng xã hội', 'Back to DCOMM') }}</span>
        </nuxt-link>
      </div>
    </aside>
    <div class="adm-backdrop" @click="navOpen = false" />

    <div class="adm-main">
      <header class="adm-top">
        <button type="button" class="adm-icon-btn adm-burger" :aria-label="t('Mở menu', 'Open menu')" @click="navOpen = !navOpen">
          <a-icon type="menu" />
        </button>
        <p class="adm-top__title">
          {{ currentLabel }}
        </p>
        <div class="adm-top__actions">
          <ThemeToggle />
          <LanguageSwitch variant="dropdown" />
          <div class="adm-user" @focusout="onUserBlur">
            <button type="button" class="adm-user__btn" :aria-expanded="userOpen ? 'true' : 'false'" @click="userOpen = !userOpen">
              <img v-if="me.avatar" :src="me.avatar" alt="avatar" class="adm-user__avatar">
              <span v-else class="adm-user__avatar adm-user__avatar--empty" />
              <span class="adm-user__name notranslate">{{ me.fullname }}</span>
              <a-icon type="down" class="adm-user__chev" />
            </button>
            <div v-if="userOpen" class="adm-user__menu" role="menu">
              <div class="adm-user__head">
                <p class="notranslate">
                  {{ me.fullname }}
                </p>
                <small class="notranslate">{{ me.email }}</small>
              </div>
              <nuxt-link v-if="me._id" :to="`/profile_detail/${me._id}`" class="adm-user__item" role="menuitem">
                <a-icon type="user" /> {{ t('Trang cá nhân', 'Profile') }}
              </nuxt-link>
              <nuxt-link to="/" class="adm-user__item" role="menuitem">
                <a-icon type="home" /> {{ t('Về trang chủ', 'Go to home') }}
              </nuxt-link>
              <button type="button" class="adm-user__item adm-user__item--danger" role="menuitem" @mousedown.prevent @click="logout">
                <a-icon type="logout" /> {{ t('Đăng xuất', 'Log out') }}
              </button>
            </div>
          </div>
        </div>
      </header>
      <main class="adm-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<script>
import LanguageSwitch from '@/components/common/LanguageSwitch.vue'
import ThemeToggle from '@/components/common/ThemeToggle.vue'

export default {
  name: 'DashboardLayout',
  components: { LanguageSwitch, ThemeToggle },
  data () {
    return { navOpen: false, userOpen: false, me: {} }
  },
  computed: {
    items () {
      const t = this.t
      return [
        { to: '/admin', label: t('Tổng quan', 'Overview'), icon: 'dashboard', exact: true },
        { to: '/admin/users', label: t('Người dùng', 'Users'), icon: 'team' },
        { to: '/admin/report', label: t('Báo cáo vi phạm', 'Reports'), icon: 'flag' },
        { to: '/admin/topups', label: t('Đơn nạp token', 'Token top-ups'), icon: 'qrcode' },
        { to: '/admin/transaction', label: t('Giao dịch', 'Transactions'), icon: 'transaction' },
        { to: '/admin/security', label: t('Bảo mật', 'Security'), icon: 'safety-certificate' },
        { to: '/admin/recycle-bin', label: t('Thùng rác', 'Recycle bin'), icon: 'delete' }
      ]
    },
    currentLabel () {
      const found = this.items.find(i => this.isActive(i))
      return found ? found.label : this.t('Quản trị', 'Admin')
    }
  },
  watch: {
    $route () { this.navOpen = false; this.userOpen = false }
  },
  async created () {
    try {
      if (window.localStorage.getItem('access_token')) {
        const res = await this.$api.user.getMe()
        this.me = (res && res.data && res.data.user) || {}
      }
    } catch (e) {}
  },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi },
    isActive (item) {
      const p = this.$route.path.replace(/\/$/, '')
      return item.exact ? p === item.to : p.startsWith(item.to)
    },
    onUserBlur (e) {
      if (!this.$el.querySelector('.adm-user').contains(e.relatedTarget)) { this.userOpen = false }
    },
    logout () {
      window.localStorage.removeItem('access_token')
      window.localStorage.removeItem('refresh_token')
      window.localStorage.removeItem('isAdmin')
      this.$router.push('/auth/login')
    }
  }
}
</script>
