<template>
  <div class="tfa">
    <div v-if="loading" class="h-16 rounded-lg bg-gray-700/40 animate-pulse" />

    <!-- Chưa bật -->
    <template v-else-if="!enabled && !setup && !codes">
      <p class="text-sm text-gray-300">
        Thêm một lớp bảo vệ: ngoài mật khẩu, bạn cần nhập mã 6 số từ ứng dụng xác thực trên điện thoại mỗi khi đăng nhập.
        Dù mật khẩu bị lộ, kẻ xấu vẫn không vào được tài khoản.
      </p>
      <button class="sec-btn-primary mt-4" :disabled="busy" @click="startSetup">
        <a-icon v-if="busy" type="loading" class="mr-2" />Bật xác thực 2 lớp
      </button>
    </template>

    <!-- Đang cài: quét QR + nhập mã -->
    <template v-else-if="setup">
      <ol class="text-sm text-gray-300 space-y-1 list-decimal pl-5 mb-4">
        <li>Cài <b>Google Authenticator</b>, <b>Microsoft Authenticator</b> hoặc <b>Authy</b> trên điện thoại.</li>
        <li>Chọn “Thêm tài khoản” và quét mã QR bên dưới.</li>
        <li>Nhập mã 6 số mà ứng dụng hiển thị để hoàn tất.</li>
      </ol>
      <div class="flex flex-col sm:flex-row gap-5 items-start">
        <img :src="setup.qrCodeDataUrl" alt="QR 2FA" class="w-44 h-44 rounded-lg bg-white p-2 keep-white">
        <div class="flex-1 min-w-0 w-full">
          <p class="text-xs text-gray-400">
            Không quét được? Nhập khóa này vào ứng dụng:
          </p>
          <p class="notranslate font-mono text-sm break-all select-all bg-gray-800 rounded-lg px-3 py-2 mt-1">
            {{ setup.secret }}
          </p>
          <label class="sec-label mt-4">Mã 6 số</label>
          <a-input
            v-model="code"
            class="sec-input tfa-code"
            placeholder="123456"
            inputmode="numeric"
            autocomplete="one-time-code"
            :max-length="6"
            @pressEnter="confirmEnable"
          />
          <div class="flex gap-2 mt-3">
            <button class="sec-btn-primary" :disabled="busy || code.length !== 6" @click="confirmEnable">
              <a-icon v-if="busy" type="loading" class="mr-2" />Xác nhận & bật
            </button>
            <button class="sec-btn-ghost" :disabled="busy" @click="cancelSetup">
              Hủy
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- Hiển thị mã khôi phục (chỉ 1 lần) -->
    <template v-else-if="codes">
      <div class="rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-4">
        <p class="font-semibold text-yellow-400 flex items-center gap-2">
          <a-icon type="warning" theme="filled" /> Lưu ngay các mã khôi phục
        </p>
        <p class="text-sm text-gray-300 mt-1">
          Mỗi mã dùng được <b>một lần</b> khi bạn mất điện thoại. Các mã này sẽ không hiển thị lại.
        </p>
        <ul class="grid grid-cols-2 gap-2 mt-3 notranslate">
          <li v-for="c in codes" :key="c" class="font-mono text-sm bg-gray-800 rounded-lg px-3 py-2 text-center select-all">
            {{ c }}
          </li>
        </ul>
        <div class="flex flex-wrap gap-2 mt-4">
          <button class="sec-btn-ghost" @click="copyCodes">
            <a-icon type="copy" class="mr-1" />Sao chép
          </button>
          <button class="sec-btn-ghost" @click="downloadCodes">
            <a-icon type="download" class="mr-1" />Tải về .txt
          </button>
          <button class="sec-btn-primary" @click="codes = null">
            Tôi đã lưu xong
          </button>
        </div>
      </div>
    </template>

    <!-- Đã bật -->
    <template v-else>
      <p class="text-sm flex items-center gap-2">
        <span class="sec-badge-green">Đang bật</span>
        <span class="text-gray-300">Còn <b>{{ left }}</b> mã khôi phục chưa dùng.</span>
      </p>
      <p v-if="left <= 2" class="text-xs text-yellow-400 mt-2">
        Sắp hết mã khôi phục — hãy tạo bộ mã mới.
      </p>
      <div class="flex flex-wrap gap-2 mt-4">
        <button class="sec-btn-ghost" @click="openConfirm('regen')">
          <a-icon type="sync" class="mr-1" />Tạo lại mã khôi phục
        </button>
        <button class="sec-btn-danger" @click="openConfirm('disable')">
          <a-icon type="close-circle" class="mr-1" />Tắt 2FA
        </button>
      </div>

      <form v-if="confirm" class="mt-4 rounded-xl border border-gray-700/60 p-4 flex flex-col gap-3" autocomplete="off" @submit.prevent="submitConfirm">
        <p class="text-sm text-gray-300">
          {{ confirm === 'disable' ? 'Để tắt 2FA, hãy xác nhận lại danh tính.' : 'Để tạo mã khôi phục mới (mã cũ sẽ bị hủy), hãy xác nhận lại danh tính.' }}
        </p>
        <div>
          <label class="sec-label">Mật khẩu hiện tại</label>
          <a-input-password v-model="password" class="sec-input" :max-length="64" />
        </div>
        <div>
          <label class="sec-label">Mã 6 số (hoặc mã khôi phục)</label>
          <a-input v-model="code" class="sec-input" placeholder="123456" inputmode="numeric" :max-length="11" />
        </div>
        <div class="flex gap-2">
          <button type="submit" :class="confirm === 'disable' ? 'sec-btn-danger' : 'sec-btn-primary'" :disabled="busy || !password || !code">
            <a-icon v-if="busy" type="loading" class="mr-2" />{{ confirm === 'disable' ? 'Tắt 2FA' : 'Tạo mã mới' }}
          </button>
          <button type="button" class="sec-btn-ghost" :disabled="busy" @click="closeConfirm">
            Hủy
          </button>
        </div>
      </form>
    </template>
  </div>
