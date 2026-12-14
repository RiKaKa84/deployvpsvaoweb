<template>
  <!-- Cột trái (≥ 1200px): ô tìm kiếm + Người bạn có thể biết. Menu chức năng nằm trong nút ☰ -->
  <aside class="dcl dcl--discover" :aria-label="t('Tìm kiếm và gợi ý kết bạn', 'Search and friend suggestions')">
    <SearchHeader variant="column" />
    <PeopleSuggest :limit="6" />
  </aside>
</template>

<script>
import SearchHeader from '../search/SearchHeader.vue'
import PeopleSuggest from '../widgets/PeopleSuggest.vue'

export default {
  name: 'LeftDiscover',
  components: { SearchHeader, PeopleSuggest },
  methods: {
    t (vi, en) { return this.$language ? this.$language.t(vi, en) : vi }
  }
}
</script>
