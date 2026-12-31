<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { useLab } from '@/composables/useLab'

const { stage, notice } = useLab()
const text = ref('')
const fps = ref(0)
let previous = 0
let lastTime = performance.now()
let lastStage = stage.value

const timer = window.setInterval(() => {
  const frames = stage.value?.frames() ?? 0
  const now = performance.now()
  fps.value = stage.value === lastStage ? Math.round((frames - previous) * 1000 / (now - lastTime)) : 0
  lastTime = now
  lastStage = stage.value
  previous = frames
  text.value = stage.value?.describe() ?? ''
}, 500)
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="panel number">
    <span v-if="notice" class="error notice" :title="notice">{{ notice }}</span>
    <template v-if="stage"><span>{{ text }}</span><span>{{ fps }} 帧/秒</span></template>
    <span class="hint">按 H 隐藏界面</span>
  </div>
</template>

<style scoped>
div { display: flex; flex-wrap: wrap; align-items: center; min-width: 0; min-height: var(--control); gap: var(--unit) var(--gap); padding: var(--unit) var(--gap); font-size: var(--caption); line-height: 16px; border-radius: 999px; }
.hint { color: var(--muted); }
@media (max-width: 760px) { .hint { display: none; } }
.error { color: var(--danger); }
.notice { max-width: min(100%, 320px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