</template>

<script>
export default {
  data () {
    return {
      loading: true,
      busy: false,
      enabled: false,
      left: 0,
      setup: null, // { secret, qrCodeDataUrl }
      codes: null, // mã khôi phục vừa tạo (chỉ hiện 1 lần)
      code: '',
      password: '',
      confirm: '' // '' | 'disable' | 'regen'
    }
  },
  async mounted () {
    await this.refresh()
  },
  methods: {
    msg (err, fallback) {
      const m = err && err.data && err.data.message
      return Array.isArray(m) ? m[0] : (m || fallback)
    },
    async refresh () {
      this.loading = true
      try {
        const res = await this.$api.auth.twoFactorStatus()
        this.enabled = !!res.data.enabled
        this.left = res.data.recoveryCodesLeft || 0
        this.$emit('change', this.enabled)
      } catch (err) {
        this.$toast.error(this.msg(err, 'Không tải được trạng thái 2FA'), { timeout: 2000 })
      } finally {
        this.loading = false
      }
    },
    async startSetup () {
      this.busy = true
      try {
        const res = await this.$api.auth.twoFactorSetup()
        this.setup = res.data
        this.code = ''
      } catch (err) {
        this.$toast.error(this.msg(err, 'Không tạo được mã QR'), { timeout: 2500 })
      } finally {
        this.busy = false
      }
    },
    cancelSetup () {
      this.setup = null
      this.code = ''
    },
    async confirmEnable () {
      if (this.code.length !== 6 || this.busy) { return }
      this.busy = true
      try {
        const res = await this.$api.auth.twoFactorEnable(this.code)
        this.codes = res.data.recoveryCodes
        this.setup = null
        this.code = ''
        this.$toast.success('Đã bật xác thực 2 lớp', { timeout: 2000 })
        await this.refresh()
      } catch (err) {
        this.$toast.error(this.msg(err, 'Mã không đúng'), { timeout: 2500 })
      } finally {
        this.busy = false
      }
    },
    openConfirm (type) {
      this.confirm = type
      this.password = ''
      this.code = ''
    },
    closeConfirm () {
      this.confirm = ''
      this.password = ''
      this.code = ''
    },
    async submitConfirm () {
      if (!this.password || !this.code || this.busy) { return }
      this.busy = true
      const payload = { password: this.password, code: this.code.trim() }
      try {
        if (this.confirm === 'disable') {
          await this.$api.auth.twoFactorDisable(payload)
          this.$toast.success('Đã tắt xác thực 2 lớp', { timeout: 2000 })
        } else {
          const res = await this.$api.auth.twoFactorRecoveryCodes(payload)
          this.codes = res.data.recoveryCodes
        }
        this.closeConfirm()
        await this.refresh()
      } catch (err) {
        this.$toast.error(this.msg(err, 'Xác nhận không thành công'), { timeout: 2500 })
      } finally {
        this.busy = false
      }
    },
    async copyCodes () {
      try {
        await navigator.clipboard.writeText(this.codes.join('\n'))
        this.$toast.success('Đã sao chép', { timeout: 1200 })
      } catch (e) {
        this.$toast.error('Trình duyệt không cho sao chép, hãy dùng nút Tải về', { timeout: 2000 })
      }
    },
    downloadCodes () {
      const text = 'Mã khôi phục 2FA - DCOMM\nMỗi mã chỉ dùng được một lần.\n\n' + this.codes.join('\n') + '\n'
      const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'dcomm-ma-khoi-phuc-2fa.txt'
      a.click()
      URL.revokeObjectURL(url)
    }
  }
}
</script>

<style lang="scss">
.tfa .tfa-code.ant-input {
  @apply text-center text-xl tracking-[6px];
}
</style>
