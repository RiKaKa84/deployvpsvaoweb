<template>
  <div class="security-page w-full text-white flex flex-col gap-6">
    <!-- Tiêu đề + điểm an toàn -->
    <section class="sec-card flex flex-col md:flex-row md:items-center gap-6">
      <div class="relative w-28 h-28 shrink-0">
        <svg viewBox="0 0 36 36" class="w-28 h-28 -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#2d3446" stroke-width="3" />
          <circle
            cx="18"
            cy="18"
            r="15.9"
            fill="none"
            :stroke="scoreColor"
            stroke-width="3"
            stroke-linecap="round"
            :stroke-dasharray="`${score} 100`"
            class="transition-all duration-700"
          />
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center">
          <span class="text-2xl font-bold">{{ score }}</span>
          <span class="text-[11px] text-gray-400">/100</span>
        </div>
      </div>
      <div class="flex-1">
        <h1 class="text-xl font-semibold flex items-center gap-2">
          <a-icon type="safety-certificate" :style="{ color: scoreColor }" /> Bảo mật tài khoản
        </h1>
        <p class="text-gray-400 text-sm mt-1">
          {{ scoreText }}
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
          <div v-for="c in checks" :key="c.text" class="flex items-center gap-2 text-sm">
            <a-icon :type="c.ok ? 'check-circle' : 'exclamation-circle'" :style="{ color: c.ok ? '#22c55e' : '#f59e0b' }" theme="filled" />
            <span :class="c.ok ? 'text-gray-200' : 'text-yellow-400'">{{ c.text }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 3 chỉ số nhanh -->
    <section class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="sec-card sec-stat">
        <div class="sec-stat-icon bg-indigo-500/20 text-indigo-400">
          <a-icon type="history" />
        </div>
        <div>
          <p class="sec-stat-label">
            Lần đăng nhập trước
          </p>
          <template v-if="summary.previousLogin">
            <p class="sec-stat-value">
              {{ timeAgo(summary.previousLogin.createdAt) }}
            </p>
            <p class="sec-stat-sub">
              {{ ua(summary.previousLogin.userAgent).text }} · {{ summary.previousLogin.ip || '—' }}
            </p>
          </template>
          <p v-else class="sec-stat-value text-gray-400">
            Chưa có dữ liệu
          </p>
        </div>
      </div>
      <div class="sec-card sec-stat">
        <div class="sec-stat-icon" :class="summary.failedAttempts7d ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'">
          <a-icon type="warning" />
        </div>
        <div>
          <p class="sec-stat-label">
            Lần thử sai trong 7 ngày
          </p>
          <p class="sec-stat-value" :class="summary.failedAttempts7d ? 'text-red-400' : ''">
            {{ summary.failedAttempts7d || 0 }}
          </p>
          <p class="sec-stat-sub">
            {{ summary.failedAttempts7d ? 'Hãy kiểm tra hoạt động bên dưới' : 'Không có gì bất thường' }}
          </p>
        </div>
      </div>
      <div class="sec-card sec-stat">
        <div class="sec-stat-icon bg-yellow-500/20 text-yellow-400">
          <a-icon type="key" />
        </div>
        <div>
          <p class="sec-stat-label">
            Đổi mật khẩu lần cuối
          </p>
          <p class="sec-stat-value">
            {{ summary.passwordChangedAt ? timeAgo(summary.passwordChangedAt) : 'Chưa từng đổi' }}
          </p>
          <p class="sec-stat-sub">
            Nên đổi định kỳ 90 ngày/lần
          </p>
        </div>
      </div>
    </section>

    <div class="grid grid-cols-1 xl:grid-cols-5 gap-6">
      <!-- Đổi mật khẩu -->
      <section class="sec-card xl:col-span-2">
        <h2 class="sec-title">
          <a-icon type="lock" /> Đổi mật khẩu
        </h2>
        <SecurityChangePassword />
      </section>

      <!-- Thiết bị -->
      <section class="sec-card xl:col-span-3">
        <div class="flex items-center justify-between mb-3">
          <h2 class="sec-title mb-0">
            <a-icon type="laptop" /> Thiết bị đã đăng nhập (30 ngày)
          </h2>
          <button class="sec-btn-danger" :disabled="revoking" @click="confirmLogoutAll">
            <a-icon :type="revoking ? 'loading' : 'logout'" class="mr-1" />Đăng xuất mọi thiết bị
          </button>
        </div>
        <div v-if="loading" class="space-y-3">
          <div v-for="i in 3" :key="i" class="h-14 rounded-lg bg-gray-700/40 animate-pulse" />
        </div>
        <div v-else-if="!summary.devices || !summary.devices.length" class="sec-empty">
          Chưa có dữ liệu thiết bị. Lịch sử bắt đầu được ghi từ lần đăng nhập sau khi cập nhật bảo mật.
        </div>
        <ul v-else class="divide-y divide-gray-700/60">
          <li v-for="(d, i) in summary.devices" :key="i" class="flex items-center gap-3 py-3">
            <div class="w-10 h-10 rounded-full bg-gray-700/60 flex items-center justify-center text-lg">
              <a-icon :type="ua(d.userAgent).mobile ? 'mobile' : 'desktop'" />
            </div>
            <div class="flex-1 min-w-0">
              <p class="font-medium truncate">
                {{ ua(d.userAgent).text }}
                <span v-if="i === 0 && !d.revoked" class="sec-badge-green ml-2">Gần nhất</span>
                <span v-if="d.revoked" class="sec-badge-gray ml-2">Đã đăng xuất</span>
              </p>
              <p class="text-xs text-gray-400 truncate">
                IP {{ d.ip || '—' }}<span v-if="d.country"> · {{ country(d.country) }}</span> · {{ d.count }} lần · {{ timeAgo(d.lastSeen) }}
              </p>
            </div>
          </li>
        </ul>
      </section>
    </div>

    <!-- Xác thực 2 lớp -->
    <section class="sec-card">
      <h2 class="sec-title">
        <a-icon type="mobile" /> Xác thực 2 lớp (2FA)
      </h2>
      <SecurityTwoFactor @change="v => twoFactorOn = v" />
    </section>

    <!-- Hoạt động bảo mật -->
    <section class="sec-card">
      <h2 class="sec-title">
        <a-icon type="profile" /> Hoạt động bảo mật gần đây
      </h2>
      <div v-if="loading" class="space-y-3">
        <div v-for="i in 4" :key="i" class="h-10 rounded-lg bg-gray-700/40 animate-pulse" />
      </div>
      <div v-else-if="!events.length" class="sec-empty">
        Chưa có hoạt động nào được ghi nhận.
      </div>
      <ol v-else class="relative border-l border-gray-700 ml-3">
        <li v-for="e in events" :key="e._id" class="mb-5 ml-6">
          <span class="absolute -left-[9px] w-[18px] h-[18px] rounded-full border-2 border-[#1c212e]" :style="{ background: toneColor(e.event) }" />
          <div class="flex flex-wrap items-baseline gap-x-2">
            <span class="font-medium">{{ label(e.event) }}</span>
            <span class="text-xs text-gray-500">{{ formatTime(e.createdAt) }}</span>
          </div>
          <p class="text-xs text-gray-400 mt-0.5">
            {{ ua(e.userAgent).text }} · IP {{ e.ip || '—' }}<span v-if="e.country"> · {{ country(e.country) }}</span>
          </p>
        </li>
      </ol>
      <div v-if="events.length < eventTotal" class="flex justify-center">
        <button class="sec-btn-ghost" :disabled="loadingMore" @click="loadMore">
          <a-icon v-if="loadingMore" type="loading" class="mr-1" />Xem thêm
        </button>
      </div>
    </section>

    <!-- Mẹo -->
    <section class="sec-card bg-gradient-to-r from-indigo-900/40 to-transparent">
      <h2 class="sec-title">
        <a-icon type="bulb" /> Giữ tài khoản an toàn
      </h2>
      <ul class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm text-gray-300">
        <li>• DCOMM không bao giờ hỏi mật khẩu hay mã OTP qua tin nhắn.</li>
        <li>• Chỉ đăng nhập tại đúng tên miền có ổ khóa HTTPS.</li>
        <li>• Thấy thiết bị lạ? Bấm "Đăng xuất mọi thiết bị" rồi đổi mật khẩu.</li>
        <li>• Không dùng lại mật khẩu của tài khoản khác.</li>
      </ul>
    </section>
  </div>
</template>

<script>
import SecurityChangePassword from '@/components/user-setting/SecurityChangePassword.vue'
import SecurityTwoFactor from '@/components/user-setting/SecurityTwoFactor.vue'
import { eventLabel, eventTone, TONE_COLOR, parseUA, countryName, formatTime, timeAgo } from '@/assets/security-format'

export default {
  components: { SecurityChangePassword, SecurityTwoFactor },
  data () {
    return {
      loading: true,
      loadingMore: false,
      revoking: false,
      summary: {},
      twoFactorOn: false,
      events: [],
      eventTotal: 0,
      page: 1
    }
  },
  head () {
    return { title: 'Bảo mật tài khoản · DCOMM' }
  },
  computed: {
    checks () {
      const pwdDays = this.summary.passwordChangedAt ? (Date.now() - new Date(this.summary.passwordChangedAt)) / 864e5 : null
      const devices = (this.summary.devices || []).filter(d => !d.revoked).length
      return [
        { ok: true, text: 'Mật khẩu đạt chuẩn bảo mật' },
        { ok: this.twoFactorOn, text: this.twoFactorOn ? 'Đã bật xác thực 2 lớp' : 'Chưa bật xác thực 2 lớp' },
        { ok: pwdDays !== null && pwdDays <= 90, text: pwdDays === null ? 'Chưa đổi mật khẩu lần nào' : 'Mật khẩu đổi trong 90 ngày' },
        { ok: !this.summary.failedAttempts7d, text: this.summary.failedAttempts7d ? `${this.summary.failedAttempts7d} lần thử sai gần đây` : 'Không có lần thử sai' },
        { ok: devices <= 3, text: devices <= 3 ? 'Số thiết bị hợp lý' : `${devices} thiết bị đang đăng nhập` }
      ]
    },
    score () {
      return Math.round((this.checks.filter(c => c.ok).length / this.checks.length) * 100)
    },
    scoreColor () {
      return this.score >= 75 ? '#22c55e' : this.score >= 50 ? '#f59e0b' : '#ef4444'
    },
    scoreText () {
      if (this.loading) { return 'Đang kiểm tra tài khoản...' }
      return this.score >= 75
        ? 'Tài khoản của bạn đang được bảo vệ tốt.'
        : 'Có vài điểm cần cải thiện để tài khoản an toàn hơn.'
    }
  },
  async mounted () {
    try { localStorage.setItem('dcomm_security_seen', '1') } catch (e) {}
    await this.load()
  },
  methods: {
    label: eventLabel,
    country: countryName,
    formatTime,
    timeAgo,
    ua: parseUA,
    toneColor (e) {
      return TONE_COLOR[eventTone(e)]
    },
    async load () {
      this.loading = true
      try {
        const [summary, ev] = await Promise.all([
          this.$api.security.mySummary(),
          this.$api.security.myEvents({ page: 1, limit: 10 })
        ])
        this.summary = summary || {}
        this.events = ev.items || []
        this.eventTotal = ev.total || 0
        this.page = 1
      } catch (e) {
        this.$toast.error('Không tải được thông tin bảo mật', { timeout: 2000 })
      } finally {
        this.loading = false
      }
    },
    async loadMore () {
      this.loadingMore = true
      try {
        const ev = await this.$api.security.myEvents({ page: this.page + 1, limit: 10 })
        this.events = this.events.concat(ev.items || [])
        this.page++
      } finally {
        this.loadingMore = false
      }
    },
    confirmLogoutAll () {
      this.$confirm({
        title: 'Đăng xuất khỏi mọi thiết bị?',
        content: 'Mọi phiên đăng nhập, kể cả thiết bị này, sẽ hết hiệu lực. Bạn cần đăng nhập lại.',
        okText: 'Đăng xuất tất cả',
        okType: 'danger',
        cancelText: 'Hủy',
        onOk: () => this.logoutAll()
      })
    },
    async logoutAll () {
      this.revoking = true
      try {
        await this.$api.security.logoutAll()
        this.$toast.success('Đã đăng xuất khỏi mọi thiết bị', { timeout: 1500 })
        setTimeout(() => {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          localStorage.removeItem('isAdmin')
          this.$router.push('/auth/login')
        }, 700)
      } catch (e) {
        this.$toast.error('Không thực hiện được, thử lại sau', { timeout: 2000 })
      } finally {
        this.revoking = false
      }
    }
  }
}
</script>

<style lang="scss">
.security-page {
  .sec-card { @apply bg-gray_850 border border-gray-700/60 rounded-2xl p-5; }
  .sec-title { @apply text-base font-semibold mb-4 flex items-center gap-2 text-white; }
  .sec-stat { @apply flex items-start gap-4; }
  .sec-stat-icon { @apply w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0; }
  .sec-stat-label { @apply text-xs text-gray-400 uppercase tracking-wide; }
  .sec-stat-value { @apply text-lg font-semibold mt-0.5; }
  .sec-stat-sub { @apply text-xs text-gray-500 mt-0.5; }
  .sec-empty { @apply text-sm text-gray-400 bg-gray-800/40 rounded-lg p-4 text-center; }
  .sec-label { @apply block text-sm text-gray-300 mb-1; }
  .sec-badge-green { @apply text-[11px] px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 font-normal; }
  .sec-badge-gray { @apply text-[11px] px-2 py-0.5 rounded-full bg-gray-600/40 text-gray-300 font-normal; }
  .sec-btn-primary { @apply inline-flex items-center px-4 h-10 rounded-lg bg-primary text-white font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed; }
  .sec-btn-danger { @apply inline-flex items-center px-3 h-9 rounded-lg border border-red-500/50 text-red-400 text-sm hover:bg-red-500/10 disabled:opacity-50; }
  .sec-btn-ghost { @apply inline-flex items-center px-4 h-9 rounded-lg border border-gray-600 text-gray-200 text-sm hover:bg-gray-700; }
  .sec-input, .sec-input input { @apply bg-gray-800 border-gray-600 text-white; }
  .ant-input-password-icon, .ant-input-suffix .anticon { @apply text-gray-400; }
}
</style>
