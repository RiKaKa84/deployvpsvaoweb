<template>
  <div class="flex flex-col">
    <div>
      <nuxt-link to="/admin" class="text-black font-semibold text-lg">
        Admin
      </nuxt-link>
      <span class="text-gray-700 font-semibold text-lg">
        / Users
      </span>
    </div>
    <hr class="text-[#ccc] mt-2">
    <TableUser />
  </div>
</template>

<script>
import TableUser from '~/components/admin/users/TableUser.vue'
export default {
  components: {
    TableUser
  },
  layout: 'admin'
  // middleware: ['auth']
}
</script>
