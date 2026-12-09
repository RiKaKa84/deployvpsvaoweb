<template>
  <div v-if="password" class="pw-strength">
    <div class="flex gap-1">
      <span
        v-for="i in 4"
        :key="i"
        class="h-1.5 flex-1 rounded-full transition-all duration-300"
        :style="{ background: i <= result.score ? result.color : '#374151' }"
      />
    </div>
    <div class="flex justify-between mt-1 text-xs">
      <span :style="{ color: result.color }" class="font-medium">{{ result.label }}</span>
      <span v-if="result.tips.length" class="text-gray-400">{{ result.tips[0] }}</span>
    </div>
  </div>
</template>

<script>
import { passwordStrength } from '@/assets/security-format'
export default {
  props: {
    password: { type: String, default: '' }
  },
  computed: {
    result () {
      return passwordStrength(this.password)
    }
  }
}
</script>
