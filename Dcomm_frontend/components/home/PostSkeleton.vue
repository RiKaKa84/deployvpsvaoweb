<template>
  <!-- Khung xương khi đang tải bảng tin -->
  <div aria-busy="true" :aria-label="$language ? $language.t('Đang tải bài viết', 'Loading posts') : 'Đang tải bài viết'">
    <div v-for="i in count" :key="i" class="dc-card" style="padding:16px;margin-bottom:12px">
      <div class="flex items-center gap-3">
        <div class="dc-skel" style="width:40px;height:40px;border-radius:50%" />
        <div class="flex-1">
          <div class="dc-skel" style="height:12px;width:160px" />
          <div class="dc-skel" style="height:10px;width:96px;margin-top:8px" />
        </div>
      </div>
      <div class="dc-skel" style="height:12px;margin-top:16px" />
      <div class="dc-skel" style="height:12px;width:80%;margin-top:8px" />
      <div v-if="i === 1" class="dc-skel" style="height:220px;margin-top:14px" />
      <div class="grid grid-cols-4 gap-2" style="margin-top:14px">
        <div v-for="j in 4" :key="j" class="dc-skel" style="height:28px" />
      </div>
    </div>
  </div>
</template>

<script>
export default {
  props: { count: { type: Number, default: 2 } }
}
</script>
