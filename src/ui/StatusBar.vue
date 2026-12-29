<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { useLab } from '@/composables/useLab'

const { stage, notice } = useLab()
const text = ref('')
const fps = ref(0)
let previous = 0

const timer = window.setInterval(() => {
  const frames = stage.value?.frames() ?? 0
  fps.value = Math.max(0, frames - previous) * 2
  previous = frames
  text.value = stage.value?.describe() ?? ''
}, 500)
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="panel number">
    <span v-if="notice" class="error">{{ notice }}</span>
    <template v-if="stage"><span>{{ text }}</span><span>{{ fps }} 帧/秒</span></template>
    <span class="hint">按 H 隐藏界面</span>
  </div>
</template>

<style scoped>
div { display: flex; flex-wrap: wrap; gap: 4px 18px; padding: 6px 14px; font-size: 12px; }
.hint { color: var(--muted); }
.error { color: var(--danger); }
</style>
