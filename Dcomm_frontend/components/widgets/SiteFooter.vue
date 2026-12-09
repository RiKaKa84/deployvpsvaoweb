<template>
  <footer class="px-2 text-[12px] text-gray-500 leading-6">
    <nuxt-link to="/policy" class="hover:text-gray-300">
      Chính sách bảo mật
    </nuxt-link> ·
    <nuxt-link to="/policy#an-toan" class="hover:text-gray-300">
      An toàn trực tuyến
    </nuxt-link> ·
    <nuxt-link to="/user-setting/security" class="hover:text-gray-300">
      Bảo mật tài khoản
    </nuxt-link>
    <p class="mt-1">
      © {{ year }} DCOMM · Bảo vệ bởi Cloudflare
    </p>
  </footer>
</template>

<script>
export default {
  computed: { year () { return new Date().getFullYear() } }
}
</script>
