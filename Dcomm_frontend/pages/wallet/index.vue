<template>
  <div class="dw">
    <div class="dw__main">
      <!-- Số dư -->
      <section class="dw-balance">
        <div class="min-w-0">
          <p class="dw-balance__label">
            {{ t('Số dư token', 'Token balance') }}
          </p>
          <p class="dw-balance__value notranslate">
            <DIcon name="coins" :size="30" />
            <span v-if="loaded">{{ formatNum(summary.balance) }}</span>
            <span v-else class="dc-skel" style="display:inline-block;width:120px;height:34px" />
          </p>
          <p class="dw-balance__vnd notranslate">
            ≈ {{ formatVnd(summary.balanceVnd || 0) }} · 1 token = {{ formatVnd(rate) }}
          </p>
        </div>
        <nuxt-link to="/wallet/topup" class="dc-btn dw-balance__btn">
          <DIcon name="plus" :size="18" />{{ t('Nạp token', 'Top up') }}
        </nuxt-link>
      </section>

      <!-- 3 thẻ thống kê -->
      <section class="dw-stats">
        <div v-for="s in statCards" :key="s.key" class="dc-card dw-stat">
          <span class="dw-stat__ic" :class="`dw-stat__ic--${s.key}`"><DIcon :name="s.icon" /></span>
          <div class="min-w-0">
            <p class="dc-muted m-0">
              {{ s.label }}
            </p>
            <p class="dw-stat__val notranslate">
              {{ formatNum(s.value) }} <small>token</small>
            </p>
          </div>
        </div>
      </section>

      <!-- Lịch sử giao dịch -->
      <section id="history" class="dc-card dw-history">
        <div class="dw-history__head">
          <h2 class="dc-card__title">
            {{ t('Lịch sử giao dịch', 'Transaction history') }}
          </h2>
          <div class="dc-seg" role="tablist">
            <button
              v-for="f in filters"
              :key="f.value"
              type="button"
              role="tab"
              :aria-selected="type === f.value ? 'true' : 'false'"
              :class="{ 'is-on': type === f.value }"
              @click="setType(f.value)"
            >
              {{ f.label }}
            </button>
          </div>
        </div>

        <div v-if="historyLoading" class="space-y-2">
          <div v-for="i in 5" :key="i" class="dc-skel" style="height:52px" />
        </div>
        <div v-else-if="!items.length" class="dw-empty">
          <DIcon name="history" :size="28" />
          <p>{{ t('Chưa có giao dịch nào.', 'No transactions yet.') }}</p>
          <nuxt-link to="/wallet/topup" class="dc-btn dc-btn--primary">
            {{ t('Nạp token đầu tiên', 'Make your first top-up') }}
          </nuxt-link>
        </div>
        <ul v-else class="dw-list">
          <li v-for="it in items" :key="it._id" class="dw-row">
            <span class="dw-row__ic" :class="`dw-row__ic--${it.amount >= 0 ? 'in' : 'out'}`">
              <DIcon :name="kind(it).icon" :size="18" />
            </span>
            <div class="dw-row__main">
              <b>{{ describe(it) }}</b>
              <small>
                {{ fullTime(it.createdAt) }}
                <template v-if="it.orderCode"> · <span class="notranslate">{{ it.orderCode }}</span></template>
                <template v-if="it.message"> · “{{ it.message }}”</template>
              </small>
            </div>
            <div class="dw-row__right">
              <span class="dw-row__amt notranslate" :class="amountClass(it)">
                {{ it.amount >= 0 ? '+' : '−' }}{{ formatNum(Math.abs(it.amount)) }}
              </span>
              <nuxt-link
                v-if="it.kind === 'TOPUP' && it.status === 'pending'"
                :to="`/wallet/topup?code=${it.orderCode}`"
                class="dw-status dw-status--warn"
              >
                {{ t('Tiếp tục thanh toán', 'Continue payment') }}
              </nuxt-link>
              <span v-else class="dw-status" :class="`dw-status--${statusMeta(it).tone}`">{{ t(statusMeta(it).vi, statusMeta(it).en) }}</span>
            </div>
          </li>
        </ul>

        <div v-if="totalPages > 1" class="dw-pager">
          <button type="button" class="dc-btn dc-btn--ghost" :disabled="page <= 1 || historyLoading" @click="go(page - 1)">
            <DIcon name="chevron-left" :size="16" />{{ t('Trước', 'Prev') }}
          </button>
          <span class="dc-muted">{{ t(`Trang ${page}/${totalPages}`, `Page ${page}/${totalPages}`) }}</span>
          <button type="button" class="dc-btn dc-btn--ghost" :disabled="page >= totalPages || historyLoading" @click="go(page + 1)">
            {{ t('Sau', 'Next') }}<DIcon name="chevron-right" :size="16" />
          </button>
        </div>
      </section>
    </div>

    <!-- Bảng xếp hạng -->
    <aside class="dw__side">
      <section class="dc-card dw-rank">
        <div class="dcr__head">
          <h3 class="dc-card__title">
            {{ t('Top được tặng tuần này', 'Top tipped this week') }}
          </h3>
          <DIcon name="trophy" :size="18" style="color:var(--token)" />
        </div>
        <div v-if="rankLoading" class="space-y-2">
          <div v-for="i in 5" :key="i" class="dc-skel" style="height:44px" />
        </div>
        <p v-else-if="!rank.length" class="dc-muted px-1 py-2">
          {{ t('Tuần này chưa có ai được tặng token.', 'No one has been tipped this week yet.') }}
        </p>
        <nuxt-link v-for="(r, i) in rank" v-else :key="r._id" :to="`/profile_detail/${r._id}`" class="dcr__row">
          <span class="dw-rank__no" :class="`dw-rank__no--${i + 1}`">{{ i + 1 }}</span>
          <DAvatar :src="r.user.avatar" :name="r.user.fullname || ''" :size="36" />
          <span class="dcr__name">
            <span class="notranslate">{{ r.user.fullname }}</span>
            <small>{{ r.times }} {{ t('lượt tặng', 'tips') }}</small>
          </span>
          <span class="dw-rank__tok notranslate">{{ formatNum(r.tokens) }}</span>
        </nuxt-link>
      </section>
    </aside>
  </div>
