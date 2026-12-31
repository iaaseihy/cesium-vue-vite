<script setup lang="ts">
import { computed } from 'vue'
import type { ParamSpec, ParamValue } from '@/core/types'

const props = defineProps<{ id: string; spec: ParamSpec; value: ParamValue }>()
const emit = defineEmits<{ change: [value: ParamValue] }>()
const target = (event: Event) => event.target as HTMLInputElement
const fill = computed(() => {
  const { spec, value } = props
  if (spec.type === 'range') return `${(Number(value) - spec.min) / (spec.max - spec.min) * 100}%`
})
</script>

<template>
  <div class="row" :class="spec.type">
    <template v-if="spec.type === 'select' && spec.options.length <= 3">
      <span :id="id">{{ spec.label }}</span>
      <div class="segments" role="group" :aria-labelledby="id">
        <button v-for="option in spec.options" :key="option.value" :aria-pressed="value === option.value"
          @click="emit('change', option.value)">{{ option.label }}</button>
      </div>
    </template>
    <template v-else>
      <label :for="id">{{ spec.label }}</label>
      <template v-if="spec.type === 'range'">
        <input :id="id" type="range" :min="spec.min" :max="spec.max" :step="spec.step" :value="value"
          :style="{ '--fill': fill }" @input="emit('change', Number(target($event).value))" />
        <output class="number" :for="id">{{ value }}<span v-if="spec.unit"> {{ spec.unit }}</span></output>
      </template>
      <label v-else-if="spec.type === 'color'" class="swatch number">
        <span aria-hidden="true">{{ value }}</span>
        <input :id="id" type="color" :value="value" @input="emit('change', target($event).value)" />
      </label>
      <input v-else-if="spec.type === 'text'" :id="id" type="text" :value="value" :placeholder="spec.placeholder"
        maxlength="24" @input="emit('change', target($event).value)" />
      <input v-else-if="spec.type === 'toggle'" :id="id" type="checkbox" role="switch" :checked="value === true"
        @change="emit('change', target($event).checked)" />
      <select v-else :id="id" :value="value" @change="emit('change', target($event).value)">
        <option v-for="option in spec.options" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </template>
  </div>
</template>

<style scoped>
.row {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: var(--unit);
  height: var(--control); font-size: var(--caption); color: var(--muted);
}
input, select { height: var(--control); margin: 0; cursor: pointer; }
.row > label:first-child { display: flex; align-items: center; height: 100%; cursor: pointer; }
.range { grid-template-columns: 6em minmax(0, 1fr) 5.5em; }
output { text-align: right; color: var(--text); font-weight: 550; white-space: nowrap; }
output span { color: var(--muted); font-weight: 400; }
input[type="range"] {
  --rail-fill: var(--gradient) left center / var(--fill) 100% no-repeat, var(--track);
  --ring: 0 0 0 2px var(--accent), var(--shadow-1);
  appearance: none; background: none; width: 100%; min-width: 0; padding: 0;
}
input[type="range"]:hover { --ring: 0 0 0 2px var(--accent), 0 0 0 6px var(--line); }
input[type="range"]::-webkit-slider-runnable-track { height: var(--track-height); border-radius: var(--pill); background: var(--rail-fill); }
input[type="range"]::-moz-range-track { height: var(--track-height); border-radius: var(--pill); background: var(--rail-fill); }
input[type="range"]::-webkit-slider-thumb {
  appearance: none; width: var(--space-3); height: var(--space-3); margin-top: calc((var(--track-height) - var(--space-3)) / 2);
  border-radius: 50%; background: var(--knob); box-shadow: var(--ring); transition: box-shadow var(--quick);
}
input[type="range"]::-moz-range-thumb {
  width: var(--space-3); height: var(--space-3); border: none; border-radius: 50%; background: var(--knob);
  box-shadow: var(--ring); transition: box-shadow var(--quick);
}
input[type="checkbox"] {
  appearance: none; position: relative; width: var(--control); border: none; background: none;
}
input[type="checkbox"]::before {
  content: ''; position: absolute; inset: var(--unit) 0; border-radius: var(--pill);
  background: var(--track); transition: background var(--quick);
}
input[type="checkbox"]::after {
  content: ''; position: absolute; top: 50%; left: 2px; translate: 0 -50%; width: 20px; height: 20px; border-radius: 50%; background: var(--knob);
  box-shadow: var(--shadow-1); transition: transform var(--enter);
}
input[type="checkbox"]:checked::before { background: var(--accent); }
input[type="checkbox"]:checked::after { transform: translateX(var(--gap)); }
.swatch, select, input[type="text"] {
  display: flex; align-items: center; gap: var(--space-3); height: var(--control); padding-inline: var(--space-3);
  background: var(--raised); border: var(--stroke-base); border-radius: var(--radius-small); color: var(--text); cursor: pointer;
}
input[type="text"] { width: 13em; cursor: text; }
.swatch { text-transform: uppercase; font-family: ui-monospace, monospace; }
.swatch:hover, select:hover { border-color: var(--highlight); }
input[type="color"] { width: var(--space-6); padding: var(--unit) 0; background: none; border: none; }
input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
input[type="color"]::-webkit-color-swatch { border: var(--stroke-overlay); border-radius: var(--radius-xs); }
input[type="color"]::-moz-color-swatch { border: var(--stroke-overlay); border-radius: var(--radius-xs); }
.segments button { padding-inline: var(--space-3); }
</style>
