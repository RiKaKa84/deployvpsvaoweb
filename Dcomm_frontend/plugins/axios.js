import axios from 'axios'

// Gắn access token, tự làm mới token khi hết hạn (401) và gửi lại request.
// Nếu refresh token cũng hết hiệu lực (đổi mật khẩu, đăng xuất mọi thiết bị, bị khóa)
// → xóa phiên và chuyển về trang đăng nhập (tránh vòng lặp refresh vô hạn).
export default function (context, inject) {
  let refreshing = null

  const clearSession = () => {
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('access_token')
    localStorage.removeItem('isAdmin')
    if (!window.location.pathname.startsWith('/auth')) {
      context.redirect('/auth/login')
    }
  }

  context.$axios.onRequest((config) => {
    const accessToken = localStorage.getItem('access_token')
    if (accessToken) {
      config.headers.common.Authorization = `Bearer ${accessToken}`
    }
  })

  context.$axios.onError(async (error) => {
    const res = error.response
    const config = error.config || {}
    if (!res) {
      return Promise.reject(res || { data: { message: 'Không kết nối được máy chủ' } })
    }
    if (res.status === 401 && !config.__retried && !(config.url || '').includes('/auth/refresh-token')) {
      const refreshToken = localStorage.getItem('refresh_token')
      if (!refreshToken) {
        clearSession()
        return Promise.reject(res)
      }
      try {
        refreshing = refreshing || context.$axios.post('/auth/refresh-token', { refreshToken })
        const dataToken = await refreshing
        localStorage.setItem('refresh_token', dataToken.data.data.refresh_token)
        localStorage.setItem('access_token', dataToken.data.data.access_token)
        config.__retried = true
        config.headers = { ...(config.headers || {}), Authorization: `Bearer ${dataToken.data.data.access_token}` }
        return context.$axios.request(config)
      } catch (e) {
        clearSession()
        return Promise.reject(res)
      } finally {
        refreshing = null
      }
    }
    if (res.status === 403 && res.data && /khóa/i.test(res.data.message || '')) {
      context.$toast && context.$toast.error(res.data.message, { timeout: 2500 })
      clearSession()
    }
    return Promise.reject(res)
  })
  inject('axios', axios)
}
