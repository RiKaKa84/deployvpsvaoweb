<template>
  <!--
    Nút Thích kiểu Facebook:
    • Bấm: Thích / bỏ cảm xúc hiện tại
    • Rê chuột (máy tính) hoặc nhấn giữ (điện thoại): hiện 6 cảm xúc để chọn
  -->
  <div class="rx" @mouseenter="onEnter" @mouseleave="onLeave">
    <transition name="rx-pop">
      <div v-if="open" class="rx-picker" role="toolbar" :aria-label="t('Chọn cảm xúc', 'Pick a reaction')">
        <button
          v-for="(r, i) in reactions"
          :key="r.type"
          type="button"
          class="rx-emoji"
          :class="{ 'rx-emoji--current': current === r.type }"
          :style="{ animationDelay: i * 35 + 'ms' }"
          :aria-label="t(r.vi, r.en)"
          @click.stop="pick(r.type)"
        >
          <span class="rx-emoji__tip">{{ t(r.vi, r.en) }}</span>
          <span class="rx-emoji__icon">{{ r.emoji }}</span>
        </button>
      </div>
    </transition>

    <button
      type="button"
      class="rx-btn"
      :class="{ 'rx-btn--active': !!current, 'rx-btn--bump': bump }"
      :style="current ? { color: meta.color } : null"
      :aria-pressed="current ? 'true' : 'false'"
      :title="t('Rê chuột để chọn cảm xúc khác', 'Hover to pick another reaction')"
      @click="onClick"
      @touchstart.passive="onTouchStart"
      @touchend="onTouchEnd"
      @touchmove.passive="cancelPress"
      @contextmenu.prevent
      @keydown.up.prevent="open = true"
      @keydown.esc="open = false"
    >
      <DIcon v-if="!current" name="thumbs-up" class="rx-btn__icon" />
      <DIcon v-else-if="current === 'OK'" name="thumbs-up" class="rx-btn__icon rx-btn__icon--filled" />
      <span v-else class="rx-btn__emoji">{{ meta.emoji }}</span>
      <span class="rx-btn__label">{{ current ? t(meta.vi, meta.en) : t('Thích', 'Like') }}</span>
    </button>

    <div v-if="showSummary && count > 0" class="rx-summary" :title="summaryTitle">
      <span class="rx-summary__icons">
        <span v-for="r in topReactions" :key="r.type" class="rx-summary__icon">{{ r.emoji }}</span>
      </span>
      <span class="rx-summary__count">{{ count }}</span>
    </div>
  </div>
</template>

<script>
import { REACTIONS, ReactionOn, ReactionType, reactionMeta } from '~/constants/reaction'
import DIcon from '../common/DIcon.vue'

const OPEN_DELAY = 450
const CLOSE_DELAY = 350
const LONG_PRESS = 450

export default {
  name: 'ReactionButton',
  components: { DIcon },
  props: {
    post: { type: Object, required: true },
    showSummary: { type: Boolean, default: true }
  },
  data () {
    return { open: false, bump: false, pressed: false }
  },
  computed: {
    reactions () { return REACTIONS },
    current () {
      const p = this.post
      if (p.myReaction) { return p.myReaction }
      if (p.isReactions) { return (p.isReactions && p.isReactions.type) || ReactionType.OK }
      return null
    },
    meta () { return reactionMeta(this.current) || REACTIONS[0] },
    count () { return this.post.countReaction || 0 },
    topReactions () {
      const stats = this.post.reactionStats || {}
      const list = REACTIONS.filter(r => stats[r.type] > 0).sort((a, b) => stats[b.type] - stats[a.type]).slice(0, 3)
      if (list.length) { return list }
      return this.count > 0 ? [REACTIONS[0]] : []
    },
    summaryTitle () {
      const stats = this.post.reactionStats || {}
      return REACTIONS.filter(r => stats[r.type] > 0).map(r => `${r.emoji} ${this.t(r.vi, r.en)}: ${stats[r.type]}`).join('\n')
    }
  },
  beforeDestroy () { this.clearTimers() },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi },
    clearTimers () {
      clearTimeout(this.openTimer)
      clearTimeout(this.closeTimer)
      clearTimeout(this.pressTimer)
    },
    onEnter () {
      if (this.isTouch) { return }
      clearTimeout(this.closeTimer)
      this.openTimer = setTimeout(() => { this.open = true }, OPEN_DELAY)
    },
    onLeave () {
      clearTimeout(this.openTimer)
      this.closeTimer = setTimeout(() => { this.open = false }, CLOSE_DELAY)
    },
    onTouchStart () {
      this.isTouch = true
      this.pressed = false
      this.pressTimer = setTimeout(() => {
        this.pressed = true
        this.open = true
        if (navigator.vibrate) { navigator.vibrate(15) }
      }, LONG_PRESS)
    },
    onTouchEnd (e) {
      clearTimeout(this.pressTimer)
      if (this.pressed) { e.preventDefault() } // nhấn giữ: chỉ mở bảng, không tính là bấm
    },
    cancelPress () { clearTimeout(this.pressTimer) },
    onClick () {
      if (this.pressed) { this.pressed = false; return }
      clearTimeout(this.openTimer)
      this.open = false
      // Đang có cảm xúc → bỏ; chưa có → Thích
      this.send(this.current || ReactionType.OK)
    },
    pick (type) {
      this.open = false
      this.send(type)
    },
    send (type) {
      const current = this.current
      if (current !== type || !current) { this.animate() }
      this.$store.dispatch('post/reactionPost', { on: ReactionOn.POST, type, postId: this.post._id, current })
    },
    animate () {
      this.bump = false
      this.$nextTick(() => {
        this.bump = true
        setTimeout(() => { this.bump = false }, 400)
      })
    }
  }
}
</script>

