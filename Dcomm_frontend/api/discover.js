export default axios => ({
  trendingTags ({ days = 7, limit = 8 } = {}) {
    return axios.get(`/discover/trending-tags?days=${days}&limit=${limit}`).then(_ => _.data)
  },
  birthdays () {
    return axios.get('/discover/birthdays').then(_ => _.data)
  },
  overview () {
    return axios.get('/discover/overview').then(_ => _.data)
  }
})
