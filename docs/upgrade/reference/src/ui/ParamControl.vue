<script setup lang="ts">
import type { ParamSpec, ParamValue } from '@/engine/types'
defineProps<{ id: string; spec: ParamSpec; value: ParamValue }>()
const emit = defineEmits<{ change: [value: ParamValue] }>()
const target = (event: Event) => event.target as HTMLInputElement
</script>

<template>
  <label :for="id">
    <span>{{ spec.label }}</span>
    <output v-if="spec.type === 'range'" class="number">{{ value }}{{ spec.unit ? ` ${spec.unit}` : '' }}</output>
    <input v-if="spec.type === 'range'" :id="id" type="range" :min="spec.min" :max="spec.max" :step="spec.step" :value="value"
      @input="emit('change', Number(target($event).value))" />
    <input v-else-if="spec.type === 'color'" :id="id" type="color" :value="value" @input="emit('change', target($event).value)" />
    <input v-else-if="spec.type === 'toggle'" :id="id" type="checkbox" :checked="value === true" @change="emit('change', target($event).checked)" />
    <select v-else :id="id" :value="value" @change="emit('change', target($event).value)">
      <option v-for="option in spec.options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>
  </label>
</template>

<style scoped>
label { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 2px 12px; padding: 5px 0; }
output { color: var(--muted); }
input[type="range"] { grid-column: 1 / -1; width: 100%; accent-color: var(--accent); }
input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--accent); }
input[type="color"] { width: 40px; height: 24px; padding: 0; background: none; border: 1px solid var(--line); border-radius: 4px; }
select { padding: 4px 8px; background: var(--ink); border: 1px solid var(--line); border-radius: 4px; }
</style>
