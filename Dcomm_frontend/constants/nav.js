// Mục điều hướng chính — dùng chung cho header (TopNav) và thanh dưới đáy (MobileNav)
export function navItems (vm) {
  const t = (vi, en) => (vm.$language ? vm.$language.t(vi, en) : vi)
  const u = vm.$store.getters.userInfo
  const id = u && u._id
  return [
    { key: 'home', to: '/', label: t('Trang chủ', 'Home'), icon: 'house', match: p => p === '/' || p.startsWith('/following') || p.startsWith('/global') },
    { key: 'friends', to: id ? `/profile_detail/${id}/friends` : '/', label: t('Bạn bè', 'Friends'), icon: 'users', match: p => p.endsWith('/friends') },
    { key: 'explore', to: '/explore', label: t('Khám phá', 'Explore'), icon: 'compass', match: p => p.startsWith('/explore') || p.startsWith('/hashtag') || p.startsWith('/search') }
  ]
}
