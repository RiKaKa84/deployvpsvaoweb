<template>
  <div v-if="open" class="ddm" role="dialog" aria-modal="true" :aria-label="t('Tặng token', 'Tip tokens')" @mousedown.self="close" @keydown.esc="close">
    <div class="ddm__box">
      <header class="ddm__head">
        <h2>{{ t('Tặng token', 'Tip tokens') }}</h2>
        <button type="button" class="dc-iconbtn" :aria-label="t('Đóng', 'Close')" @click="close">
          <DIcon name="x" />
        </button>
      </header>

      <div class="ddm__body">
        <div class="ddm__author">
          <DAvatar :src="author.avatar" :name="author.fullname || ''" :size="48" />
          <div class="min-w-0">
            <p class="dc-muted m-0">
              {{ t('Tặng cho tác giả', 'Tip the author') }}
            </p>
            <b class="notranslate">{{ author.fullname }}</b>
          </div>
        </div>

        <p class="ddm__label">
          {{ t('Chọn nhanh', 'Quick amounts') }}
        </p>
        <div class="ddm__quick">
          <button
            v-for="q in quick"
            :key="q"
            type="button"
            class="ddm__chip notranslate"
            :class="{ 'ddm__chip--on': amount === q }"
            @click="amount = q"
          >
            <DIcon name="coins" :size="16" />{{ q }}
          </button>
        </div>

        <label class="ddm__label" :for="`ddm-amt-${uid}`">{{ t('Hoặc nhập số token', 'Or enter an amount') }}</label>
        <div class="ddm__field">
          <input
            :id="`ddm-amt-${uid}`"
            ref="amountInput"
            v-model.number="amount"
            class="dc-field"
            type="number"
            inputmode="numeric"
            min="1"
            :max="maxPerTip"
            step="1"
          >
          <span>token</span>
        </div>
        <small v-if="amountError" class="ddm__err">{{ amountError }}</small>

        <label class="ddm__label" :for="`ddm-msg-${uid}`">{{ t('Lời nhắn (không bắt buộc)', 'Message (optional)') }}</label>
        <div class="ddm__msg">
          <textarea
            :id="`ddm-msg-${uid}`"
            v-model="message"
            class="dc-field"
            rows="2"
            maxlength="100"
            :placeholder="t('Ví dụ: Bài viết hay quá!', 'e.g. Great post!')"
          />
          <span class="ddm__count">{{ message.length }}/100</span>
        </div>

        <p class="ddm__balance">
          {{ t('Số dư của bạn:', 'Your balance:') }}
          <b class="notranslate">{{ balanceLoaded ? formatNum(balance) : '…' }} token</b>
        </p>
        <div v-if="balanceLoaded && insufficient" class="ddm__warn">
          <DIcon name="circle-alert" :size="18" />
          <span>{{ t('Số dư không đủ để tặng số token này.', 'Not enough tokens for this tip.') }}</span>
          <nuxt-link to="/wallet/topup" class="dc-btn dc-btn--token" @click.native="close">
            {{ t('Nạp thêm', 'Top up') }}
          </nuxt-link>
        </div>
      </div>

      <footer class="ddm__foot">
        <button type="button" class="dc-btn dc-btn--ghost" :disabled="sending" @click="close">
          {{ t('Hủy', 'Cancel') }}
        </button>
        <button type="button" class="dc-btn dc-btn--token" :disabled="!canSend" @click="send">
          <DIcon v-if="sending" name="loader-circle" :size="18" class="dcs__spin" />
          <DIcon v-else name="gift" :size="18" />
          {{ t(`Tặng ${amountText} token`, `Tip ${amountText} tokens`) }}
        </button>
      </footer>
    </div>
  </div>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import DAvatar from '../common/DAvatar.vue'
import { formatNum, newIdempotencyKey } from '@/constants/wallet'

const MAX_PER_TIP = 500

