<template>
  <div class="adm-card">
    <div class="adm-toolbar">
      <div class="adm-seg" role="tablist">
        <button
          type="button"
          role="tab"
          class="adm-seg__btn"
          :class="{ 'adm-seg__btn--active': openTab === 1 }"
          :aria-selected="openTab === 1 ? 'true' : 'false'"
          @click="openTab = 1"
        >
          <a-icon type="user" /> {{ t('Báo cáo tài khoản', 'Account reports') }}
        </button>
        <button
          type="button"
          role="tab"
          class="adm-seg__btn"
          :class="{ 'adm-seg__btn--active': openTab === 2 }"
          :aria-selected="openTab === 2 ? 'true' : 'false'"
          @click="openTab = 2"
        >
          <a-icon type="file-text" /> {{ t('Báo cáo bài viết', 'Post reports') }}
        </button>
      </div>
      <span class="adm-muted text-xs">{{ t('Dùng ô kính lúp ở tiêu đề cột để lọc', 'Use the magnifier in column headers to filter') }}</span>
    </div>
    <div class="report-body">
      <div v-show="openTab === 1">
        <ReportUser />
      </div>
      <div v-show="openTab === 2">
        <ReportPost />
      </div>
    </div>
  </div>
</template>
<script>
import ReportPost from './ReportPost.vue'
import ReportUser from './ReportUser.vue'

export default {
  components: { ReportPost, ReportUser },
  data () {
    return { openTab: 1 }
  },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi }
  }
}
</script>

<style lang="scss">
/* Bảng báo cáo cũ có thẻ riêng → bỏ viền/bóng lồng nhau */
.report-body .shadow-lg,
.report-body .bg-white { border: 0 !important; box-shadow: none !important; border-radius: 0 !important; }
.report-body .px-4.py-5 { padding: 0 !important; }
.report-body .mt-4 { margin-top: 0 !important; }
</style>
