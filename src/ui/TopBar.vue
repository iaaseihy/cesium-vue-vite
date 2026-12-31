<script setup lang="ts">
import { version } from '../../package.json'
import { useLab } from '@/composables/useLab'
import type { Quality } from '@/lib/quality'
import LabIcon from './LabIcon.vue'

const { quality, setParam } = useLab()
const levels: Record<Quality, string> = { low: '流畅', medium: '标准', high: '精细' }
</script>

<template>
  <header>
    <RouterLink to="/" class="brand" title="返回首页">
      <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36" fill="none">
        <defs>
          <linearGradient id="orbit" x2="0.7" y2="1">
            <stop stop-color="var(--accent)" /><stop offset="1" stop-color="var(--aux)" />
          </linearGradient>
        </defs>
        <g stroke="url(#orbit)" stroke-width="2" transform="rotate(-27 18 18)">
          <circle cx="18" cy="18" r="12.5" />
          <ellipse cx="18" cy="18" rx="6" ry="12.5" />
          <ellipse cx="18" cy="18" rx="18" ry="5" />
        </g>
        <circle cx="32" cy="10" r="2.5" fill="var(--accent)" />
      </svg>
      Geo Lab<span class="version number">v{{ version }}</span>
    </RouterLink>
    <div class="quality">
      <span><LabIcon name="quality" />画质</span>
      <div class="segments" role="group" aria-label="画质">
        <button v-for="(label, level) in levels" :key="level" :aria-pressed="quality === level"
          @click="setParam('quality', level)">{{ label }}</button>
      </div>
    </div>
  </header>
</template>

<style scoped>
header, .brand, .quality, .quality span { display: flex; align-items: center; gap: var(--unit); }
header {
  justify-content: space-between; height: var(--bar-height); padding-inline: var(--space-6);
  background: var(--base); border-bottom: var(--stroke-base); box-shadow: var(--shadow-1);
}
.brand { text-decoration: none; font-size: var(--title); font-weight: 680; letter-spacing: -.03em; color: var(--text); white-space: nowrap; }
.version {
  padding-inline: var(--unit); font-size: var(--micro); line-height: 18px; letter-spacing: .02em; font-weight: 500;
  border-radius: var(--radius-xs); background: var(--raised); border: var(--stroke-raised); color: var(--muted);
}
.quality { gap: var(--space-3); font-size: var(--caption); color: var(--muted); }
.segments button { min-width: 64px; }
@media (max-width: 540px) {
  header { padding-inline: var(--space-3); }
  .brand { gap: var(--space-1); }
  .brand svg { width: var(--space-6); }
  .version { padding-inline: var(--space-1); }
  .quality span { display: none; }
  .segments button { min-width: 0; padding-inline: var(--unit); }
}
@media (max-width: 340px) {
  .segments button { padding-inline: var(--space-1); }
}
</style>
