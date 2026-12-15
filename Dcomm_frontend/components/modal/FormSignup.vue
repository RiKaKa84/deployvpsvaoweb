<template>
  <div class="flex w-full justify-center form-signup px-8">
    <a-form-model v-if="!isShowLayoutOtp" ref="ruleForm" :model="ruleForm" :rules="rules" class="w-full text-white max-w-[100%]">
      <a-form-model-item has-feedback label="First name" prop="firstName">
        <a-input v-model="ruleForm.firstName" placeholder="Write here..." />
      </a-form-model-item>
      <a-form-model-item has-feedback label="Last name" prop="lastName">
        <a-input v-model="ruleForm.lastName" placeholder="Write here..." />
      </a-form-model-item>
      <a-form-model-item has-feedback label="Email" prop="email">
        <a-input v-model="ruleForm.email" placeholder="@gmail.com" />
      </a-form-model-item>
      <a-form-model-item label="Gender" prop="gender">
        <a-select v-model="ruleForm.gender" default-value="MALE" placeholder="Please select your gender">
          <a-select-option value="MALE">
            Male
          </a-select-option>
          <a-select-option value="FEMALE">
            Female
          </a-select-option>
          <a-select-option value="OTHER">
            Other
          </a-select-option>
        </a-select>
      </a-form-model-item>
      <a-form-model-item class="flex justify-center flex-col mx-0 text-center">
        <a-spin :spinning="spinning" :delay="delayTime" size="default" class="h-full">
          <button class="mt-4 text-base px-6 py-[12px] w-full  text-white font-semibold rounded-md hover:bg-indigo-600 transition-all bg-indigo-500 shadow-lg shadow-indigo-500/50" @click="submitForm('ruleForm')">
            Next
          </button>
        </a-spin>
      </a-form-model-item>
    </a-form-model>

    <a-form-model v-if="isShowLayoutOtp" ref="ruleForm2" :model="ruleForm2" :rules="rules2" class="w-full text-white max-w-[100%]">
      <div class="text-sm mb-4" style="color:#838487">
        Mã gồm 6 chữ số đã được gửi tới <b class="text-white">{{ ruleForm.email }}</b>. Nếu chưa thấy, hãy kiểm tra cả mục <b>Spam</b>.
      </div>
      <a-form-model-item has-feedback label="Otp" prop="otp">
        <a-input v-model="ruleForm2.otp" :max-length="6" inputmode="numeric" autocomplete="one-time-code" placeholder="Nhập mã 6 chữ số..." />
      </a-form-model-item>
      <a-form-model-item has-feedback label="Password" prop="pass" class="login-pass">
        <a-input v-model="ruleForm2.pass" :type="typeInput" autocomplete="off" placeholder="Write here...">
          <a-icon v-if="isShowPassword" slot="suffix" class="text-white/25 cursor-pointer" type="eye-invisible" @click="hidenPassword" />
          <a-icon v-else slot="suffix" type="eye" class="text-white/25 cursor-pointer" @click="showPassword" />
        </a-input>
      </a-form-model-item>
      <a-form-model-item class="flex justify-center flex-col mx-0 text-center">
        <a-spin :spinning="spinningSignup" :delay="delayTime" size="default" class="h-full">
          <button class="mt-4 text-base px-6 py-[12px] w-full  text-white font-semibold rounded-md hover:bg-indigo-600 transition-all bg-indigo-500 shadow-lg shadow-indigo-500/50" @click="submitForm2('ruleForm2')">
            Sign up
          </button>
        </a-spin>
        <div class="flex justify-between items-center text-sm mt-4">
          <span class="cursor-pointer hover:text-white" style="color:#838487" @click="backToInfo">← Đổi email</span>
          <span v-if="countdown > 0" style="color:#838487">Gửi lại mã sau {{ countdown }}s</span>
          <span v-else class="cursor-pointer text-indigo-400 hover:text-indigo-300" @click="resendOtp">Gửi lại mã</span>
        </div>
      </a-form-model-item>
    </a-form-model>
  </div>
