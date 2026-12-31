<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ src?: string }>()
const state = ref(props.src ? 'loading' : 'empty')
</script>

<template>
  <span class="thumb" :class="state" aria-hidden="true">
    <img v-if="state !== 'empty'" :src="src" alt="" width="72" height="40" loading="lazy" decoding="async"
      @load="state = 'ready'" @error="state = 'empty'" />
    <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M2 19 9 6l5 9 3-5 5 9Z" stroke-linejoin="round" />
      <circle cx="16" cy="5" r="2" />
    </svg>
  </span>
</template>

<style scoped>
.thumb {
  display: grid; place-items: center; position: relative; overflow: hidden; flex: none; width: 72px; height: 40px;
  border-radius: var(--radius-small); color: var(--muted); background: var(--raised);
}
img { object-fit: cover; opacity: 0; transition: opacity 0.2s; }
.ready img { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .loading::before {
    content: ''; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 20%, var(--hover), transparent 80%);
    animation: shimmer 1.4s infinite;
  }
}
@keyframes shimmer { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
</style>
