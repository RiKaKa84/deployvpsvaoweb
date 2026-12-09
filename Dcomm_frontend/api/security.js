export default axios => ({
  // Người dùng
  mySummary () {
    return axios.get('/security/me/summary').then(_ => _.data)
  },
  myEvents ({ page = 1, limit = 10 } = {}) {
    return axios.get(`/security/me/events?page=${page}&limit=${limit}`).then(_ => _.data)
  },
  logoutAll () {
    return axios.post('/auth/logout-all').then(_ => _.data)
  },
  // Admin
  adminEvents (params = {}) {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''))
    return axios.get(`/security/admin/events?${new URLSearchParams(clean).toString()}`).then(_ => _.data)
  },
  adminStats (hours = 24) {
    return axios.get(`/security/admin/stats?hours=${hours}`).then(_ => _.data)
  },
  adminSystem () {
    return axios.get('/security/admin/system').then(_ => _.data)
  },
  adminBanned () {
    return axios.get('/security/admin/banned').then(_ => _.data)
  },
  setRole ({ userId, role, enabled }) {
    return axios.put('/role/set-role', { userId, role, enabled }).then(_ => _.data)
  }
})