</template>
<script>
import { isValidPassword, isValidEmail, isValidNameVN } from '@/assets/validators'
export default {
  data () {
    // Mỗi validator chỉ gọi callback MỘT lần (bản cũ gọi 2 lần + trễ 500ms nên báo lỗi chập chờn)
    const checkEmail = (rule, value, callback) => {
      const v = (value || '').trim()
      if (!v) { return callback(new Error('Please input the email')) }
      if (!isValidEmail(v)) { return callback(new Error('Invalid Emails')) }
      callback()
    }
    const validatePass = (rule, value, callback) => {
      if (!value) { return callback(new Error('Please input the password')) }
      if (!isValidPassword(value)) { return callback(new Error('Invalid password')) }
      callback()
    }
    // Tên có dấu: chuẩn hóa NFC (bàn phím điện thoại/Mac có thể gõ dấu dạng tổ hợp)
    const checkName = (emptyMsg, invalidMsg) => (rule, value, callback) => {
      const v = (value || '').normalize('NFC').trim()
      if (!v) { return callback(new Error(emptyMsg)) }
      if (!isValidNameVN(v)) { return callback(new Error(invalidMsg)) }
      callback()
    }
    const checkFristname = checkName('Please input the first name', 'First name invalid.')
    const checkLastname = checkName('Please input the last name', 'Last name invalid.')
    const checkOtp = (rule, value, callback) => {
      const v = String(value || '').trim()
      if (!v) { return callback(new Error('Please input the Otp')) }
      if (!/^[A-Za-z0-9]{6}$/.test(v)) { return callback(new Error('Mã OTP gồm 6 ký tự')) }
      callback()
    }
    return {
      isShowLayoutOtp: false,
      isShowPassword: false,
      spinning: false,
      spinningSignup: false,
      countdown: 0,
      timer: null,
      delayTime: 200,
      typeInput: 'password',
      ruleForm: {
        // pass: '',
        email: '',
        firstName: '',
        lastName: '',
        gender: undefined
      },
      rules: {
        firstName: [{ validator: checkFristname, trigger: 'change' }],
        lastName: [{ validator: checkLastname, trigger: 'change' }],
        email: [{ validator: checkEmail, trigger: 'change' }],
        pass: [{ validator: validatePass, trigger: 'change' }],
        gender: [{ required: true, message: 'Please select activity gender', trigger: 'change' }]
      },
      ruleForm2: {
        pass: '',
        otp: ''
      },
      rules2: {
        otp: [{ validator: checkOtp, trigger: 'change' }],
        pass: [{ validator: validatePass, trigger: 'change' }]
      }
    }
  },
  beforeDestroy () {
    clearInterval(this.timer)
  },
  methods: {
    submitForm (formName) {
      this.$refs[formName].validate(async (valid) => {
        if (!valid) { return false }
        await this.requestOtp(true)
      })
    },
    // Gửi (hoặc gửi lại) mã OTP về email
    async requestOtp (firstTime) {
      try {
        this.spinning = true
        await this.$api.auth.sentMailOtp({ email: this.cleanEmail(), type: 'SIGNUP' })
        this.$toast.success('Mã OTP đã được gửi tới email của bạn.')
        this.isShowLayoutOtp = true
        this.startCountdown(60)
      } catch (err) {
        const m = err && err.data && err.data.message
        const message = Array.isArray(m) ? m[0] : (m || 'Không gửi được mã OTP. Vui lòng thử lại.')
        this.$toast.error(message, { timeout: 4000 })
        // Server báo phải đợi (429): vẫn cho nhập mã đã gửi trước đó
        if (!firstTime && err && err.data && err.data.retryAfter) {
          this.startCountdown(err.data.retryAfter)
        }
      } finally {
        this.spinning = false
      }
    },
    cleanEmail () {
      return String(this.ruleForm.email || '').trim().toLowerCase()
    },
    resendOtp () {
      if (this.countdown > 0) { return }
      this.requestOtp(false)
    },
    startCountdown (seconds) {
      clearInterval(this.timer)
      this.countdown = seconds
      this.timer = setInterval(() => {
        this.countdown -= 1
        if (this.countdown <= 0) { clearInterval(this.timer) }
      }, 1000)
    },
    backToInfo () {
      clearInterval(this.timer)
      this.countdown = 0
      this.ruleForm2.otp = ''
      this.isShowLayoutOtp = false
    },
    submitForm2 (formName) {
      this.$refs[formName].validate(async (valid) => {
        if (!valid) {
          this.$toast.error('Vui lòng nhập đủ mã OTP và mật khẩu hợp lệ.')
          return false
        }
        try {
          this.spinningSignup = true
          const signupParam = {
            firstName: this.ruleForm.firstName.normalize('NFC').trim(),
            lastName: this.ruleForm.lastName.normalize('NFC').trim(),
            email: this.cleanEmail(),
            password: this.ruleForm2.pass,
            gender: this.ruleForm.gender || 'MALE',
            // Server kiểm tra lại OTP khi tạo tài khoản
            otp: String(this.ruleForm2.otp || '').trim()
          }
          await this.$api.auth.signup(signupParam)
          this.$toast.success('Đăng ký thành công.')
          this.$router.push('/auth/login')
        } catch (err) {
          const message = err && err.data && err.data.message
            ? err.data.message
            : 'Đăng ký thất bại. Vui lòng thử lại.'
          this.$toast.error(Array.isArray(message) ? message.join(', ') : message, { timeout: 3000 })
        } finally {
          this.spinningSignup = false
        }
      })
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
  .form-signup{
    .ant-form-item-label > label{
      @apply text-white text-[16px];
      color: #838487 !important;
    }
    .ant-form-item-label >label::after{
      @apply content-none ;
    }
    .ant-input{
    @apply pb-[18px] pt-4  border-0 bg-[#1b1a38] h-12 text-white ;
  }
  .has-error .ant-input, .has-error .ant-input:hover{
    @apply bg-[#1b1a38] text-white
  }
    .login-pass{
      @apply mb-5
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

    .ant-select-selection--single{
      @apply bg-[#1b1a38] border-none text-white h-12 pt-2
    }
    .ant-form-item-required::before{
      content: '';
    }
    .ant-select-arrow{
      @apply text-white
    }
    .ant-form-item{
      @apply mb-5
    }
  }
  </style>
