<script setup lang="ts">
import { computed } from 'vue'
import { useLab } from '@/composables/useLab'
import LabIcon from './LabIcon.vue'
import ParamControl from './ParamControl.vue'

const { active, params, readings, status, message, retry, running, flyHome, setParam, runAction } = useLab()
defineProps<{ expanded: boolean }>()
defineEmits<{ expand: [value: boolean] }>()
const ready = computed(() => status.value === 'ready' && active.value?.block !== 'pages')
const changed = computed(() => Object.entries(active.value?.params ?? {}).filter(([key, spec]) => params[key] !== spec.default))
function restore() { for (const [key, spec] of changed.value) setParam(key, spec.default) }
</script>

<template>
  <aside v-if="active || message" :key="active?.id" class="panel" :class="{ expanded }" aria-label="功能参数">
    <header>
      <span class="icon"><LabIcon name="tune" /></span>
      <h1>{{ active?.title ?? '加载失败' }}</h1>
      <button v-if="ready" class="button drawer-toggle" :aria-expanded="expanded" @click="$emit('expand', !expanded)">
        {{ expanded ? '收起参数' : '调整参数' }}<LabIcon name="chevron" />
      </button>
    </header>
    <p v-if="active" class="summary">{{ active.summary }}</p>
    <div v-if="status === 'loading'" class="loading" role="status">
      <span>正在加载…</span>
      <div v-for="(_, key) in active?.params" :key="key" class="skeleton" aria-hidden="true" />
    </div>
    <div v-if="message" class="error" role="alert">
      <p>{{ message }}</p>
      <button v-if="retry" class="button retry" @click="retry()"><LabIcon name="reset" />重试</button>
    </div>
    <div v-if="ready && active" class="controls">
      <dl v-if="readings.length">
        <div v-for="item in readings" :key="item.label"><dt>{{ item.label }}</dt><dd class="number">{{ item.value }}</dd></div>
      </dl>
      <ParamControl v-for="(spec, key) in active.params" :id="`param-${key}`" :key="key" :spec="spec" :value="params[key]"
        @change="setParam(String(key), $event)" />
      <p v-if="active.actions?.some(a => a.id === 'draw')" class="hint">圈选时左键加点，右键闭合，Esc 取消。</p>
      <footer>
        <button v-for="action in active.actions" :key="action.id" class="button" :class="{ primary: action.primary }"
          :disabled="running !== ''" @click="runAction(action.id)">
          <LabIcon v-if="action.id === 'draw'" name="draw" />{{ action.label }}
        </button>
        <button class="button" @click="flyHome"><LabIcon name="locate" />回到起始视角</button>
        <button v-if="changed.length" class="button" @click="restore"><LabIcon name="reset" />恢复默认参数</button>
      </footer>
    </div>
  </aside>
</template>

<style scoped>
aside { padding: var(--gap); }
header, .icon, .loading span { display: flex; align-items: center; gap: var(--unit); }
.icon {
  justify-content: center; width: var(--space-8); height: var(--space-8); background: var(--selected);
  border-radius: var(--radius-small); color: var(--accent);
}
.icon svg { width: 20px; height: 20px; }
h1 { margin: 0; font-size: var(--title); line-height: var(--display); font-weight: 600; letter-spacing: -.01em; }
p { margin: var(--unit) 0 0; font-size: var(--caption); color: var(--muted); }
.loading, .controls { margin-top: var(--gap); padding-top: var(--space-3); border-top: var(--stroke-base); }
.loading span { height: var(--control); color: var(--muted); }
.loading span::before {
  content: ''; width: var(--gap); height: var(--gap); border: 2px solid var(--line);
  border-top-color: var(--accent); border-radius: 50%; animation: spin .9s linear infinite;
}
@keyframes spin { to { transform: rotate(1turn); } }
.skeleton { height: var(--control); margin-top: var(--space-1); border-radius: var(--radius-small); }
.error p { color: var(--danger); overflow-wrap: anywhere; }
.retry { width: 100%; margin-top: var(--space-3); color: var(--text); }
.controls { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-1); }
dl {
  margin: 0 0 var(--unit); padding: var(--space-1) var(--space-3); font-size: var(--caption);
  background: var(--inset); border: var(--stroke-bg); border-radius: var(--radius-small);
}
dl div { display: flex; justify-content: space-between; align-items: center; gap: var(--unit); min-height: 28px; }
dl div + div { border-top: var(--stroke-bg); }
dt { color: var(--muted); }
dd { margin: 0; text-align: right; overflow-wrap: anywhere; }
footer { display: grid; grid-template-columns: repeat(auto-fit, minmax(116px, 1fr)); gap: var(--unit); margin-top: var(--unit); }
footer .primary:first-child:nth-last-child(odd) { grid-column: 1 / -1; }
footer button { padding-inline: var(--unit); font-size: var(--caption); }
.drawer-toggle { display: none; }
@media (max-width: 960px) {
  aside { padding: var(--unit) var(--space-3); }
  h1 { font-size: var(--body); line-height: 20px; }
  .drawer-toggle { display: flex; margin-left: auto; padding-inline: var(--unit); font-size: var(--caption); }
  .drawer-toggle svg { transition: transform var(--enter); }
  [aria-expanded="false"] svg { transform: rotate(180deg); }
  aside:not(.expanded) .controls, aside:not(.expanded):has(.drawer-toggle) .summary { display: none; }
  .controls { margin-top: var(--unit); padding-top: var(--unit); }
}
</style>
