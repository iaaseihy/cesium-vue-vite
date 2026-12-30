<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useLab } from '@/composables/useLab'
import FeatureList from '@/ui/FeatureList.vue'
import Inspector from '@/ui/Inspector.vue'
import StatusBar from '@/ui/StatusBar.vue'

const lab = useLab()
const { page } = lab
const route = useRoute()
const globe = ref<HTMLElement>()
const canvas = ref<HTMLElement>()
const credits = ref<HTMLElement>()
const chromeVisible = ref(true)

function onKey(event: KeyboardEvent) {
  if (event.target instanceof HTMLInputElement) return
  if (event.key === 'h') chromeVisible.value = !chromeVisible.value
}

onMounted(() => {
  lab.mount({ cesium: globe.value!, three: canvas.value!, credits: credits.value! })
  watch(() => route.params.id, (id) => { void (id ? lab.open(String(id)) : lab.home()) }, { immediate: true })
  window.addEventListener('keydown', onKey)
})
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div ref="globe" class="canvas" />
  <div ref="canvas" class="canvas" />
  <!-- 数据源要求保留版权标识，隐藏界面时也必须可见。 -->
  <div ref="credits" class="credits" />
  <div v-show="chromeVisible" class="chrome">
    <FeatureList class="list" />
    <main v-if="page" class="page"><component :is="page" /></main>
    <Inspector class="inspector" />
    <StatusBar class="status" />
  </div>
</template>

<style scoped>
/* 两块画布叠在一起，默认都隐藏，由 stage.setVisible 显示当前这块，否则上层会挡住下层的鼠标操作。 */
.canvas { position: fixed; inset: 0; visibility: hidden; }
.page { grid-area: page; min-width: 0; min-height: 0; overflow: auto; }
.credits { position: fixed; left: 306px; bottom: 12px; z-index: 1; font-size: 11px; }
.chrome {
  position: fixed; inset: 0; padding: var(--gap); gap: var(--gap); pointer-events: none;
  display: grid; grid-template: "list page inspector" 1fr "list status status" auto / 280px 1fr 304px;
}
.chrome > * { pointer-events: auto; }
.list { grid-area: list; min-height: 0; }
.inspector { grid-area: inspector; align-self: start; max-height: 100%; overflow: auto; overscroll-behavior: contain; }
.status { grid-area: status; justify-self: end; }
@media (max-width: 760px) {
  .chrome { grid-template: "list" auto "page" 1fr "inspector" auto "status" auto / 1fr; }
  .credits { left: 12px; bottom: 2px; }
  .chrome { padding-bottom: 60px; }
  .list { max-height: 34vh; }
  .inspector { max-height: 38vh; }
}
</style>
