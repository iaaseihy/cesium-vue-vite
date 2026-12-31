<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLab } from '@/composables/useLab'
import type { ParamSpec } from '@/core/types'
import ParamControl from './ParamControl.vue'

const qualitySpec: ParamSpec = {
  type: 'select', label: '画质', default: 'medium',
  options: [{ label: '低 · 流畅', value: 'low' }, { label: '中 · 标准', value: 'medium' }, { label: '高 · 精细', value: 'high' }],
}
const { active, quality, params, readings, status, message, running, open, flyHome, setParam, runAction } = useLab()
/** 只在窄屏起作用：收起参数，露出画面。 */
const expanded = ref(false)

const changed = computed(() => Object.entries({ ...active.value?.params, quality: qualitySpec }).filter(([key, spec]) => params[key] !== spec.default))
function restore() { for (const [key, spec] of changed.value) setParam(key, spec.default) }
</script>

<template>
  <aside v-if="active" class="panel" :class="{ expanded }" aria-label="功能参数">
    <h1>{{ active.title }}</h1>
    <p class="summary">{{ active.summary }}</p>
    <div v-if="status === 'loading'" role="status">
      <div class="loading"><span />正在加载…</div>
      <div v-for="(_, key) in active.params" :key="key" class="placeholder" aria-hidden="true" />
    </div>
    <p v-if="message" class="error" role="alert">{{ message }}</p>
    <button v-if="status === 'error'" class="button retry" @click="open(active.id)">重试</button>
    <button v-if="status === 'ready' && active.block !== 'pages'" class="button toggle" :aria-expanded="expanded" @click="expanded = !expanded">{{ expanded ? '收起参数' : '调整参数' }}</button>
    <div v-if="status === 'ready' && active.block !== 'pages'" class="controls">
      <ParamControl id="param-quality" :spec="qualitySpec" :value="quality" @change="setParam('quality', $event)" />
      <dl v-if="readings.length">
        <div v-for="item in readings" :key="item.label"><dt>{{ item.label }}</dt><dd class="number">{{ item.value }}</dd></div>
      </dl>
      <ParamControl v-for="(spec, key) in active.params" :id="`param-${key}`" :key="key" :spec="spec" :value="params[key]"
        @change="setParam(String(key), $event)" />
      <p v-if="active.actions?.some((a) => a.id === 'draw')" class="summary">圈选时左键加点，右键闭合，Esc 取消。</p>
      <footer>
        <button v-for="action in active.actions" :key="action.id" class="button" :class="{ primary: action.primary }" :disabled="running !== ''" @click="runAction(action.id)">{{ action.label }}</button>
        <button class="button" @click="flyHome">回到起始视角</button>
        <button v-if="changed.length" class="button" @click="restore">恢复默认参数</button>
      </footer>
    </div>
  </aside>
</template>

<style scoped>
aside { padding: var(--gap); }
h1 { margin: 0; font-size: var(--title); line-height: 24px; font-weight: 650; letter-spacing: -0.01em; }
.summary { margin: var(--unit) 0 var(--gap); color: var(--muted); font-size: var(--caption); line-height: 20px; }
.loading { display: flex; align-items: center; gap: var(--unit); min-height: var(--control); color: var(--muted); }
.placeholder { height: var(--control); margin-top: var(--unit); border-radius: var(--radius-small); background: var(--raised); }
.loading span { width: 16px; height: 16px; border: 2px solid var(--line); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(1turn); } }
.retry { width: 100%; }
.toggle { display: none; width: 100%; }
@media (max-width: 960px) {
  .toggle { display: block; }
  .summary { margin-bottom: var(--unit); }
  aside:not(.expanded) .controls { display: none; }
  .controls { margin-top: var(--gap); }
}
.error { margin: var(--unit) 0; color: var(--danger); overflow-wrap: anywhere; }
dl { margin: var(--gap) 0; padding: 0 var(--gap); background: var(--inset); border-radius: var(--radius-small); }
dl div { display: flex; justify-content: space-between; align-items: center; gap: var(--unit); min-height: var(--control); }
dl div + div { border-top: 1px solid var(--line); }
dt { color: var(--muted); }
dd { margin: 0; text-align: right; }
footer { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: var(--unit); margin-top: var(--gap); }
footer .primary { grid-column: 1 / -1; }
footer button { padding-inline: var(--unit); }
</style>
