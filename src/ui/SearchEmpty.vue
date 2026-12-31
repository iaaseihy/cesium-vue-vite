<script setup lang="ts">
defineProps<{ query: string }>()
defineEmits<{ clear: [] }>()
</script>

<template>
  <div class="empty" role="status">
    <svg aria-hidden="true" width="136" height="96" viewBox="0 0 136 96" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <g stroke="var(--aux)" stroke-width="1.5">
        <ellipse cx="66" cy="48" rx="59" ry="20" transform="rotate(-20 66 48)" stroke-dasharray="3 5" opacity=".6" />
        <circle cx="62" cy="45" r="32" fill="var(--raised)" />
        <g opacity=".65">
          <ellipse cx="62" cy="45" rx="15" ry="32" />
          <path d="M30 45h64M35 28q27 10 54 0M35 62q27-10 54 0" />
        </g>
        <path d="M16 30h8m-4-4v8m80-20h10m-5-5v10" />
      </g>
      <g stroke="var(--accent)" stroke-width="3">
        <path d="m96 69 14 14" stroke-width="5" />
        <circle cx="84" cy="57" r="17" fill="var(--selected)" />
        <path d="M75 55q1-6 8-7" />
      </g>
    </svg>
    <strong>没有找到相关功能</strong>
    <p>没有与“{{ query }}”匹配的结果，试试更短的关键词。</p>
    <button class="button" @click="$emit('clear')">清空搜索</button>
  </div>
</template>

<style scoped>
.empty { display: grid; justify-items: center; gap: var(--space-3); text-align: center; padding: var(--space-8) var(--gap); }
p { margin: 0; overflow-wrap: anywhere; color: var(--muted); font-size: var(--caption); }
@media (max-width: 960px) {
  .empty { padding: var(--unit); gap: var(--space-1); }
  svg { height: 56px; }
}
</style>
