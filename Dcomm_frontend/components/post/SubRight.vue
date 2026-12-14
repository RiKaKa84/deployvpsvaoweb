<template>
  <div class="flex flex-col gap-3">
    <!-- Liên hệ: bạn bè đang online -->
    <section v-if="listUserOnline.length" class="dc-card">
      <div class="dcr__head">
        <h3 class="dc-card__title">
          {{ t('Liên hệ', 'Contacts') }}
        </h3>
        <span class="dcr__count">{{ listUserOnline.length }} {{ t('đang online', 'online') }}</span>
      </div>
      <div
        v-for="item in listUserOnline"
        :key="item.user._id"
        class="dcr__row"
        role="button"
        tabindex="0"
        @click="goToConversation(item)"
        @keydown.enter="goToConversation(item)"
      >
        <DAvatar :src="item.user.avatar" :name="item.user.fullname || ''" :size="32" :online="item.isOnline" />
        <span class="dcr__name notranslate">{{ item.user.fullname }}</span>
      </div>
    </section>

    <!-- Người bạn có thể biết: 3 người -->
    <section class="dc-card">
      <div class="dcr__head">
        <h3 class="dc-card__title">
          {{ t('Người bạn có thể biết', 'People you may know') }}
        </h3>
        <nuxt-link to="/explore/people" class="dc-link">
          {{ t('Xem tất cả', 'See all') }}
        </nuxt-link>
      </div>
      <template v-if="isLoad">
        <div v-for="p in list" :key="p._id" class="dcr__row dcr__row--52" @click="goToProfile(p)">
          <DAvatar :src="p.avatar" :name="p.fullname || ''" :size="40" />
          <span class="dcr__name">
            <span class="notranslate">{{ p.fullname }}</span>
            <small>{{ t('Tham gia', 'Joined') }} {{ $dayjs(p.createdAt).format('YYYY') }}</small>
          </span>
          <button
            type="button"
            class="dcr__mini"
            :class="{ 'dcr__mini--done': sent[p._id] }"
            :disabled="pending[p._id]"
            :aria-label="sent[p._id] ? t('Hủy lời mời', 'Cancel request') : t('Thêm bạn bè', 'Add friend')"
            :title="sent[p._id] ? t('Hủy lời mời', 'Cancel request') : t('Thêm bạn bè', 'Add friend')"
            @click.stop="toggleRequest(p)"
          >
            <DIcon :name="sent[p._id] ? 'user-check' : 'user-plus'" :size="16" />
          </button>
        </div>
        <p v-if="!list.length" class="dc-muted px-1 py-2">
          {{ t('Chưa có gợi ý mới.', 'No suggestions right now.') }}
        </p>
      </template>
      <div v-else class="space-y-2">
        <div v-for="i in 3" :key="i" class="dc-skel" style="height:44px" />
      </div>
    </section>
  </div>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'

export default {
  components: { DIcon, DAvatar },
  data () {
    return {
      list: [],
      isLoad: false,
      listUserOnline: [],
      sent: {},
      pending: {}
    }
  },
  async created () {
    await this.getListPeopleRandom(3)
  },
  mounted () {
    if (window.socket) {
      window.socket.emit('user:friend-online')
      window.socket.on('user:friend-online', this.handleFriendOnline)
    }
  },
  beforeDestroy () {
    if (window.socket) {
      window.socket.off('user:friend-online', this.handleFriendOnline)
    }
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    async goToConversation (item) {
      try {
        const dataConversation = await this.$api.conversation.getConversationIdByUserId({ userQueryId: item.user._id })
        const id = dataConversation.data && dataConversation.data.conversationFound && dataConversation.data.conversationFound._id
        if (id) {
          this.$router.push({ path: `/conversation/direct/${id}` })
        }
      } catch (error) {
        //
      }
    },
    goToProfile (p) {
      this.$router.push({ path: `/profile_detail/${p._id}` })
    },
    async getListPeopleRandom (limit) {
      try {
        const tmp = await this.$api.user.getListPeopleRandom(limit)
        this.list = (tmp.data.listPeople || []).slice(0, 3)
      } catch (error) {
        this.list = []
      }
      this.isLoad = true
    },
    async toggleRequest (p) {
      if (this.pending[p._id]) { return }
      this.$set(this.pending, p._id, true)
      try {
        if (this.sent[p._id]) {
          await this.$api.friend.cancelFriendRequestByUserId(p._id)
          this.$set(this.sent, p._id, false)
        } else {
          await this.$api.friend.createFriendRequest(p._id)
          this.$set(this.sent, p._id, true)
          this.$toast.success(this.t('Đã gửi lời mời kết bạn', 'Friend request sent'), { timeout: 1500 })
        }
      } catch (err) {
        const m = err && err.data && err.data.message
        this.$toast.error(Array.isArray(m) ? m[0] : (m || this.t('Không thực hiện được', 'Something went wrong')), { timeout: 2000 })
      } finally {
        this.$set(this.pending, p._id, false)
      }
    },
    handleFriendOnline (data) {
      this.listUserOnline = ((data && data.listUserOnline) || []).filter(x => x && x.user).slice(0, 8)
    }
  }
}
</script>
