<template>
  <div>
    <PageHeader
      :title="t('Thùng rác', 'Recycle bin')"
      :crumb="t('Thùng rác', 'Recycle bin')"
      :description="t('Tài khoản đã xóa. Có thể khôi phục lại khi cần.', 'Deleted accounts. You can restore them when needed.')"
    />
    <BinTable />
  </div>
</template>

<script>
import PageHeader from '~/components/admin/ui/PageHeader.vue'
import BinTable from '~/components/admin/bin/BinTable.vue'
export default {
  components: { PageHeader, BinTable },
  layout: 'admin',
  middleware: ['admin'],
  head () { return { title: 'Thùng rác · DCOMM Admin' } },
  methods: { t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi } }
}
</script>
