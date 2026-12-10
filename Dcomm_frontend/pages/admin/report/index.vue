<template>
  <div>
    <PageHeader
      :title="t('Báo cáo vi phạm', 'Reports')"
      :crumb="t('Báo cáo', 'Reports')"
      :description="t('Xem và xử lý các báo cáo về tài khoản và bài viết do người dùng gửi.', 'Review and handle reports on accounts and posts sent by users.')"
    />
    <TabReport />
  </div>
</template>

<script>
import PageHeader from '~/components/admin/ui/PageHeader.vue'
import TabReport from '~/components/admin/reports/TabReport.vue'
export default {
  components: { PageHeader, TabReport },
  layout: 'admin',
  middleware: ['admin'],
  head () { return { title: 'Báo cáo · DCOMM Admin' } },
  methods: { t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi } }
}
</script>