</template>

<script>
import DIcon from '@/components/common/DIcon.vue'
import DAvatar from '@/components/common/DAvatar.vue'
import { formatNum, formatVnd, TX_KIND, TOPUP_STATUS, TOKEN_PRICE_VND } from '@/constants/wallet'

export default {
  components: { DIcon, DAvatar },
  data () {
    return {
      loaded: false,
      summary: { balance: 0, balanceVnd: 0, stats: {}, config: {} },
      type: 'ALL',
      page: 1,
      totalPages: 1,
      items: [],
      historyLoading: true,
      rank: [],
      rankLoading: true
    }
  },
  head () {
    return { title: this.t('Ví token · DCOMM', 'Token wallet · DCOMM') }
  },
  computed: {
    rate () { return (this.summary.config && this.summary.config.rate) || TOKEN_PRICE_VND },
    filters () {
      return [
        { value: 'ALL', label: this.t('Tất cả', 'All') },
        { value: 'TOPUP', label: this.t('Nạp', 'Top-ups') },
        { value: 'DONATE', label: this.t('Tặng', 'Tipped') },
        { value: 'RECEIVE', label: this.t('Nhận', 'Received') }
      ]
    },
    statCards () {
      const s = this.summary.stats || {}
      return [
        { key: 'topup', icon: 'arrow-down-left', label: this.t('Đã nạp', 'Topped up'), value: s.topup || 0 },
        { key: 'donated', icon: 'gift', label: this.t('Đã tặng', 'Tipped'), value: s.donated || 0 },
        { key: 'received', icon: 'coins', label: this.t('Đã nhận', 'Received'), value: s.received || 0 }
      ]
    }
  },
  watch: {
    '$route.query.type' (v) {
      if (v && v !== this.type) { this.setType(v) }
    }
  },
  async mounted () {
    const q = String(this.$route.query.type || '').toUpperCase()
    if (['TOPUP', 'DONATE', 'RECEIVE'].includes(q)) { this.type = q }
    await Promise.all([this.loadSummary(), this.loadHistory(), this.loadRank()])
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    formatNum,
    formatVnd,
    async loadSummary () {
      try {
        const res = await this.$api.wallet.summary()
        this.summary = res.data
        this.$store.commit('setTokenBalance', res.data.balance)
      } catch (e) {
        this.$toast.error(this.t('Không tải được ví token', 'Could not load your wallet'), { timeout: 2000 })
      }
      this.loaded = true
    },
    async loadHistory () {
      this.historyLoading = true
      try {
        const res = await this.$api.wallet.history({ type: this.type, page: this.page, limit: 10 })
        this.items = res.data.items || []
        this.totalPages = res.data.totalPages || 1
      } catch (e) {
        this.items = []
      }
      this.historyLoading = false
    },
    async loadRank () {
      try {
        const res = await this.$api.wallet.topReceivers()
        this.rank = res.data.items || []
      } catch (e) {
        this.rank = []
      }
      this.rankLoading = false
    },
    setType (v) {
      this.type = v
      this.page = 1
      this.loadHistory()
    },
    go (p) {
      this.page = p
      this.loadHistory()
    },
    kind (it) { return TX_KIND[it.kind] || TX_KIND.OTHER },
    statusMeta (it) { return TOPUP_STATUS[it.status] || TOPUP_STATUS.success },
    amountClass (it) {
      if (it.status && it.status !== 'success') { return 'dw-row__amt--muted' }
      return it.amount >= 0 ? 'dw-row__amt--in' : 'dw-row__amt--out'
    },
    describe (it) {
      const name = it.counterpart && it.counterpart.fullname
      switch (it.kind) {
        case 'TOPUP': return this.t('Nạp token qua chuyển khoản QR', 'Top up via QR transfer')
        case 'DONATE': return name ? this.t(`Tặng ${name}`, `Tipped ${name}`) : this.t('Tặng token', 'Tipped')
        case 'RECEIVE': return name ? this.t(`Nhận từ ${name}`, `From ${name}`) : this.t('Nhận token', 'Received')
        default: return this.t(this.kind(it).vi, this.kind(it).en)
      }
    },
    fullTime (time) { return time ? this.$dayjs(time).format('HH:mm DD/MM/YYYY') : '' }
  }
}
</script>

