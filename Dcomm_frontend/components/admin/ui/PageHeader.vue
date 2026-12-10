<template>
  <!-- Tiêu đề trang quản trị: tên trang, mô tả ngắn, nút thao tác bên phải -->
  <div class="adm-page-head">
    <div class="min-w-0">
      <p class="adm-crumb">
        <nuxt-link to="/admin">
          {{ t('Quản trị', 'Admin') }}
        </nuxt-link>
        <template v-if="crumb">
          <a-icon type="right" class="adm-crumb__sep" />
          <span>{{ crumb }}</span>
        </template>
      </p>
      <h1 class="adm-page-title">
        {{ title }}
      </h1>
      <p v-if="description" class="adm-page-desc">
        {{ description }}
      </p>
    </div>
    <div v-if="$slots.default" class="adm-page-actions">
      <slot />
    </div>
  </div>
</template>

<script>
export default {
  name: 'AdminPageHeader',
  props: {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    crumb: { type: String, default: '' }
  },
  methods: {
    t (vi, en) { return this.$language && this.$language.current === 'en' ? en : vi }
  }
}
</script>
