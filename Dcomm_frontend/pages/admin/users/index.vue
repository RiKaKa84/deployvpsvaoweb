<template>
  <div>
    <PageHeader
      :title="t('Người dùng', 'Users')"
      :crumb="t('Người dùng', 'Users')"
      :description="t('Tìm kiếm, phân quyền quản trị, khóa hoặc xóa tài khoản.', 'Search, grant admin roles, ban or delete accounts.')"
    />
    <UserManager />
  </div>
</template>

<script>
import PageHeader from '~/components/admin/ui/PageHeader.vue'
import UserManager from '~/components/admin/users/UserManager.vue'
export default {
  components: { PageHeader, UserManager },
  layout: 'admin',
  middleware: ['admin'],
  head () { return { title: 'Người dùng · DCOMM Admin' } },
  methods: { t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi } }
}
</script>
