<template>
  <div class="dc-app">
    <!-- Header 1 hàng (60px): menu, logo, tìm kiếm | điều hướng | token, thông báo, tin nhắn, avatar -->
    <MainHeader />

    <main class="app-content">
      <!-- Trang bảng tin: cột trái 260px gồm ô tìm kiếm + gợi ý kết bạn (ẩn dưới 1200px) -->
      <div class="dc-shell" :class="{ 'dc-shell--left': hasLeft }">
        <LeftDiscover v-if="hasLeft" />
        <div class="min-w-0">
          <nuxt />
        </div>
      </div>
    </main>

    <MobileNav />
    <ChatBubble />
    <Follower v-if="isOpenFollower" />
  </div>
</template>

<script>
import { mapGetters } from 'vuex'
import MainHeader from '@/components/main_layout/MainHeader.vue'
import LeftDiscover from '@/components/main_layout/LeftDiscover.vue'
import MobileNav from '@/components/main_layout/MobileNav.vue'
import ChatBubble from '@/components/chatbot/ChatBubble.vue'
import Follower from '@/components/modal/Follower.vue'
import SocketioService from '@/socket/socketio.service'
import MyToast from '~/components/toast/MyToast.vue'

const FEED_ROUTES = ['/', '/following', '/global']

export default {
  components: { MainHeader, LeftDiscover, MobileNav, Follower, ChatBubble },
  middleware: ['auth'],
  computed: {
    ...mapGetters(['isOpenFollower']),
    hasLeft () {
      const p = this.$route.path.replace(/\/+$/, '') || '/'
      return FEED_ROUTES.includes(p)
    }
  },
  async beforeDestroy () {
    if (window.socket) {
      window.socket.off('notification:send-new-notification', this.handleSendNewNotification)
    }
    SocketioService.disconnect()
  },
  async beforeMount () {
    if (window.localStorage.getItem('access_token')) {
      await SocketioService.setupSocketConnection()
    }
  },
  async mounted () {
    await window.socket.on('notification:send-new-notification', this.handleSendNewNotification)
  },
  methods: {
    showToast (notificationData) {
      const content = {
        component: MyToast,
        props: { notification: notificationData }
      }
      this.$toast(content, { position: 'bottom-left', toastClassName: 'my-custom-toast-class', icon: false, timeout: 5000, hideProgressBar: true })
    },
    handleSendNewNotification (data) {
      if (data && data.notification) {
        this.showToast(data.notification)
      }
    }
  }
}
</script>

<style lang="scss">
.bg-main_color {
  background-color: var(--input);
}
.bg-btn-hover {
  background-color: var(--card-hover);
}
body::-webkit-scrollbar {
  width: 10px;
  background: var(--bg);
}
body::-webkit-scrollbar-thumb {
  border: 2px solid var(--bg);
  background: var(--border);
  border-radius: 8px;
}
</style>
