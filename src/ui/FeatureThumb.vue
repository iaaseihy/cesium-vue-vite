<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ src?: string }>()
const state = ref(props.src ? 'loading' : 'empty')
</script>

<template>
  <span class="thumb" :class="{ ready: state === 'ready', skeleton: state === 'loading' }" aria-hidden="true">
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
  display: grid; place-items: center; position: relative; overflow: hidden; flex: none; width: var(--thumb-width); height: var(--control);
  border-radius: var(--radius-thumb); color: var(--muted); background: var(--bg); transition: transform var(--enter);
}
img { object-fit: cover; opacity: 0; transition: opacity var(--enter); }
.ready img { opacity: 1; }
</style>
