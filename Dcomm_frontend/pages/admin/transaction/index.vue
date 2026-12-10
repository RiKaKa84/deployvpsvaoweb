<template>
  <div>
    <PageHeader
      :title="t('Giao dịch', 'Transactions')"
      :crumb="t('Giao dịch', 'Transactions')"
      :description="t('Lịch sử nạp và rút token qua PayPal.', 'Token deposit and withdrawal history via PayPal.')"
    />
    <TableTransaction />
  </div>
</template>

<script>
import PageHeader from '~/components/admin/ui/PageHeader.vue'
import TableTransaction from '~/components/admin/transaction/TableTransaction.vue'
export default {
  components: { PageHeader, TableTransaction },
  layout: 'admin',
  middleware: ['admin'],
  head () { return { title: 'Giao dịch · DCOMM Admin' } },
  methods: { t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi } }
}
</script>
