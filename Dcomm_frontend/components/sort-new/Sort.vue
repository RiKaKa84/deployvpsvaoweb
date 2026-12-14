<template>
  <!-- Segmented control nhỏ ngay trên bảng tin -->
  <div class="dc-feedbar">
    <div class="dc-seg" role="tablist" :aria-label="t('Sắp xếp bảng tin', 'Sort feed')">
      <button type="button" role="tab" :aria-selected="!isSort ? 'true' : 'false'" :class="{ 'is-on': !isSort }" @click="sort('CREATED_AT')">
        <DIcon name="clock" :size="16" />{{ t('Mới nhất', 'Latest') }}
      </button>
      <button type="button" role="tab" :aria-selected="isSort ? 'true' : 'false'" :class="{ 'is-on': isSort }" @click="sort('REACTION')">
        <DIcon name="flame" :size="16" />{{ t('Nổi bật', 'Top') }}
      </button>
    </div>
  </div>
</template>

<script>
import DIcon from '../common/DIcon.vue'

export default {
  components: { DIcon },
  data () {
    return { isSort: false }
  },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi },
    sort (sort) {
      const next = sort !== 'CREATED_AT'
      if (next === this.isSort) { return }
      this.isSort = next
      this.$emit('sort', sort)
    }
  }
}
</script>
