<script setup lang="ts">
const paths = {
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  close: 'm6 6 12 12M18 6 6 18',
  chevron: 'm6 9 6 6 6-6',
  layers: 'm12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5',
  quality: 'M3 19v-5h4v5H3Zm7 0V9h4v10h-4Zm7 0V4h4v15h-4Z',
  tune: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
  locate: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 2v4m0 12v4M2 12h4m12 0h4m-8 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  reset: 'M3 10a9 9 0 1 1 2.5 8.2M3 4v6h6',
  activity: 'M2 12h5l3-9 4 18 3-9h5',
  draw: 'm4 6 11-2 5 12-12 4ZM4 6l4 14',
}
defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
    <path :d="paths[name]" />
  </svg>
</template>
