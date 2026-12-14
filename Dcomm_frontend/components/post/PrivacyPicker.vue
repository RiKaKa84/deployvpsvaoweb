<template>
  <!-- Chọn quyền riêng tư: Mọi người / Bạn bè / Chỉ mình tôi -->
  <div ref="root" class="dpp" :class="{ 'dpp--compact': compact }">
    <button
      type="button"
      class="dpp__btn"
      :aria-label="t('Ai có thể xem bài viết', 'Who can see this post')"
      :aria-expanded="open ? 'true' : 'false'"
      @click="open = !open"
    >
      <DIcon :name="current.icon" :size="compact ? 14 : 16" />
      <span>{{ current.label }}</span>
      <DIcon name="chevron-down" :size="14" />
    </button>
    <div v-if="open" class="dpp__menu" role="listbox">
      <button
        v-for="o in options"
        :key="o.value"
        type="button"
        role="option"
        class="dpp__opt"
        :aria-selected="o.value === value ? 'true' : 'false'"
        @click="choose(o.value)"
      >
        <span class="dpp__ic"><DIcon :name="o.icon" :size="18" /></span>
        <span class="flex-1 min-w-0">
          <b>{{ o.label }}</b>
          <small>{{ o.desc }}</small>
        </span>
        <DIcon v-if="o.value === value" name="check" :size="16" class="dpp__check" />
      </button>
    </div>
  </div>
</template>

<script>
import DIcon from '../common/DIcon.vue'
import { PostPrivacy } from '@/constants/post'

export default {
  components: { DIcon },
  props: {
    value: { type: String, default: PostPrivacy.PUBLIC },
    compact: { type: Boolean, default: false }
  },
  data () {
    return { open: false }
  },
  computed: {
    options () {
      const t = this.t
      return [
        { value: PostPrivacy.PUBLIC, icon: 'globe', label: t('Mọi người', 'Everyone'), desc: t('Ai trên DCOMM cũng xem được', 'Anyone on DCOMM') },
        { value: PostPrivacy.FRIENDS, icon: 'users', label: t('Bạn bè', 'Friends'), desc: t('Chỉ bạn bè của bạn', 'Only your friends') },
        { value: PostPrivacy.ONLY_ME, icon: 'lock', label: t('Chỉ mình tôi', 'Only me'), desc: t('Chỉ bạn xem được', 'Only you') }
      ]
    },
    current () {
      return this.options.find(o => o.value === this.value) || this.options[0]
    }
  },
  mounted () {
    document.addEventListener('click', this.onDoc, true)
  },
  beforeDestroy () {
    document.removeEventListener('click', this.onDoc, true)
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    onDoc (e) {
      if (this.open && this.$refs.root && !this.$refs.root.contains(e.target)) { this.open = false }
    },
    choose (v) {
      this.$emit('input', v)
      this.open = false
    }
  }
}
</script>

<style lang="scss">
.dpp {
  position: relative;
  display: inline-block;
}
.dpp__btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-2);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    background: var(--card-hover);
    color: var(--text);
  }
}
.dpp--compact .dpp__btn {
  height: 24px;
  margin-top: 2px;
  padding: 0 8px;
  border-radius: 6px;
  background: var(--input);
  font-size: 12px;
}
.dpp__menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 70;
  width: 260px;
  padding: 6px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: var(--shadow);
}
.dpp__opt {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  &:hover {
    background: var(--card-hover);
  }
  b {
    display: block;
    font-size: 14px;
    font-weight: 600;
  }
  small {
    display: block;
    font-size: 12px;
    color: var(--text-2);
  }
}
.dpp__ic {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--input);
}
.dpp__check {
  color: var(--primary);
}
</style>
