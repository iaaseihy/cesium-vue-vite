<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useLab } from '@/composables/useLab'
import FeatureList from '@/ui/FeatureList.vue'
import Inspector from '@/ui/Inspector.vue'
import StatusBar from '@/ui/StatusBar.vue'

const lab = useLab()
const route = useRoute()
const globe = ref<HTMLElement>()
const credits = ref<HTMLElement>()
const chromeVisible = ref(true)

function onKey(event: KeyboardEvent) {
  if (event.target instanceof HTMLInputElement) return
  if (event.key === 'h') chromeVisible.value = !chromeVisible.value
}

onMounted(() => {
  lab.mount(globe.value!, credits.value!)
  watch(() => route.params.id, (id) => { if (id) void lab.open(String(id)); else lab.close() }, { immediate: true })
  window.addEventListener('keydown', onKey)
})
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div ref="globe" class="globe" />
  <!-- 数据源要求保留版权标识，隐藏界面时也必须可见。 -->
  <div ref="credits" class="credits" />
  <div v-show="chromeVisible" class="chrome">
    <FeatureList class="list" />
    <Inspector class="inspector" />
    <StatusBar class="status" />
  </div>
</template>

<style scoped>
.globe { position: fixed; inset: 0; }
.credits { position: fixed; left: 288px; bottom: 10px; z-index: 1; font-size: 11px; }
.chrome {
  position: fixed; inset: 0; padding: var(--gap); gap: var(--gap); pointer-events: none;
  display: grid; grid-template: "list . inspector" 1fr "list status status" auto / 264px 1fr 288px;
}
.chrome > * { pointer-events: auto; }
.list { grid-area: list; min-height: 0; }
.inspector { grid-area: inspector; align-self: start; max-height: 100%; overflow: auto; }
.status { grid-area: status; justify-self: end; }
@media (max-width: 760px) {
  .chrome { grid-template: "list" auto "." 1fr "inspector" auto "status" auto / 1fr; }
  .credits { left: 12px; bottom: 2px; }
  .chrome { padding-bottom: 60px; }
  .list { max-height: 34vh; }
  .inspector { max-height: 38vh; }
}
</style>
