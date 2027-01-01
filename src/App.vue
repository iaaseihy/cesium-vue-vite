<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useLab } from '@/composables/useLab'
import { isTyping } from '@/lib/typing'
import TopBar from '@/ui/TopBar.vue'
import FeatureList from '@/ui/FeatureList.vue'
import Inspector from '@/ui/Inspector.vue'
import StatusBar from '@/ui/StatusBar.vue'

const lab = useLab()
const { page, active } = lab
const route = useRoute()
const globe = ref<HTMLElement>()
const canvas = ref<HTMLElement>()
const credits = ref<HTMLElement>()
const chromeVisible = ref(true)
const drawer = ref<'list' | 'inspector'>()
watch(active, () => { drawer.value = undefined })

function onKey(event: KeyboardEvent) {
  if (isTyping(event) || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key.toLowerCase() === 'h') chromeVisible.value = !chromeVisible.value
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
    <TopBar class="top" />
    <FeatureList class="list" :expanded="drawer === 'list'" @expand="drawer = $event ? 'list' : undefined" />
    <main v-if="page" class="page"><component :is="page" /></main>
    <Inspector class="inspector" :expanded="drawer === 'inspector'" @expand="drawer = $event ? 'inspector' : undefined" />
    <StatusBar class="status" />
  </div>
</template>

<style scoped>
/* 两块画布叠在一起，默认都隐藏，由 stage.setVisible 显示当前这块，否则上层会挡住下层的鼠标操作。 */
.canvas { position: fixed; inset: 0; visibility: hidden; }
.page { grid-area: page; min-width: 0; min-height: 0; overflow: auto; }
:global(#app) { --rail: clamp(296px, 23vw, 336px); --gutter: var(--gap); }
.credits {
  position: fixed; left: calc(var(--rail) + 2 * var(--gutter)); bottom: var(--gutter); right: 464px;
  z-index: 1; font-size: var(--caption);
}
.credits :deep(.cesium-widget-credits) { font-size: inherit; }
.chrome {
  position: fixed; inset: 0; padding-bottom: var(--gutter); gap: var(--gutter); pointer-events: none;
  display: grid; grid-template:
    "top top top top top" var(--bar-height)
    ". list page inspector ." minmax(0, 1fr)
    ". list status status ." auto / 0 var(--rail) minmax(0, 1fr) var(--rail) 0;
}
.chrome > * { pointer-events: auto; }
.top { grid-area: top; }
.list { grid-area: list; min-height: 0; }
.inspector { grid-area: inspector; align-self: start; max-height: 100%; overflow: auto; overscroll-behavior: contain; }
.status { grid-area: status; justify-self: end; max-width: min(440px, 100%); }
@media (max-width: 1160px) {
  .credits { right: 344px; }
}
@media (max-width: 960px) {
  :global(#app) { --gutter: var(--unit); display: flex; flex-direction: column-reverse; }
  .credits { position: relative; inset: auto; margin-inline: var(--gutter); }
  .credits :deep(.cesium-widget-credits) { position: static; }
  .chrome {
    position: relative; flex: 1; min-height: 0; grid-template:
      "top top top" var(--bar-height) ". list ." auto ". page ." minmax(0, 1fr)
      ". inspector ." auto ". status ." auto / 0 minmax(0, 1fr) 0;
  }
  .list { max-height: 44dvh; }
  .inspector { max-height: 36dvh; }
}
@media (max-width: 960px) and (max-height: 540px) {
  .status { display: none; }
  .chrome:has(.expanded) :is(.list, .inspector):not(.expanded) { display: none; }
  .list, .inspector { max-height: calc(100dvh - var(--bar-height) - 96px); }
}
</style>
