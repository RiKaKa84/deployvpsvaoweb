<template>
  <form class="flex flex-col gap-4" autocomplete="off" @submit.prevent="submit">
    <div>
      <label class="sec-label">Mật khẩu hiện tại</label>
      <a-input-password v-model="current" class="sec-input" placeholder="Nhập mật khẩu đang dùng" :max-length="64" />
    </div>
    <div>
      <label class="sec-label">Mật khẩu mới</label>
      <a-input-password v-model="next" class="sec-input" placeholder="8-64 ký tự, có chữ, số và ký tự đặc biệt" :max-length="64" />
      <PasswordStrength :password="next" class="mt-2" />
    </div>
    <div>
      <label class="sec-label">Nhập lại mật khẩu mới</label>
      <a-input-password v-model="confirm" class="sec-input" placeholder="Nhập lại mật khẩu mới" :max-length="64" />
      <p v-if="confirm && confirm !== next" class="text-red-400 text-xs mt-1">
        Mật khẩu nhập lại không khớp
      </p>
    </div>
    <ul class="text-xs text-gray-400 space-y-1">
      <li :class="rule.len ? 'text-green-400' : ''">
        {{ rule.len ? '✓' : '•' }} Từ 8 đến 64 ký tự
      </li>
      <li :class="rule.mix ? 'text-green-400' : ''">
        {{ rule.mix ? '✓' : '•' }} Có cả chữ cái và chữ số
      </li>
      <li :class="rule.special ? 'text-green-400' : ''">
        {{ rule.special ? '✓' : '•' }} Có ký tự đặc biệt @$!%*#?&
      </li>
      <li :class="rule.diff ? 'text-green-400' : ''">
        {{ rule.diff ? '✓' : '•' }} Khác mật khẩu hiện tại
      </li>
    </ul>
    <div class="flex items-center gap-3">
      <button type="submit" class="sec-btn-primary" :disabled="!canSubmit || loading">
        <a-icon v-if="loading" type="loading" class="mr-2" />Đổi mật khẩu
      </button>
      <span class="text-xs text-gray-400">Sau khi đổi, mọi thiết bị sẽ bị đăng xuất.</span>
    </div>
  </form>
</template>

<script>
import { isValidPassword } from '@/assets/validators'
import PasswordStrength from '@/components/user-setting/PasswordStrength.vue'

export default {
  components: { PasswordStrength },
  data () {
    return { current: '', next: '', confirm: '', loading: false }
  },
  computed: {
    rule () {
      return {
        len: this.next.length >= 8 && this.next.length <= 64,
        mix: /[A-Za-z]/.test(this.next) && /\d/.test(this.next),
        special: /[@$!%*#?&]/.test(this.next),
        diff: !!this.next && this.next !== this.current
      }
    },
    canSubmit () {
      return this.current && isValidPassword(this.next) && this.next === this.confirm && this.rule.diff
    }
  },
  methods: {
    async submit () {
      if (!this.canSubmit) { return }
      this.loading = true
      try {
        await this.$api.auth.changePassword(this.current, this.next)
        this.$toast.success('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.', { timeout: 2000 })
        setTimeout(() => {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          localStorage.removeItem('isAdmin')
          this.$router.push('/auth/login')
        }, 800)
      } catch (err) {
        const msg = err && err.data && err.data.message
        this.$toast.error(Array.isArray(msg) ? msg[0] : (msg || 'Không đổi được mật khẩu'), { timeout: 2500 })
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
