<template>
  <div>
    <div v-for="i in count" :key="i" class="rounded-2xl bg-gray_850 border border-gray-700 p-4 mt-4">
      <div class="animate-pulse">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-full bg-gray-700" />
          <div class="flex-1 space-y-2">
            <div class="h-3 w-40 rounded bg-gray-700" />
            <div class="h-2.5 w-24 rounded bg-gray-700/70" />
          </div>
        </div>
        <div class="space-y-2 mt-4">
          <div class="h-3 rounded bg-gray-700/80" />
          <div class="h-3 w-5/6 rounded bg-gray-700/80" />
        </div>
        <div v-if="i === 1" class="h-48 rounded-xl bg-gray-700/60 mt-4" />
        <div class="flex gap-6 mt-4">
          <div class="h-3 w-14 rounded bg-gray-700" />
          <div class="h-3 w-14 rounded bg-gray-700" />
          <div class="h-3 w-14 rounded bg-gray-700" />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  props: { count: { type: Number, default: 2 } }
}
</script>
