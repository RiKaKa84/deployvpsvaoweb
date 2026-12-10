<template>
  <div class="flex w-full justify-center form-login px-8">
    <!-- Bước 2: nhập mã xác thực 2 lớp -->
    <form v-if="step === 'code'" class="w-full text-white max-w-[100%]" @submit.prevent="submitCode">
      <p class="text-[18px] font-semibold mb-1">
        Xác thực 2 lớp
      </p>
      <p class="text-[#838487] mb-4">
        Mở ứng dụng xác thực (Google Authenticator, Microsoft Authenticator, Authy…) và nhập mã 6 số của DCOMM.
        Mất điện thoại? Nhập một mã khôi phục dạng <span class="notranslate">xxxxx-xxxxx</span>.
      </p>
      <a-input
        ref="codeInput"
        v-model="code"
        class="tfa-input"
        placeholder="123456"
        inputmode="numeric"
        autocomplete="one-time-code"
        :maxLength="11"
        @pressEnter="submitCode"
      />
      <a-spin :spinning="spinning" :delay="delayTime" size="default" class="h-full">
        <button type="submit" class="mt-4 text-base px-6 py-[12px] w-full text-white font-semibold rounded-md hover:bg-indigo-600 transition-all bg-indigo-500 shadow-lg shadow-indigo-500/50">
          Xác nhận
        </button>
      </a-spin>
      <p class="mt-3 text-center text-[#838487] cursor-pointer hover:text-blue-500 transition-all" @click="backToPassword">
        ← Quay lại đăng nhập
      </p>
    </form>
    <a-form-model v-else ref="ruleForm" :model="ruleForm" :rules="rules" class="w-full text-white max-w-[100%]">
      <a-form-model-item has-feedback label="Email" prop="email">
        <a-input v-model="ruleForm.email" placeholder="Type your email" />
      </a-form-model-item>
      <a-form-model-item has-feedback label="Password" prop="pass" class="login-pass relative">
        <a-input v-model="ruleForm.pass" placeholder="Type your password" :type="typeInput" autocomplete="off">
          <a-icon v-if="isShowPassword" slot="suffix" class="text-white/25 cursor-pointer" type="eye-invisible" @click="hidenPassword" />
          <a-icon v-else slot="suffix" type="eye" class="text-white/25 cursor-pointer" @click="showPassword" />
        </a-input>
      </a-form-model-item>
      <a-form-model-item class="flex justify-center flex-col mx-0 text-center">
        <div class="flex justify-end">
          <nuxt-link to="/auth/forgot" tag="p" class="mt-1 text-white cursor-pointer hover:text-blue-600 transition-all">
            Forgot password?
          </nuxt-link>
        </div>
        <p v-if="lockSeconds > 0" class="mt-3 mb-0 text-sm text-red-400 text-left">
          Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau <b class="notranslate">{{ lockText }}</b>.
        </p>
        <p v-else-if="attemptsLeft !== null" class="mt-3 mb-0 text-sm text-yellow-400 text-left">
          Còn {{ attemptsLeft }} lần thử trước khi bị tạm khóa.
        </p>
        <a-spin :spinning="spinning" :delay="delayTime" size="default" class="h-full">
          <button
            class="mt-3 text-base px-6 py-[12px] w-full  text-white font-semibold rounded-md hover:bg-indigo-600 transition-all bg-indigo-500 shadow-lg shadow-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="lockSeconds > 0"
            @click.prevent="submitForm('ruleForm')"
          >
            {{ lockSeconds > 0 ? `Thử lại sau ${lockText}` : 'Log in' }}
          </button>
        </a-spin>
      </a-form-model-item>
    </a-form-model>
  </div>
