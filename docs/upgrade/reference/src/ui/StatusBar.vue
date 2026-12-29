<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { Math as CesiumMath } from 'cesium'
import { useLab } from '@/composables/useLab'
import { formatHeight } from '@/lib/format'

const { viewer, terrainMessage } = useLab()
const text = ref('')
const fps = ref(0)
let frames = 0
let release: (() => void) | undefined

watch(viewer, (value) => {
  if (value) release = value.scene.postRender.addEventListener(() => { frames++ })
}, { immediate: true })

const timer = window.setInterval(() => {
  fps.value = frames * 2
  frames = 0
  const camera = viewer.value?.camera.positionCartographic
  if (camera) text.value = `${CesiumMath.toDegrees(camera.longitude).toFixed(4)}°, ${CesiumMath.toDegrees(camera.latitude).toFixed(4)}°　视高 ${formatHeight(camera.height)}`
}, 500)
onUnmounted(() => { clearInterval(timer); release?.() })
</script>

<template>
  <div class="panel number">
    <span v-if="terrainMessage" class="error">{{ terrainMessage }}</span>
    <span>{{ text }}</span><span>{{ fps }} 帧/秒</span><span class="hint">按 H 隐藏界面</span>
  </div>
</template>

<style scoped>
div { display: flex; flex-wrap: wrap; gap: 4px 18px; padding: 6px 14px; font-size: 12px; }
.hint { color: var(--muted); }
.error { color: var(--danger); }
</style>