export default {
  components: { DIcon, DAvatar },
  data () {
    return {
      open: false,
      post: null,
      amount: 5,
      message: '',
      balance: 0,
      balanceLoaded: false,
      sending: false,
      idemKey: '',
      uid: Math.random().toString(36).slice(2, 8),
      quick: [1, 5, 10, 20],
      maxPerTip: MAX_PER_TIP,
      resolver: null
    }
  },
  computed: {
    author () { return (this.post && this.post.owner) || {} },
    amountError () {
      const v = this.amount
      if (v === '' || v === null || !Number.isInteger(Number(v))) { return this.t('Số token phải là số nguyên.', 'Must be a whole number.') }
      if (v < 1) { return this.t('Tặng tối thiểu 1 token.', 'Minimum 1 token.') }
      if (v > MAX_PER_TIP) { return this.t(`Tối đa ${MAX_PER_TIP} token mỗi lần.`, `Maximum ${MAX_PER_TIP} tokens per tip.`) }
      return ''
    },
    insufficient () { return !this.amountError && Number(this.amount) > this.balance },
    canSend () { return !this.amountError && !this.insufficient && this.balanceLoaded && !this.sending },
    amountText () { return this.amountError ? '' : formatNum(this.amount) }
  },
  beforeDestroy () {
    document.body.classList.remove('dcp-lock')
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    formatNum,
    /** Mở modal; trả về Promise kết quả tặng (null nếu đóng) */
    show (post) {
      this.post = post
      this.amount = 5
      this.message = ''
      this.idemKey = newIdempotencyKey()
      this.open = true
      document.body.classList.add('dcp-lock')
      this.loadBalance()
      this.$nextTick(() => { if (this.$refs.amountInput) { this.$refs.amountInput.focus() } })
      return new Promise((resolve) => { this.resolver = resolve })
    },
    async loadBalance () {
      this.balanceLoaded = false
      try {
        const res = await this.$api.wallet.summary()
        this.balance = res.data.balance
        this.$store.commit('setTokenBalance', res.data.balance)
      } catch (e) {
        this.balance = Number(this.$store.getters.tokenBalance) || 0
      }
      this.balanceLoaded = true
    },
    close () {
      if (this.sending) { return }
      this.open = false
      document.body.classList.remove('dcp-lock')
      if (this.resolver) { this.resolver(null); this.resolver = null }
    },
    async send () {
      if (!this.canSend) { return }
      this.sending = true
      try {
        const res = await this.$api.wallet.donate({
          postId: this.post._id,
          amount: Number(this.amount),
          message: this.message.trim() || undefined,
          idempotencyKey: this.idemKey
        })
        this.$store.commit('setTokenBalance', res.data.balance)
        const result = { amount: res.data.amount, postTotalToken: res.data.postTotalToken, balance: res.data.balance }
        this.sending = false
        this.open = false
        document.body.classList.remove('dcp-lock')
        if (this.resolver) { this.resolver(result); this.resolver = null }
      } catch (err) {
        this.sending = false
        const m = err && err.data && err.data.message
        this.$toast.error(Array.isArray(m) ? m[0] : (m || this.t('Không tặng được token, vui lòng thử lại.', 'Could not send the tip.')), { timeout: 2500 })
        // Lỗi do số dư → tải lại số dư; giữ nguyên khóa để bấm lại không bị trừ 2 lần
        if (err && err.status === 400) { this.loadBalance() }
      }
    }
  }
}
</script>

<style lang="scss">
.ddm {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.55);
}
.ddm__box {
  width: 100%;
  max-width: 420px;
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  background: var(--card);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: var(--shadow);
  animation: dcp-in 180ms ease;
}
.ddm__head {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 56px;
  border-bottom: 1px solid var(--border);
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    color: var(--text);
  }
  .dc-iconbtn {
    position: absolute;
    right: 12px;
    top: 8px;
  }
}
.ddm__body {
  padding: 16px;
}
.ddm__author {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 12px;
  background: var(--input);
  b {
    display: block;
    font-size: 16px;
  }
}
.ddm__label {
  display: block;
  margin: 14px 0 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-2);
}
.ddm__quick {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.ddm__chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 40px;
  border-radius: 10px;
  border: 2px solid var(--border);
  background: var(--card);
  color: var(--text);
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color var(--ease), background-color var(--ease);
  .d-icon {
    color: var(--token);
  }
  &:hover {
    border-color: var(--token);
  }
  &--on {
    border-color: var(--token);
    background: var(--token-soft);
  }
}
.ddm__field {
  display: flex;
  align-items: center;
  gap: 8px;
  input {
    flex: 1;
    min-width: 0;
    height: 40px;
    padding: 0 12px;
    border: 0;
    border-radius: 8px;
    background: var(--input);
    color: var(--text);
    font-size: 16px;
    outline: 0;
    &:focus {
      box-shadow: 0 0 0 2px var(--token-soft);
    }
  }
  span {
    color: var(--text-2);
  }
}
.ddm__err {
  display: block;
  margin-top: 6px;
  color: var(--danger);
}
.ddm__msg {
  position: relative;
  textarea {
    width: 100%;
    resize: none;
    padding: 10px 12px 22px;
    border: 0;
    border-radius: 8px;
    background: var(--input);
    color: var(--text);
    font-size: 14px;
    outline: 0;
    &::placeholder {
      color: var(--text-2);
    }
  }
}
.ddm__count {
  position: absolute;
  right: 10px;
  bottom: 8px;
  font-size: 11px;
  color: var(--text-2);
}
.ddm__balance {
  margin: 14px 0 0;
  font-size: 14px;
  color: var(--text-2);
  b {
    color: var(--token);
  }
}
.ddm__warn {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(239, 68, 68, 0.1);
  color: var(--danger);
  font-size: 13px;
  span {
    flex: 1;
  }
  .dc-btn {
    height: 32px;
    padding: 0 12px;
    font-size: 13px;
  }
}
.ddm__foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 0 16px 16px;
}
@media (max-width: 639px) {
  .ddm {
    padding: 0;
    align-items: flex-end;
  }
  .ddm__box {
    max-width: none;
    border-radius: 16px 16px 0 0;
  }
}
</style>
