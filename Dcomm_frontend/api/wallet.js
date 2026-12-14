// Ví token: nạp (VietQR), tặng token, lịch sử — mọi số liệu do server tính
export default axios => ({
  summary () {
    return axios.get('/wallet/summary').then(_ => _.data)
  },
  history ({ type = 'ALL', page = 1, limit = 10 } = {}) {
    return axios.get(`/wallet/history?type=${type}&page=${page}&limit=${limit}`).then(_ => _.data)
  },
  topReceivers () {
    return axios.get('/wallet/top-receivers').then(_ => _.data)
  },
  postDonors (postId) {
    return axios.get(`/wallet/post/${postId}/donors`).then(_ => _.data)
  },
  createTopup ({ tokens, method = 'VIETQR' }) {
    return axios.post('/wallet/topup', { tokens, method }).then(_ => _.data)
  },
  getTopup (code) {
    return axios.get(`/wallet/topup/${encodeURIComponent(code)}`).then(_ => _.data)
  },
  cancelTopup (code) {
    return axios.post(`/wallet/topup/${encodeURIComponent(code)}/cancel`).then(_ => _.data)
  },
  simulateTopup (code) {
    return axios.post(`/wallet/topup/${encodeURIComponent(code)}/simulate`).then(_ => _.data)
  },
  donate ({ postId, amount, message, idempotencyKey }) {
    return axios.post('/wallet/donate', { postId, amount, message, idempotencyKey }).then(_ => _.data)
  },
  // Quản trị
  adminTopups ({ status = 'ALL', keyword = '', page = 1, limit = 20 } = {}) {
    const q = new URLSearchParams({ status, page, limit })
    if (keyword) { q.set('keyword', keyword) }
    return axios.get(`/wallet/admin/topups?${q.toString()}`).then(_ => _.data)
  },
  adminApprove (code, note) {
    return axios.post(`/wallet/admin/topups/${encodeURIComponent(code)}/approve`, { note }).then(_ => _.data)
  },
  adminReject (code, note) {
    return axios.post(`/wallet/admin/topups/${encodeURIComponent(code)}/reject`, { note }).then(_ => _.data)
  }
})