</template>
<script>
import { isValidEmail } from '@/assets/validators'
export default {
  data () {
    // Email: kiểm tra đồng bộ (trước đây trễ 1 giây và có thể không bao giờ trả kết quả)
    const checkEmail = (rule, value, callback) => {
      if (!value || !value.trim()) {
        return callback(new Error('Please input the email'))
      }
      if (!isValidEmail(value.trim())) {
        return callback(new Error('Invalid Emails'))
      }
      callback()
    }
    // Đăng nhập chỉ cần có mật khẩu — KHÔNG ép đúng "độ mạnh" ở đây, nếu không tài khoản
    // có mật khẩu cũ (tạo trước khi có quy tắc mới) sẽ bị chặn ngay ở trình duyệt.
    const validatePass = (rule, value, callback) => {
      if (!value) {
        return callback(new Error('Please input the password'))
      }
      callback()
    }
    return {
      step: 'password',
      lockSeconds: 0,
      lockTimer: null,
      attemptsLeft: null,
      twoFactorToken: '',
      code: '',
      spinning: false,
      delayTime: 200,
      isShowPassword: false,
      typeInput: 'password',
      ruleForm: {
        pass: '',
        email: ''
      },
      rules: {
        email: [{ validator: checkEmail, trigger: 'change' }],
        pass: [{ validator: validatePass, trigger: 'change' }]
      }
    }
  },
  computed: {
    lockText () {
      const m = Math.floor(this.lockSeconds / 60)
      const sec = String(this.lockSeconds % 60).padStart(2, '0')
      return `${m}:${sec}`
    }
  },
  mounted () {
    // Giữ trạng thái khóa khi tải lại trang
    try {
      const until = Number(localStorage.getItem('dcomm_login_lock_until') || 0)
      if (until > Date.now()) { this.startLock(Math.ceil((until - Date.now()) / 1000)) }
    } catch (e) {}
  },
  beforeDestroy () {
    clearInterval(this.lockTimer)
  },
  methods: {
    startLock (seconds) {
      clearInterval(this.lockTimer)
      this.lockSeconds = seconds
      this.attemptsLeft = null
      try { localStorage.setItem('dcomm_login_lock_until', String(Date.now() + seconds * 1000)) } catch (e) {}
      this.lockTimer = setInterval(() => {
        this.lockSeconds -= 1
        if (this.lockSeconds <= 0) {
          this.lockSeconds = 0
          clearInterval(this.lockTimer)
          try { localStorage.removeItem('dcomm_login_lock_until') } catch (e) {}
        }
      }, 1000)
    },
    submitForm (formName) {
      if (this.spinning || this.lockSeconds > 0) { return }
      this.$refs[formName].validate(async (valid) => {
        try {
          if (valid) {
            this.spinning = true
            const dataLogin = await this.$api.auth.login(this.ruleForm.email.trim(), this.ruleForm.pass)
            if (dataLogin.data && dataLogin.data.requiresTwoFactor) {
              // Mật khẩu đúng nhưng tài khoản bật 2FA → chuyển sang bước nhập mã
              this.twoFactorToken = dataLogin.data.twoFactorToken
              this.code = ''
              this.step = 'code'
              this.spinning = false
              this.$nextTick(() => this.$refs.codeInput && this.$refs.codeInput.focus())
              return
            }
            this.finishLogin(dataLogin)
            this.spinning = false
          } else {
            return false
          }
        } catch (err) {
          this.spinning = false
          const d = (err && err.data) || {}
          const m = d.message
          if (err && err.status === 429 && d.retryAfterSeconds) {
            this.startLock(Number(d.retryAfterSeconds))
          } else if (typeof d.attemptsLeft === 'number') {
            this.attemptsLeft = d.attemptsLeft
          }
          this.$toast.error(Array.isArray(m) ? m[0] : (m || 'Không đăng nhập được, vui lòng thử lại'), { timeout: 3000 })
        }
      })
    },
    finishLogin (dataLogin) {
      this.attemptsLeft = null
      try { localStorage.removeItem('dcomm_login_lock_until') } catch (e) {}
      window.localStorage.setItem('access_token', dataLogin.data.access_token)
      window.localStorage.setItem('refresh_token', dataLogin.data.refresh_token)
      window.localStorage.setItem('isAdmin', dataLogin.data.isAdmin)
      this.$toast.success('Login successfully', {
        timeout: 1500
      })
      setTimeout(() => {
        this.$router.push({ path: '/' })
      }, 1200)
    },
    async submitCode () {
      const code = this.code.trim()
      if (!code) {
        this.$toast.error('Vui lòng nhập mã xác thực', { timeout: 1500 })
        return
      }
      try {
        this.spinning = true
        const data = await this.$api.auth.twoFactorLogin({ twoFactorToken: this.twoFactorToken, code })
        this.finishLogin(data)
        this.spinning = false
      } catch (err) {
        this.spinning = false
        const msg = err && err.data && err.data.message
        if (err && (err.status === 401 || (err.data && err.data.statusCode === 401))) {
          // Thẻ thử thách hết hạn → đăng nhập lại từ đầu
          this.backToPassword()
        }
        this.$toast.error(Array.isArray(msg) ? msg[0] : (msg || 'Mã xác thực không đúng'), { timeout: 2000 })
      }
    },
    backToPassword () {
      this.step = 'password'
      this.twoFactorToken = ''
      this.code = ''
    },
    resetForm (formName) {
      this.$refs[formName].resetFields()
    },
    showPassword () {
      this.isShowPassword = true
      this.typeInput = 'text'
    },
    hidenPassword () {
      this.isShowPassword = false
      this.typeInput = 'password'
    }
  }
}
</script>

<style lang="scss">

.form-login{
  .ant-form-item-label > label{
    @apply  text-[16px];
    color: #838487 !important;
  }
  .ant-form-item-label >label::after{
    @apply content-none
  }
  .ant-input{
    @apply pb-[18px] pt-4  border-0 bg-[#1b1a38] h-12 text-white
  }
  .has-error .ant-input, .has-error .ant-input:hover{
    @apply bg-[#1b1a38] text-white
  }
  .tfa-input.ant-input, .tfa-input .ant-input{
    @apply text-center text-[22px] tracking-[6px];
  }
  .login-pass{
    @apply mb-0
  }
  .ant-spin-container::after{
      @apply bg-transparent ;
    }
    .ant-spin-nested-loading > div > .ant-spin .ant-spin-dot{
        @apply mt-[0.5px]
    }
    .ant-spin-dot-item{
      @apply bg-white
    }
}
</style>
