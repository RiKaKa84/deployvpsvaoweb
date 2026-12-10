<template>
  <div>
    <SecurityDashboard />
  </div>
</template>

<script>
import SecurityDashboard from '~/components/admin/security/SecurityDashboard.vue'
export default {
  components: { SecurityDashboard },
  layout: 'admin',
  middleware: ['admin'],
  head () {
    return { title: 'Nhật ký bảo mật · DCOMM Admin' }
  }
}
</script>
