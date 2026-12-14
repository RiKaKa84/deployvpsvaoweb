<template>
  <!-- Người bạn có thể biết: những người chưa kết bạn -->
  <section class="dc-card dcr-box">
    <div class="dcr__head">
      <h3 class="dc-card__title">
        {{ t('Người bạn có thể biết', 'People you may know') }}
      </h3>
      <nuxt-link to="/explore/people" class="dc-link">
        {{ t('Xem tất cả', 'See all') }}
      </nuxt-link>
    </div>
    <template v-if="isLoad">
      <div v-for="p in list" :key="p._id" class="dcr__row dcr__row--52" role="link" tabindex="0" @click="goToProfile(p)" @keydown.enter="goToProfile(p)">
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
      <div v-for="i in limit" :key="i" class="dc-skel" style="height:44px" />
    </div>
  </section>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'

export default {
  components: { DIcon, DAvatar },
  props: {
    limit: { type: Number, default: 6 }
  },
  data () {
    return { list: [], isLoad: false, sent: {}, pending: {} }
  },
  async created () {
    try {
      const tmp = await this.$api.user.getListPeopleRandom(this.limit)
      this.list = (tmp.data.listPeople || []).slice(0, this.limit)
    } catch (error) {
      this.list = []
    }
    this.isLoad = true
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    goToProfile (p) {
      this.$router.push({ path: `/profile_detail/${p._id}` })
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
    }
  }
}
</script>
