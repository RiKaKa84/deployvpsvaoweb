<template>
  <div class="flex flex-col">
    <div class="mb-2">
      <nuxt-link to="/admin" class="text-black font-semibold text-lg">
        Admin
      </nuxt-link>
      <span class="text-gray-700 font-semibold text-lg">
        / Security
      </span>
    </div>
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
