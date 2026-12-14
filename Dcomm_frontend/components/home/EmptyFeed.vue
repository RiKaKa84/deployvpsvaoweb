<template>
  <div class="empty-feed">
    <span class="empty-feed__ic"><DIcon name="newspaper" :size="32" /></span>
    <h3 class="empty-feed__title">
      {{ title }}
    </h3>
    <p class="empty-feed__desc">
      {{ description }}
    </p>
    <div class="flex flex-wrap justify-center gap-2 mt-5">
      <button class="ef-btn ef-btn--primary" @click="compose">
        <DIcon name="square-pen" :size="18" /> Viết bài đầu tiên
      </button>
      <nuxt-link to="/explore/people" class="ef-btn">
        <DIcon name="user-plus" :size="18" /> Tìm bạn bè
      </nuxt-link>
      <nuxt-link to="/global" class="ef-btn">
        <DIcon name="globe" :size="18" /> Xem bài viết công khai
      </nuxt-link>
    </div>
  </div>
</template>

<script>
import DIcon from '../common/DIcon.vue'

export default {
  components: { DIcon },
  props: {
    title: { type: String, default: 'Bảng tin của bạn đang trống' },
    description: { type: String, default: 'Kết bạn và theo dõi mọi người để bài viết của họ xuất hiện ở đây, hoặc bắt đầu bằng một bài viết của chính bạn.' }
  },
  methods: {
    compose () {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      this.$nextTick(() => {
        // Mở cửa sổ soạn bài của ô đăng bài
        const pill = document.querySelector('.dcp__pill')
        if (pill) { pill.click() }
        this.$emit('compose')
      })
    }
  }
}
</script>

<style lang="scss">
.empty-feed {
  width: 100%;
  text-align: center;
  padding: 40px 24px;
  border-radius: 12px;
  background: var(--card);
  border: 1px dashed var(--border);
  color: var(--text);
}
.empty-feed__ic {
  width: 64px;
  height: 64px;
  margin: 0 auto;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--primary-soft);
  color: var(--primary);
}
.empty-feed__title {
  margin: 14px 0 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
}
.empty-feed__desc {
  max-width: 420px;
  margin: 6px auto 0;
  font-size: 13px;
  color: var(--text-2);
}
.ef-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  background: var(--input);
  color: var(--text);
  border: 0;
  cursor: pointer;
  transition: background-color var(--ease);
  &:hover {
    background: var(--card-hover);
    color: var(--text);
  }
}
.ef-btn--primary {
  background: var(--primary);
  color: #fff;
  &:hover {
    background: var(--primary-hover);
    color: #fff;
  }
}
</style>
