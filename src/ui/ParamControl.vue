<script setup lang="ts">
import { computed } from 'vue'
import type { ParamSpec, ParamValue } from '@/core/types'

const props = defineProps<{ id: string; spec: ParamSpec; value: ParamValue }>()
const emit = defineEmits<{ change: [value: ParamValue] }>()
const target = (event: Event) => event.target as HTMLInputElement

const fill = computed(() => (props.spec.type === 'range' ? `${((Number(props.value) - props.spec.min) / (props.spec.max - props.spec.min)) * 100}%` : ''))
/** 选项少时直接摊开，少点一次。 */
const segmented = computed(() => props.spec.type === 'select' && props.spec.options.length <= 3)
</script>

<template>
  <fieldset v-if="spec.type === 'select' && segmented">
    <legend>{{ spec.label }}</legend>
    <div class="segments">
      <label v-for="option in spec.options" :key="option.value">
        <input type="radio" :name="id" :value="option.value" :checked="value === option.value" @change="emit('change', option.value)" />
        <span>{{ option.label }}</span>
      </label>
    </div>
  </fieldset>
  <label v-else class="row" :for="id">
    <span>{{ spec.label }}</span>
    <output v-if="spec.type === 'range'" class="number">{{ value }}{{ spec.unit ? ` ${spec.unit}` : '' }}</output>
    <input v-if="spec.type === 'range'" :id="id" type="range" :min="spec.min" :max="spec.max" :step="spec.step" :value="value"
      :style="{ '--fill': fill }" @input="emit('change', Number(target($event).value))" />
    <input v-else-if="spec.type === 'color'" :id="id" type="color" :value="value" @input="emit('change', target($event).value)" />
    <input v-else-if="spec.type === 'toggle'" :id="id" type="checkbox" role="switch" :checked="value === true" @change="emit('change', target($event).checked)" />
    <select v-else :id="id" :value="value" @change="emit('change', target($event).value)">
      <option v-for="option in spec.options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>
  </label>
</template>

<style scoped>
.row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0 var(--unit); min-height: var(--control); line-height: 24px; }
output { color: var(--muted); text-align: right; font-size: var(--caption); }
.row:has([type="range"]) { padding-bottom: var(--unit); }
input[type="range"] { grid-column: 1 / -1; width: 100%; height: 24px; margin: 0; background: none; appearance: none; cursor: pointer; }
input[type="range"]::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: linear-gradient(to right, var(--accent) var(--fill), rgb(255 255 255 / 0.16) var(--fill)); }
input[type="range"]::-moz-range-track { height: 4px; border-radius: 2px; background: linear-gradient(to right, var(--accent) var(--fill), rgb(255 255 255 / 0.16) var(--fill)); }
input[type="range"]::-webkit-slider-thumb { width: 16px; height: 16px; margin-top: -6px; appearance: none; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgb(0 0 0 / 0.45); }
input[type="range"]::-moz-range-thumb { width: 16px; height: 16px; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgb(0 0 0 / 0.45); }
input[type="checkbox"] { width: var(--control); height: 24px; margin: 0; appearance: none; border-radius: 12px; background: rgb(255 255 255 / 0.18); cursor: pointer; transition: background 0.15s; }
input[type="checkbox"]::before { content: ""; display: block; width: 20px; height: 20px; margin: 2px; border-radius: 50%; background: #fff; transition: transform 0.15s; }
input[type="checkbox"]:checked { background: var(--accent); }
input[type="checkbox"]:checked::before { transform: translateX(16px); }
input[type="color"] { width: var(--control); height: 24px; padding: 0; background: none; border: 0; border-radius: var(--radius-small); overflow: hidden; cursor: pointer; }
input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
input[type="color"]::-webkit-color-swatch { border: 1px solid rgb(255 255 255 / 0.25); border-radius: var(--radius-small); }
select { height: var(--control); padding: 0 var(--unit); background: var(--field); border: 0; border-radius: var(--radius-small); }
fieldset { min-width: 0; margin: 0 0 var(--unit); padding: 0; border: 0; }
legend { padding: 0; margin-bottom: var(--unit); line-height: 24px; }
.segments { display: flex; padding: 4px; background: var(--inset); border-radius: var(--radius-small); }
.segments label { flex: 1; position: relative; cursor: pointer; }
.segments input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.segments span { display: block; line-height: 32px; border-radius: var(--radius-small); text-align: center; color: var(--muted); transition: background 0.15s, color 0.15s; }
.segments input:checked + span { background: var(--selected); color: var(--text); }
.segments input:focus-visible + span { outline: 2px solid var(--accent); }
</style>
