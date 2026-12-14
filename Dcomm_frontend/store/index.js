export const state = () => ({
  userInfo: null,
  // Số dư token hiển thị trên header — cập nhật ngay sau khi nạp / tặng
  tokenBalance: null,
  avatar: require('@/static/avatar/avatar1.jpg'),
  cover: require('@/static/avatar/cover.jpg'),
  systemInfo: {
    openLoginModal: false,
    openSignupModal: false,
    openFollower: false
  }
})

export const getters = {
  userInfo: (state) => {
    return state.userInfo
  },
  avatar: (state) => {
    return state.avatar
  },
  cover: (state) => {
    return state.cover
  },
  // isLoginModalOpen: (state) => {
  //   return state.systemInfo.openLoginModal
  // },
  isSignupModalOpen: (state) => {
    return state.systemInfo.openSignupModal
  },
  isOpenFollower: state => state.systemInfo.openFollower,
  tokenBalance: state => state.tokenBalance
}

export const mutations = {
  // showModalLogin: (state, show) => {
  //   state.systemInfo.openLoginModal = show
  // },
  // showModalSignup: (state, show) => {
  //   state.systemInfo.openSignupModal = show
  // },
  showFollower: (state, show) => {
    state.systemInfo.openFollower = show
  },
  setUserInfo: (state, data) => {
    state.userInfo = data
  },
  setTokenBalance: (state, value) => {
    const n = Number(value)
    state.tokenBalance = Number.isFinite(n) ? n : null
  }
}

export const actions = {
  async fetchTokenBalance ({ commit }) {
    try {
      const res = await this.$api.token.getTokenByUserId()
      const token = res && res.data && res.data.token
      commit('setTokenBalance', token ? token.currentTotal : 0)
    } catch (e) {
      // chưa đăng nhập / lỗi mạng: giữ nguyên
    }
  }
}
