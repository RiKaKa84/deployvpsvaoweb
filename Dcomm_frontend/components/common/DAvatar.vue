<template>
  <span
    class="d-avatar"
    :class="{ 'd-avatar--initials': showInitials }"
    :style="boxStyle"
    :title="title || null"
  >
    <img
      v-if="!showInitials"
      :src="src"
      :alt="name || 'avatar'"
      loading="lazy"
      data-no-fallback
      @error="failed = true"
    >
    <span v-else class="notranslate" aria-hidden="true">{{ initials }}</span>
    <i v-if="online" class="d-avatar__online" />
  </span>
</template>

<script>
// Ảnh đại diện: nếu chưa có ảnh (ảnh mặc định) hoặc ảnh lỗi → hiện chữ cái đầu
// của tên trên nền màu sinh ổn định từ tên.
function hash (str) {
  let h = 0
  for (let i = 0; i < str.length; i++) { h = (h * 31 + str.charCodeAt(i)) | 0 }
  return Math.abs(h)
}

export default {
  name: 'DAvatar',
  props: {
    src: { type: String, default: '' },
    name: { type: String, default: '' },
    size: { type: [Number, String], default: 40 },
    online: { type: Boolean, default: false },
    title: { type: String, default: '' }
  },
  data () {
    return { failed: false }
  },
  computed: {
    isDefault () {
      return !this.src || /default-?avatar|avatar1\.jpg|\/avatar\/avatar/i.test(this.src)
    },
    showInitials () {
      return this.failed || this.isDefault
    },
    initials () {
      const words = String(this.name || '?').trim().split(/\s+/).filter(Boolean)
      if (!words.length) { return '?' }
      const last = words[words.length - 1][0] || ''
      const first = words.length > 1 ? words[0][0] : ''
      return (first + last).toUpperCase() || '?'
    },
    color () {
      const h = hash(String(this.name || '?')) % 360
      return `hsl(${h} 55% 48%)`
    },
    boxStyle () {
      const s = Number(this.size)
      const style = { width: `${s}px`, height: `${s}px`, minWidth: `${s}px`, fontSize: `${Math.round(s * 0.4)}px` }
      if (this.showInitials) { style.background = this.color }
      return style
    }
  },
  watch: {
    src () { this.failed = false }
  }
}
</script>

<style lang="scss">
.d-avatar {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  flex-shrink: 0;
  background: var(--input);
  color: #fff;
  font-weight: 600;
  line-height: 1;
  user-select: none;
  img {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
  }
}
.d-avatar__online {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 30%;
  height: 30%;
  min-width: 10px;
  min-height: 10px;
  max-width: 14px;
  max-height: 14px;
  border-radius: 50%;
  background: var(--online);
  border: 2px solid var(--card);
}
</style>
