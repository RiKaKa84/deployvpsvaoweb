<template>
  <div class="dtp">
    <div class="dtp__top">
      <nuxt-link to="/wallet" class="dc-iconbtn" :aria-label="t('Về ví token', 'Back to wallet')">
        <DIcon name="arrow-left" />
      </nuxt-link>
      <div class="min-w-0">
        <h1>{{ t('Nạp token', 'Top up tokens') }}</h1>
        <p class="dc-muted m-0">
          {{ t('Số dư hiện tại:', 'Current balance:') }}
          <b class="notranslate" style="color:var(--token)">{{ formatNum(balance) }} token</b>
          · 1 token = {{ formatVnd(rate) }}
        </p>
      </div>
    </div>

    <!-- ============ Bước 1: chọn gói ============ -->
    <section v-if="!order" class="dc-card dtp__card">
      <h2 class="dc-card__title">
        {{ t('Chọn gói token', 'Choose a package') }}
      </h2>
      <div class="dtp-packs" role="radiogroup">
        <button
          v-for="p in packages"
          :key="p.tokens"
          type="button"
          role="radio"
          class="dtp-pack"
          :class="{ 'dtp-pack--on': !custom && tokens === p.tokens }"
          :aria-checked="!custom && tokens === p.tokens ? 'true' : 'false'"
          @click="pick(p.tokens)"
        >
          <span v-if="p.popular" class="dtp-pack__tag">{{ t('Phổ biến', 'Popular') }}</span>
          <span class="dtp-pack__tok notranslate"><DIcon name="coins" :size="18" />{{ p.tokens }}</span>
          <span class="dtp-pack__vnd notranslate">{{ formatVnd(p.amountVnd) }}</span>
        </button>
      </div>

      <label class="dtp-custom" :class="{ 'dtp-custom--on': custom }">
        <span>{{ t('Số lượng tùy chọn', 'Custom amount') }}</span>
        <div class="dtp-custom__field">
          <input
            v-model.number="customValue"
            class="dc-field"
            type="number"
            inputmode="numeric"
            :min="min"
            :max="max"
            step="1"
            :placeholder="`${min} – ${formatNum(max)}`"
            @focus="custom = true"
            @input="custom = true"
          >
          <span>token</span>
        </div>
        <small v-if="custom && customError" class="dtp-err">{{ customError }}</small>
      </label>

      <h2 class="dc-card__title mt-5">
        {{ t('Phương thức thanh toán', 'Payment method') }}
      </h2>
      <div class="dtp-methods">
        <button type="button" class="dtp-method dtp-method--on" aria-pressed="true">
          <span class="dtp-method__ic"><DIcon name="qr-code" /></span>
          <span class="min-w-0">
            <b>{{ t('Chuyển khoản QR (VietQR)', 'Bank transfer QR (VietQR)') }}</b>
            <small>{{ t('Quét bằng app ngân hàng bất kỳ', 'Scan with any banking app') }}</small>
          </span>
          <DIcon name="circle-check" :size="20" class="dtp-method__check" />
        </button>
      </div>

      <div class="dtp-total">
        <div>
          <p class="dc-muted m-0">
            {{ t('Thành tiền', 'Total') }}
          </p>
          <p class="dtp-total__val notranslate">
            {{ formatVnd(amount) }}
          </p>
          <p class="dc-muted m-0 notranslate">
            {{ formatNum(selectedTokens) }} token × {{ formatVnd(rate) }}
          </p>
        </div>
        <button type="button" class="dc-btn dc-btn--primary dtp-pay" :disabled="!canPay" @click="createOrder">
          <DIcon v-if="creating" name="loader-circle" :size="18" class="dcs__spin" />
          {{ t('Thanh toán', 'Pay now') }}
        </button>
      </div>
      <p v-if="config.paymentMode === 'sandbox'" class="dtp-sandbox">
        <DIcon name="circle-alert" :size="16" />
        {{ t('Đang ở CHẾ ĐỘ THỬ NGHIỆM: không chuyển tiền thật, có nút giả lập thanh toán.', 'SANDBOX MODE: no real money moves; a simulate button is available.') }}
      </p>
    </section>

    <!-- ============ Bước 2: quét QR ============ -->
    <section v-else class="dc-card dtp__card">
      <!-- Thành công -->
      <div v-if="order.status === 'success'" class="dtp-done">
        <span class="dtp-done__ic"><DIcon name="circle-check" :size="44" /></span>
        <h2>{{ t('Nạp token thành công!', 'Top-up successful!') }}</h2>
        <p class="dtp-done__amt notranslate">
          +{{ formatNum(order.tokens) }} token
        </p>
        <p class="dc-muted">
          {{ t('Số dư mới:', 'New balance:') }} <b class="notranslate">{{ formatNum(balance) }} token</b>
        </p>
        <div class="flex gap-2 justify-center mt-3">
          <nuxt-link to="/wallet" class="dc-btn dc-btn--ghost">
            {{ t('Về ví', 'Go to wallet') }}
          </nuxt-link>
          <button type="button" class="dc-btn dc-btn--primary" @click="reset">
            {{ t('Nạp thêm', 'Top up more') }}
          </button>
        </div>
      </div>

      <!-- Hết hạn / thất bại -->
      <div v-else-if="order.status !== 'pending'" class="dtp-done">
        <span class="dtp-done__ic dtp-done__ic--bad"><DIcon name="circle-alert" :size="44" /></span>
        <h2>{{ order.status === 'expired' ? t('Đơn nạp đã hết hạn', 'This order has expired') : t('Đơn nạp đã bị hủy', 'This order was cancelled') }}</h2>
        <p class="dc-muted">
          {{ t('Nếu bạn đã chuyển khoản, hãy liên hệ quản trị viên kèm mã đơn', 'If you already transferred, contact an admin with the order code') }}
          <b class="notranslate">{{ order.code }}</b>.
        </p>
        <button type="button" class="dc-btn dc-btn--primary mt-3" @click="reset">
          {{ t('Tạo đơn mới', 'Create a new order') }}
        </button>
      </div>

      <!-- Đang chờ thanh toán -->
      <div v-else class="dtp-pay2">
        <div class="dtp-qr">
          <img v-if="order.qrUrl" :src="order.qrUrl" :alt="t('Mã QR chuyển khoản', 'Transfer QR code')" class="keep-white">
          <div v-else class="dtp-qr__none">
            <DIcon name="qr-code" :size="48" />
            <p>{{ t('Chưa cấu hình tài khoản nhận tiền nên chưa có mã QR thật.', 'No receiving account configured yet, so there is no real QR code.') }}</p>
          </div>
          <p class="dtp-timer" :class="{ 'dtp-timer--low': remaining < 120 }">
            <DIcon name="clock" :size="16" />
            {{ t('Còn lại', 'Time left') }} <b class="notranslate">{{ countdown }}</b>
          </p>
        </div>

        <div class="dtp-info">
          <h2 class="dc-card__title">
            {{ t('Quét mã QR bằng app ngân hàng', 'Scan the QR with your banking app') }}
          </h2>
          <dl>
            <template v-if="order.bank">
              <dt>{{ t('Ngân hàng', 'Bank') }}</dt>
              <dd class="notranslate">
                {{ order.bank.bankName }}
              </dd>
              <dt>{{ t('Số tài khoản', 'Account number') }}</dt>
              <dd class="notranslate">
                {{ order.bank.accountNo }}
                <button type="button" class="dtp-copy" @click="copy(order.bank.accountNo)">
                  <DIcon name="copy" :size="14" />
                </button>
              </dd>
              <dt>{{ t('Chủ tài khoản', 'Account name') }}</dt>
              <dd class="notranslate">
                {{ order.bank.accountName }}
              </dd>
            </template>
            <dt>{{ t('Số tiền', 'Amount') }}</dt>
            <dd class="notranslate dtp-strong">
              {{ formatVnd(order.amountVnd) }}
              <button type="button" class="dtp-copy" @click="copy(String(order.amountVnd))">
                <DIcon name="copy" :size="14" />
              </button>
            </dd>
            <dt>{{ t('Nội dung chuyển khoản', 'Transfer note') }}</dt>
            <dd class="notranslate dtp-strong dtp-code">
              {{ order.transferContent }}
              <button type="button" class="dtp-copy" @click="copy(order.transferContent)">
                <DIcon name="copy" :size="14" />
              </button>
            </dd>
            <dt>{{ t('Nhận được', 'You get') }}</dt>
            <dd class="notranslate" style="color:var(--token);font-weight:700">
              {{ formatNum(order.tokens) }} token
            </dd>
          </dl>
          <p class="dtp-note">
            <DIcon name="circle-alert" :size="16" />
            {{ t('Ghi ĐÚNG nội dung chuyển khoản là mã đơn để hệ thống đối soát. Trang tự kiểm tra trạng thái mỗi 5 giây.', 'Use the order code EXACTLY as the transfer note so we can match it. This page checks the status every 5 seconds.') }}
          </p>
          <div class="dtp-actions">
            <button v-if="order.paymentMode === 'sandbox'" type="button" class="dc-btn dc-btn--token" :disabled="busy" @click="simulate">
              <DIcon name="sparkles" :size="18" />{{ t('Giả lập thanh toán thành công', 'Simulate successful payment') }}
            </button>
            <button type="button" class="dc-btn dc-btn--ghost" :disabled="busy" @click="cancel">
              {{ t('Hủy đơn', 'Cancel order') }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import DIcon from '@/components/common/DIcon.vue'
import { formatNum, formatVnd, TOKEN_PRICE_VND } from '@/constants/wallet'

const POLL_MS = 5000

export default {
  components: { DIcon },
  data () {
    return {
      config: { packages: [], min: 1, max: 2000, rate: TOKEN_PRICE_VND, paymentMode: 'sandbox' },
      balance: 0,
      tokens: 50,
      custom: false,
      customValue: null,
      creating: false,
      busy: false,
      order: null,
      now: Date.now(),
      tick: null,
      poll: null
    }
  },
  head () {
    return { title: this.t('Nạp token · DCOMM', 'Top up · DCOMM') }
  },
  computed: {
    rate () { return this.config.rate || TOKEN_PRICE_VND },
    min () { return this.config.min || 1 },
    max () { return this.config.max || 2000 },
    packages () {
      return (this.config.packages && this.config.packages.length)
        ? this.config.packages
        : [10, 20, 50, 100, 200].map(n => ({ tokens: n, amountVnd: n * this.rate, popular: n === 50 }))
    },
    customError () {
      const v = this.customValue
      if (v === null || v === '') { return this.t('Nhập số token muốn nạp.', 'Enter how many tokens.') }
      if (!Number.isInteger(Number(v))) { return this.t('Số token phải là số nguyên.', 'Must be a whole number.') }
      if (v < this.min) { return this.t(`Tối thiểu ${this.min} token.`, `Minimum ${this.min} tokens.`) }
      if (v > this.max) { return this.t(`Tối đa ${formatNum(this.max)} token.`, `Maximum ${formatNum(this.max)} tokens.`) }
      return ''
    },
    selectedTokens () {
      return this.custom ? (this.customError ? 0 : Number(this.customValue)) : this.tokens
    },
    amount () { return this.selectedTokens * this.rate },
    canPay () { return this.selectedTokens > 0 && !this.creating },
    remaining () {
      if (!this.order || !this.order.expiresAt) { return 0 }
      return Math.max(0, Math.floor((new Date(this.order.expiresAt).getTime() - this.now) / 1000))
    },
    countdown () {
      const s = this.remaining
      return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
    }
  },
  async mounted () {
    await this.loadSummary()
    const code = this.$route.query.code
    if (code && /^DC\d{8}[A-Z0-9]{4,6}$/.test(code)) {
      await this.loadOrder(code)
    }
  },
  beforeDestroy () {
    this.stopTimers()
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    formatNum,
    formatVnd,
    msg (err, fallback) {
      const m = err && err.data && err.data.message
      return Array.isArray(m) ? m[0] : (m || fallback)
    },
    async loadSummary () {
      try {
        const res = await this.$api.wallet.summary()
        this.config = res.data.config || this.config
        this.balance = res.data.balance
        this.$store.commit('setTokenBalance', res.data.balance)
      } catch (e) {
        this.$toast.error(this.t('Không tải được ví token', 'Could not load your wallet'), { timeout: 2000 })
      }
    },
    pick (n) {
      this.custom = false
      this.tokens = n
    },
    async createOrder () {
      if (!this.canPay) { return }
      this.creating = true
      try {
        const res = await this.$api.wallet.createTopup({ tokens: this.selectedTokens })
        this.setOrder(res.data.order)
        this.$router.replace({ query: { code: res.data.order.code } })
      } catch (err) {
        this.$toast.error(this.msg(err, this.t('Không tạo được đơn nạp', 'Could not create the order')), { timeout: 3000 })
      }
      this.creating = false
    },
    async loadOrder (code) {
      try {
        const res = await this.$api.wallet.getTopup(code)
        this.setOrder(res.data.order, res.data.balance)
      } catch (err) {
        this.$toast.error(this.msg(err, this.t('Không tìm thấy đơn nạp', 'Order not found')), { timeout: 2500 })
      }
    },
    setOrder (order, balance) {
      const wasPending = this.order && this.order.status === 'pending'
      this.order = order
      if (order.status === 'pending') {
        this.startTimers()
      } else {
        this.stopTimers()
      }
      if (order.status === 'success' && typeof balance === 'number') {
        this.balance = balance
        // Cập nhật viên số dư trên header ngay, không cần tải lại trang
        this.$store.commit('setTokenBalance', balance)
        if (wasPending) {
          this.$toast.success(this.t(`Đã cộng ${formatNum(order.tokens)} token vào ví!`, `${formatNum(order.tokens)} tokens added!`), { timeout: 3000 })
        }
      }
    },
    startTimers () {
      this.stopTimers()
      this.now = Date.now()
      this.tick = setInterval(() => {
        this.now = Date.now()
        if (this.remaining <= 0 && this.order && this.order.status === 'pending') { this.refresh() }
      }, 1000)
      this.poll = setInterval(this.refresh, POLL_MS)
    },
    stopTimers () {
      clearInterval(this.tick)
      clearInterval(this.poll)
      this.tick = null
      this.poll = null
    },
    async refresh () {
      if (!this.order || document.hidden) { return }
      try {
        const res = await this.$api.wallet.getTopup(this.order.code)
        if (res.data.order.status !== this.order.status) {
          this.setOrder(res.data.order, res.data.balance)
        }
      } catch (e) {
        // lỗi mạng tạm thời: thử lại ở lần sau
      }
    },
    async simulate () {
      this.busy = true
      try {
        const res = await this.$api.wallet.simulateTopup(this.order.code)
        this.setOrder(res.data.order, res.data.balance)
      } catch (err) {
        this.$toast.error(this.msg(err, this.t('Không giả lập được', 'Simulation failed')), { timeout: 2500 })
      }
      this.busy = false
    },
    async cancel () {
      this.busy = true
      try {
        const res = await this.$api.wallet.cancelTopup(this.order.code)
        this.setOrder(res.data.order)
      } catch (err) {
        this.$toast.error(this.msg(err, this.t('Không hủy được đơn', 'Could not cancel')), { timeout: 2500 })
      }
      this.busy = false
    },
    reset () {
      this.stopTimers()
      this.order = null
      this.$router.replace({ query: {} })
    },
    async copy (text) {
      try {
        await navigator.clipboard.writeText(text)
        this.$toast.success(this.t('Đã sao chép', 'Copied'), { timeout: 1200 })
      } catch (e) {
        this.$toast.error(this.t('Không sao chép được', 'Copy failed'), { timeout: 1500 })
      }
    }
  }
}
</script>

<style lang="scss">
.dtp {
  max-width: 760px;
  margin: 0 auto;
  color: var(--text);
}
.dtp__top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  h1 {
    margin: 0;
    font-size: 22px;
    font-weight: 700;
    color: var(--text);
  }
}
.dtp__card {
  padding: 20px;
}
.dtp-packs {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-top: 12px;
}
.dtp-pack {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 16px 6px 12px;
  border-radius: 12px;
  border: 2px solid var(--border);
  background: var(--card);
  color: var(--text);
  cursor: pointer;
  transition: border-color var(--ease), background-color var(--ease), transform var(--ease);
  &:hover {
    border-color: var(--primary);
  }
  &--on {
    border-color: var(--primary);
    background: var(--primary-soft);
  }
}
.dtp-pack__tag {
  position: absolute;
  top: -10px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 8px;
  border-radius: 10px;
  background: var(--token);
  color: #1c1e21;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}
.dtp-pack__tok {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 20px;
  font-weight: 700;
  .d-icon {
    color: var(--token);
  }
}
.dtp-pack__vnd {
  font-size: 13px;
  color: var(--text-2);
}
.dtp-custom {
  display: block;
  margin-top: 14px;
  padding: 12px;
  border-radius: 12px;
  border: 2px solid var(--border);
  font-size: 14px;
  font-weight: 600;
  &--on {
    border-color: var(--primary);
  }
}
.dtp-custom__field {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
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
      box-shadow: 0 0 0 2px var(--primary-soft);
    }
  }
  span {
    color: var(--text-2);
    font-weight: 500;
  }
}
.dtp-err {
  display: block;
  margin-top: 6px;
  color: var(--danger);
  font-weight: 500;
}
.dtp-methods {
  margin-top: 10px;
}
.dtp-method {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px;
  border-radius: 12px;
  border: 2px solid var(--border);
  background: var(--card);
  color: var(--text);
  text-align: left;
  &--on {
    border-color: var(--primary);
    background: var(--primary-soft);
  }
  b {
    display: block;
    font-size: 14px;
  }
  small {
    display: block;
    font-size: 12px;
    color: var(--text-2);
  }
}
.dtp-method__ic {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--input);
}
.dtp-method__check {
  margin-left: auto;
  color: var(--primary);
}
.dtp-total {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
}
.dtp-total__val {
  margin: 2px 0;
  font-size: 26px;
  font-weight: 700;
  color: var(--text);
}
.dtp-pay {
  height: 44px;
  min-width: 160px;
  font-size: 15px;
}
.dtp-sandbox,
.dtp-note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--token-soft);
  color: var(--text);
  font-size: 13px;
  .d-icon {
    color: var(--token);
    margin-top: 1px;
  }
}
.dtp-pay2 {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}
.dtp-qr {
  text-align: center;
  img {
    width: 100%;
    border-radius: 12px;
    background: #fff;
    padding: 8px;
  }
}
.dtp-qr__none {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 12px;
  border-radius: 12px;
  border: 2px dashed var(--border);
  color: var(--text-2);
  font-size: 13px;
  p {
    margin: 0;
  }
}
.dtp-timer {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 10px 0 0;
  font-size: 14px;
  color: var(--text-2);
  b {
    color: var(--text);
    font-size: 16px;
  }
  &--low b {
    color: var(--danger);
  }
}
.dtp-info dl {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr);
  gap: 8px 12px;
  margin: 12px 0 0;
  font-size: 14px;
  dt {
    color: var(--text-2);
  }
  dd {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    word-break: break-all;
  }
}
.dtp-strong {
  font-weight: 700;
}
.dtp-code {
  color: var(--primary);
  letter-spacing: 0.5px;
}
.dtp-copy {
  border: 0;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--input);
  color: var(--text-2);
  cursor: pointer;
  &:hover {
    color: var(--text);
    background: var(--card-hover);
  }
}
.dtp-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}
.dtp-done {
  text-align: center;
  padding: 16px 8px;
  h2 {
    margin: 10px 0 4px;
    font-size: 20px;
    font-weight: 700;
    color: var(--text);
  }
  .dtp-done__amt {
    font-size: 28px;
    font-weight: 700;
    color: var(--token);
    margin: 0;
  }
}
.dtp-done__ic {
  display: inline-flex;
  color: #22c55e;
  &--bad {
    color: var(--danger);
  }
}
@media (max-width: 767px) {
  .dtp-packs {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    row-gap: 16px;
  }
  .dtp-pay2 {
    grid-template-columns: minmax(0, 1fr);
  }
  .dtp-qr {
    max-width: 280px;
    margin: 0 auto;
  }
  .dtp-info dl {
    grid-template-columns: 120px minmax(0, 1fr);
  }
  .dtp-total {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