<style lang="scss">
/* Đồng bộ hệ màu mới */
.rx-btn { color: var(--text-2); }
.rx-btn:hover { background-color: var(--card-hover); }
.rx-btn__icon--filled path { fill: currentColor; }
.rx-picker { background-color: var(--card) !important; border-color: var(--border) !important; box-shadow: var(--shadow) !important; }
.rx-summary { color: var(--text-2); }
.rx-summary__icon { background-color: var(--card); box-shadow: 0 0 0 2px var(--card); }

/* ================= Giao diện tối (mặc định) ================= */
.rx {
  position: relative;
  display: flex;
  align-items: center;
  gap: 4px;
}
.rx-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 40px;
  padding: 0 14px;
  border-radius: 10px;
  color: #b0b3b8;
  font-size: 15px;
  font-weight: 600;
  user-select: none;
  -webkit-touch-callout: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.rx-btn:hover { background-color: rgba(255, 255, 255, 0.07); }
.rx-btn:focus-visible { outline: 2px solid #6366f1; outline-offset: 2px; }
.rx-btn__icon { font-size: 20px; }
.rx-btn__emoji { font-size: 20px; line-height: 1; }
.rx-btn--bump .rx-btn__icon,
.rx-btn--bump .rx-btn__emoji { animation: rx-bump 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }

.rx-summary {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 6px;
  color: #b0b3b8;
  font-size: 14px;
  cursor: default;
}
.rx-summary__icons { display: flex; }
.rx-summary__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  margin-left: -5px;
  border-radius: 9999px;
  background-color: #242526;
  box-shadow: 0 0 0 2px #1c212e;
  font-size: 13px;
  line-height: 1;
}
.rx-summary__icon:first-child { margin-left: 0; }

/* Bảng chọn cảm xúc */
.rx-picker {
  position: absolute;
  bottom: calc(100% + 8px);
  left: -4px;
  z-index: 30;
  display: flex;
  gap: 2px;
  padding: 5px 6px;
  border-radius: 9999px;
  background-color: #242526;
  border: 1px solid #3a3b3c;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5), 0 2px 6px rgba(0, 0, 0, 0.3);
}
/* Cầu nối vô hình giữa nút và bảng để rê chuột không bị đóng */
.rx-picker::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 100%;
  height: 12px;
}
.rx-emoji {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 9999px;
  animation: rx-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.rx-emoji__icon {
  display: block;
  font-size: 30px;
  line-height: 1;
  transform-origin: center bottom;
  transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.rx-emoji:hover .rx-emoji__icon,
.rx-emoji:focus-visible .rx-emoji__icon { transform: translateY(-7px) scale(1.35); }
.rx-emoji--current::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 5px;
  height: 5px;
  margin-left: -2.5px;
  border-radius: 9999px;
  background-color: #6366f1;
}
.rx-emoji__tip {
  position: absolute;
  bottom: calc(100% + 12px);
  left: 50%;
  transform: translateX(-50%);
  padding: 3px 9px;
  border-radius: 9999px;
  background-color: rgba(0, 0, 0, 0.78);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.12s ease;
}
.rx-emoji:hover .rx-emoji__tip,
.rx-emoji:focus-visible .rx-emoji__tip { opacity: 1; }

.rx-pop-enter-active { transition: opacity 0.15s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1); }
.rx-pop-leave-active { transition: opacity 0.12s ease, transform 0.12s ease; }
.rx-pop-enter,
.rx-pop-leave-to { opacity: 0; transform: translateY(8px) scale(0.92); }

@keyframes rx-in {
  from { opacity: 0; transform: translateY(10px) scale(0.6); }
  to { opacity: 1; transform: none; }
}
@keyframes rx-bump {
  0% { transform: scale(1); }
  40% { transform: scale(1.45) rotate(-10deg); }
  100% { transform: scale(1); }
}
@media (max-width: 640px) {
  .rx-emoji { width: 38px; height: 38px; }
  .rx-emoji__icon { font-size: 26px; }
  .rx-btn__label { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .rx-emoji,
  .rx-btn--bump .rx-btn__icon,
  .rx-btn--bump .rx-btn__emoji { animation: none; }
}

/* ================= Giao diện sáng ================= */
html.theme-light {
  .rx-btn,
  .rx-summary { color: #65676b; }
  .rx-btn:hover { background-color: #f0f2f5; }
  .rx-summary__icon { background-color: #ffffff; box-shadow: 0 0 0 2px #ffffff; }
  .rx-picker {
    background-color: #ffffff;
    border-color: #e4e6eb;
    box-shadow: 0 10px 28px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.08);
  }
}
</style>
