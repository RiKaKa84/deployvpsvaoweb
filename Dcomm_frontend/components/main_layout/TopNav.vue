<template>
  <!-- Thanh điều hướng chính, nằm ngay dưới thanh tìm kiếm -->
  <nav class="tn" :aria-label="$language.t('Điều hướng chính', 'Main navigation')">
    <div class="tn__inner">
      <nuxt-link
        v-for="item in items"
        :key="item.key"
        :to="item.to"
        class="tn__item"
        :class="{ 'tn__item--active': isActive(item) }"
        :title="item.label"
        :aria-current="isActive(item) ? 'page' : null"
      >
        <span class="tn__icon">
          <a-icon :type="item.icon" />
          <span v-if="item.badge" class="tn__badge">{{ item.badge > 9 ? '9+' : item.badge }}</span>
        </span>
        <span class="tn__label">{{ item.label }}</span>
      </nuxt-link>
    </div>
  </nav>
</template>

<script>
export default {
  name: 'TopNav',
  computed: {
    userInfo () { return this.$store.getters.userInfo },
    items () {
      const t = (vi, en) => (this.$language ? this.$language.t(vi, en) : vi)
      const id = this.userInfo && this.userInfo._id
      return [
        { key: 'home', to: '/', label: t('Trang chủ', 'Home'), icon: 'home', match: p => p === '/' || p.startsWith('/following') || p.startsWith('/global') },
        { key: 'friends', to: id ? `/profile_detail/${id}/friends` : '/', label: t('Bạn bè', 'Friends'), icon: 'team', match: p => p.endsWith('/friends') },
        { key: 'explore', to: '/explore', label: t('Khám phá', 'Explore'), icon: 'compass', match: p => p.startsWith('/explore') || p.startsWith('/hashtag') || p.startsWith('/search') },
        { key: 'messages', to: '/conversation', label: t('Tin nhắn', 'Messages'), icon: 'message', badge: this.$store.getters['conversation/countMessageOutSide'] || 0 },
        { key: 'notifications', to: '/notification', label: t('Thông báo', 'Notifications'), icon: 'bell', badge: this.$store.getters['notification/countNotification'] || 0 },
        { key: 'me', to: id ? `/profile_detail/${id}` : '/', label: t('Tôi', 'Me'), icon: 'user', match: p => (p.startsWith('/profile_detail') && !p.endsWith('/friends')) || p.startsWith('/user-setting') }
      ]
    }
  },
  methods: {
    isActive (item) {
      const p = this.$route.path
      return item.match ? item.match(p) : p.startsWith(item.to)
    }
  }
}
</script>

<style lang="scss">
/* ---------- Giao diện tối (mặc định) ---------- */
.tn {
  position: relative;
  z-index: 0;
  height: 52px;
  background-color: #121212;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  border-bottom: 1px solid #262b36;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
}
.tn__inner {
  display: flex;
  align-items: stretch;
  height: 100%;
  max-width: 860px;
  margin: 0 auto;
  padding: 0 8px;
}
.tn__item {
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 5px 2px;
  border-radius: 10px;
  color: #9ca3af;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.tn__item:hover {
  background-color: rgba(255, 255, 255, 0.06);
  color: #f3f4f6;
}
.tn__item--active,
.tn__item--active:hover {
  color: #a5b4fc;
  font-weight: 600;
}
.tn__item--active::after {
  content: '';
  position: absolute;
  left: 14%;
  right: 14%;
  bottom: -5px;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background-color: #6366f1;
}
.tn__icon {
  position: relative;
  display: flex;
  font-size: 20px;
  line-height: 1;
}
.tn__label {
  overflow: hidden;
  text-overflow: ellipsis;
}
.tn__badge {
  position: absolute;
  top: -6px;
  right: -10px;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 9999px;
  background-color: #ef4444;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  line-height: 17px;
  text-align: center;
  box-shadow: 0 0 0 2px #121212;
}
/* Màn hình hẹp: biểu tượng trên, chữ nhỏ dưới */
@media (max-width: 767px) {
  .tn__inner { padding: 0 2px; }
  .tn__item {
    flex-direction: column;
    gap: 3px;
    margin: 4px 1px;
    font-size: 10px;
  }
  .tn__icon { font-size: 19px; }
}

/* ---------- Giao diện sáng ---------- */
html.theme-light {
  .tn {
    background-color: #ffffff;
    border-top-color: #eef0f3;
    border-bottom-color: #e3e7ee;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.05);
  }
  .tn__item { color: #4b5563; }
  .tn__item:hover {
    background-color: #f0f2f5;
    color: #111827;
  }
  .tn__item--active,
  .tn__item--active:hover { color: #4f46e5; }
  .tn__item--active::after { background-color: #4f46e5; }
  .tn__badge { box-shadow: 0 0 0 2px #ffffff; }
}
</style>
