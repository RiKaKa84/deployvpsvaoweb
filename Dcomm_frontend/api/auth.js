export default axios => ({
  forgotPassword ({ email, newPassword, otp }) {
    return axios.post('/auth/forgot-password', { email, newPassword, otp })
  },

  login (email, password) {
    return axios.post('/auth/signin', { email, password }).then(_ => _.data)
  },
  signup (data) {
    return axios.post('/auth/signup', { ...data })
  },
  sentMailOtp ({ email, type }) {
    return axios.post('/auth/send-mail-otp', { email, type })
  },
  verifyOtp (data) {
    return axios.post('/auth/verify-otp', { ...data })
  },
  role () {
    return axios.get('/role')
  },
  refreshToken (token) {
    return axios.get('/auth/refresh-token', token)
  },
  changePassword (currentPassword, newPassword) {
    return axios.post('/auth/change-password', { currentPassword, newPassword })
  },
  // ----- Xác thực 2 lớp (2FA) -----
  twoFactorLogin ({ twoFactorToken, code }) {
    return axios.post('/auth/2fa/login', { twoFactorToken, code }).then(_ => _.data)
  },
  twoFactorStatus () {
    return axios.get('/auth/2fa/status').then(_ => _.data)
  },
  twoFactorSetup () {
    return axios.post('/auth/2fa/setup').then(_ => _.data)
  },
  twoFactorEnable (code) {
    return axios.post('/auth/2fa/enable', { code }).then(_ => _.data)
  },
  twoFactorDisable ({ password, code }) {
    return axios.post('/auth/2fa/disable', { password, code }).then(_ => _.data)
  },
  twoFactorRecoveryCodes ({ password, code }) {
    return axios.post('/auth/2fa/recovery-codes', { password, code }).then(_ => _.data)
  }
})
