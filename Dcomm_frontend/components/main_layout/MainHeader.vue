<template>
  <header class="dch" :class="{ 'dch--search': mobileSearch, 'dch--feed': isFeed }">
    <div class="dch__inner">
      <!-- Trái: menu, logo, tìm kiếm -->
      <div class="dch__left">
        <AppMenu />
        <nuxt-link to="/" class="dch__logo" :aria-label="t('Trang chủ DCOMM', 'DCOMM home')">
          <img src="@/static/logo/dscvr-logo.png" alt="DCOMM">
          <span class="notranslate">DCOMM</span>
        </nuxt-link>
        <button type="button" class="dc-iconbtn dch__back" :aria-label="t('Đóng tìm kiếm', 'Close search')" @click="mobileSearch = false">
          <DIcon name="arrow-left" />
        </button>
        <SearchHeader ref="search" />
      </div>

      <!-- Giữa: điều hướng chính -->
      <TopNav />

      <!-- Phải: token, thông báo, tin nhắn, avatar -->
      <div class="dch__right">
        <button type="button" class="dc-iconbtn dch__search-btn" :aria-label="t('Tìm kiếm', 'Search')" @click="openMobileSearch">
          <DIcon name="search" />
        </button>

        <nuxt-link
          to="/wallet/topup"
          class="dct"
          :class="{ 'dct--bump': bump }"
          :title="t('Số dư token — bấm để nạp', 'Token balance — click to top up')"
        >
          <DIcon name="coins" :size="18" />
          <span class="notranslate">{{ balanceText }}</span>
        </nuxt-link>

        <div ref="notify" class="relative dch__only-wide">
          <button
            type="button"
            class="dc-iconbtn"
            :class="{ 'dc-iconbtn--active': isLoadNotification || onPage('notification') }"
            :aria-label="t('Thông báo', 'Notifications')"
            :aria-expanded="isLoadNotification ? 'true' : 'false'"
            @click="showNotification"
          >
            <DIcon name="bell" />
            <span v-if="countNotification > 0" class="dc-badge">{{ countNotification > 99 ? '99+' : countNotification }}</span>
          </button>
          <div v-if="isLoadNotification" class="dch__notify notification-modal">
            <Notification :notifications="listNotification" @unread="showUnreadNotification" />
          </div>
        </div>

        <nuxt-link
          to="/conversation"
          class="dc-iconbtn dch__only-wide"
          :class="{ 'dc-iconbtn--active': onPage('conversation') }"
          :aria-label="t('Tin nhắn', 'Messages')"
        >
          <DIcon name="message-circle" />
          <span v-if="countMessageOutSide > 0" class="dc-badge">{{ countMessageOutSide > 99 ? '99+' : countMessageOutSide }}</span>
        </nuxt-link>

        <div ref="userMenu" class="dcu">
          <button
            type="button"
            class="dcu__btn"
            :aria-label="t('Tài khoản của bạn', 'Your account')"
            :aria-expanded="isShowDropDown ? 'true' : 'false'"
            @click="isShowDropDown = !isShowDropDown"
          >
            <DAvatar :src="user.avatar" :name="user.fullname || user.email || ''" :size="40" />
          </button>

          <div v-if="isShowDropDown" class="dcu__menu" role="menu">
            <nuxt-link v-if="user._id" :to="`/profile_detail/${user._id}`" class="dcu__me" @click.native="hideDropDown">
              <DAvatar :src="user.avatar" :name="user.fullname || ''" :size="40" />
              <span class="min-w-0">
                <b class="notranslate truncate">{{ user.fullname || user.email }}</b>
                <small>{{ t('Xem trang cá nhân', 'View your profile') }}</small>
              </span>
            </nuxt-link>
            <div class="dcu__sep" />
            <nuxt-link to="/user-setting/profile" class="dcu__item" @click.native="hideDropDown">
              <span class="dcu__ic"><DIcon name="settings" /></span>{{ t('Cài đặt', 'Settings') }}
            </nuxt-link>
            <nuxt-link to="/user-setting/security" class="dcu__item" @click.native="hideDropDown">
              <span class="dcu__ic"><DIcon name="shield-check" /></span>{{ t('Bảo mật tài khoản', 'Account security') }}
            </nuxt-link>
            <button type="button" class="dcu__item" role="menuitemcheckbox" :aria-checked="isLight ? 'false' : 'true'" @click="toggleTheme">
              <span class="dcu__ic"><DIcon :name="isLight ? 'sun' : 'moon'" /></span>
              {{ isLight ? t('Giao diện sáng', 'Light mode') : t('Giao diện tối', 'Dark mode') }}
              <span class="dc-switch" :class="{ 'dc-switch--on': !isLight }" />
            </button>
            <button type="button" class="dcu__item" @click="toggleLanguage">
              <span class="dcu__ic"><DIcon name="languages" /></span>
              {{ t('Ngôn ngữ: Tiếng Việt', 'Language: English') }}
            </button>
            <nuxt-link v-if="isAdmin" to="/admin" class="dcu__item" @click.native="hideDropDown">
              <span class="dcu__ic"><DIcon name="crown" /></span>{{ t('Trang quản trị', 'Admin panel') }}
            </nuxt-link>
            <div class="dcu__sep" />
            <button type="button" class="dcu__item" @click="logout">
              <span class="dcu__ic"><DIcon name="log-out" /></span>{{ t('Đăng xuất', 'Log out') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<script>
import Notification from '../notification/Notification.vue'
import SearchHeader from '../search/SearchHeader.vue'
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'
import AppMenu from './AppMenu.vue'
import TopNav from './TopNav.vue'

export default {
  components: { SearchHeader, Notification, AppMenu, TopNav, DIcon, DAvatar },
  data: () => {
    return {
      isShowDropDown: false,
      user: {},
      isLoadNotification: false,
      type: 'ALL',
      isAdmin: false,
      mobileSearch: false,
      bump: false
    }
  },
  computed: {
    countMessageOutSide () {
      return this.$store.getters['conversation/countMessageOutSide']
    },
    countNotification () {
      return this.$store.getters['notification/countNotification']
    },
    listNotification () {
      return this.$store.getters['notification/listNotification']
    },
    tokenBalance () {
      return this.$store.getters.tokenBalance
    },
    balanceText () {
      const n = Number(this.tokenBalance)
      return Number.isFinite(n) ? new Intl.NumberFormat('vi-VN').format(Math.floor(n)) : '—'
    },
    isLight () {
      return this.$theme ? this.$theme.isLight : false
    },
    // Trang bảng tin (≥ 1200px): ô tìm kiếm nằm ở cột trái, không lặp lại trên header
    isFeed () {
      const p = this.$route.path.replace(/\/+$/, '') || '/'
      return ['/', '/following', '/global'].includes(p)
    }
  },
  watch: {
    $route () {
      this.mobileSearch = false
      this.isShowDropDown = false
      this.isLoadNotification = false
    },
    tokenBalance (n, o) {
      // Hiệu ứng nhẹ khi số dư thay đổi (nạp / tặng thành công)
      if (o !== null && o !== undefined && n !== o) {
        this.bump = false
        this.$nextTick(() => { this.bump = true })
        setTimeout(() => { this.bump = false }, 700)
      }
    }
  },
  async mounted () {
    document.addEventListener('click', this.onDocClick, true)
    document.addEventListener('keydown', this.onKey)
    if (this.$route.path.split('/')[1] !== 'conversation') {
      await window.socket.on('conversation:get-count-new-message', this.handleCountNewMessage)
    }
    await window.socket.on('notification:count-new-notification', this.handleCountNewNotification)
  },
  beforeDestroy () {
    document.removeEventListener('click', this.onDocClick, true)
    document.removeEventListener('keydown', this.onKey)
    window.socket.off('conversation:get-count-new-message', this.handleCountNewMessage)
    window.socket.off('notification:count-new-notification', this.handleCountNewNotification)
  },
  async created () {
    await this.getMe()
    this.$store.dispatch('fetchTokenBalance')
    await this.getCountMessage()
    await this.getCountNotification()
  },
  methods: {
    t (vi, en) {
      return this.$language ? this.$language.t(vi, en) : vi
    },
    onPage (seg) {
      return this.$route.path.split('/')[1] === seg
    },
    onDocClick (e) {
      if (this.isShowDropDown && this.$refs.userMenu && !this.$refs.userMenu.contains(e.target)) {
        this.isShowDropDown = false
      }
      if (this.isLoadNotification && this.$refs.notify && !this.$refs.notify.contains(e.target)) {
        this.isLoadNotification = false
      }
    },
    onKey (e) {
      if (e.key === 'Escape') {
        this.isShowDropDown = false
        this.isLoadNotification = false
        this.mobileSearch = false
      }
    },
    openMobileSearch () {
      this.mobileSearch = true
      this.$nextTick(() => {
        const input = this.$el.querySelector('.dcs input')
        if (input) { input.focus() }
      })
    },
    toggleTheme () {
      if (this.$theme) { this.$theme.toggle() }
    },
    toggleLanguage () {
      if (this.$language) { this.$language.toggle() }
      this.isShowDropDown = false
    },
    handleCountNewNotification (data) {
      this.$store.commit('notification/setCountNotification', data.countNotification)
    },
    async getNotification ({ page, limit, type, isLoadMore }) {
      await this.$store.dispatch('notification/getListNotification', { page, limit, type, isLoadMore })
    },
    async getCountNotification () {
      await this.$store.dispatch('notification/getCountNotification')
    },
    async showNotification () {
      this.isLoadNotification = !this.isLoadNotification
      this.type = 'ALL'
      if (this.isLoadNotification === true) {
        await this.getNotification({ page: 1, limit: 100, type: this.type, isLoadMore: false })
        this.$store.commit('notification/setCountNotification', 0)
      }
    },
    async showUnreadNotification (e) {
      this.type = e === true ? 'UNREAD' : 'ALL'
      await this.getNotification({ page: 1, limit: 100, type: this.type, isLoadMore: false })
    },
    handleCountNewMessage (data) {
      this.$store.commit('conversation/setCountMessageOutSide', data.countMessage)
    },
    async getCountMessage () {
      await this.$store.dispatch('conversation/getCountMessage')
    },
    hideDropDown () {
      this.isShowDropDown = false
    },
    logout () {
      window.localStorage.removeItem('access_token')
      window.localStorage.removeItem('refresh_token')
      window.localStorage.removeItem('isAdmin')
      this.$router.push('/auth/login')
    },
    async getMe () {
      try {
        if (window.localStorage.getItem('access_token')) {
          const dataUser = await this.$api.user.getMe()
          this.user = dataUser.data.user || {}
          this.isAdmin = dataUser.data.isAdmin
          this.$store.commit('setUserInfo', this.user)
        }
      } catch (err) {
        //
      }
    }
  }
}
</script>
