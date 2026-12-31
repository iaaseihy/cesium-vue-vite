<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import LabIcon from './LabIcon.vue'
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
    <span v-if="notice" class="notice" :title="notice">{{ notice }}</span>
    <template v-if="stage">
      <span>{{ text }}</span>
      <span class="fps"><LabIcon name="activity" />{{ fps }} 帧/秒</span>
    </template>
    <span class="hint"><kbd>H</kbd> 隐藏界面</span>
  </div>
</template>

<style scoped>
div, .fps, .hint { display: flex; align-items: center; gap: var(--unit); }
div {
  flex-wrap: wrap; min-width: 0; min-height: var(--control); column-gap: var(--gap); padding: var(--unit) var(--space-3);
  font-size: var(--caption); line-height: 16px; border-radius: var(--radius-small); box-shadow: var(--shadow-2);
}
.fps { gap: var(--space-1); white-space: nowrap; }
.fps svg { color: var(--accent); }
.hint { padding-left: var(--space-3); border-left: var(--stroke-base); color: var(--muted); }
.notice { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--danger); }
@media (max-width: 1160px) {
  .hint { display: none; }
  div:not(:has(span:not(.hint))) { display: none; }
}
@media (max-width: 380px) {
  div { column-gap: var(--unit); padding-inline: var(--unit); font-size: var(--micro); }
}
</style>