<style lang="scss">
.dw {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 24px;
  align-items: start;
  max-width: 1100px;
  margin: 0 auto;
  color: var(--text);
}
.dw__main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.dw__side {
  position: sticky;
  top: calc(var(--header-h) + 20px);
}
.dw-balance {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 24px;
  border-radius: 16px;
  color: #fff;
  background: linear-gradient(135deg, var(--primary) 0%, #7c3aed 100%);
  box-shadow: 0 10px 30px rgba(91, 91, 246, 0.3);
}
.dw-balance__label {
  margin: 0;
  font-size: 14px;
  opacity: 0.85;
}
.dw-balance__value {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 6px 0 4px;
  font-size: 36px;
  font-weight: 700;
  line-height: 1.1;
  .d-icon {
    color: #fde68a;
  }
}
.dw-balance__vnd {
  margin: 0;
  font-size: 14px;
  opacity: 0.85;
}
.dw-balance__btn {
  flex-shrink: 0;
  height: 42px;
  background: #fff;
  color: var(--primary);
  &:hover {
    color: var(--primary-hover);
    background: #f5f5ff;
  }
}
.dw-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.dw-stat {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
}
.dw-stat__ic {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  &--topup {
    background: rgba(34, 197, 94, 0.14);
    color: #22c55e;
  }
  &--donated {
    background: rgba(244, 63, 94, 0.14);
    color: var(--like);
  }
  &--received {
    background: var(--token-soft);
    color: var(--token);
  }
}
.dw-stat__val {
  margin: 2px 0 0;
  font-size: 20px;
  font-weight: 700;
  small {
    font-size: 12px;
    font-weight: 500;
    color: var(--text-2);
  }
}
.dw-history {
  padding: 16px;
}
.dw-history__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.dw-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.dw-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 4px;
  border-top: 1px solid var(--border);
  &:first-child {
    border-top: 0;
  }
}
.dw-row__ic {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  &--in {
    background: rgba(34, 197, 94, 0.14);
    color: #22c55e;
  }
  &--out {
    background: rgba(239, 68, 68, 0.12);
    color: var(--danger);
  }
}
.dw-row__main {
  flex: 1;
  min-width: 0;
  b {
    display: block;
    font-weight: 500;
    font-size: 14px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  small {
    display: block;
    font-size: 12px;
    color: var(--text-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
.dw-row__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  flex-shrink: 0;
}
.dw-row__amt {
  font-weight: 700;
  font-size: 15px;
  &--in {
    color: #22c55e;
  }
  &--out {
    color: var(--danger);
  }
  &--muted {
    color: var(--text-2);
    text-decoration: line-through;
  }
}
.dw-status {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 10px;
  &--ok {
    background: rgba(34, 197, 94, 0.14);
    color: #22c55e;
  }
  &--warn {
    background: var(--token-soft);
    color: var(--token);
  }
  &--bad {
    background: rgba(239, 68, 68, 0.12);
    color: var(--danger);
  }
  &--muted {
    background: var(--input);
    color: var(--text-2);
  }
}
.dw-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 8px;
  color: var(--text-2);
  p {
    margin: 0;
  }
}
.dw-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
}
.dw-rank {
  padding: 12px;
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
@media (max-width: 1023px) {
  .dw {
    grid-template-columns: minmax(0, 1fr);
  }
  .dw__side {
    position: static;
  }
}
@media (max-width: 639px) {
  .dw-balance {
    flex-direction: column;
    align-items: flex-start;
    padding: 18px;
  }
  .dw-balance__value {
    font-size: 30px;
  }
  .dw-stats {
    grid-template-columns: 1fr;
  }
}
</style>
