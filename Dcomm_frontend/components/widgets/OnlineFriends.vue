<template>
  <!-- Bạn bè đang hoạt động: bấm để mở cuộc trò chuyện -->
  <section class="dc-card dcr-box">
    <div class="dcr__head">
      <h3 class="dc-card__title">
        {{ t('Bạn bè đang hoạt động', 'Active friends') }}
      </h3>
      <span v-if="online.length" class="dcr__count">{{ online.length }}</span>
    </div>
    <div v-if="!loaded" class="space-y-2">
      <div v-for="i in 4" :key="i" class="dc-skel" style="height:40px" />
    </div>
    <p v-else-if="!online.length" class="dc-muted px-1 py-2">
      {{ t('Hiện chưa có bạn bè nào đang hoạt động.', 'None of your friends are online right now.') }}
    </p>
    <div
      v-for="item in online"
      v-else
      :key="item.user._id"
      class="dcr__row"
      role="button"
      tabindex="0"
      :title="t('Nhắn tin', 'Send a message')"
      @click="goToConversation(item)"
      @keydown.enter="goToConversation(item)"
    >
      <DAvatar :src="item.user.avatar" :name="item.user.fullname || ''" :size="36" online />
      <span class="dcr__name notranslate">{{ item.user.fullname }}</span>
      <DIcon name="message-circle" :size="16" class="dcr__chat" />
    </div>
  </section>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'

export default {
  components: { DIcon, DAvatar },
  data () {
    return { list: [], loaded: false, fallback: null, subscribed: false }
  },
  computed: {
    online () {
      return this.list.filter(x => x && x.user && x.isOnline)
    }
  },
  mounted () {
    this.subscribe()
    // Socket có thể chưa sẵn sàng khi trang vừa mở → thử lại sau 1 giây
    if (!this.subscribed) { setTimeout(this.subscribe, 1000) }
    // Socket không phản hồi thì vẫn thoát trạng thái đang tải
    this.fallback = setTimeout(() => { this.loaded = true }, 4000)
  },
  beforeDestroy () {
    clearTimeout(this.fallback)
    if (window.socket) {
      window.socket.off('user:friend-online', this.handleFriendOnline)
    }
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    subscribe () {
      if (this.subscribed || !window.socket) { return }
      this.subscribed = true
      window.socket.on('user:friend-online', this.handleFriendOnline)
      window.socket.emit('user:friend-online')
    },
    handleFriendOnline (data) {
      this.list = (data && data.listUserOnline) || []
      this.loaded = true
    },
    async goToConversation (item) {
      try {
        const res = await this.$api.conversation.getConversationIdByUserId({ userQueryId: item.user._id })
        const id = res.data && res.data.conversationFound && res.data.conversationFound._id
        if (id) { this.$router.push({ path: `/conversation/direct/${id}` }) }
      } catch (error) {
        this.$router.push({ path: `/profile_detail/${item.user._id}` })
      }
    }
  }
}
</script>
