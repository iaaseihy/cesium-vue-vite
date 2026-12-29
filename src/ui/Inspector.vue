<script setup lang="ts">
import { useLab } from '@/composables/useLab'
import ParamControl from './ParamControl.vue'

const { active, params, readings, status, message, running, flyHome, setParam, runAction } = useLab()
</script>

<template>
  <aside v-if="active" class="panel" aria-label="功能参数">
    <h1>{{ active.title }}</h1>
    <p class="summary">{{ active.summary }}</p>
    <p v-if="status === 'loading'" class="summary" role="status">正在加载…</p>
    <p v-if="message" class="error" role="alert">{{ message }}</p>
    <template v-if="status === 'ready' && active.block !== 'pages'">
      <dl v-if="readings.length">
        <div v-for="item in readings" :key="item.label"><dt>{{ item.label }}</dt><dd class="number">{{ item.value }}</dd></div>
      </dl>
      <ParamControl v-for="(spec, key) in active.params" :id="`param-${key}`" :key="key" :spec="spec" :value="params[key]"
        @change="setParam(String(key), $event)" />
      <p v-if="active.actions?.some((a) => a.id === 'draw')" class="summary">圈选时左键加点，右键闭合，Esc 取消。</p>
      <footer>
        <button v-for="action in active.actions" :key="action.id" :class="{ primary: action.primary }" :disabled="running !== ''" @click="runAction(action.id)">{{ action.label }}</button>
        <button @click="flyHome">回到起始视角</button>
      </footer>
    </template>
  </aside>
</template>

<style scoped>
aside { padding: 16px; }
h1 { margin: 0; font-size: 18px; font-weight: 600; }
.summary { margin: 4px 0 10px; color: var(--muted); }
.error { margin: 8px 0; color: var(--danger); }
dl { margin: 12px 0; border-top: 1px solid var(--line); }
dl div { display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px solid var(--line); }
dt { color: var(--muted); }
dd { margin: 0; text-align: right; }
footer { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
button { padding: 6px 12px; background: transparent; border: 1px solid var(--line); border-radius: 4px; cursor: pointer; }
button:disabled { opacity: 0.5; cursor: default; }
button:hover:enabled { border-color: var(--muted); }
button.primary { background: var(--accent); border-color: var(--accent); color: var(--ink); font-weight: 600; }
</style>
