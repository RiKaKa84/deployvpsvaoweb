<template>
  <div v-if="open" class="ddm" role="dialog" aria-modal="true" :aria-label="t('Người đã tặng token', 'Tippers')" @mousedown.self="close" @keydown.esc="close">
    <div class="ddm__box" tabindex="-1">
      <header class="ddm__head">
        <h2>{{ t('Người đã tặng token', 'People who tipped') }}</h2>
        <button type="button" class="dc-iconbtn" :aria-label="t('Đóng', 'Close')" @click="close">
          <DIcon name="x" />
        </button>
      </header>
      <div class="ddm__body">
        <p class="ddo__total">
          <DIcon name="coins" :size="20" />
          <b class="notranslate">{{ formatNum(total) }}</b> {{ t('token đã nhận cho bài viết này', 'tokens received for this post') }}
        </p>
        <div v-if="loading" class="space-y-2">
          <div v-for="i in 4" :key="i" class="dc-skel" style="height:48px" />
        </div>
        <p v-else-if="!items.length" class="dc-muted text-center py-6">
          {{ t('Chưa có ai tặng token cho bài viết này.', 'No one has tipped this post yet.') }}
        </p>
        <nuxt-link
          v-for="(d, i) in items"
          v-else
          :key="d._id"
          :to="`/profile_detail/${d._id}`"
          class="dcr__row"
          @click.native="close"
        >
          <span class="dw-rank__no" :class="`dw-rank__no--${i + 1}`">{{ i + 1 }}</span>
          <DAvatar :src="d.user.avatar" :name="d.user.fullname || ''" :size="40" />
          <span class="dcr__name">
            <span class="notranslate">{{ d.user.fullname }}</span>
            <small v-if="d.lastMessage">“{{ d.lastMessage }}”</small>
            <small v-else>{{ d.times }} {{ t('lượt tặng', 'tips') }}</small>
          </span>
          <span class="dw-rank__tok notranslate">{{ formatNum(d.tokens) }}</span>
        </nuxt-link>
      </div>
    </div>
  </div>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'
import { formatNum } from '@/constants/wallet'

export default {
  components: { DIcon, DAvatar },
  data () {
    return { open: false, loading: false, items: [], total: 0 }
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    formatNum,
    async show (postId) {
      this.open = true
      this.loading = true
      this.items = []
      try {
        const res = await this.$api.wallet.postDonors(postId)
        this.items = res.data.items || []
        this.total = res.data.total || 0
      } catch (e) {
        this.items = []
      }
      this.loading = false
    },
    close () {
      this.open = false
    }
  }
}
</script>

<style lang="scss">
.ddo__total {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 10px;
  font-size: 14px;
  color: var(--text-2);
  .d-icon,
  b {
    color: var(--token);
  }
  b {
    font-size: 18px;
  }
}
.dw-rank__no {
  width: 22px;
  text-align: center;
  font-weight: 700;
  font-size: 13px;
  color: var(--text-2);
  &--1 {
    color: #f59e0b;
  }
  &--2 {
    color: #9ca3af;
  }
  &--3 {
    color: #b45309;
  }
}
.dw-rank__tok {
  font-weight: 700;
  color: var(--token);
  font-size: 14px;
}
</style>
